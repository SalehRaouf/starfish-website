import assert from 'node:assert/strict';
import {openInventory} from './inventory.mjs';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Worker} from 'node:worker_threads';
import vm from 'node:vm';
const date='2030-02-01',start='09:00',end='11:00';
const slot=(qty,a=start,b=end)=>({start:a,end:b,qty});
const windowOf=(qty,a='08:00',b='17:00')=>({...slot(qty,a,b),from:date,to:'2030-02-10'});
const need=(resource,units=1,per='booking')=>({resource,units,per});
const opt=(id,needs,qty=20,per='booking',slots=[slot(qty)])=>({id,name:id,product:id,needs,services:[],per,slots});
const q=(option,id,guests=1,services=[],time=start)=>({type:'confirm',option,id,ref:id,guests,services,start:time,date});
let s=SFPool.empty();
const apply=a=>s=SFPool.apply(s,{...a,version:s.version});
const save=(kind,value)=>apply({type:'save',kind,value,id:value.id});
const left=a=>SFPool.quote(s,a).left;
const resource=(id,qty)=>save('resources',{id,name:id,kind:'boat',windows:[windowOf(qty)]});
resource('boat',1);resource('crew',10);resource('seats',10);
assert.throws(()=>save('resources',{id:'bad',name:'bad',windows:[windowOf(2),windowOf(3)]}),/overlap/);
assert.throws(()=>save('resources',{id:'bad',name:'bad',windows:[windowOf(0)]}));
const boat=opt('A',[need('boat')]);
save('options',boat);
save('options',opt('B',[need('boat')],20,'booking',[slot(20,'10:00','12:00'),slot(20,'11:00','13:00')]));
save('options',opt('C',[need('boat')]));
const a=q('A','a'),b=q('B','b',1,[],'10:00'),c=q('C','c');
assert.equal(left({...a,date:'2030-03-01'}),0);
assert.equal(left({...a,date:'2030-02-10'}),1);
apply(a);apply(a);assert.equal(s.bookings.length,1);assert.equal(left(b),0);assert.equal(left(c),0);
assert.equal(left({...b,start:'11:00'}),1);
assert.equal(left({...b,date:'2030-02-02'}),1);
assert.throws(()=>apply(c),/capacity/);
assert.throws(()=>apply({...b,id:'a'}),/Reference/);
assert.throws(()=>apply({type:'remove',kind:'resources',id:'boat'}));
assert.throws(()=>save('resources',{id:'boat',name:'boat',windows:[windowOf(1,'09:30','12:00')]}));
apply({type:'cancel',id:'a'});apply({type:'cancel',id:'a'});assert.equal(left(c),1);
save('services',{id:'transfer',name:'Transfer',needs:[need('crew',1)]});
save('options',{...opt('D',[need('crew',2)]),services:['transfer']});
assert.equal(left(q('D','d')),5);
assert.equal(left(q('D','d',1,['transfer'])),3);
assert.throws(()=>apply(q('D','e',1,['transfer','transfer'])));
assert.throws(()=>apply(q('B','e',1,['transfer'],'11:00')));
save('options',opt('E',[need('crew',1)],2));assert.equal(left(q('E','e')),2);
save('options',opt('F',[need('crew',2),need('seats',1,'guest')],8,'guest'));
save('options',opt('G',[need('seats',1,'guest')],10,'guest'));
apply(q('F','f',6));assert.equal(left(q('F','f2',1)),2);assert.equal(left(q('G','g',1)),4);
apply(q('G','g',4));assert.equal(left(q('F','f2')),0);
apply({type:'cancel',id:'f'});assert.equal(left(q('G','g2')),6);
save('options',opt('outside',[need('crew')],4,'guest',[slot(4,'16:00','18:00')]));
assert.equal(left(q('outside','late',1,[],'16:00')),0);
save('options',opt('early',[need('crew',5)],10,'booking',[slot(10,'08:00','10:00')]));
save('options',opt('late',[need('crew',5)],10,'booking',[slot(10,'10:00','12:00')]));
apply(q('early','early1',1,[],'08:00'));apply(q('late','late1',1,[],'10:00'));
assert.equal(left(q('D','mid')),2);
assert.throws(()=>SFPool.apply(s,{...q('D','x'),version:0}),/Refresh/);
console.log('Calendar, slot boundaries, 3 products, option caps, guest seats, staff, extras, cancellation and stale updates passed');
const dir=mkdtempSync(join(tmpdir(),'sf-pool-')),path=join(dir,'test.db');
try{
 const db=openInventory(path);
 const saveOne=(kind,value)=>db.commit({type:'save',kind,value,id:value.id,version:db.load().version});
 saveOne('resources',s.resources[0]);saveOne('options',boat);saveOne('options',s.options[2]);
 const version=db.load().version;
 const code=`import {parentPort,workerData} from 'node:worker_threads';import {openInventory} from '${new URL('./inventory.mjs',import.meta.url)}';
 const db=openInventory(workerData.path);parentPort.postMessage('ready');parentPort.once('message',()=>{try{db.commit(workerData.action);parentPort.postMessage('won')}catch(e){parentPort.postMessage(e.message)}finally{db.close()}})`;
 const workers=[a,c].map(row=>new Worker(new URL('data:text/javascript,'+encodeURIComponent(code)),{workerData:{path,action:{...row,version}}}));
 const listen=w=>new Promise((resolve,reject)=>{w.once('error',reject);w.once('message',resolve)});
 await Promise.all(workers.map(listen));
 const results=await Promise.all(workers.map(w=>{const response=listen(w);w.postMessage('go');return response}));
 assert.deepEqual(results.sort(),['Not enough capacity','won']);
 assert.equal(db.load().bookings.length,1);db.close();
 const next=openInventory(path),winner=next.load().bookings[0];
 next.commit({type:'cancel',id:winner.id});assert.equal(SFPool.quote(next.load(),a).left,1);next.close();
 console.log('Simultaneous writers on the final boat, SQLite reopen and release passed')
}finally{rmSync(dir,{recursive:true,force:true})}
const ctx=vm.createContext({SFPool,SFInventory:{request:async()=>structuredClone(s)}});
vm.runInContext(readFileSync('./client/resources-site.js','utf8'),ctx);
const site=ctx.SFTripPools;
await site.load([{id:'A',booking:'inquiry'},{id:'C',booking:'inquiry'},{id:'D',booking:'inquiry'}],x=>x,String);
assert.ok(site.markup('C').includes('Trip option'));assert.equal(site.markup('G'),'');
assert.equal(site.details('C',date,start,1).left,1);
apply(c);await site.load([{id:'A',booking:'inquiry'}],x=>x,String);assert.ok(site.full('A',date));assert.equal(site.details('A',date,start,1).left,0);
assert.equal(site.full('A','2030-02-02'),false);
console.log('Private trip picker, unavailable dates and cross-product blocking passed')

// Exercise both languages of the actual CMS panel and the resource editor.
for(const lang of ['en','ar']){
 const root={},events={};
 const context=vm.createContext({
  crypto,structuredClone,queueMicrotask,fullAccess:()=>true,esc:x=>x,tr:x=>x,
  I18N:{lang,add(){}},doc:{collections:{experiences:[{id:'A',title:'Test cruise'}]}},
  SFInventory:{local:true,request:async()=>s},document:{getElementById:()=>root,addEventListener:(k,fn)=>events[k]=fn}
 });
 vm.runInContext(readFileSync('client/resources-admin.js','utf8'),context);
 context.SFDesk.shell();
 await new Promise(r=>setImmediate(r));
 const click=(pool,key='')=>events.click({target:{closest:()=>({dataset:{pool,key}})}});
 assert.match(root.innerHTML,/boat/);
 click('edit','boat');
 assert.ok(root.innerHTML.includes('name="from"')&&root.innerHTML.includes('name="qty"'));
 click('view','options');click('edit','D');
 assert.ok(root.innerHTML.includes('name="product"')&&root.innerHTML.includes('Transfer'));
 click('view','services');click('edit','transfer');
 assert.ok(root.innerHTML.includes('name="resource"'));
 click('view','bookings');
 assert.ok(root.innerHTML.includes(lang==='ar'?'تأكيد حجز':'Confirm booking'));
}
console.log('English and Arabic admin inventory, option, service and calendar forms passed');

const offline=new Map(),handlers={},panel={querySelector:()=>null};
const demo=vm.createContext({SFPool,crypto,queueMicrotask,structuredClone,location:{protocol:'file:'},
 navigator:{locks:{request:(key,fn)=>fn()}},
 localStorage:{getItem:k=>offline.get(k),setItem:(k,v)=>offline.set(k,v)},
 esc:String,tr:String,toast(){},fullAccess:()=>true,document:{addEventListener:(k,fn)=>handlers[k]=fn,getElementById:()=>panel},
 I18N:{lang:'en',add(){}},doc:{collections:{experiences:[{id:'one'},{id:'two'}]}}});
for(const module of ['inventory-store','resources-admin'])vm.runInContext(readFileSync('client/'+module+'.js','utf8'),demo);
demo.SFDesk.shell();await new Promise(r=>setImmediate(r));
assert.match(panel.innerHTML,/Load example/);
handlers.click({target:{closest:()=>({dataset:{pool:'demo'}})}});
await new Promise(r=>setImmediate(r));
assert.match(panel.innerHTML,/Boat seats/);
const saved=await demo.SFInventory.request(),demoDate=saved.resources[0].windows[0].from;
const sample={...q('example-0','test',6,[],'16:00'),date:demoDate,version:saved.version};
const booked=await demo.SFInventory.request(sample);
assert.equal(SFPool.quote(booked,{...sample,option:'example-1',guests:1}).left,4);
assert.equal(SFPool.quote(saved,{...sample,services:['ride'],amounts:{ride:4}}).left,1);
assert.throws(()=>SFPool.quote(saved,{...sample,services:['ride'],amounts:{ride:5}}));
assert.equal(SFPool.quote(booked,{...sample,option:'private'}).left,0);
assert.equal(SFPool.quote(saved,{...sample,option:'private',guests:11}).left,0);
assert.equal(SFPool.quote(saved,{...sample,option:'private',guests:10}).left,1);
assert.equal(SFPool.price(saved,saved.options[0],{adult:2,child:1,infant:1},4,1,{ride:2}).total,780);
assert.equal(SFPool.price(saved,saved.options[2],{adult:2,child:1},3,1,{ride:2}).total,1830);
const required=structuredClone(saved);required.services[0].min=2;
assert.throws(()=>SFPool.quote(required,sample));
assert.equal(SFPool.quote(required,{...sample,services:['ride'],amounts:{ride:2}}).left,1);
assert.equal(SFPool.quote(await demo.SFInventory.request({type:'cancel',id:'test'}),{...sample,option:'example-1',guests:1}).left,10);
console.log('Local starter example, two products, 10 → 4 → 10 seats, optional transfer passed');

const exampleContext=vm.createContext({SFPool,structuredClone});
for(const js of ['sample-inventory','resources-site'])vm.runInContext(readFileSync('client/'+js+'.js','utf8'),exampleContext);
const picker=exampleContext.SFTripPools,product='coastal-cruise';
await picker.load([{id:product,booking:'inquiry'}],x=>x,String);
const group={dataset:{},querySelector:()=>null,querySelectorAll:()=>[]};
const select={value:'example-0'},note={classList:{toggle(){}}};
const box={querySelector:k=>k==='select'?select:k==='[data-optional]'?group:note};
const recap={},form={elements:{},querySelector:k=>k==='.sf-pool-choice'?box:k==='[data-recap]'?recap:{}};
const v={date:demoDate,time:'16:00',guests:4,tiers:{adult:2,child:1,infant:1}};
assert.equal(picker.sync(form,product,v,0,String),700);
select.value='private';
assert.equal(picker.sync(form,product,v,0,String),1750);
assert.match(picker.details(product,demoDate,'16:00',4).info.poolLabel,/1,750/);
assert.doesNotMatch(recap.innerHTML+group.innerHTML,/Hotel transfer/);assert.equal(SFPool.demo().services.length,0);
console.log('Private and shared ticket summaries without default extras passed');
