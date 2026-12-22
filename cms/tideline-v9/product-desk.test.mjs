import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const html=readFileSync('dist/Star-Fish-CMS.html','utf8');
const storage=new Map(),on={},stub={classList:{add(){}}};
let rendered='',alert,root,dialog;
const data=JSON.parse(readFileSync('client/review-data.json'))['/api/admin/content'].content;
const panel={prepend(x){alert=x},querySelector(x){return x==='.pd-head'?alert:null},querySelectorAll(){return cards}};
const cards=data.collections.experiences.map(x=>{
 const title={},g={querySelector(k){return k==='legend'?{after(el){g.root=el}}:g.root}};
 return {dataset:{key:x.id},querySelectorAll(){return [null,g]},querySelector(){return title},g,title}
});
const submit={},out={},f={querySelector:k=>submit,querySelectorAll:()=>[]};
let fields,lang='en';
const document={documentElement:stub,write:x=>rendered=x,body:{append(x){dialog=x;root={querySelector:()=>null}}},getElementById:k=>k==='panel'?panel:root,
createElement:()=>({setAttribute(){},insertAdjacentHTML(){},addEventListener(){},close(){},remove(){},showModal(){}}),
querySelectorAll:()=>cards,querySelector:k=>k==='#pool-editor'?f:k==='#pool-quote'?out:null,
addEventListener:(name,fn)=>(on[name]??=[]).push(fn)};
const scope=vm.createContext({
 Response,URL,URLSearchParams,structuredClone,crypto,queueMicrotask,console,document,MutationObserver:class{observe(){}},
 navigator:{locks:{request:async(k,fn)=>fn()}},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 location:new URL('file:///Star-Fish-Products-CMS.html'),fetch(){throw Error('network')},addEventListener(){},getPath:key=>data.collections.experiences.find(x=>x.id===key),
 FormData:class{constructor(){return Object.entries(fields)}},tab:'Products',doc:data,I18N:{add(){},get lang(){return lang}},
 fullAccess:()=>true,esc:x=>String(x).replaceAll('<','&lt;'),tr:x=>x?.en||x,toast:(msg,type)=>{if(type==='error')throw Error(msg)},api:async(path)=>(await scope.fetch('/api/admin/'+path)).json()
});
scope.window=scope;
vm.runInContext(html.split('<script>')[1].split('</script>')[0],scope);
for(const [,src] of rendered.matchAll(/<script>([\s\S]*?)<\/script>/g)){
 if(src.includes('function sfMigrate(')||/globalThis\.SF(Pool|Inventory|Desk|Products)=/.test(src))vm.runInContext(src,scope)
}
const {SFProducts:p,SFInventory:store,SFPool:pool,SFDesk:desk}=scope;
await p.mount();
const s=await store.request(),date=s.bookings[0].date;
assert.equal(s.bookings.length,2);
assert.ok(!cards[0].open);assert.match(cards[0].g.root.innerHTML,/Availability assistant/);assert.equal((cards[0].g.root.innerHTML.split('<details class="sf-check"')[0].match(/data-pd="day"/g)||[]).length,7);
assert.match(alert.innerHTML,/1 left · short by 2/);
assert.match(cards[0].g.root.innerHTML,/9 \/ 10/);
assert.match(cards[0].g.root.innerHTML,/Per item/);
assert.match(cards[0].g.root.innerHTML,/1 confirmed booking · 6 guests/);
assert.match(cards[1].g.root.innerHTML,/DEMO-001/);
const issue=p.problems()[0];
assert.equal(issue.q.guests,3);
const alt=p.alternatives(issue.q);
assert.ok(alt.length&&alt.every(t=>t.date>date));
const view=p.conflict(issue.q,issue.r,'',{whatsapp:'+12025550111',guests:3});
assert.match(view,/Island Hopping Cruise/);assert.match(view,/16:00 – 18:00/);assert.match(view,/wa.me\/12025550111/);
fields={date,option:'example-1',start:'16:00',guests:3,ref:'REQ-DEMO003'};
await desk.popup('bookings',{row:issue.row,date});
assert.equal(submit.disabled,true);assert.match(out.innerHTML,/Short by 2/);assert.match(out.innerHTML,/data-pd="suggest"/);
fields.date=alt[0].date;await desk.refreshQuote();assert.equal(submit.disabled,false);
assert.match(out.innerHTML,/after the guest agrees/);
const q={type:'confirm',ref:'test',id:'last-seat',date,start:'16:00',units:1,option:'example-0',services:[],guests:1,version:s.version};
await store.request(q);await p.mount();
assert.match(cards[1].g.root.innerHTML,/Fully booked/);
await assert.rejects(store.request({...q,option:'example-1',ref:'over',id:'too-many'}),/Not enough capacity/);
await store.request({type:'cancel',id:q.id});await p.mount();
assert.match(cards[1].g.root.innerHTML,/1 seat left/);
const o=s.options.find(x=>x.id==='private');
assert.equal(pool.price(s,o,null,9,1,{},0).total,1750);
assert.equal(pool.quote(s,{...q,option:'private'}).left,0);
assert.equal(pool.quote(s,{...q,option:'private',start:'09:00',guests:10}).left,1);
assert.equal(pool.quote(s,{...q,option:'private',start:'09:00',guests:11}).left,0);
lang='ar';await p.mount();assert.match(alert.innerHTML,/العجز 2/);assert.match(cards[0].g.root.innerHTML,/لكل وحدة/);
await store.request({...q,ref:'REQ-DEMO003',id:'accepted',option:'example-1',guests:3,date:alt[0].date});await p.mount();
assert.equal(p.problems().length,0);
await store.request({type:'cancel',id:'accepted'});await p.mount();assert.equal(p.problems().length,1);
await scope.fetch('/api/forms/bookingRequest',{method:'POST',body:JSON.stringify({requestId:'two',fields:{...issue.row.payload,guests:2,name:'<example>',email:'test@example.org'}})});
await p.mount();assert.equal(p.problems().length,2);assert.match(alert.innerHTML,/&lt;example>/);
await store.request({type:'cancel',id:'demo-0'});await p.mount();assert.equal(p.problems().length,0);
console.log('Product dashboard EN/AR, seeded conflict, review dialog, replacement departure, allocation, cancellation and local request passed.');


const first=pool.demo(),testDate=first.bookings[0].date;
const batch='sample_payment';
const order={product:'sea-safari',date:testDate,start:'16:00',option:'safari',guests:1,tiers:{adult:1},amounts:{},units:1,services:[],cents:22500};
const a={type:'hold',batch,version:first.configVersion,lines:[order]};
const now=Date.now(),pending=pool.simulate(first,a,now);
const availability=x=>pool.quote(x,{...order,option:'example-0'}).left;
assert.equal(availability(first),1);
assert.equal(availability(pending),0);
assert.equal(pending.bookings.at(-1).holdUntil,now+600000);
assert.throws(()=>pool.simulate(first,{...a,lines:[order,order]}),/Not enough/);
assert.equal(first.bookings.length,2);
assert.throws(()=>pool.simulate(pending,{...a,batch:'second'}),/Not enough/);
for(const type of ['decline','release'])assert.equal(availability(pool.simulate(pending,{type,batch},now+1)),1);
assert.equal(availability(pool.expire(structuredClone(pending),now+600000)),1);
assert.throws(()=>pool.simulate(pending,{type:'approve',batch},now+600000),/expired/);
const paid=pool.simulate(pending,{type:'approve',batch},now+1);
assert.equal(availability(pool.expire(paid,now+1000000)),0);
assert.equal(availability(pool.apply(paid,{type:'cancel',id:paid.bookings.at(-1).id})),1);
assert.throws(()=>pool.simulate(paid,{type:'approve',batch}),/expired/);
assert.throws(()=>pool.simulate(first,{...a,lines:[{...order,cents:500}]}),/Price changed/);
const online=vm.createContext({SFPool:pool,sfProductDemo:true,SFInventory:{request:async()=>structuredClone(first)}});
vm.runInContext(readFileSync('client/resources-site.js','utf8'),online);
await online.SFTripPools.load([{id:'sea-safari',booking:'online'},{id:'sunset-bbq',booking:'inquiry'}],x=>x,String);
const line={id:'sea-safari',time:'16:00',date:testDate,tiers:{adult:1},pool:{poolOption:'safari',poolUnits:1,poolAmounts:{}}};
const calc=online.SFTripPools.order(line);
assert.equal(calc.price,225);assert.equal(online.SFTripPools.order({...line,id:'sunset-bbq'}),null);
assert.equal(pool.simulate(first,{...a,lines:[calc.line]}).bookings.at(-1).uses.length,1);
console.log('Online checkout: one final place, cross-mode blocking, multi-line rollback, payment approval, decline, release, expiry, duplicate and price checks passed.');


for(const result of ['approve','decline','release']){
 let state=structuredClone(first),done=0,screen;
 const node={innerHTML:'',textContent:'',disabled:false};
 const ctx=vm.createContext({crypto,clearInterval,setInterval,Event,addEventListener(){},removeEventListener(){},dispatchEvent(){},
  document:{documentElement:{lang:'en'},querySelector:()=>node,querySelectorAll:()=>[],createElement:()=>({setAttribute(){},querySelector:()=>node,showModal(){},remove(){},close(){},querySelectorAll:()=>[],addEventListener(name,f){this[name]=f}}),body:{append(el){screen=el}}},
  SFTripPools:online.SFTripPools,SFInventory:{request:async a=>state=pool.simulate(state,a)},sfFinishCart:async()=>++done});
 ctx.window=ctx;
 vm.runInContext(readFileSync('client/online-demo.js','utf8'),ctx);
 const form={elements:{name:{value:'Test'}},dataset:{lines:JSON.stringify([line]),summary:JSON.stringify([{name:'Sea Safari',unit:22500}])}};
 await ctx.SFOnline.start(form);
 assert.match(screen.innerHTML,/Your places are held/);assert.equal(availability(state),0);
 screen.click({target:{closest:()=>({dataset:{outcome:result}})}});await new Promise(resolve=>setImmediate(resolve));
 assert.equal(done,result==='approve'?1:0);assert.equal(availability(state),result==='approve'?0:1)
}
console.log('Payment dialog actions and cart completion passed.');

