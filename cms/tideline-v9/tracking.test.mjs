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
