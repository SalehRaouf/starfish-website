import { env, currentUser, assetType } from './runtime.mjs';

import initial from './seed.json';
import { z } from 'zod';
// Star Fish content model. Every editable part of the public website lives in this document.
const t=z.string().max(4000),short=z.string().max(200);
const remoteImage=(v:string)=>/^https:\/\/images\.unsplash\.com\/[\w\-./?=&%]+$/.test(v);
const url=z.string().max(600).refine(v=>/^\/api\/media\/[a-f0-9-]+$/.test(v)||/^\/assets\/[\w.-]+$/.test(v)||remoteImage(v),'Choose an uploaded image');
const optionRef=z.string().regex(/^[\w-]*$/).max(40);
const block=(extra:Record<string,z.ZodTypeAny>={})=>z.object({eyebrow:short,title:short,text:t,...extra});
const docSchema=z.object({
 removedSections:z.array(z.enum(['about','experiences','requirements','features','groups','safety','gallery','faq'])).max(20).default([]),
 sections:z.object({
  hero:z.object({eyebrow:short,title:short,accent:short,text:t,primary:short,secondary:short,points:z.array(short).max(4),image:url,alt:short}),
  booking:z.object({activityLabel:short,dateLabel:short,guestsLabel:short,totalLabel:short,button:short,maxGuests:z.number().int().min(1).max(30),modalEyebrow:short,modalTitle:short,modalText:t,priceNote:short,thanksTitle:short,thanksText:t,whatsappButton:short}),
  about:block({tag:short,image:url,alt:short,points:z.array(z.object({title:short,text:t})).max(8)}),
  experiences:block(),
  requirements:block({note:t}),
  groups:block({button:short}),
  safety:block({facts:z.array(z.object({value:short,text:t})).max(6)}),
  gallery:block(),
  faq:block({button:short}),
  contact:block({button:short,about:t})
 }),
 options:z.array(z.object({id:z.string().regex(/^[\w-]+$/).max(40),label:short,price:z.number().nonnegative().max(1000000),unit:z.enum(['person','ski','boat'])})).min(1).max(40),
 experiences:z.array(z.object({title:short,tag:short,text:t,price:short,priceNote:short,cta:short,option:optionRef,image:url,alt:short})).max(24),
 requirements:z.array(z.object({activity:short,detail:short,age:short,swim:short,licence:short,duration:short,price:short,option:optionRef})).max(24),
 features:z.array(z.object({eyebrow:short,title:short,text:t,steps:z.array(z.object({label:short,text:short})).max(6),price:short,priceNote:short,button:short,option:optionRef,image:url,alt:short,imageRight:z.boolean(),dark:z.boolean()})).max(6),
 packages:z.array(z.object({title:short,text:t,price:short,note:short})).max(12),
 gallery:z.array(z.object({image:url,alt:short,caption:short,note:short})).max(30),
 faqs:z.array(z.object({q:short,a:t})).max(40),
 settings:z.object({name:short,tagline:short,currency:z.string().max(6),email:z.string().email().max(254),phone:z.string().max(40),tel:z.string().regex(/^\+?\d{7,15}$/),whatsapp:z.string().regex(/^\d{7,15}$/),address:z.string().max(400),maps:z.string().url().max(600).refine(v=>/^https:\/\/(maps\.app\.goo\.gl|www\.google\.com|maps\.google\.com|goo\.gl)\//.test(v),'Use a Google Maps link'),privacy:z.string().max(20000),terms:z.string().max(20000),seo:z.string().max(320)})
});
const FALLBACK='/assets/placeholder.webp';
function imageRefs(content:any){const out:{url:string,set:(v:string)=>void}[]=[];const walk=(o:any)=>{if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object')for(const [k,v] of Object.entries(o)){if(k==='image'&&typeof v==='string')out.push({url:v,set:x=>{o[k]=x}});else walk(v)}};walk(content);return out}
function normalize(doc:any){return doc}
function json(v:unknown,status=200){return Response.json(v,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
async function body(req:Request){let text=await req.text();if(text.length>900000)throw new Error('Request too large');try {const v=JSON.parse(text);if(!v||typeof v!=='object'||Array.isArray(v))throw Error();return v;}catch{throw new Response('JSON object required',{status:400})}}
async function admin(){const u=currentUser();if(!u)throw new Response('Please sign in',{status:401});return u;}
async function audit(actor:string,action:string,detail=''){await env.DB!.prepare('INSERT INTO cms_audit(id,actor,action,detail,created) VALUES(?,?,?,?,?)').bind(crypto.randomUUID(),actor,action,detail,new Date().toISOString()).run()}

async function state(id='draft'){let row=await env.DB!.prepare('SELECT * FROM cms_state WHERE id=?').bind(id).first<any>();return row?{content:normalize(JSON.parse(row.payload)),revision:row.revision,updated:row.updated}:{content:normalize(structuredClone(initial)),revision:0,updated:null}}
export async function handle(req:Request){try{const path=new URL(req.url).pathname,db=env.DB!;
if(req.method!=='GET'){const origin=req.headers.get('origin');if(!origin||origin!==new URL(req.url).origin)return json({error:'Invalid request origin'},403)}
if(path==='/api/content'&&req.method==='GET')return json((await state('published')).content);
if(path.startsWith('/api/media/')&&req.method==='GET'){const id=path.split('/').pop()!;if(!/^[a-f0-9-]+$/.test(id))return json({error:'Not found'},404);const row=await db.prepare('SELECT * FROM cms_media WHERE id=?').bind(id).first<any>();if(!row)return json({error:'Not found'},404);const file=await env.BUCKET!.get(id);if(!file)return json({error:'Not found'},404);return new Response(file.body,{headers:{'Content-Type':row.mime,'X-Content-Type-Options':'nosniff','Content-Disposition':`${row.mime==='application/pdf'?'attachment':'inline'}; filename="${row.name.replace(/[^a-zA-Z0-9._-]/g,'_')}"`,'Cache-Control':'public,max-age=86400'}})}
if(!path.startsWith('/api/admin/'))return json({error:'Not found'},404);
const user=await admin();const full=['owner','admin'].includes(user.role);
if(path==='/api/admin/users'){
 if(!full)return json({error:'Administrator permission required'},403);
 if(req.method==='GET')return json({owner:(await db.prepare('SELECT email FROM cms_admins').all()).results,members:(await db.prepare('SELECT email,role,active,created,user_id IS NOT NULL AS joined FROM cms_members ORDER BY created DESC').all()).results});
 if(req.method==='POST'||req.method==='PUT'){
  const v=z.object({email:z.string().email().max(254).transform(v=>v.toLowerCase()),role:z.enum(['admin','editor','viewer']),active:z.boolean().default(true)}).parse(await body(req));
  if(v.email===user.email.toLowerCase()||await db.prepare('SELECT id FROM cms_admins WHERE email=?').bind(v.email).first())return json({error:'You cannot change your own access or the site owner.'},400);
  if(req.method==='POST'){
   const exists=await db.prepare('SELECT email FROM cms_members WHERE email=?').bind(v.email).first();if(exists)return json({error:'This user already exists. Edit their access below.'},409);
   await db.prepare('INSERT INTO cms_members(email,role,active,created) VALUES(?,?,?,?)').bind(v.email,v.role,v.active?1:0,new Date().toISOString()).run();
  }else{const r=await db.prepare('UPDATE cms_members SET role=?,active=? WHERE email=?').bind(v.role,v.active?1:0,v.email).run();if(!r.meta.changes)return json({error:'User not found'},404)}
  await audit(user.email,'User access updated',v.email+' · '+v.role+' · '+(v.active?'enabled':'disabled'));return json({ok:true});
 }
}
if(path==='/api/admin/summary'&&req.method==='GET'){
 if(!full)return json({newEnquiries:null,unreadEnquiries:null});
 const last=await db.prepare("SELECT max(created) AS seen FROM cms_audit WHERE actor=? AND action='Enquiries viewed'").bind(user.email).first<any>();
 const unread=await db.prepare("SELECT count(*) AS total FROM cms_enquiries WHERE created>?").bind(last?.seen||'').first<any>();
 const total=await db.prepare("SELECT count(*) AS total FROM cms_enquiries WHERE status='New'").first<any>();
 const pendingRecoveries=user.role==='owner'?(await db.prepare("SELECT count(*) AS total FROM cms_recovery_requests WHERE status='pending'").first<any>())?.total||0:0;
 return json({newEnquiries:total?.total||0,unreadEnquiries:unread?.total||0,pendingRecoveries});
}
if(path==='/api/admin/notifications/ack'&&req.method==='POST'){
 if(!full)return json({error:'Administrator permission required'},403);
 await audit(user.email,'Enquiries viewed');
 return json({ok:true,unreadEnquiries:0});
}
if(path==='/api/admin/activity'&&req.method==='GET')return json((await db.prepare('SELECT actor,action,detail,created FROM cms_audit ORDER BY created DESC LIMIT 200').all()).results);
if(path==='/api/admin/enquiries'&&!full)return json({error:'Only administrators can access customer enquiries'},403);
if(req.method!=='GET'&&!full){
 const allowed=user.role==='editor'&&((path==='/api/admin/content'&&req.method==='PUT')||(path==='/api/admin/media'&&req.method==='POST'));
 if(!allowed)return json({error:'Your role cannot perform this action'},403);
}

if(req.method==='DELETE'&&full){
 const input=await body(req);
 if(path==='/api/admin/users'){
  const email=z.string().email().parse(input.email).toLowerCase();
  if(email===user.email.toLowerCase()||await db.prepare('SELECT id FROM cms_admins WHERE email=?').bind(email).first())return json({error:'Your own account and the owner are protected.'},400);
  const result=await db.prepare('DELETE FROM cms_members WHERE email=? AND (user_id IS NULL OR user_id<>?)').bind(email,user.userId).run();
  if(!result.meta.changes)return json({error:'Member not found or protected'},404);
  await audit(user.email,'CMS user deleted',email);return json({ok:true});
 }
 if(path==='/api/admin/enquiries'){
  const id=z.string().uuid().parse(input.id);
  const result=await db.prepare('DELETE FROM cms_enquiries WHERE id=?').bind(id).run();
  if(!result.meta.changes)return json({error:'Enquiry not found'},404);
  await audit(user.email,'Enquiry deleted',id);return json({ok:true});
 }
 if(path==='/api/admin/media'){
  const id=z.string().uuid().parse(input.id),url='/api/media/'+id;
  const refs=await db.prepare('SELECT id FROM cms_state WHERE instr(payload,?)>0').bind(url).all<{id:string}>();
  if(refs.results.length){
   const where=refs.results.map(r=>r.id==='draft'?'saved draft':'live website').join(' and ');
   return json({error:'This file is still used by the '+where+'. Remove or replace its placements, save the draft and publish before deleting.'},409);
  }
  if(!await db.prepare('SELECT id FROM cms_media WHERE id=?').bind(id).first())return json({error:'File not found'},404);
  await env.BUCKET!.delete(id);
  await db.prepare('DELETE FROM cms_media WHERE id=?').bind(id).run();
  await audit(user.email,'Unused file deleted',id);return json({ok:true});
 }
}
if(path==='/api/admin/content'){
if(req.method==='GET')return json({...await state(),user:{email:user.email,role:user.role},published:(await state('published')).updated});
if(req.method==='PUT'){const data=await body(req),content=docSchema.parse(data.content);z.number().int().nonnegative().parse(data.revision);await validateReferences(content);if(user.role==='editor'&&JSON.stringify(content.settings)!==JSON.stringify((await state()).content.settings))return json({error:'Editors cannot change website settings'},403);const now=new Date().toISOString();await db.prepare('INSERT OR IGNORE INTO cms_state(id,payload,revision,updated) VALUES(\'draft\',?,0,?)').bind(JSON.stringify(initial),now).run();const result=await db.prepare('UPDATE cms_state SET payload=?,revision=revision+1,updated=? WHERE id=\'draft\' AND revision=?').bind(JSON.stringify(content),now,data.revision).run();if(!result.meta.changes)return json({error:'Another session changed this draft. Reload before saving.'},409);await audit(user.email,'Draft saved','Revision '+(Number(data.revision)+1));return json(await state())}}
if(path==='/api/admin/publish'&&req.method==='POST'){const data=await body(req),draft=await state();if(data.revision!==draft.revision)return json({error:'Draft changed. Reload before publishing.'},409);docSchema.parse(draft.content);await validateReferences(draft.content);let now=new Date().toISOString(),payload=JSON.stringify(draft.content);await db.batch([db.prepare('INSERT OR IGNORE INTO cms_state(id,payload,revision,updated) VALUES(\'draft\',?,?,?)').bind(payload,draft.revision,now),db.prepare('INSERT INTO cms_state(id,payload,revision,updated) VALUES(\'published\',?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload,revision=excluded.revision,updated=excluded.updated').bind(payload,draft.revision,now),db.prepare('INSERT INTO cms_history(id,payload,created,actor) VALUES(?,?,?,?)').bind(crypto.randomUUID(),payload,now,user.email)]);await audit(user.email,'Website published','Revision '+draft.revision);return json({ok:true,updated:now})}
if(path==='/api/admin/history'&&req.method==='GET')return json((await db.prepare('SELECT id,created,actor FROM cms_history ORDER BY created DESC LIMIT 30').all()).results);
if(path==='/api/admin/restore'&&req.method==='POST'){let v=await body(req),row=await db.prepare('SELECT payload FROM cms_history WHERE id=?').bind(v.id).first<any>();if(!row)return json({error:'Version not found'},404);const restored=normalize(docSchema.parse(JSON.parse(row.payload)));
const available=new Set((await db.prepare('SELECT id FROM cms_media').all<{id:string}>()).results.map(x=>'/api/media/'+x.id));
for(const ref of imageRefs(restored))if(ref.url.startsWith('/api/media/')&&!available.has(ref.url))ref.set(FALLBACK);
await validateReferences(restored);const r=await db.prepare('UPDATE cms_state SET payload=?,revision=revision+1,updated=? WHERE id=\'draft\' AND revision=?').bind(JSON.stringify(restored),new Date().toISOString(),v.revision).run();if(!r.meta.changes)return json({error:'Draft changed. Reload first.'},409);await audit(user.email,'Published version restored to draft');return json(await state())}
if(path==='/api/admin/enquiries'){if(req.method==='GET')return json((await db.prepare('SELECT * FROM cms_enquiries ORDER BY created DESC LIMIT 1000').all<any>()).results.map(r=>({...r,payload:JSON.parse(r.payload)})));if(req.method==='PUT'){let v=z.object({id:z.string().uuid(),status:z.enum(['New','Contacted','Confirmed','Completed','Cancelled']),notes:z.string().max(10000)}).parse(await body(req));const r=await db.prepare('UPDATE cms_enquiries SET status=?,notes=? WHERE id=?').bind(v.status,v.notes,v.id).run();await audit(user.email,'Enquiry updated',v.id+' · '+v.status);return json({ok:!!r.meta.changes})}}
if(path==='/api/admin/media'){if(req.method==='GET')return json((await db.prepare('SELECT * FROM cms_media ORDER BY created DESC').all()).results);if(req.method==='POST'){if(Number(req.headers.get('content-length'))>12000000)return json({error:'File exceeds 10 MB'},413);const form=await req.formData(),file=form.get('file');if(!(file instanceof File)||file.size>10*1024*1024)return json({error:'Choose a file up to 10 MB'},400);const types=['image/jpeg','image/png','image/webp','application/pdf'];if(!types.includes(file.type))return json({error:'Use JPG, PNG, WebP or PDF'},400);const bytes=new Uint8Array(await file.arrayBuffer());let valid=file.type==='application/pdf'?new TextDecoder().decode(bytes.slice(0,5))==='%PDF-':file.type==='image/jpeg'?bytes.length>4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217:file.type==='image/png'?bytes.length>=45&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v)&&new TextDecoder().decode(bytes.slice(12,16))==='IHDR'&&new TextDecoder().decode(bytes.slice(-8,-4))==='IEND':bytes.length>=20&&new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP';if(!valid)return json({error:'File contents do not match its type'},400);let id=crypto.randomUUID();await env.BUCKET!.put(id,bytes,{httpMetadata:{contentType:file.type}});await db.prepare('INSERT INTO cms_media(id,name,mime,size,created) VALUES(?,?,?,?,?)').bind(id,file.name.slice(0,160),file.type,file.size,new Date().toISOString()).run();await audit(user.email,'File uploaded',file.name.slice(0,160));return json({id,url:'/api/media/'+id},201)}}
return json({error:'Not found'},404);
}catch(e){if(e instanceof Response)return json({error:await e.text()},e.status);if(e instanceof z.ZodError)return json({error:'Please check the fields: '+e.issues.map(x=>x.path.join('.')+' '+x.message).slice(0,4).join('; ')},400);console.error('CMS request failed',e instanceof Error?e.message:'Unknown error');return json({error:'Unable to complete the request. Please try again.'},500)}}

async function validateReferences(content){
 const ids=content.options.map(o=>o.id);if(new Set(ids).size!==ids.length)throw new Response('Booking option IDs must be unique',{status:400});
 for(const list of [content.experiences,content.requirements,content.features])for(const item of list)if(item.option&&!ids.includes(item.option))throw new Response('"'+(item.title||item.activity)+'" links to a booking option that no longer exists',{status:400});
 for(const {url} of imageRefs(content)){
  if(remoteImage(url))continue;
  const row=url.startsWith('/api/media/')?await env.DB.prepare('SELECT mime FROM cms_media WHERE id=?').bind(url.split('/').pop()).first():{mime:assetType(url)};
  if(!row?.mime)throw new Response('A referenced image is missing',{status:400});
  if(!row.mime.startsWith('image/'))throw new Response('Choose an image for this placement',{status:400});
 }
}
