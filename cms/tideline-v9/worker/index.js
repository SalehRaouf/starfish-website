
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}});
const reject=(error,status=400)=>json({error},status);
const text=(x,n=200)=>typeof x==='string'?x.replace(/[\u0000-\u0008\u000b-\u001f]/g,'').trim().slice(0,n):'';
const validId=x=>typeof x==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(x);
const email=x=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
const phone=x=>/^\+?[\d\s().-]{8,30}$/.test(x)&&/^\d{8,15}$/.test(x.replace(/\D/g,''));
const isoDate=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x);
const limit=(n,max=999)=>Number.isInteger(n)&&n>0&&n<=max?n:0;
// Only enable behind a gateway that strips client-supplied identity headers.
async function canManage(request,env){
 const owner=env.CMS_OWNER_EMAIL?.trim().toLowerCase();
 return !!owner && env.TRUST_AUTH_GATEWAY==='true' &&
  request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()===owner;
}

function safeLine(v){
 if(!v||v.collection!=='experiences'||!(/^[a-z0-9_-]{1,90}$/i.test(v.id))||!limit(v.qty)||!Number.isSafeInteger(v.unit)||v.unit<0||v.unit>1e10)return null;
 const l={collection:'experiences',id:v.id,qty:v.qty,name:text(v.name,140),per:v.per==='person'?'person':'booking',unit:v.unit};
 if(isoDate(v.date))l.date=v.date;
 if(/^\d\d:\d\d$/.test(v.time))l.time=v.time;
 if(limit(v.guests))l.guests=v.guests;
 if(v.pickup)l.pickup=text(v.pickup,160);
 if(v.tiers&&typeof v.tiers==='object'){
  l.tiers=Object.fromEntries(Object.entries(v.tiers).filter(([k,n])=>/^[a-z0-9_-]{1,70}$/i.test(k)&&limit(n)).slice(0,20));
  l.tiersText=text(v.tiersText,180)
 }
 return l
}
async function api(request,db,path,env){
 const method=request.method,now=new Date().toISOString(),admin=path.startsWith('/api/admin/');
 if(admin&&!await canManage(request,env))return reject('Owner access required.',403);
 if(!db)return reject('Storage is not connected.',503);
 const stmt=(sql,...args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
 let data={};
 if(method!=='GET'){
  const source=request.headers.get('origin');
  if(source&&source!==new URL(request.url).origin)return reject('Origin mismatch',403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return reject('Expected JSON');
  const raw=await request.text();if(raw.length>40000)return reject('Request too large',413);
  try{data=JSON.parse(raw)}catch{return reject('Invalid submission')}
  if(!data||typeof data!=='object')return reject('Invalid submission')
 }
 if(path==='/api/admin/tracking/test'&&method==='POST'){
  if(env.ENABLE_TRACKING!=='true')return reject('Preview mode',403);
  const row=await stmt('SELECT settings FROM tracking_settings WHERE id=1').first();
  const v=JSON.parse(row?.settings||'{}');
  return json(await sendLead(env,new URL(request.url).origin+'/',{...sfIdentifiers(v),ga:'1234.1234567890',fbp:'fb.1.1234567890000.1234567890'},crypto.randomUUID(),v,true))
 }
 if(path==='/api/tracking'||path==='/api/admin/tracking'){
  const live=env.ENABLE_TRACKING==='true';
  if(method!=='GET'&&!(admin&&method==='PUT'))return reject('Unsupported method',405);
  if(!admin&&!live)return json({});
  let config;
  if(method==='PUT'){
   try{config=sfIdentifiers(data)}catch{return reject('Invalid measurement or pixel ID',400)}
   config.serverGa4=data.serverGa4===true;config.serverMeta=data.serverMeta===true;
   await stmt('INSERT INTO tracking_settings(id,settings) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET settings=excluded.settings',JSON.stringify(config)).run();
  }else{
   const row=await stmt('SELECT settings FROM tracking_settings WHERE id=1').first();
   const raw=JSON.parse(row?.settings||'{}');config={...sfIdentifiers(raw),serverGa4:raw.serverGa4===true,serverMeta:raw.serverMeta===true}
  }
  if(admin)return json({...config,live,providers:leadStatus(env)});
  const visible=Object.fromEntries(Object.keys(sfTrackingFormats).filter(k=>config[k+'On']).map(k=>[k,config[k]]));
  if(Object.keys(visible).length&&Object.values(config.events).includes(false))visible.events=config.events;
  return json(visible)
 }
 if(path==='/api/forms/bookingRequest'&&method==='POST'){
  const v=data.fields||{},channel=v.preferredContact;
  const payload={_form:'bookingRequest',preferredContact:channel,name:text(v.name,120),item:text(v.tripTitle,150)||text(v.item,120),guests:limit(v.guests,99),message:text(v.message,2000),lang:data.lang==='ar'?'ar':'en'};
  if(data.website||!validId(data.requestId)||!payload.name||!payload.guests||!payload.item||!/^experiences\/[a-z0-9_-]+$/i.test(v.item))return reject('Check your trip, name and guests.');
  if(channel==='email'&&email(text(v.email,254)))payload.email=text(v.email,254);
  else if(channel==='whatsapp'&&phone(text(v.whatsapp,30)))payload.phone=payload.whatsapp=text(v.whatsapp,30);
  else return reject('Please check your preferred contact details.');
  if(isoDate(v.date))payload.date=v.date;
  if(Number.isFinite(v.budget)&&v.budget>=0)payload.budget=v.budget;
  const detailed=v.bookingType==='Booking request';
  if(detailed){
   if(!payload.date||!email(text(v.email,254))||!phone(text(v.phone,30))||(v.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time)))return reject('Check the date, time, phone and email.');
   Object.assign(payload,{phone:text(v.phone,30),whatsapp:text(v.phone,30),email:text(v.email,254),time:text(v.time,5),travellers:text(v.travellers,300),pickup:text(v.pickup,160)})
  }
  payload.bookingType=detailed?'Booking request':'Trip enquiry';
  payload.productId=text(v.item,120);
  const notify=env.BOOKING_EMAIL_ENABLED==='true'&&env.RESEND_API_KEY&&env.BOOKING_FROM&&email(env.BOOKING_TO);
  payload.notification=notify?'Pending':'Not configured';
  const stored=await stmt("INSERT INTO enquiries(id,created,payload) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING",data.requestId,now,JSON.stringify(payload)).run();
  if(notify&&stored.meta.changes){
   try{
    const msg=Object.entries({Reference:data.requestId,Trip:payload.item,Date:payload.date,'Abu Dhabi time':payload.time,Guests:payload.guests,Travellers:payload.travellers,Pickup:payload.pickup,Name:payload.name,'Contact preference':channel,Email:payload.email,Phone:payload.phone,'Budget (AED)':payload.budget,Notes:payload.message}).filter(([,v])=>v||v===0).map(([k,v])=>k+' – '+v).join('\n');
    const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.RESEND_API_KEY,'Idempotency-Key':'sf-'+data.requestId},body:JSON.stringify({from:env.BOOKING_FROM,to:[env.BOOKING_TO],subject:'Star Fish • '+payload.bookingType+' #'+data.requestId.slice(0,8).toUpperCase(),text:msg}),signal:AbortSignal.timeout(6000)});
    payload.notification=r.ok?'Accepted by email provider':'Email failed'
   }catch{payload.notification='Email failed'}
   await stmt('UPDATE enquiries SET payload=? WHERE id=?',JSON.stringify(payload),data.requestId).run()
  }
  let recorded={};
  if(stored.meta.changes&&env.ENABLE_TRACKING==='true'&&data.tracking){
   try{
    const row=await stmt('SELECT settings FROM tracking_settings WHERE id=1').first();
    const v=JSON.parse(row?.settings||'{}');
    recorded=await sendLead(env,new URL(request.url).origin+'/',data.tracking,data.requestId,{...v,...sfIdentifiers(v)})
   }catch{/* Keep the stored enquiry even when a provider is unavailable. */}
  }
  return json({ok:true,duplicate:!stored.meta.changes,gaRecorded:recorded.ga4==='accepted'},201)
 }
 if(path==='/api/admin/summary'){
  const row=await stmt("SELECT count(*) AS newEnquiries, count(CASE WHEN seen=0 THEN 1 END) AS unreadEnquiries FROM enquiries WHERE status='Open'").first();
  return json({...row,pendingRecoveries:0})
 }
 if(path==='/api/admin/notifications/ack'&&method==='POST'){await stmt('UPDATE enquiries SET seen=1 WHERE seen=0').run();return json({ok:true})}
 if(path==='/api/admin/enquiries'){
  if(method==='PUT'){
   if(!['Open','In progress','Done','Closed'].includes(data.status))return reject('Invalid status');
   await stmt('UPDATE enquiries SET status=?, notes=? WHERE id=?',data.status,text(data.notes,4000),data.id).run()
  }else if(method==='DELETE')await stmt('DELETE FROM enquiries WHERE id=?',data.id).run();
  else if(method!=='GET')return reject('Unsupported action',405);
  const {results}=await stmt('SELECT id,status,created,notes,payload FROM enquiries ORDER BY created DESC').all();
  return json(results.map(x=>({...x,payload:JSON.parse(x.payload)})))
 }
 if(path==='/api/carts'&&method==='POST'){
  const id=data.id;
  if(!validId(id)||!Number.isSafeInteger(data.version))return reject('Invalid cart');
  let cart={},status='open';
  if(data.completed||data.discard){status=data.completed?'completed':'removed'}
  else{
   if(!Array.isArray(data.lines)||!data.lines.length||data.lines.length>50)return reject('Invalid cart');
   const lines=data.lines.map(safeLine);if(lines.includes(null))return reject('Invalid cart line');
   const v=data.customer||{},customer={name:text(v.name,120),phone:text(v.phone,30),whatsapp:text(v.whatsapp,30),email:text(v.email,254),separate:!!v.separate};
   if(!phone(customer.phone)&&!phone(customer.whatsapp)&&!email(customer.email))return reject('Missing contact');
   cart={lines,customer,items:lines.length,currency:'AED',lang:data.lang==='ar'?'ar':'en',amount:lines.reduce((sum,l)=>sum+l.unit*l.qty,0)}
  }
  await stmt(`INSERT INTO saved_carts (id,created,updated,version,status,cart) VALUES (?,?,?,?,?,?)
  ON CONFLICT(id) DO UPDATE SET updated=excluded.updated,version=excluded.version,status=excluded.status,cart=excluded.cart
  WHERE saved_carts.status NOT IN ('completed','deleted') AND excluded.version>=saved_carts.version`,id,now,now,data.version,status,JSON.stringify(cart)).run();
  return json({ok:true})
 }
 if(path==='/api/admin/sales/carts'){
  if(method==='DELETE'){await stmt("UPDATE saved_carts SET status='deleted',cart='{}' WHERE id=?",data.id).run();return json({ok:true})}
  const {results}=await stmt("SELECT * FROM saved_carts WHERE status='open' ORDER BY updated DESC").all();
  return json({carts:results.map(({cart,version,...v})=>({...v,...JSON.parse(cart)}))})
 }
 if(path.startsWith('/api/carts/')&&method==='GET'){
  const id=path.split('/').pop();
  if(!validId(id))return reject('Unavailable',404);
  const row=await stmt("SELECT cart FROM saved_carts WHERE id=? AND status='open'",id).first();
  if(!row)return reject('Unavailable',404);
  // Recovery links carry only a random identifier and never return contact details or prices.
  const {lines}=JSON.parse(row.cart);
  return json({lines:lines.map(({collection,id,date,time,guests,qty,tiers,pickup})=>({collection,id,date,time,guests,qty,tiers,pickup}))})
 }
 return reject('Unknown endpoint',404)
}

async function siteData(req,env,path){
 const {DB,BUCKET}=env,now=new Date().toISOString(),method=req.method;
 if(path.startsWith('/api/admin/')&&!await canManage(req,env))return reject('Owner access required',403);
 if(method!=='GET'&&req.headers.has('origin')&&req.headers.get('origin')!==new URL(req.url).origin)return reject('Origin mismatch',403);
 if(path.startsWith('/api/media/')){
  const id=path.split('/').pop();if(!validId(id))return reject('Not found',404);
  const obj=await BUCKET.get(id,{range:req.headers});
  if(!obj)return reject('Not found',404);
  const headers=new Headers({'Content-Type':obj.httpMetadata.contentType,'Cache-Control':'private,max-age=3600','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'"});
  const r=obj.range;
  if(r&&r.offset!=null&&r.length){headers.set('Content-Range','bytes '+r.offset+'-'+(r.offset+r.length-1)+'/'+obj.size);return new Response(obj.body,{headers,status:206})}
  return new Response(obj.body,{headers})
 }
 if(path==='/api/admin/media'){
  if(method==='GET')return json((await DB.prepare('SELECT * FROM uploads ORDER BY created DESC').all()).results);
  if(method==='POST'){
   const f=(await req.formData()).get('file');
   if(!f||!['image/png','image/jpeg','image/webp','application/pdf','video/mp4','video/webm'].includes(f.type)||f.size>(f.type.startsWith('video/')?20:10)*1048576)return reject('Unsupported file or file too large');
   const id=crypto.randomUUID();
   await BUCKET.put(id,f.stream(),{httpMetadata:{contentType:f.type}});
   await DB.prepare('INSERT INTO uploads (id,name,mime,size,created) VALUES(?,?,?,?,?)').bind(id,text(f.name,150),f.type,f.size,now).run();
   return json({id,url:'/api/media/'+id},201)
  }
  if(method==='DELETE'){
   const {id}=await req.json();if(!validId(id))return reject('Invalid file');
   const inUse=await DB.prepare("SELECT id FROM site_content WHERE instr(draft,?) OR instr(live,?)").bind(id,id).first();
   if(inUse)return reject('Remove the file from your content first.',409);
   await BUCKET.delete(id);await DB.prepare('DELETE FROM uploads WHERE id=?').bind(id).run();
   return json({ok:true})
  }
  return reject('Unsupported action',405)
 }
 if(method!=='GET'&&!req.headers.get('content-type')?.startsWith('application/json'))return reject('Expected JSON');
 if(method==='PUT'&&path==='/api/admin/content'){
  const {content,revision}=await req.json();
  if(!content?.pages?.home||!content.settings||!Array.isArray(content.collections?.experiences)||content.collections.experiences.some(x=>!x||typeof x!=="object"||[x.pricing,x.departures].some(a=>a!=null&&(!Array.isArray(a)||a.some(t=>!t||typeof t!=="object"))))||!Number.isSafeInteger(revision))return reject('Invalid content');
  const draft=JSON.stringify(content);
  if(draft.length>400000)return reject('Draft too large');
  const result=revision===0?
    await DB.prepare('INSERT OR IGNORE INTO site_content(id,revision,draft,updated) VALUES(1,1,?,?)').bind(draft,now).run():
    await DB.prepare('UPDATE site_content SET draft=?,updated=?,revision=revision+1 WHERE id=1 AND revision=?').bind(draft,now,revision).run();
  if(!result.meta.changes)return reject('Another edit was saved. Refresh to see it.',409)
 }else if(method==='POST'&&path==='/api/admin/publish'){
  const v=await req.json();
  const candidate=await DB.prepare('SELECT draft FROM site_content WHERE id=1 AND revision=?').bind(v.revision).first();
  if(!candidate)return reject('Refresh and save your changes before publishing.',409);
  const trips=JSON.parse(candidate.draft).collections.experiences;
  for(const trip of trips){
   if(trip.published===false)continue;
   // This review worker has no verified acquiring provider. Fail closed.
   if(trip.booking==='online')return reject('Connect a live payment gateway before publishing online bookings.',409);
   const issue=inspectTrip(trip,trips)[0];
   if(issue)return reject(issue.en,400)
  }
  const result=await DB.prepare('UPDATE site_content SET live=draft, published=? WHERE id=1 AND revision=?').bind(now,v.revision).run();
  if(!result.meta.changes)return reject('Refresh and save your changes before publishing.',409);
  return json({updated:now})
 }else if(method!=='GET')return reject('Unsupported method',405);
 if(path==='/api/content'){
  const row=await DB.prepare('SELECT live FROM site_content WHERE id=1').first();
  return json({content:row?.live?JSON.parse(row.live):null})
 }
 const row=await DB.prepare('SELECT revision,draft,updated,published FROM site_content WHERE id=1').first();
 return json(row?{content:JSON.parse(row.draft),revision:row.revision,updated:row.updated,published:row.published}:{revision:0})
}


export default {async fetch(request,env){
 let path=new URL(request.url).pathname;
 if(path.startsWith('/api/')){
  try{
   if(['/api/admin/content','/api/admin/publish','/api/admin/media','/api/content'].includes(path)||path.startsWith('/api/media/'))return await siteData(request,env,path);
   return await api(request,env.DB,path,env)}catch{return reject('Could not save or load data. Please retry.',503)}
 }
 if(path==='/robots.txt'||path==='/sitemap.xml')return searchResponse(request,env,'');
 if(path==='/cms'||path==='/cms/')path='/cms.html';
 if(['/cms.html','/admin.js','/quality.js'].includes(path)&&!await canManage(request,env))return reject('Owner access required.',403);
 if(path==='/'||/^\/(products|trips|about|contact|destinations|checkout|terms|privacy|blog)(\/|$)/.test(path))path='/index.html';
 if(path.endsWith('/'))path+='index.html';
 if(!Object.hasOwn(files,path))return new Response('Not found',{status:404});
 const type=path.split('.').pop(),mime={css:'text/css',html:'text/html',js:'text/javascript',json:'application/json',png:'image/png',webp:'image/webp'}[type];
 if(!mime)return reject("Unknown type",404);const decoded=atob(files[path]);
 const bytes=Uint8Array.from(decoded,c=>c.charCodeAt(0));
 if(path==='/index.html')return searchResponse(request,env,new TextDecoder().decode(bytes));
 const body=path==='/review.js'?'window.sfServer=true;\n'+new TextDecoder().decode(bytes):bytes;
 return new Response(request.method==='HEAD'?null:body,{headers:{'Content-Type':mime+(mime.startsWith('image/')?'':'; charset=utf-8'),'Cache-Control':mime.startsWith('image/')?'private,max-age=86400':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}})
}}

