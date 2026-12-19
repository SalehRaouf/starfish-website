import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const storage=new Map();
for(const [name,search] of [['CMS',''],['CMS','?site=1'],['Website','']]){
 const html=readFileSync('dist/Star-Fish-'+name+'.html','utf8');
 let rendered;
 const scope=vm.createContext({URLSearchParams,URL,Response,crypto,MutationObserver:class{observe(){}},document:{write:x=>rendered=x,documentElement:{classList:{add(){}}},addEventListener(){}},location:{search,href:'file:///Star-Fish.html'+search},fetch(){throw Error('External request')},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
 scope.window=scope;
 vm.runInContext(html.split('<script>')[1].split('</script>')[0],scope);
 const cms=name==='CMS'&&!search;
 assert.equal(rendered.includes('id="app"'),cms);
 assert.equal(rendered.includes('id="main"'),!cms);
 for(const [,src] of rendered.matchAll(/<script>([\s\S]*?)<\/script>/g)){
  const script=new vm.Script(src);
  if(src.includes('function sfIdentifiers(')||src.includes('function sfMigrate('))script.runInContext(scope)
 }
 const request=async(path,method='GET',body)=>{const r=await scope.fetch(path,{method,body:JSON.stringify(body)});assert.equal(r.ok,true);return r.json()};
 const content=await request('/api/content?lang=en');
 assert.equal(content.collections.experiences.length,4);
 assert.ok(content.collections.experiences.every(x=>x.booking==='inquiry'));
 assert.ok((await request('/api/content?lang=ar')).dir==='rtl');
 if(cms){
  await request('/api/admin/tracking','PUT',{ga4:'G-TEST12345',ga4On:true});
  assert.equal((await request('/api/admin/tracking')).ga4,'G-TEST12345');
  assert.deepEqual(Object.keys(await request('/api/tracking')),[]);
  assert.ok(rendered.includes('Check ID format'));
 }else{
  assert.ok(rendered.includes('sf-contact-page'));
  const id=crypto.randomUUID();
  await request('/api/forms/bookingRequest','POST',{requestId:id,fields:{name:'Test',item:'experiences/sea-safari',guests:2,email:'test@example.org',preferredContact:'email'}});
  assert.ok((await request('/api/admin/enquiries')).some(x=>x.id===id))
 }
}
console.log('Both review exports passed script parsing, navigation template, request modes, languages and local storage tests.');
const read=file=>readFileSync('client/'+file,'utf8');
for(const lang of ['en','ar']){
 const ctx=vm.createContext({I18N:{lang},document:{addEventListener(){}},esc:x=>x||'',api:async()=>({live:false})});
 vm.runInContext(read('tracking-admin.js'),ctx);
 await vm.runInContext('loadTracking()',ctx);
 const markup=vm.runInContext('trackingPanel()',ctx);
 for(const field of ['ga4','meta','gtm','clarity','ga4On','metaOn','gtmOn','clarityOn'])assert.ok(markup.includes('name="'+field+'"'));
 for(const domain of ['tagmanager.google.com','analytics.google.com','clarity.microsoft.com','business.facebook.com'])assert.ok(markup.includes(domain));
 assert.ok(markup.includes(lang==='ar'?'فحص المعرّفات':'Check ID format'))
}
console.log('Dashboard controls present in English and Arabic.');
for(const lang of ['en','ar']){
 const ctx=vm.createContext({trLabel:(en,ar)=>lang==='en'?en:ar,document:{addEventListener(){}}});
 vm.runInContext(read('tracking-options.js'),ctx);
 const markup=vm.runInContext('tcProviderOptions({live:false})',ctx);
 assert.equal(markup.match(/scope="row"/g).length,4);
 assert.equal(markup.match(/scope="col"/g).length,5);
 assert.equal(markup.match(/<code dir="ltr">/g).length,16);
 assert.match(markup,/id="tc-lead-test"[^>]+disabled/);
 assert.equal(vm.runInContext("tcAvailability({live:true,providers:{ga4:true},ga4:'G-TEST12345',ga4On:true,serverGa4:true})",ctx),'');
}
console.log('Arabic and English event maps and server test states passed.');
