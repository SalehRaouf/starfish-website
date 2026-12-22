import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(file,'utf8');
const names=['page_view','view_item','whatsapp','lead'];
const cases=Array.from({length:16},(_,n)=>Object.fromEntries(names.map((k,i)=>[k,Boolean(n&(1<<i))])));
const ids={ga4:'G-ABCDEF12',meta:'123456789',gtm:'GTM-ABCDEF',snap:'12345678-1234-1234-1234-123456789abc',tiktok:'C1A2B3C4D5E6F7G8H9I0'};
const html=read('dist/Star-Fish-CMS.html');
const norm=x=>JSON.parse(JSON.stringify(x));
for(const lang of ['en','ar']){
 let rendered,submit;
 const storage=new Map(),scope=vm.createContext({
  Response,URL,URLSearchParams,MutationObserver:class{observe(){}},I18N:{lang},busy:false,fullAccess:()=>true,
  location:new URL('file:///Star-Fish-Smart-CMS.html'),fetch(){throw Error('Network access in preview')},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  document:{write:s=>rendered=s,documentElement:{classList:{add(){}}},addEventListener(type,fn){if(type==='submit')submit=fn}},
  esc:x=>x,toast(msg){throw Error(msg)}
 });
 scope.window=scope;
 scope.api=async(path,method,body)=>{
  const r=await scope.fetch('/api/admin/'+path,{method,body:JSON.stringify(body)});
  assert.ok(r.ok);return r.json()
 };
 const run=src=>vm.runInContext(src,scope);
 run(html.split('<script>')[1].split('</script>')[0]);
 for(const [,src] of rendered.matchAll(/<script>([\s\S]*?)<\/script>/g)){
  if(/function (sfMigrate|sfIdentifiers|trackingPanel|tcProviderOptions)\(/.test(src))run(src)
 }
 await run('loadTracking()');
 assert.match(run('sfTrackingHelp()'),lang==='ar'?/الأحداث والخصوصية/:/Events and privacy/);
 const elements={serverga4:{checked:false},servermeta:{checked:false}},status={style:{}};
 for(const k of run('tcKeys()')){
  elements[k]={value:ids[k]||'',removeAttribute(){}};
  elements[k+'On']={checked:!!ids[k]}
 }
 for(const events of cases){
  for(const key of names)elements['event_'+key]={checked:events[key]};
  await submit({target:{id:'trk-form',elements,querySelector:()=>status},preventDefault(){}});
  await run('loadTracking()');
  assert.deepEqual(norm(run('trk.events')),events);
  const markup=run('trackingPanel()');
  assert.equal(markup.match(/role="switch"/g).length,4);
  for(const key of names)assert.equal(markup.includes('name="event_'+key+'" checked'),events[key]);
  assert.deepEqual(await (await scope.fetch('/api/tracking')).json(),{});
 }
}
console.log('CMS HTML · bilingual switches, guide and 16 save/reload combinations per language passed');
const sender=vm.runInNewContext(read('worker/leads.js')+';sendLead',{URLSearchParams,AbortSignal});
const calls=[];
await sender({GA4_MP_SECRET:'mock',META_CAPI_TOKEN:'mock',META_GRAPH_VERSION:'v22.0'},'https://site.example',{...ids,ga:'123.1234567890',fbp:'fb.1.1234567890000.12345678'},'test',{...ids,ga4On:true,metaOn:true,serverGa4:true,serverMeta:true,events:{lead:false}},false,async()=>{calls.push(1)});
assert.equal(calls.length,0);
for(const events of cases){
 let clicked;
 const choice=Object.fromEntries(Object.keys(ids).map(k=>[k,true]));
 const scope={sfServer:true,URLSearchParams,location:{origin:'https://site.example',pathname:'/products/sea-safari',search:'',hash:''},
  document:{cookie:'',addEventListener(k,f){if(k==='click')clicked=f},querySelector:()=>({firstElementChild:{},querySelector:()=>true}),head:{append(){}},createElement:()=>({})},
  localStorage:{getItem:()=>JSON.stringify({choice,ids})},fetch:async()=>({ok:true,json:async()=>({...ids,events})})};
 scope.window=scope;vm.runInNewContext(read('client/tracking.js'),scope);
 await new Promise(r=>setImmediate(r));
 scope.ocTrack('page_view');clicked({target:{closest:()=>true}});scope.ocTrack('lead');
 assert.equal(!!scope.sfLeadInfo(),events.lead);
 const active=values=>values.filter((_,i)=>events[names[i]]);
 const ga=active(['page_view','view_item','whatsapp_click','generate_lead']);
 assert.deepEqual(Array.from(scope.dataLayer).filter(x=>x[0]==='event').map(x=>x[1]),ga);
 assert.deepEqual(Array.from(scope.dataLayer,x=>x.event).filter(x=>x?.startsWith('sf_')),ga.map(k=>'sf_'+k));
 assert.deepEqual(Array.from(scope.fbq.queue).filter(x=>x[0]==='track').map(x=>x[1]),active(['PageView','ViewContent','Contact','Lead']));
 assert.deepEqual(Array.from(scope.ttq,x=>x[0]==='page'?'page':x[1]),active(['page','ViewContent','Contact','SubmitForm']));
 assert.deepEqual(Array.from(scope.snaptr.queue).filter(x=>x[0]==='track').map(x=>x[1]),active(['PAGE_VIEW','VIEW_CONTENT','CUSTOM_EVENT_1','SIGN_UP']));
}
console.log('16 provider combinations · independent browser events and disabled server lead dispatch passed');
