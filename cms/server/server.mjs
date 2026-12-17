import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {db,here,context,findUser,limited} from './runtime.mjs';
import {session,passwordHash,verify,token,digest,invitation,invalidate} from './auth.mjs';
import {handle} from './cms.mjs';
import {sendReset,resetNotice} from './password-reset.mjs';
const local=process.env.LOCAL_DEVELOPMENT==='1';
const origin=process.env.PUBLIC_ORIGIN||(local?'http://localhost:8080':'');
if(!origin||new URL(origin).origin!==origin||(!local&&!origin.startsWith('https://')))throw Error('Set PUBLIC_ORIGIN to the exact HTTPS origin. Local HTTP needs LOCAL_DEVELOPMENT=1.');
if(local&&!['localhost','127.0.0.1'].includes(new URL(origin).hostname))throw Error('Local mode only supports loopback origins');
const root=path.resolve(here,'../site');
const csp="default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://images.unsplash.com; font-src 'self'; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
let chain=Promise.resolve(),hashBusy=false;
const serialized=fn=>{const next=chain.then(fn,fn);chain=next.catch(()=>{});return next};
async function audit(user,action,detail=''){(await db.prepare('INSERT INTO cms_audit VALUES(?,?,?,?,?)').run(randomUUID(),user,action,detail,new Date().toISOString()))}
const cookie=(value,seconds)=>`sb_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${local?'':'; Secure'}`;
async function body(req,limit){if(req.headers['content-encoding']&&req.headers['content-encoding']!=='identity')throw {status:415,message:'Unsupported encoding'};if(Number(req.headers['content-length'])>limit)throw {status:413,message:'Request too large'};let count=0,parts=[];for await(const p of req){count+=p.length;if(count>limit)throw {status:413,message:'Request too large'};parts.push(p)}return Buffer.concat(parts)}
function jsonBody(bytes,req){if(!String(req.headers['content-type']).startsWith('application/json'))throw {status:415,message:'JSON required'};try{const value=JSON.parse(bytes.toString());if(!value||typeof value!=='object'||Array.isArray(value))throw Error();return value}catch{throw {status:400,message:'Invalid JSON'}}}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf','.pdf':'application/pdf','.txt':'text/plain; charset=utf-8','.json':'application/json'};
const server=http.createServer({maxHeaderSize:8192},async(req,res)=>{
 for(const [k,v] of Object.entries({'Content-Security-Policy':csp,'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Cache-Control':'no-store'}))res.setHeader(k,v);
 const reply=(status,value)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.end(JSON.stringify(value));};
 try{
  let pathname;try{pathname=decodeURIComponent(String(req.url||'/').split('?')[0]);}catch{return reply(400,{error:'Invalid URL'});}const s=await session(req),user=s?.user;
  if(!['GET','HEAD','POST','PUT','DELETE'].includes(req.method))return reply(405,{error:'Method not allowed'});
  if(!['GET','HEAD'].includes(req.method)&&req.headers.origin!==origin)return reply(403,{error:'Invalid request origin'});
  if(!local)res.setHeader('Strict-Transport-Security','max-age=31536000');
  const ip=req.socket.remoteAddress||'unknown'; // No untrusted forwarded IP headers.
  // Public configuration: the browser only receives the non-secret Turnstile site key.
  if(pathname==='/contact-config.js'&&req.method==='GET'){
   // Bookings are always saved to the CMS. Turnstile spam protection is added when both keys are configured.
   const ready=Boolean(process.env.TURNSTILE_SECRET?.trim()&&process.env.TURNSTILE_SITE_KEY?.trim());
   const cfg={mode:'server',endpoint:'/api/enquiries',turnstileSiteKey:ready?process.env.TURNSTILE_SITE_KEY:''};
   res.statusCode=200;res.setHeader('Content-Type','text/javascript; charset=utf-8');res.setHeader('Cache-Control','no-store');
   return res.end('window.STARFISH_CONTACT=Object.freeze('+JSON.stringify(cfg).replace(/</g,'\\u003c')+');');
  }
  if(pathname==='/api/auth/session'&&req.method==='GET')return user?reply(200,{user,csrf:s.csrf}):reply(401,{error:'Please sign in'});
  if(pathname==='/api/auth/forgot-password'&&req.method==='POST'){
   if(await limited('recovery-ip:'+ip,10,900)||await limited('recovery-global',50,900))return reply(429,{error:'Too many requests. Please try again later.'});
   const input=jsonBody(await body(req,2048),req),email=String(input.email||'').trim().toLowerCase();
   if(email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email))return reply(400,{error:'Enter a valid email address.'});
   const blocked=await limited('recovery-email:'+digest(email),3,1800);
   const account=blocked?null:await findUser(email);
   // Avoid disclosing which emails have an account.
   if(account?.role==='owner'){
    if(process.env.RESEND_API_KEY?.trim()&&process.env.MAIL_FROM?.trim())
     setImmediate(()=>{sendReset(email,{origin,apiKey:process.env.RESEND_API_KEY,from:process.env.MAIL_FROM}).catch(()=>console.warn('Owner password recovery email failed.'))});
   }else if(account){
    const pending=await db.prepare("SELECT id FROM cms_recovery_requests WHERE email=? AND status IN ('pending','processing') LIMIT 1").get(email);
    if(!pending){
     await db.prepare("INSERT INTO cms_recovery_requests(id,email,status,created) VALUES(?,?,'pending',?)").run(randomUUID(),email,new Date().toISOString());
     await audit(email,'Password recovery requested');
    }
   }
   return reply(200,{ok:true,message:'If this is an active account, the recovery request will be processed. The account owner may need to approve it.'});
  }
  const login=pathname==='/api/auth/login',setup=pathname==='/api/auth/set-password';
  if((login||setup)&&req.method==='POST'){
   if(await limited('auth-ip:'+ip,30,900)||await limited('auth-global',120,900))return reply(429,{error:'Too many attempts. Try again later.'});
   const input=jsonBody(await body(req,4096),req);const email=String(input.email||'').toLowerCase().trim();
   if(hashBusy)return reply(429,{error:'Please try again shortly.'});hashBusy=true;
   try{
    if(setup){const key=digest(String(input.token||'')),invite=(await db.prepare('SELECT * FROM invitations WHERE token=? AND expires>?').get(key,Date.now()));if(!invite||!await findUser(invite.email))return reply(400,{error:'This setup link is invalid or expired.'});let hash;try{hash=await passwordHash(input.password);}catch{return reply(400,{error:'Use 8–128 characters, including a letter, a number and a symbol.'});}await db.transaction(async()=>{const consumed=(await db.prepare('DELETE FROM invitations WHERE token=? AND expires>?').run(key,Date.now()));if(!consumed.changes||!await findUser(invite.email))throw {status:400,message:'This setup link is invalid or expired.'};(await db.prepare('INSERT INTO credentials VALUES(?,?) ON CONFLICT(email) DO UPDATE SET hash=excluded.hash').run(invite.email,hash));await invalidate(invite.email);await audit(invite.email,'Password set');});return reply(200,{ok:true});}
    if(await limited('auth-account:'+digest(email),10,900))return reply(429,{error:'Too many attempts. Try again later.'});
    const account=await findUser(email),saved=(await db.prepare('SELECT hash FROM credentials WHERE email=?').get(email));
    const ok=await verify(input.password,saved?.hash||('00000000000000000000000000000000:'+ '0'.repeat(128)));
    if(!account||!ok||!await findUser(email)||(await db.prepare('SELECT hash FROM credentials WHERE email=?').get(email))?.hash!==saved?.hash)return reply(401,{error:'Email or password is incorrect.'});
    (await db.prepare('UPDATE cms_members SET user_id=? WHERE email=? AND user_id IS NULL').run(email,email));(await db.prepare('DELETE FROM sessions WHERE expires<?').run(Date.now()));const value=token(),csrf=token();(await db.prepare('INSERT INTO sessions VALUES(?,?,?,?)').run(digest(value),email,csrf,Date.now()+8*3600000));res.setHeader('Set-Cookie',cookie(value,8*3600));await audit(email,'Signed in');return reply(200,{ok:true});
   }finally{hashBusy=false}
  }
  if(pathname==='/api/auth/logout'&&req.method==='POST'){if(!s||req.headers['x-csrf-token']!==s.csrf)return reply(403,{error:'Invalid session'});(await db.prepare('DELETE FROM sessions WHERE token=?').run(s.token));res.setHeader('Set-Cookie',cookie('',0));return reply(200,{ok:true});}
  if(pathname.startsWith('/api/admin/')){
   if(!user)return reply(401,{error:'Please sign in'});
   if(req.method!=='GET'&&req.headers['x-csrf-token']!==s.csrf)return reply(403,{error:'Invalid session token. Refresh and try again.'});
   if(await limited('admin:'+s.email,500,60))return reply(429,{error:'Too many requests'});
   const bytes=req.method==='GET'?undefined:await body(req,pathname.endsWith('/media')?11*1024*1024:900000);
   if(pathname==='/api/admin/payment-link'&&req.method==='PUT'){
    if(!['owner','admin'].includes(user.role))return reply(403,{error:'Administrator access required'});
    const {id,link}=jsonBody(bytes,req);
    if(typeof id!=='string'||typeof link!=='string'||link.length>2048)return reply(400,{error:'Invalid payment link'});
    let checkout='';
    if(link.trim()){
     const host=process.env.PAYMENT_LINK_HOST?.trim().toLowerCase();
     if(!host)return reply(409,{error:'Configure PAYMENT_LINK_HOST on the server first'});
     let url;
     try{url=new URL(link.trim())}catch{return reply(400,{error:'Enter a valid checkout URL'})}
     if(url.protocol!=='https:'||url.host!==host||url.username||url.password)return reply(400,{error:'Use the configured payment gateway’s HTTPS checkout link'});
     checkout=url.href;
    }
    const row=await db.prepare('SELECT payload FROM cms_enquiries WHERE id=?').get(id);
    if(!row)return reply(404,{error:'Request no longer exists'});
    const payload={...JSON.parse(row.payload),paymentLink:checkout};
    const saved=await db.prepare('UPDATE cms_enquiries SET payload=? WHERE id=? AND payload=?').run(JSON.stringify(payload),id,row.payload);
    if(!saved.changes)return reply(409,{error:'Request changed. Reopen Payments and try again'});
    return reply(200,{ok:true});
   }
   if(pathname==='/api/admin/recovery'&&req.method==='GET'){
    if(user.role!=='owner')return reply(403,{error:'Only the protected owner can review recovery requests'});
    const requests=await db.prepare("SELECT id,email,status,created,reviewed,reviewer FROM cms_recovery_requests WHERE status IN ('pending','processing') ORDER BY created DESC LIMIT 100").all();
    return reply(200,requests);
   }
   if(pathname==='/api/admin/recovery/decide'&&req.method==='POST'){
    if(user.role!=='owner')return reply(403,{error:'Only the protected owner can approve requests'});
    const v=jsonBody(bytes,req);
    if(!/^[a-f0-9-]{36}$/.test(v.id||'')||!['approve','reject'].includes(v.decision))return reply(400,{error:'Invalid recovery decision'});
    const request=await db.prepare("SELECT email,status FROM cms_recovery_requests WHERE id=?").get(v.id);
    if(!request||request.status!=='pending')return reply(409,{error:'Request was already handled or is unavailable'});
    const updated=await db.prepare("UPDATE cms_recovery_requests SET status=?,reviewed=?,reviewer=? WHERE id=? AND status='pending'").run(v.decision==='approve'?'processing':'rejected',new Date().toISOString(),user.email,v.id);
    if(!updated.changes)return reply(409,{error:'Request already handled'});
    if(v.decision==='reject'){await audit(user.email,'Password recovery rejected',request.email);return reply(200,{ok:true,message:'Recovery request rejected'});}
    const accepted=await sendReset(request.email,{origin,apiKey:process.env.RESEND_API_KEY,from:process.env.MAIL_FROM});
    if(!accepted){
     await db.prepare("UPDATE cms_recovery_requests SET status='pending',reviewed=NULL,reviewer=NULL WHERE id=? AND status='processing'").run(v.id);
     return reply(503,{error:'Email sending is unavailable. The request remains pending; configure Resend and try again.'});
    }
    await db.prepare("UPDATE cms_recovery_requests SET status='approved' WHERE id=? AND status='processing'").run(v.id);
    await audit(user.email,'Password recovery approved',request.email);
    return reply(200,{ok:true,message:'Approved. A private one-time reset link was sent to the registered user email.'});
   }
   if(pathname==='/api/admin/password-reset'&&req.method==='POST'){
    if(user.role!=='owner')return reply(403,{error:'Protected owner permission required'});
    const v=jsonBody(bytes,req),target=String(v.email||'').trim().toLowerCase();
    if(!await findUser(target))return reply(400,{error:'Choose an enabled registered account.'});
    if(await limited('recovery-email:'+digest(target),3,1800))return reply(429,{error:'Please wait before sending another reset email.'});
    const accepted=await sendReset(target,{origin,apiKey:process.env.RESEND_API_KEY,from:process.env.MAIL_FROM});
    if(!accepted)return reply(503,{error:'Email delivery is unavailable. Check the mail-provider configuration or use a private setup link.'});
    await audit(user.email,'Password reset email requested',target);return reply(200,{ok:true,message:'Reset email accepted by the mail provider. The link expires in 30 minutes.'});
   }
   if(pathname==='/api/admin/set-user-password'&&req.method==='POST'){
    if(user.role!=='owner')return reply(403,{error:'Protected owner permission required'});
    const v=jsonBody(bytes,req),target=String(v.email||'').trim().toLowerCase(),password=v.password;
    if(!/^\S+@[^\s@]+\.[^\s@]+$/.test(target)||typeof password!=='string')return reply(400,{error:'Valid email and password required'});
    if(await db.prepare('SELECT id FROM cms_admins WHERE email=?').get(target))return reply(403,{error:'Protected owner credentials cannot be changed here'});
    if(!await findUser(target))return reply(404,{error:'Create and enable the team member first'});
    let hash;try{hash=await passwordHash(password)}catch{return reply(400,{error:'Use 8–128 characters, including a letter, a number and a symbol.'})}
    await db.transaction(async()=>{
     await db.prepare('INSERT INTO credentials(email,hash) VALUES(?,?) ON CONFLICT(email) DO UPDATE SET hash=excluded.hash').run(target,hash);
     await invalidate(target);
     await audit(user.email,'Temporary team password set',target);
    });
    return reply(200,{ok:true,message:'Temporary password saved. Share credentials privately and ask the team member to change their password.'});
   }
   if(pathname==='/api/admin/invite'&&req.method==='POST'){
    if(!['owner','admin'].includes(user.role))return reply(403,{error:'Administrator permission required'});const v=jsonBody(bytes,req),target=String(v.email||'').toLowerCase();
    if(target===user.email||(await db.prepare('SELECT id FROM cms_admins WHERE email=?').get(target))||!await findUser(target))return reply(400,{error:'Choose an enabled team member. Use Forgot password for your own account or owner recovery.'});
    const value=await invitation(target);await audit(user.email,'Password setup link generated',target);return reply(200,{token:value});
   }
   const response=await serialized(async()=>{const fresh=await session(req);if(!fresh)return Response.json({error:'Please sign in'},{status:401});return context.run({user:fresh.user},()=>handle(new Request(origin+pathname,{method:req.method,headers:req.headers,body:bytes})));});
   if(response.ok&&pathname==='/api/admin/users'&&req.method!=='GET'){const v=JSON.parse(bytes);await invalidate(String(v.email).toLowerCase());if(req.method==='DELETE')(await db.prepare('DELETE FROM credentials WHERE email=?').run(String(v.email).toLowerCase()))}
   return sendResponse(response,res);
  }
  if(pathname==='/api/enquiries'&&req.method==='POST'){
   if(await limited('enquiry:'+ip,10,900)||await limited('enquiry-global',100,900))return reply(429,{error:'Too many attempts. Please try again later or contact us on WhatsApp.'});
   const v=jsonBody(await body(req,16384),req),fields={option:[1,40],date:[10,10],name:[2,100],phone:[5,50],email:[0,254],notes:[0,2000]},labels={option:'the experience',date:'the date',name:'your name',phone:'your phone number',email:'your email',notes:'your notes'};let payload={};
   // Strip control characters (except line breaks in notes) so stored bookings stay clean text.
   for(const [k,[min,max]]of Object.entries(fields)){const raw=v[k]??'';if(typeof raw!=='string')return reply(400,{error:'Please check '+labels[k]});const value=raw.replace(k==='notes'?/[\u0000-\u0009\u000B-\u001F\u007F]/g:/[\u0000-\u001F\u007F]/g,'').trim();if(value.length<min||value.length>max)return reply(400,{error:'Please check '+labels[k]});payload[k]=value}
   const digits=payload.phone.replace(/\D/g,'');if(!/^[+\d\s().-]+$/.test(payload.phone)||digits.length<7||digits.length>15)return reply(400,{error:'Please enter a valid phone number'});
   const day=Date.parse(payload.date+'T00:00:00Z'),today=Date.parse(new Date().toISOString().slice(0,10)+'T00:00:00Z');if(!(day>=today-86400000&&day<=today+730*86400000))return reply(400,{error:'Please choose a date from today up to two years ahead'});
   if(((await db.prepare("SELECT COUNT(*) AS n FROM cms_enquiries WHERE status='New'").get())?.n||0)>=500)return reply(503,{error:'Online booking is busy right now. Please message us on WhatsApp.'});
   const guests=Number(v.guests);
   if(v.website||!/^\d{4}-\d{2}-\d{2}$/.test(payload.date)||Number.isNaN(Date.parse(payload.date))||(payload.email&&!/^\S+@[^\s@]+\.[^\s@]+$/.test(payload.email))||!/^[-a-f0-9]{36}$/.test(v.requestId||''))return reply(400,{error:'Please check the booking details'});
   const doc=JSON.parse((await db.prepare("SELECT payload FROM cms_state WHERE id='published'").get()).payload);
   const option=doc.options.find(x=>x.id===payload.option);if(!option)return reply(400,{error:'Choose an experience'});
   const max=doc.sections?.booking?.maxGuests||6;if(!Number.isInteger(guests)||guests<1||guests>max)return reply(400,{error:'Please check the number of guests'});
   if(process.env.TURNSTILE_SECRET?.trim()&&process.env.TURNSTILE_SITE_KEY?.trim()){
    if(typeof v.token!=='string'||!v.token||v.token.length>2048)return reply(400,{error:'Please complete verification'});
    const check=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:process.env.TURNSTILE_SECRET,response:v.token}),signal:AbortSignal.timeout(10000),redirect:'error'});const proof=await check.json();if(!check.ok||!proof.success||proof.hostname!==new URL(origin).hostname||proof.action!=='quote')return reply(400,{error:'Please complete verification again'});
   }
   // The estimate is recalculated on the server from published prices, never trusted from the browser.
   const units=option.unit==='boat'?1:option.unit==='ski'?Math.ceil(guests/2):guests,total=option.unit==='boat'?option.price:option.price*units;
   Object.assign(payload,{experience:option.label,guests:String(guests),estimate:(doc.settings?.currency||'$')+total.toLocaleString('en-US')});
   if(!(await db.prepare('SELECT 1 FROM cms_enquiries WHERE id=?').get(v.requestId))&&await limited('enquiry-phone:'+digits,3,86400))return reply(429,{error:'We already have your recent requests. Our team will contact you soon, or message us on WhatsApp.'});
   const id=v.requestId;(await db.prepare("INSERT OR IGNORE INTO cms_enquiries(id,payload,status,notes,created) VALUES(?,?,'New','',?)").run(id,JSON.stringify(payload),new Date().toISOString()));return reply(201,{ok:true,id});
  }
  if(pathname==='/api/content'&&req.method==='GET')return sendResponse(await handle(new Request(origin+pathname)),res);
  if(pathname.startsWith('/api/media/')&&req.method==='GET'){
   if(!user){const published=(await db.prepare("SELECT payload FROM cms_state WHERE id='published'").get()).payload;if(!published.includes('"'+pathname+'"'))return reply(404,{error:'Not found'})}
   return sendResponse(await handle(new Request(origin+pathname)),res);
  }
  if(!['GET','HEAD'].includes(req.method))return reply(405,{error:'Method not allowed'});
  if(pathname.startsWith('/api/'))return reply(404,{error:'Not found'});
  const fileRoute={'/':'index.html','/admin':'admin.html','/login':'login.html','/set-password':'login.html','/forgot-password':'login.html'}[pathname]||pathname.slice(1);
  if(fileRoute==='admin.html'&&!user){res.writeHead(302,{Location:'/login'});return res.end()}
  if(fileRoute.split('/').some(x=>!x||x.startsWith('.'))||fileRoute.includes('\\')||fileRoute.includes('\0')||fileRoute==='_headers')return reply(404,{error:'Not found'});
  const file=path.resolve(root,fileRoute),type=types[path.extname(file)];if(!file.startsWith(root+path.sep)||!type)return reply(404,{error:'Not found'});
  let stat;try{stat=await fs.promises.stat(file)}catch{return reply(404,{error:'Not found'})}if(!stat.isFile())return reply(404,{error:'Not found'});
  res.setHeader('Content-Type',type);
  // Public static assets may be revalidated; HTML and all authenticated API data stay private.
  const cacheable=path.extname(file)!=='.html';
  let served=file,encoding='identity';
  if(cacheable){if(!['admin.js','app.js'].includes(path.basename(file))){const accept=String(req.headers['accept-encoding']||'');for(const [name,ext]of [['br','.br'],['gzip','.gz']]){
   if(!accept.split(',').some(part=>{const [token,...params]=part.trim().split(';');return token===name&&!params.some(p=>/^q=0(?:\.0*)?$/.test(p.trim()))}))continue;
   try{const compressed=await fs.promises.stat(file+ext);if(compressed.mtimeMs>=stat.mtimeMs){served=file+ext;encoding=name;break}}catch{}
  }
  }
  res.setHeader('Vary','Accept-Encoding');
  const etag='W/"'+stat.size.toString(16)+'-'+Math.trunc(stat.mtimeMs).toString(16)+'-'+encoding+'"';
  res.setHeader('ETag',etag);res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
  if(String(req.headers['if-none-match']||'').split(',').map(x=>x.trim()).includes(etag)){res.statusCode=304;return res.end()}
  }
  if(encoding!=='identity')res.setHeader('Content-Encoding',encoding);
  if(req.method==='HEAD')return res.end();
  await pipeline(fs.createReadStream(served),res);
 }catch(e){if(!res.headersSent)reply(e.status||500,{error:e.status?e.message:'Unable to complete the request. Please try again.'});else res.end()}
});
function sendResponse(response,res){res.statusCode=response.status;for(const [key,value]of response.headers)res.setHeader(key,value);res.setHeader('Cache-Control','no-store');return response.arrayBuffer().then(b=>res.end(Buffer.from(b)))}
server.requestTimeout=30000;server.headersTimeout=10000;server.keepAliveTimeout=5000;server.maxRequestsPerSocket=100;
server.listen(Number(process.env.PORT||8080),process.env.HOST||'127.0.0.1',()=>console.log('Star Fish CMS server ready'));
