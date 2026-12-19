import {reviewsService} from './google-places.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const id='ChIJ_test_example';
let calls=0;
const service=reviewsService({GOOGLE_PLACES_API_KEY:'test-key'},async url=>{
 assert.ok(url.includes('/'+id+'?'));calls++;
 return Response.json({displayName:{text:'Sample'},rating:4.6,userRatingCount:35,reviews:[{rating:5,text:{text:'<script>'},authorAttribution:{displayName:'Guest'}}],googleMapsLinks:{reviewsUri:'https://maps.google.com/read',writeAReviewUri:'https://maps.google.com/write'}})
});
async function run(action,authorized=true,body=JSON.stringify({action,id}),type='application/json'){
 let code,data;
 await service({method:action?'POST':'GET',url:'/?lang=ar',headers:authorized?{'x-sf-settings':'reviews','content-type':type}:{},async *[Symbol.asyncIterator](){yield body}},{setHeader(){},writeHead(n){code=n},end(d){assert.ok(!d.includes('test-key'));data=JSON.parse(d)}},!!action);
 return {code,data}
}
assert.equal((await run('enable',false)).code,403);
for(const [body,status] of [['{',400],['[]',400],['null',400],['x'.repeat(1025),413],
 [JSON.stringify({action:'test',id:'bad id'}),400],[JSON.stringify({action:'enable',id,other:true}),400]]){
 assert.equal((await run('test',true,body)).code,status)
}
assert.equal((await run('test',true,'{}','text/plain')).code,415);
assert.equal(calls,0);
assert.equal((await run('test')).data.place.rating,4.6);
assert.deepEqual((await run()).data,{});
await run('enable');
const {data}=await run();assert.equal(data.userRatingCount,35);
await run('disable');assert.deepEqual((await run()).data,{});assert.equal(calls,3);
const src=name=>readFileSync('client/'+name+'.js','utf8');
const ctx=vm.createContext({document:{addEventListener(){}},esc:x=>String(x).replaceAll('<','&lt;'),ml:a=>a,window:{}});
vm.runInContext(src('sales').slice(src('sales').indexOf('function sampleInvoice')),ctx);
const v={prefix:'INV-',nextNumber:'21',currency:'AED',vatRate:'5',companyName:'<test>',footer:'note'};
const html=ctx.sampleInvoice(v,{},false);
assert.ok(html.includes('INV-21')&&html.includes('AED 238.10')&&html.includes('AED 11.90')&&!html.includes('<test>'));
assert.ok(!ctx.sampleInvoice({...v,vatRate:'0'}, {},false).includes('Before VAT'));
assert.ok(!src('sales').includes('/invoice-preview'));
// Execute the application closure: no global lang, ml or esc stand-ins.
for(const locale of ['en','ar']){
 const track={scrollWidth:1300,clientWidth:800,scrollLeft:0,addEventListener(){},firstElementChild:{offsetWidth:250},scrollBy(x){this.scrollLeft+=x.left}};
 const controls={children:[{},{}]};
 const root={dataset:{},isConnected:true,replaceChildren(){this.innerHTML=''},scrollIntoView(){},querySelector:s=>s==='.gr-list'?track:controls};
 let requests=0;
 const scope=vm.createContext({URLSearchParams,URL,AbortSignal,crypto,location:new URL('https://example.org/'),localStorage:{getItem(){},setItem(){}},
  document:{getElementById:()=>root,addEventListener(){},querySelector(){},querySelectorAll(){return []}},
  matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},
  async fetch(url){requests++;assert.ok(url.endsWith('?lang='+locale));return Response.json(data)}
 });
 scope.window=scope;
 await vm.runInContext(src('app').replace('start();\n})();', 'lang='+JSON.stringify(locale)+';window.loadWidget=loadGuestReviews;await loadGuestReviews();\n})();'),scope);
 for(const s of ['Guest','&lt;script&gt;',...(locale==='en'?['35 reviews','Read All Reviews','Leave a Google Review']:['آراء ضيوفنا','كل التقييمات','اكتب تقييمًا على جوجل'])])assert.ok(root.innerHTML.includes(s),s);
 assert.ok(controls.children[0].disabled);controls.children[1].onclick();assert.equal(track.scrollLeft,locale==='en'?268:-268);
 await scope.loadWidget();assert.equal(requests,1);
 delete root.dataset.locale;scope.fetch=async()=>Response.json({});scope.location.search='?sampleReviews=1';
 await scope.loadWidget();assert.equal(root.innerHTML,'');
 delete root.dataset.locale;scope.sfDashboard=true;
 await scope.loadWidget();assert.match(root.innerHTML,/gr-demo/);
 delete root.dataset.locale;scope.sfDashboard=false;scope.fetch=async()=>{throw Error('offline')};
 await scope.loadWidget();assert.equal(root.innerHTML,'');assert.equal(root.dataset.locale,undefined);
}
console.log('Google review validation, EN/AR widget, public gating, safe markup, navigation, invoice VAT and numbering passed');
