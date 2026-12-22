
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import worker from './dist/server/index.js';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0000_star_fish.sql','utf8'));
const DB={prepare(sql){const stmt=db.prepare(sql);let args=[];return{
 bind(...a){args=a;return this},first(){return stmt.get(...args)},all(){return {results:stmt.all(...args)}},run(){return {meta:stmt.run(...args)}}
}}};
const request=(path,body,method=body?'POST':'GET',owner=true)=>worker.fetch(new Request('https://example.org'+path,{method,headers:{'content-type':'application/json',...(owner&&'reviewer@example.org'?{'oai-authenticated-user-email':'reviewer@example.org'}:{})},body:JSON.stringify(body)}),{DB,CMS_OWNER_EMAIL:"reviewer@example.org",TRUST_AUTH_GATEWAY:"true"});
const get=async(...args)=>{let res=await request(...args);assert.ok(res.ok,args[0]+' '+res.status);return res.json()};
for(const path of ['/','/about','/trips','/cms.html','/terms','/products/coastal-cruise','/assets/marine/hero.webp','/fonts/dm-sans.css','/review.js','/review-data.json'])assert.equal((await request(path)).status,200,path);
assert.equal((await request('/cms.html',undefined,'GET',false)).status,403);
assert.equal((await worker.fetch(new Request('https://example.org/cms',{headers:{'oai-authenticated-user-email':'reviewer@example.org'}}),{DB,CMS_OWNER_EMAIL:'reviewer@example.org'})).status,403);
const data=await get('/review-data.json');
assert.equal((await request('/api/admin/enquiries',undefined,'GET',false)).status,403);
for(const preferredContact of ['whatsapp','email']){
 const body={requestId:crypto.randomUUID(),fields:{name:'Test',item:'experiences/sea-safari',guests:3,preferredContact,email:'sample@example.org',whatsapp:'+12025550133'}};
 for(let j=0;j<2;j++)await get('/api/forms/bookingRequest',body);
}
const id=crypto.randomUUID(),lines=[{id:'sunset-bbq',name:'Sunset',collection:'experiences',guests:4,date:'2026-12-24',time:'16:00',qty:1,tiers:{adult:2,child:1,infant:1},unit:87500}];
await get('/api/carts',{id,lines,customer:{phone:'+12025550133'},version:1});
const restored=await get('/api/carts/'+id);
assert.deepEqual(restored.lines[0].tiers,lines[0].tiers);
assert.ok(!restored.customer&&!restored.lines[0].unit);
if('reviewer@example.org'){
 const list=await get('/api/admin/enquiries');assert.equal(list.length,2);
 assert.deepEqual(list.map(x=>x.payload.preferredContact).sort(),['email','whatsapp']);
 assert.equal((await get('/api/admin/summary')).newEnquiries,2);
 assert.equal((await get('/api/admin/sales/carts')).carts[0].amount,87500);
 const content=data['/api/admin/content'].content;
 const draft=await get('/api/admin/content',{content,revision:0},'PUT');
 assert.equal(draft.revision,1);assert.equal((await get('/api/content')).content,null);
 await get('/api/admin/publish',{revision:1});assert.deepEqual((await get('/api/content')).content,content);
 const badTrip=structuredClone(content),item=badTrip.collections.experiences[0];
 item.departures[1].time=item.departures[0].time;
 await get('/api/admin/content',{content:badTrip,revision:1},'PUT');
 assert.equal((await request('/api/admin/publish',{revision:2})).status,400);
 assert.deepEqual((await get('/api/content')).content,content);
 item.published=false;
 await get('/api/admin/content',{content:badTrip,revision:2},'PUT');
 await get('/api/admin/publish',{revision:3});
 assert.equal((await request('/api/admin/publish',{revision:2})).status,409);
 console.log('Owner, content publishing, inbox, recovery, guest totals OK')
}
await get('/api/carts',{id,version:2,completed:true});
assert.equal((await request('/api/carts/'+id)).status,404);
console.log('Static routes, access, submit, restore and complete passed')

const requestId=crypto.randomUUID(),details={requestId,fields:{bookingType:'Booking request',name:'Sample Guest',preferredContact:'email',phone:'+12025550133',email:'guest@example.org',date:'2027-01-01',time:'13:00',travellers:'2 × Adult, 1 × Child',guests:3,item:'experiences/coastal-cruise',tripTitle:'Island Hopping Cruise'}};
assert.equal((await request('/api/forms/bookingRequest',{...details,fields:{...details.fields,time:'32:61'}})).status,400);
const original=globalThis.fetch;let notifications=0;
try{
 globalThis.fetch=async(url,opts)=>{assert.equal(url,'https://api.resend.com/emails');assert.ok(JSON.parse(opts.body).text.includes('13:00'));notifications++;return Response.json({id:'simulated'})};
 const submit=async body=>worker.fetch(new Request('https://example.org/api/forms/bookingRequest',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),{DB,BOOKING_EMAIL_ENABLED:'true',RESEND_API_KEY:'simulated',BOOKING_FROM:'sample@example.org',BOOKING_TO:'team@example.org'});
 for(const body of [details,details])assert.equal((await submit(body)).status,201);
 assert.equal(notifications,1);
 const payload=id=>JSON.parse(db.prepare('SELECT payload FROM enquiries WHERE id=?').get(id).payload);
 assert.equal(payload(requestId).time,'13:00');assert.equal(payload(requestId).travellers,details.fields.travellers);assert.equal(payload(requestId).notification,'Accepted by email provider');
 globalThis.fetch=async()=>{throw Error('Simulated outage')};
 const second=crypto.randomUUID();
 assert.equal((await submit({...details,requestId:second,fields:{...details.fields,preferredContact:'whatsapp',whatsapp:details.fields.phone}})).status,201);
 assert.equal(payload(second).notification,'Email failed');assert.equal(payload(second).preferredContact,'whatsapp');
 console.log('Request details, duplicate protection, simulated email success and failure passed')
}finally{globalThis.fetch=original}

db.exec(readFileSync('drizzle/0001_tracking.sql','utf8'));
const trackPath='/api/admin/tracking',ids={ga4:'G-TEST123456',meta:'123456789012345',ga4On:true,metaOn:true};
assert.equal((await request(trackPath,ids,'PUT',false)).status,403);
assert.equal((await request(trackPath,{...ids,ga4:'<script>'},'PUT')).status,400);
assert.equal((await request(trackPath,{...ids,meta:'abc'},'PUT')).status,400);
assert.equal((await get(trackPath,ids,'PUT')).live,false);
assert.equal((await get(trackPath)).ga4,ids.ga4);
assert.deepEqual(await get('/api/tracking'),{});
const pub=()=>worker.fetch(new Request('https://example.org/api/tracking'),{DB,ENABLE_TRACKING:'true'}).then(r=>r.json());
assert.deepEqual(await pub(),{ga4:ids.ga4,meta:ids.meta});
await get(trackPath,{...ids,metaOn:false},'PUT');
assert.deepEqual(await pub(),{ga4:ids.ga4});
for(const invalid of [{gtm:'G-TEST123456'},{clarity:'<img>'},{gtmOn:true},{clarityOn:true}]){
 assert.equal((await request(trackPath,invalid,'PUT')).status,400)
}
const extra={gtm:'GTM-EXAMPLE',clarity:'abc123def4'};
await get(trackPath,{...extra,gtmOn:true,clarityOn:true},'PUT');
assert.deepEqual(await pub(),extra);
assert.deepEqual(await get('/api/tracking'),{});
assert.ok((await request('/contact')).ok);
console.log('Tracking access, invalid IDs, launch gate, opt-in settings and contact route passed');
const events={page_view:false,view_item:true,whatsapp:true,lead:false};
await get(trackPath,{...ids,events},'PUT');
assert.deepEqual((await get(trackPath)).events,events);
assert.deepEqual(await pub(),{ga4:ids.ga4,meta:ids.meta,events});
for(const invalid of [{lead:'false'},null,{unknown:true},[]])assert.equal((await request(trackPath,{...ids,events:invalid},'PUT')).status,400);
assert.deepEqual((await get(trackPath)).events,events);
console.log('Tracking event storage and validation passed');
