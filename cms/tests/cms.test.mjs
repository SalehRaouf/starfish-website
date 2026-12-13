import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn} from 'node:child_process';import {once} from 'node:events';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'starfish-test-'));process.env.DATA_DIR=dir;
const {db}=await import('../server/runtime.mjs');const {passwordHash,invitation}=await import('../server/auth.mjs');
const password='Test-only-long-password-123!';const hash=await passwordHash(password);(await db.prepare('INSERT INTO cms_admins VALUES(?,?)').run('owner@example.test','owner@example.test'));(await db.prepare('INSERT INTO credentials VALUES(?,?)').run('owner@example.test',hash));for(const role of ['editor','viewer']){const email=role+'@example.test';(await db.prepare('INSERT INTO cms_members VALUES(?,?,?,1,?)').run(email,email,role,new Date().toISOString()));(await db.prepare('INSERT INTO credentials VALUES(?,?)').run(email,hash))}
let child,base,origin;const port=18080+Math.floor(Math.random()*10000);origin=base='http://localhost:'+port;
async function start(){child=spawn(process.execPath,['server/server.mjs'],{cwd:root,env:{...process.env,LOCAL_DEVELOPMENT:'1',PUBLIC_ORIGIN:origin,PORT:String(port)},stdio:['ignore','pipe','pipe']});await Promise.race([new Promise((resolve,reject)=>{child.stdout.on('data',d=>{if(d.toString().includes('ready'))resolve()});child.once('exit',()=>reject(Error('Server failed to start')))}),new Promise((_,reject)=>setTimeout(()=>reject(Error('Startup timeout')),10000).unref())]);}
async function request(route,{method='GET',data,cookie,csrf,raw,originValue=origin,headers={}}={}){let h={...headers};if(method!=='GET')h.Origin=originValue;if(cookie)h.Cookie=cookie;if(csrf)h['X-CSRF-Token']=csrf;if(data!==undefined)h['Content-Type']='application/json';const r=await fetch(base+route,{method,headers:h,body:raw??(data===undefined?undefined:JSON.stringify(data)),redirect:'manual'});let body;try{body=await r.json()}catch{body=null}return {status:r.status,body,headers:r.headers}}
async function login(email){const r=await request('/api/auth/login',{method:'POST',data:{email,password}});assert.equal(r.status,200);const cookie=r.headers.get('set-cookie').split(';')[0];const s=await request('/api/auth/session',{cookie});return {cookie,csrf:s.body.csrf}}
await start();const owner=await login('owner@example.test'),editor=await login('editor@example.test'),viewer=await login('viewer@example.test');
try{
 await test('authentication, origin, CSRF, private paths and response headers',async()=>{assert.equal((await request('/api/admin/content')).status,401);assert.equal((await request('/admin')).status,302);assert.equal((await request('/api/admin/publish',{method:'POST',data:{revision:0},...owner,originValue:'https://evil.test'})).status,403);assert.equal((await request('/api/admin/publish',{method:'POST',data:{revision:0},cookie:owner.cookie})).status,403);for(const url of ['/server/seed.json','/data/cms.sqlite','/.env','/%2e%2e%2fserver%2fserver.mjs'])assert.equal((await request(url)).status,404);const r=await request('/api/content');assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);assert.equal(r.headers.get('x-content-type-options'),'nosniff')});
 await test('admin reset email requires admin permission and reports missing delivery configuration',async()=>{for(const access of [editor,viewer])assert.equal((await request('/api/admin/password-reset',{...access,method:'POST',data:{email:'owner@example.test'}})).status,403);assert.equal((await request('/api/admin/password-reset',{...owner,method:'POST',data:{email:'owner@example.test'}})).status,503);assert.equal((await request('/api/admin/password-reset',{...owner,method:'POST',data:{email:'missing@example.test'}})).status,400)});
 await test('roles enforced on the server',async()=>{for(const access of [editor,viewer]){assert.equal((await request('/api/admin/users',access)).status,403);assert.equal((await request('/api/admin/enquiries',access)).status,403);assert.equal((await request('/api/admin/publish',{...access,method:'POST',data:{revision:0}})).status,403)}const draft=(await request('/api/admin/content',owner)).body;assert.equal((await request('/api/admin/content',{...viewer,method:'PUT',data:draft})).status,403);const edited=structuredClone(draft);edited.content.settings.email='different@example.test';assert.equal((await request('/api/admin/content',{...editor,method:'PUT',data:edited})).status,403)});
 let uploadId;await test('file validation, draft privacy and live media reference protection',async()=>{const bad=new FormData();bad.set('file',new Blob(['not an image'],{type:'image/png'}),'bad.png');assert.equal((await request('/api/admin/media',{...owner,method:'POST',raw:bad})).status,400);const form=new FormData();form.set('file',new Blob([Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000b49444154789c636000020000050001a5f645400000000049454e44ae426082','hex')],{type:'image/png'}),'boat.png');const uploaded=await request('/api/admin/media',{...editor,method:'POST',raw:form});assert.equal(uploaded.status,201);uploadId=uploaded.body.id;assert.equal((await request('/api/media/'+uploadId)).status,404);let d=(await request('/api/admin/content',owner)).body;d.content.gallery.push({image:'/api/media/'+uploadId,alt:'QA photo',caption:'QA caption',note:''});const save=await request('/api/admin/content',{...editor,method:'PUT',data:d});assert.equal(save.status,200);assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:d})).status,409);assert.equal((await request('/api/content')).body.gallery.some(g=>g.caption==='QA caption'),false);assert.equal((await request('/api/admin/publish',{...owner,method:'POST',data:{revision:save.body.revision}})).status,200);assert.equal((await request('/api/content')).body.gallery.at(-1).caption,'QA caption');assert.equal((await request('/api/media/'+uploadId)).status,200);assert.equal((await request('/api/admin/media',{...owner,method:'DELETE',data:{id:uploadId}})).status,409)});
 await test('removing a gallery photo then publishing releases media and restores history safely',async()=>{let d=(await request('/api/admin/content',owner)).body;d.content.gallery=d.content.gallery.filter(g=>g.caption!=='QA caption');let saved=await request('/api/admin/content',{...owner,method:'PUT',data:d});assert.equal(saved.status,200);await request('/api/admin/publish',{...owner,method:'POST',data:{revision:saved.body.revision}});assert.equal((await request('/api/admin/media',{...owner,method:'DELETE',data:{id:uploadId}})).status,200);const history=(await request('/api/admin/history',owner)).body;const restored=await request('/api/admin/restore',{...owner,method:'POST',data:{id:history[1].id,revision:saved.body.revision}});assert.equal(restored.status,200);const photo=restored.body.content.gallery.find(g=>g.caption==='QA caption');assert.ok(photo);assert.equal(photo.image,'/assets/placeholder.webp')});
 await test('user setup link single use, permissions revoked immediately and owner protected',async()=>{assert.equal((await request('/api/admin/users',{...owner,method:'POST',data:{email:'new@example.test',role:'editor',active:true}})).status,200);const i=await request('/api/admin/invite',{...owner,method:'POST',data:{email:'new@example.test'}});assert.equal(i.status,200);assert.equal((await request('/api/auth/set-password',{method:'POST',data:{token:i.body.token,password}})).status,200);assert.equal((await request('/api/auth/set-password',{method:'POST',data:{token:i.body.token,password}})).status,400);const access=await login('new@example.test');assert.equal((await request('/api/admin/users',{...owner,method:'PUT',data:{email:'new@example.test',role:'viewer',active:false}})).status,200);assert.equal((await request('/api/admin/content',access)).status,401);assert.equal((await request('/api/admin/users',{...owner,method:'DELETE',data:{email:'owner@example.test'}})).status,400)});
 await test('invalid media references, duplicate booking options and broken option links rejected',async()=>{const d=(await request('/api/admin/content',owner)).body;const dup=structuredClone(d);dup.content.options.push(dup.content.options[0]);assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:dup})).status,400);const link=structuredClone(d);link.content.experiences[0].option='does-not-exist';assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:link})).status,400);const img=structuredClone(d);img.content.sections.hero.image='/api/media/00000000-0000-4000-8000-000000000000';assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:img})).status,400);const remote=structuredClone(d);remote.content.sections.hero.image='https://evil.example/photo.jpg';assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:remote})).status,400)});
 await test('persistent publishing survives server restart',async()=>{const before=(await request('/api/content')).body;child.kill();await once(child,'exit');await start();assert.deepEqual((await request('/api/content')).body,before)});
 await test('expired reset rejected; successful password reset revokes old sessions',async()=>{const email='editor@example.test',value=await invitation(email);(await db.prepare('UPDATE invitations SET expires=0 WHERE email=?').run(email));assert.equal((await request('/api/auth/set-password',{method:'POST',data:{token:value,password}})).status,400);const fresh=await invitation(email);const active=await login(email);assert.equal((await request('/api/auth/set-password',{method:'POST',data:{token:fresh,password}})).status,200);assert.equal((await request('/api/admin/content',active)).status,401);});
 await test('recovery requests are private, owner-approved, and do not reveal account existence',async()=>{
 const known=await request('/api/auth/forgot-password',{method:'POST',data:{email:'editor@example.test'}});
 const unknown=await request('/api/auth/forgot-password',{method:'POST',data:{email:'missing@example.test'}});
 assert.equal(known.status,200);assert.equal(unknown.status,200);assert.deepEqual(known.body,unknown.body);
 assert.ok(!('token' in known.body));
 assert.equal((await request('/api/admin/recovery',viewer)).status,403);
 const list=await request('/api/admin/recovery',owner);assert.equal(list.status,200);
 const pending=list.body.find(x=>x.email==='editor@example.test'&&x.status==='pending');assert.ok(pending);
 assert.equal((await request('/api/admin/recovery/decide',{...viewer,method:'POST',data:{id:pending.id,decision:'approve'}})).status,403);
 const rejected=await request('/api/admin/recovery/decide',{...owner,method:'POST',data:{id:pending.id,decision:'reject'}});
 assert.equal(rejected.status,200);
 assert.equal((await request('/api/admin/recovery/decide',{...owner,method:'POST',data:{id:pending.id,decision:'reject'}})).status,409);
 assert.equal((await request('/api/admin/recovery',owner)).body.some(x=>x.id===pending.id),false);
});
 await test('protected owner assigns temporary password to newly created staff only',async()=>{
  const email='staging-staff@example.test',newPassword='Safe-CMS-Password-24!';
  assert.equal((await request('/api/admin/users',{...owner,method:'POST',data:{email,role:'viewer',active:true}})).status,200);
  assert.equal((await request('/api/admin/set-user-password',{...viewer,method:'POST',data:{email,password:newPassword}})).status,403);
  assert.equal((await request('/api/admin/set-user-password',{...owner,method:'POST',data:{email:'owner@example.test',password:newPassword}})).status,403);
  assert.equal((await request('/api/admin/set-user-password',{...owner,method:'POST',data:{email,password:'123456789'}})).status,400);
  assert.equal((await request('/api/admin/set-user-password',{...owner,method:'POST',data:{email,password:newPassword}})).status,200);
  assert.equal((await request('/api/auth/login',{method:'POST',data:{email,password:newPassword}})).status,200);
 });
 await test('unread enquiry bell clears only when explicitly acknowledged; status remains New',async()=>{
  const id=crypto.randomUUID();
  await db.prepare("INSERT INTO cms_enquiries(id,payload,status,notes,created) VALUES(?,?,'New','',?)").run(id,JSON.stringify({name:'Notification Test'}),new Date().toISOString());
  const before=(await request('/api/admin/summary',owner)).body;
  assert.ok(before.unreadEnquiries>=1);
  assert.equal((await request('/api/admin/notifications/ack',{...owner,method:'POST',data:{}})).status,200);
  const after=(await request('/api/admin/summary',owner)).body;
  assert.equal(after.unreadEnquiries,0);
  assert.ok(after.newEnquiries>=1);
  assert.equal((await request('/api/admin/notifications/ack',{...viewer,method:'POST',data:{}})).status,403);
  assert.equal((await db.prepare('SELECT status FROM cms_enquiries WHERE id=?').get(id)).status,'New');
 });
 await test('malformed input is rejected without a server error',async()=>{
 for(const route of ['/api/auth/login','/api/auth/forgot-password','/api/admin/content']){
  assert.equal((await request(route,{...owner,method:route.endsWith('/content')?'PUT':'POST',raw:'null',headers:{'Content-Type':'application/json'}})).status,400);
 }
 assert.equal((await request('/%ZZ')).status,400);
 const d=(await request('/api/admin/content',owner)).body;d.revision=-1;
 assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:d})).status,400);
 });
 await test('short forged signatures are rejected',async()=>{
 for(const [type,bytes] of [['image/png',[137,80,78]],['image/jpeg',[255,216]],['image/webp',Array.from(Buffer.from('XXXXXXXXWEBP'))]]){
 const f=new FormData();f.set('file',new Blob([new Uint8Array(bytes)],{type}),'forged');
 assert.equal((await request('/api/admin/media',{...owner,method:'POST',raw:f})).status,400);
 }
 });
 await test('photo placements cannot use PDFs and built-in assets must exist',async()=>{
 const f=new FormData();f.set('file',new Blob(['%PDF-1.4\n%%EOF'],{type:'application/pdf'}),'menu.pdf');
 const uploaded=await request('/api/admin/media',{...owner,method:'POST',raw:f});assert.equal(uploaded.status,201);
 const d=(await request('/api/admin/content',owner)).body;const bad=structuredClone(d);bad.content.sections.hero.image=uploaded.body.url;
 assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:bad})).status,400);
 bad.content.sections.hero.image='/assets/does-not-exist.jpg';assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:bad})).status,400);
 bad.content.sections.hero.image='/assets/placeholder.webp';assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:bad})).status,200);
 });
 await test('photo placements are independent and concurrent drafts cannot overwrite each other',async()=>{
 const d=(await request('/api/admin/content',owner)).body;const previous=d.content.sections.about.image;d.content.sections.hero.image='/assets/placeholder.webp';
 const saved=await request('/api/admin/content',{...owner,method:'PUT',data:d});assert.equal(saved.status,200);assert.equal(saved.body.content.sections.about.image,previous);
 assert.equal((await request('/api/admin/content',{...owner,method:'PUT',data:d})).status,409);
 assert.equal((await request('/api/admin/publish',{...owner,method:'POST',data:{revision:d.revision}})).status,409);
 });
 await test('weak reset password returns a helpful error and does not consume the link',async()=>{
 const value=await invitation('viewer@example.test');
 const r=await request('/api/auth/set-password',{method:'POST',data:{token:value,password:'12345678'}});assert.equal(r.status,400);assert.match(r.body.error,/letter/);
 assert.equal((await request('/api/auth/set-password',{method:'POST',data:{token:value,password}})).status,200);
 });
 await test('static assets negotiate compression and revalidate without caching private data',async()=>{
 const raw=await request('/admin.js',{headers:{'Accept-Encoding':'identity'}});assert.equal(raw.status,200);assert.match(raw.headers.get('cache-control'),/must-revalidate/);
 const tag=raw.headers.get('etag');assert.ok(tag);assert.equal((await request('/admin.js',{headers:{'Accept-Encoding':'identity','If-None-Match':tag}})).status,304);
 const compressed=await request('/style.css',{headers:{'Accept-Encoding':'br, gzip'}});assert.equal(compressed.status,200);assert.equal(compressed.headers.get('content-encoding'),'br');assert.equal(compressed.headers.get('vary'),'Accept-Encoding');const freshJs=await request('/admin.js',{headers:{'Accept-Encoding':'br, gzip'}});assert.equal(freshJs.status,200);assert.equal(freshJs.headers.get('content-encoding'),null);
 const excluded=await request('/admin.js',{headers:{'Accept-Encoding':'br;q=0, gzip;q=0, identity'}});assert.equal(excluded.headers.get('content-encoding'),null);
 for(const route of ['/admin','/api/admin/content','/api/auth/session','/api/content'])assert.equal((await request(route,owner)).headers.get('cache-control'),'no-store');
 });
 await test('logo and placeholder assets are served',async()=>{
 for(const name of ['lock-white.png','lock-color.png','logo-white.png','logo-color.png','favicon.png','placeholder.webp']){const r=await request('/assets/'+name);assert.equal(r.status,200)}
 });
 await test('lightweight dashboard summary does not expose enquiry records or counts to viewers',async()=>{const a=await request('/api/admin/summary',owner);assert.equal(a.status,200);assert.equal(typeof a.body.newEnquiries,'number');const v=await request('/api/admin/summary',await login('viewer@example.test'));assert.deepEqual(v.body,{newEnquiries:null,unreadEnquiries:null});assert.equal((await request('/api/admin/summary')).status,401);});
 await test('public booking is validated, priced on the server and logout revokes session',async()=>{
 assert.equal((await request('/api/enquiries',{method:'POST',data:{}})).status,400);
 const live=(await request('/api/content')).body,option=live.options.find(o=>o.unit==='ski');
 const soon=new Date(Date.now()+20*86400000).toISOString().slice(0,10);const ok={option:option.id,date:soon,guests:'3',name:'Test Guest',phone:'+20 100 000 0000',email:'',notes:'',requestId:'11111111-1111-4111-8111-111111111111',estimate:'$1'};
 assert.equal((await request('/api/enquiries',{method:'POST',data:{...ok,option:'nope'}})).status,400);
 assert.equal((await request('/api/enquiries',{method:'POST',data:{...ok,guests:'99'}})).status,400);
 assert.equal((await request('/api/enquiries',{method:'POST',data:{...ok,website:'spam'}})).status,400);assert.equal((await request('/api/enquiries',{method:'POST',data:{...ok,date:'2020-01-01'}})).status,400);assert.equal((await request('/api/enquiries',{method:'POST',data:{...ok,phone:'call me maybe'}})).status,400);
 assert.equal((await request('/api/enquiries',{method:'POST',data:ok})).status,201);
 assert.equal((await request('/api/enquiries',{method:'POST',data:ok})).status,201);
 const rows=(await request('/api/admin/enquiries',owner)).body.filter(x=>x.id===ok.requestId);assert.equal(rows.length,1);for(const n of [2,3])assert.equal((await request('/api/enquiries',{method:'POST',data:{...ok,requestId:'1111111'+n+'-1111-4111-8111-111111111111'}})).status,201);assert.equal((await request('/api/enquiries',{method:'POST',data:{...ok,requestId:'11111114-1111-4111-8111-111111111111'}})).status,429);
 assert.equal(rows[0].payload.estimate,live.settings.currency+(option.price*2).toLocaleString('en-US'));
 assert.equal((await request('/api/admin/enquiries',{...owner,method:'PUT',data:{id:ok.requestId,status:'Confirmed',notes:'ok'}})).status,200);
 assert.equal((await request('/api/auth/logout',{...owner,method:'POST'})).status,200);assert.equal((await request('/api/admin/content',owner)).status,401)});
}finally{child.kill();await once(child,'exit');await db.close();fs.rmSync(dir,{recursive:true,force:true})}
