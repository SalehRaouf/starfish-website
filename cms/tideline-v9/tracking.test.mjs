import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(file,'utf8');
const ids={ga4:'G-TEST123456',meta:'123456789012345'};
for(const permissions of [{ga4:false,meta:false},{ga4:true},{meta:true},{ga4:true,meta:true},null]){
 const scripts=[],settings=[],foot={firstElementChild:{},querySelector:()=>null,append:b=>settings.push(b)};
 const doc={addEventListener(){},documentElement:{lang:'en'},querySelector:q=>q==='#foot'?foot:null,
 createElement:()=>({querySelectorAll:()=>[],showModal(){}}),body:{append(){}},head:{append:s=>scripts.push(s.src)}};
 const scope={document:doc,sfServer:true,URLSearchParams,location:{origin:'https://site.example',pathname:'/products/sea-safari',search:'?test=private',hash:''},
 localStorage:{getItem:()=>permissions?JSON.stringify({choice:permissions,ids}):null},fetch:async()=>({ok:true,json:async()=>ids})};
 scope.window=scope;
 vm.runInNewContext(read('client/tracking.js'),scope);
 await new Promise(r=>setImmediate(r));
 assert.equal(scripts.length,Number(!!permissions?.ga4)+Number(!!permissions?.meta));
 assert.equal(settings.length,1);
 scope.ocTrack('page_view');scope.ocTrack('lead',{email:'private'});scope.ocTrack('whatsapp');
 scope.location.pathname='/checkout';scope.ocTrack('page_view');
 if(permissions?.ga4)assert.deepEqual(Array.from(scope.dataLayer).filter(x=>x[0]==='event').map(x=>x[1]),['page_view','view_item','generate_lead','whatsapp_click']);
 if(permissions?.meta)assert.deepEqual(Array.from(scope.fbq.queue).filter(x=>x[0]==='track').map(x=>x[1]),['PageView','ViewContent','Lead','Contact']);
 assert.ok(!JSON.stringify([scope.dataLayer,scope.fbq?.queue]).includes('private'))
}
for(const sfServer of [false,true]){
 vm.runInNewContext(read('client/tracking.js'),{window:{sfServer},location:{search:'?preview=1'},URLSearchParams})
}
console.log('Local tag simulation passed for no consent, decline, GA4 only, Meta only, both and preview.');

for(const result of ['loaded','error','declined']){
 const cfg={gtm:'GTM-EXAMPLE',clarity:'abc123def4'},scripts=[],signals=[];
 const foot={firstElementChild:{},querySelector:()=>null,append(){}};
 const document={addEventListener(){},documentElement:{lang:'ar'},querySelector:q=>q==='#foot'?foot:null,
 createElement:()=>({}),head:{append:s=>{scripts.push(s.src);result==='loaded'?s.onload():s.onerror()}}};
 const scope={document,sfServer:true,URLSearchParams,location:{origin:'https://site.example',pathname:'/',search:'',hash:'#sf-check-00000000-0000-0000-0000-000000000000'},
 BroadcastChannel:class{postMessage(x){signals.push(x)}},
 localStorage:{getItem:()=>JSON.stringify({choice:{gtm:result!=='declined',clarity:result!=='declined'},ids:cfg})},fetch:async()=>({ok:true,json:async()=>cfg})};
 scope.window=scope;
 vm.runInNewContext(read('client/tracking.js'),scope);
 await new Promise(r=>setImmediate(r));
 assert.deepEqual(signals.filter(x=>x.result===result).map(x=>x.key),['gtm','clarity']);
 if(result==='declined'){assert.equal(scripts.length,0);continue}
 assert.deepEqual(scripts,['https://www.googletagmanager.com/gtm.js?id=GTM-EXAMPLE','https://www.clarity.ms/tag/abc123def4']);
 assert.equal(scope.clarity.q[0][1].ad_Storage,'denied');
 scope.ocTrack('lead',{email:'private'});
 assert.deepEqual(Array.from(scope.dataLayer,row=>row.event).filter(Boolean),['gtm.js','sf_page_view','sf_generate_lead']);
 assert.ok(!JSON.stringify(scope.dataLayer).includes('private'))
}
console.log('GTM, Clarity, consent, event filtering and script feedback simulations passed.');

for(const choice of [{tiktok:true},{snap:true},{snap:true,tiktok:true},{}]){
 const scripts=[],cfg={tiktok:'C1A2B3C4D5E6F7G8H9I0',snap:'12345678-1234-1234-1234-123456789abc'};
 const scope={document:{addEventListener(){},documentElement:{lang:'en'},querySelector:()=>({firstElementChild:{},querySelector:()=>true}),createElement:()=>({}),head:{append:s=>scripts.push(s.src)}},sfServer:true,URLSearchParams,location:{origin:'https://site.example',pathname:'/',search:'',hash:''},
 localStorage:{getItem:()=>JSON.stringify({choice,ids:cfg})},fetch:async()=>({ok:true,json:async()=>cfg})};
 scope.window=scope;vm.runInNewContext(read('client/tracking.js'),scope);
 await new Promise(r=>setImmediate(r));scope.ocTrack('lead');
 assert.equal(scripts.length,Object.keys(choice).length);
 if(choice.snap)assert.equal(scope.snaptr.queue.at(-1)[1],'SIGN_UP');
 if(choice.tiktok)assert.equal(scope.ttq.at(-1)[1],'SubmitForm');
}
const sender=vm.runInNewContext(read('worker/leads.js')+';sendLead',{URLSearchParams,AbortSignal});
const env={GA4_MP_SECRET:'test_only',META_CAPI_TOKEN:'test_only',META_GRAPH_VERSION:'v22.0'};
const settings={...ids,ga4On:true,metaOn:true,serverGa4:true,serverMeta:true};
const sends=[],mock=async(url,init)=>{sends.push(init.body);return {ok:true,json:async()=>({events_received:1})}};
await sender(env,'https://site.example',{},'test',settings,false,mock);
assert.equal(sends.length,0);
const res=await sender(env,'https://site.example',{...ids,ga:'123.1234567890',fbp:'fb.1.1234567890000.12345678',email:'private'},'test',settings,false,mock);
assert.equal(sends.length,2);assert.equal(res.ga4,'accepted');assert.equal(res.meta,'accepted');
assert.ok(!sends.join('').includes('private'));
console.log('Independent TikTok and Snapchat opt-ins plus simulated server lead dispatch passed.');
