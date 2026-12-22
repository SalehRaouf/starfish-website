import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const data=JSON.parse(readFileSync('client/review-data.json'));
const ctx=vm.createContext({structuredClone,crypto,console,I18N:{lang:'en'},doc:data['/api/admin/content'].content,MODEL:data['/api/schema'],esc:s=>String(s).replaceAll('<','&lt;').replaceAll('"','&quot;')});
for(const n of ['planning','reader','seo'])vm.runInContext(readFileSync('client/'+n+'.js','utf8'),ctx);
const r=ctx.SFReader;
const original={id:'t',slug:'new-t',title:{en:'New product',ar:''},published:false,booking:'inquiry',minGuests:1,maxGuests:12,pricing:[]};
const sample=r.analyse(r.sample);
const flatten=({body,common})=>Object.fromEntries([ ...Object.entries(common).filter(([,v])=>v.length===1).map(([k,v])=>[k,v[0]]),...Object.entries(body).flatMap(([l,t])=>Object.entries(t).map(([k,v])=>[k+'.'+l,v])) ]);
const draft=r.prepare(original,flatten(sample));
assert.equal(original.price,undefined);assert.equal(original.slug,'new-t');
assert.equal(draft.title.en,'Island Escape');assert.equal(draft.title.ar,'رحلة الجزر');assert.equal(draft.slug,'island-escape');
assert.equal(draft.included[0].text.en,'lunch and water');assert.equal(draft.included[0].text.ar,'الغداء والمياه');
assert.equal(draft.excluded[0].text.en,'Transfers');assert.equal(draft.category,'cruises');assert.equal(draft.days.length,7);
assert.equal(draft.price,350);assert.equal(draft.pricing[1].price,175);assert.equal(draft.pricing[2].price,0);
assert.equal(draft.maxGuests,10);assert.equal(draft.duration.en,'4 hours');assert.equal(draft.departures[1].end,'18:00');
assert.equal(draft.refundPolicy.type,'none');
assert.equal(r.analyse('Full refund up to 24 hours before departure.').common.seats,undefined);
assert.equal(r.analyse('Full refund up to 24 hours before departure.').common.policy,undefined);
const conflict=r.analyse('Adults 350 AED.\\nللبالغ ٣٢٠ درهم'.replace('\\n','\n'));
assert.equal(conflict.common.adult.join(','),'350,320');
assert.equal(r.analyse('Departure Monday to Friday').common.days[0],'1,2,3,4,5');
assert.equal(r.analyse('يوميا ما عدا الجمعة').common.days[0],'0,1,2,3,4,6');
assert.equal(r.analyse('Private boat AED 1,750').common.boat[0],'1750');
assert.equal(r.analyse('Adults 125 USD').common.adult,undefined);
assert.equal(r.analyse('Adults (12+) AED 250. Child (2-11) AED 95.').common.child[0],'95');
assert.throws(()=>r.prepare(original,{adult:'400',child:'-45'}));assert.throws(()=>r.prepare(original,{adult:'400'},true));
assert.throws(()=>r.prepare(original,{departures:'13:00, 13:00'}));assert.throws(()=>r.prepare(original,{seats:'6',minGuests:'8'}));
assert.equal(r.prepare(original,{'title.ar':'جولة'}).title.en,original.title.en);
assert.equal(r.prepare(original,{policy:'full'}).refundPolicy.type,'full');
assert.throws(()=>r.prepare(original,{mapLink:'data:text/html,abc'}));
for(const lang of ['ar','en']){
 const ctrl={source:{value:r.sample},pdf:{}},el={'.im-source':{},'.im-review':{hidden:true},'[type=submit]':{},'[data-read]':{},'[role=alert]':{},'[data-sample-text]':{},'.sx-main':{}};
 const views=['en','ar'].map(locale=>({dataset:{locale}}));
 const f={elements:ctrl,closest:()=>({classList:{add(){}}}),querySelector:q=>el[q],querySelectorAll:q=>q==='[data-locale]'?views:[]};
 let submit,marked=0;
 const product=structuredClone(original);
 Object.assign(ctx,{lang,SFStudio:{dialog:(name,body,callback)=>{submit=callback;assert.doesNotMatch(body,/name="language"/);return f},hasOptions:()=>false},panel(){},mark(){marked++},toast(){}});
 r.open(product);el['[data-read]'].onclick();
 const result=el['.im-review'];assert.match(result.innerHTML,/data-switch="ar"/);
 assert.equal(views.filter(v=>!v.hidden).length,1);assert.equal(views.find(v=>!v.hidden).dataset.locale,lang);
 result.onclick({target:{dataset:{switch:lang==='ar'?'en':'ar'}}});
 assert.equal(views.filter(v=>v.hidden).length,1);assert.equal(views.find(v=>v.hidden).dataset.locale,lang);
 assert.equal(marked,0);
 const selected=flatten(sample);selected['title.en']='Edited';selected['title.ar']='عنوان جديد';
 await submit(f,{getAll:()=>Object.keys(selected),get:name=>selected[name.slice(2)]});
 assert.equal(product.title.en,'Edited');assert.equal(product.title.ar,'عنوان جديد');assert.equal(marked,1)
}
console.log('Bilingual extraction, language switching, edits, rate conflicts, tiers, capacity, time slots and refunds passed.');

// Load the exact self-contained review file, save the draft, then publish it locally.
const file=readFileSync('dist/Star-Fish-CMS.html','utf8');
let html;const storage=new Map();
const browser=vm.createContext({structuredClone,URLSearchParams,URL,Response,Intl,crypto,console,
 MutationObserver:class{observe(){}},document:{write:x=>html=x,documentElement:{classList:{add(){}}},addEventListener(){}},
 location:new URL('https://admin.example/'),localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},navigator:{language:'en'},fetch(){throw Error('No network allowed')},addEventListener(){},setTimeout(){},clearTimeout(){}});
browser.window=browser;vm.runInContext(file.split('<script>')[1].split('</script>')[0],browser);
for(const [,code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))if(/function sfMigrate\(|globalThis.SF(Reader|Plan|Search)=/.test(code))vm.runInContext(code,browser);
const call=async(path,body,method='GET')=>{const res=await browser.fetch('/api/'+path,{method,body:JSON.stringify(body)});assert.ok(res.ok);return res.json()};
browser.MODEL=await call('schema');browser.I18N={lang:'en'};
const {content,revision}=await call('admin/content');browser.doc=content;
const trip=browser.SFReader.prepare(original,flatten(browser.SFReader.analyse(r.sample)));
trip.published=true;trip.image=content.collections.experiences[0].image;
content.collections.experiences.push(trip);
await call('admin/content',{content,revision},'PUT');
assert.equal((await call('content?lang=en')).collections.experiences.some(x=>x.id===trip.id),false);
await call('admin/publish',{revision:revision+1},'POST');
for(const l of ['en','ar']){
 const site=await call('content?lang='+l);
 const x=site.collections.experiences.find(x=>x.id===trip.id);
 assert.equal(x.title,draft.title[l]);assert.equal(x.cancellation,draft.cancellation[l]);
 assert.equal(x.pricing[0].price,350);
 const meta=browser.SFSearch.meta(site,'/products/'+x.slug,l,'');
 assert.equal(meta.desc,draft.summary[l]);assert.ok(meta.title.includes(x.title))
}
console.log('HTML save, preview isolation, publish and bilingual metadata passed.');
