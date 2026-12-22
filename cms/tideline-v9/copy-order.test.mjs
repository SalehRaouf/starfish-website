import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync('dist/Star-Fish-CMS.html','utf8'),storage=new Map();
const json=x=>JSON.parse(JSON.stringify(x));
function start(search=''){
 let rendered,admin,site;
 const node={dataset:{},classList:{add(){},remove(){},toggle(){}},style:{setProperty(){}},querySelector(){return node},setAttribute(){},removeAttribute(){}};
 const ctx=vm.createContext({URLSearchParams,URL,Response,FormData,Intl,crypto,structuredClone,console,MutationObserver:class{observe(){}},
 document:{documentElement:node,body:node,querySelector:()=>node,querySelectorAll:()=>[],addEventListener(){},write:x=>rendered=x},
 location:new URL('file:///Star-Fish-CMS.html'+search),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
 navigator:{language:'en',locks:{request:(k,fn)=>fn()}},fetch(){throw Error('Network')},addEventListener(){},history:{state:null},matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout(){},clearTimeout(){},I18N:{lang:'en',add(){}}});
 ctx.window=ctx;
 const run=src=>vm.runInContext(src,ctx);
 run(html.split('<script>')[1].split('</script>')[0]);
 for(const [,src] of rendered.matchAll(/<script>([\s\S]*?)<\/script>/g)){
  if(src.includes('function duplicateTrip('))admin=src;
  else if(src.includes('function checkoutPage('))site=src;
  else if(src.includes('function sfMigrate(')||src.includes('function sfIdentifiers(')||/globalThis\.SF(Pool|Inventory|TripPools)=/.test(src))run(src)
 }
 if(admin)run(admin.slice(0,admin.indexOf('(async()=>{try{const session='))+'\nuser={role:"owner"};lang="en";panel=()=>{};toast=()=>{};closeMenus=()=>{};');
 return {ctx,run,site}
}
const {ctx,run}=start();
await run('(async()=>{MODEL=await fetch("/api/schema").then(r=>r.json());({content:doc,revision}=await api("content"))})()');
const store=ctx.SFInventory;
const root=run('doc.collections'),trip=root.experiences[0],source=trip.id;
root.coupons.push({tours:[source]});
root.recommendationRows.push({...root.recommendationRows[0],id:'manual',allTrips:false,products:[source]});
trip.closedDates=[{date:'2030-01-02'}];trip.policy={type:'none'};
let s=await store.request();
const put=(kind,value)=>store.request({type:'save',kind,id:value.id,value,version:s.version});
s=await put('services',{products:[source],id:'cake',name:'Cake',needs:[],min:0,max:2,price:90});
const o=s.options.find(o=>o.product===source);
s=await put('options',{...o,marketPrice:500,bands:[{id:'adult',lo:18,hi:95,price:275,en:'Adult',ar:'بالغ'}],buffer:15,days:[1,2,3,4,5,6,0]});
const snapshot=json(s);
await run('duplicateTrip(0)');
const c=run('doc.collections'),copy=c.experiences.at(-1);
assert.notEqual(copy.id,source);assert.notEqual(copy.slug,trip.slug);assert.equal(copy.published,false);
assert.deepEqual(json(copy),{...json(trip),id:copy.id,slug:copy.slug,published:false});
assert.equal(c.coupons.at(-1).tours.at(-1),copy.id);assert.equal(c.recommendationRows[1].products.at(-1),copy.id);
s=await store.request();
const original=s.options.filter(x=>x.product===source),copies=s.options.filter(x=>x.product===copy.id);
assert.equal(copies.length,2);assert.deepEqual(json(s.bookings),snapshot.bookings);
copies.forEach((x,i)=>{assert.notEqual(x.id,original[i].id);assert.deepEqual(json(x),{...json(original[i]),id:x.id,product:copy.id})});
assert.ok(s.services.at(-1).products.includes(copy.id));
const modified=structuredClone(copies[0]);modified.adult=800;modified.bands[0].price=800;modified.slots[0].qty=22;
s=await put('options',modified);
assert.deepEqual(json(s.options.filter(x=>x.product===source)),snapshot.options.filter(x=>x.product===source));
assert.equal(s.options.find(x=>x.id===modified.id).adult,800);
console.log('PASS · independent option IDs, prices, dates, slots, shared resource links, services, coupons and no copied bookings');
const card={dataset:{key:'collections|recommendationRows|0'},querySelector:k=>k.includes('allTrips')?{}:null},box={};
ctx.card=card;ctx.box=box;
run('tab="Recommendation rows";rowOrderView({querySelector:()=>box},doc.collections.recommendationRows[0])');
assert.match(box.innerHTML,/Product order/);
run('I18N.lang=lang="ar";rowOrderView({querySelector:()=>box},doc.collections.recommendationRows[0])');
assert.match(box.innerHTML,/ترتيب المنتجات/);
assert.doesNotMatch(run('rowTools("collections|experiences",1,4)'),/data-move/);
assert.match(run('rowTools("collections|recommendationRows",1,4)'),/data-move/);
const change=(i,action,value)=>ctx.changeOrder({value,closest:k=>k==='li'?{dataset:{rankIndex:i}}:card},action);
const [a,b,d,e]=c.experiences.map(x=>x.id);
change(0,'down');change(3,'number',1);change(1,'unlink');
assert.deepEqual(json(c.recommendationRows[0].products),[e,a,d,copy.id]);
assert.equal(c.recommendationRows[0].allTrips,false);
change(null,'add',b);
assert.deepEqual(json(c.recommendationRows[0].products),[e,a,d,copy.id,b]);
assert.deepEqual(json(c.recommendationRows[1].products),[a,copy.id]);
c.recommendationRows[0].allTrips=true;
await run('save()');await run('api("publish","POST",{revision})');
for(const lang of ['en','ar']){
 const web=start('?site=1&lang='+lang);
 await web.run(web.site.replace('start();\n})();','await load();chrome();window.out=home();\n})();'));
 const ids=[...web.ctx.out.matchAll(/class="sf-card voyage" data-tour="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(ids,[e,a,d,b,a]);
}
console.log('PASS · arrow, position, unlink, relink, automatic/manual rows, publication, English & Arabic website card order');
const before=json(await store.request());
run('revision=-1');
await assert.rejects(run('duplicateTrip(0)'));
assert.deepEqual(json(await store.request()),before);
assert.equal(run('doc.collections.experiences.length'),5);
console.log('PASS · conflicting draft rolls back local inventory and copy');
