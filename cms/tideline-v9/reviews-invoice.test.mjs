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
async function run(action,authorized=true){
 let code,data;
 await service({method:action?'POST':'GET',url:'/?lang=ar',headers:authorized?{'x-sf-settings':'reviews'}:{},async *[Symbol.asyncIterator](){yield JSON.stringify({action,id})}},{setHeader(){},writeHead(n){code=n},end(d){assert.ok(!d.includes('test-key'));data=JSON.parse(d)}},!!action);
 return {code,data}
}
assert.equal((await run('enable',false)).code,403);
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
const track={scrollWidth:1300,clientWidth:800,scrollLeft:0,addEventListener(){},firstElementChild:{offsetWidth:250},scrollBy(x){this.scrollLeft+=x.left}};
const controls={children:[{},{}]};
const root={querySelector:s=>s==='.gr-list'?track:controls};
const app=src('app');
vm.runInContext(app.slice(app.indexOf('async function loadGuestReviews')),ctx);
ctx.showGuestReviews(root,data,false);
for(const s of ['35 reviews','Read All Reviews','Leave a Google Review','Guest','&lt;script>'])assert.ok(root.innerHTML.includes(s),s);
assert.ok(controls.children[0].disabled);controls.children[1].onclick();assert.equal(track.scrollLeft,268);
console.log('Google review controls, public gating, safe markup, navigation, invoice VAT and numbering passed');
