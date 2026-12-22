import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const saved=new Map(),publicData=new Map();
async function run(cms,lang,mode){
 const page=readFileSync('dist/Star-Fish-'+(cms?'CMS':'Website')+'.html','utf8'),storage=cms?saved:publicData;
 let rendered;
 const node={dataset:{},classList:{add(){},toggle(){},remove(){}},setAttribute(){},querySelector:()=>({}),style:{setProperty(){}}};
 const scope=vm.createContext({structuredClone,URLSearchParams,URL,Response,Intl,crypto,console,MutationObserver:class{observe(){}},document:{write:x=>rendered=x,documentElement:node,body:node,querySelector:()=>node,querySelectorAll:()=>[],addEventListener(){}},location:new URL('https://'+(cms?'admin':'visitor')+'.example/?site=1&lang='+lang),fetch(){throw Error('External request')},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},navigator:{language:lang},addEventListener(){},history:{state:null},matchMedia:()=>({matches:false,addEventListener(){}}),setTimeout(){},clearTimeout(){}});
 scope.window=scope;
 vm.runInContext(page.split('<script>')[1].split('</script>')[0],scope);
 for(const [,src] of rendered.matchAll(/<script>([\s\S]*?)<\/script>/g)){
 if(src.includes('globalThis.SF')||src.includes('function sfMigrate(')||src.includes('function sfIdentifiers('))vm.runInContext(src,scope)
 }
 const request=async(path,method='GET',body)=>{const r=await scope.fetch('/api/'+path,{method,body:JSON.stringify(body)});assert.ok(r.ok);return r.json()};
 if(mode==='publish'){
 const {revision,content}=await request('admin/content');
 content.collections.experiences[0].booking='online';
 await request('admin/content','PUT',{revision,content});
 assert.equal((await request('content?lang=en')).collections.experiences[0].booking,'inquiry');
 assert.equal((await scope.fetch('/api/admin/publish',{method:'POST',body:JSON.stringify({revision:revision+1})})).status,409);
 content.collections.experiences[0].booking='inquiry';
 await request('admin/content','PUT',{revision:revision+1,content});
 await request('admin/publish','POST',{revision:revision+2});
 }
 for(const [,src] of rendered.matchAll(/<script>([\s\S]*?)<\/script>/g))if(src.includes('function checkoutPage(')){
 await vm.runInContext(src.replace('start();\n})();',`await load();chrome();const first=availableTrips()[0];
 window.qa={pages:[home(),tripsPage(),aboutPage(),legal('terms'),legal('privacy'),contactDeck(C.pages.home.contact)],trips:availableTrips().map(x=>itemPage('experiences',x)),mode:first.booking,price:tierSum(tiersOf(sellColl('experiences'),first),{adult:2,child:1,infant:1}),grid:[]};
 for(const n of [4,5,7,8])for(const layout of ['grid','slides'])window.qa.grid.push([n,layout,rowHtml({layout,title:'Test'},Array(n).fill(first),'test').includes('data-scroll=')]);
 const date=addDays(today(),4);
 const ln={collection:'experiences',id:'sea-safari',qty:1,time:'09:00',date,tiers:{adult:2,child:1},pool:{poolOption:'safari',poolAmounts:{},poolUnits:1}};
 cart=[ln];window.qa.total=cartLines()[0]?.price;window.qa.basket=checkoutPage();
 history.state={selection:ln};window.qa.one=checkoutPage(['selection']);history.state=null;
 
 cart=[{collection:'experiences',id:first.id,date,qty:1,time:'09:00',tiers:{adult:2,child:1,infant:1}}];
 window.qa.cart=cartLines().length;window.qa.checkout=checkoutPage();window.qa.ordinary=esc("O'Neil & Sons <Family>");window.qa.direct=checkoutPage(['experiences',first.id,date,1,'adult:2,child:1,infant:1','09:00']);
 if(first.booking==='online'){
 const second=availableTrips()[1];second.booking='online';
 cart.push({collection:'experiences',id:second.id,date,qty:1,time:'16:00',tiers:{adult:1}});
 window.qa.multi=[cartLines().map(l=>l.price),checkoutPage().match(/data-drop=/g)?.length];
 second.soldOut=true;window.qa.sold=cartLines().length;
 cart[0].tiers={adult:11};window.qa.over=cartLines().length;
 cart[0].tiers={adult:0,child:1};window.qa.child=cartLines().length;
 }
 })();`),scope)
 }
 const q=scope.qa;
 assert.equal(q.total,undefined);assert.ok(q.trips.every(t=>!t.includes('data-book-cart')));
 
 assert.equal(q.ordinary,"O&#39;Neil &amp; Sons &lt;Family&gt;");if(q.multi)console.log('two trips, sold remaining, over limit, children alone',q.multi,q.sold,q.over,q.child);
 assert.ok(q.pages.every(v=>v.length>100));assert.equal(q.trips.length,4);
 console.log(cms?'CMS preview':'visitor',lang,q.mode,q.trips.map(x=>x.includes('data-book-cart')),q.price,q.cart,q.checkout.includes('sf-buy'),q.direct.includes('sf-buy'),q.grid.map(x=>Number(x[2])).join(''));
 if(cms&&lang==='en'&&mode==='inquiry'){
  for(const preferredContact of ['email','whatsapp']){
   const requestId=crypto.randomUUID();
   for(let i=0;i<2;i++)await request('forms/bookingRequest','POST',{requestId,fields:{name:"QA Demo",email:'qa@example.org',whatsapp:'+12025550111',item:'experiences/sea-safari',guests:2,preferredContact}});
   const rows=(await request('admin/enquiries')).filter(x=>x.id===requestId);assert.equal(rows.length,1);assert.equal(rows[0].payload.preferredContact,preferredContact)
  }
  console.log('Both channel labels and duplicate IDs passed')
 }
 if(!cms){
  assert.ok(q.trips[0].includes('data-pool-pick')&&q.trips[1].includes('data-pool-pick'));
  assert.ok(q.trips[2].includes('data-pool-pick')&&!q.trips[2].includes('data-book-cart'));
  console.log(q.trips[0].match(/<select data-pool-pick.*?<\/select>/)?.[0]);
 }
}
for(const lang of ['en','ar'])await run(true,lang,'inquiry');
await run(true,'en','publish');await run(true,'ar','online');
for(const lang of ['en','ar'])await run(false,lang,'inquiry');
