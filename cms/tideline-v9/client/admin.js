let csrfToken="", overviewNew=0, unreadEnquiries=0, pendingRecoveries=0, recoveryRequests=[];
'use strict';
// Original CMS dashboard. Every tab, field and list is generated from the project model (/api/schema).
let MODEL,doc,revision=0,user,published,dirty=false,tab='Overview',media=[],inbox=[],history=[],busy=false,liveDoc=null,users={owner:[],members:[]},activity=[];
let contactFilter='';
if(window.sfProductDemo&&!location.hash)tab='Products';
if(location.hash==='#resources'&&window.sfDashboard)tab='Shared resources';
if(location.hash==='#requests')tab='Requests';
if(location.hash==='#carts')tab='Payments';
if(location.hash==='#rows')tab='Recommendation rows';
if(location.hash==='#about')tab='About us';if(location.hash==='#home')tab='Home page';if(['#coast','#gallery'].includes(location.hash))tab='Gallery';if(location.hash==='#products')tab='Products';if(location.hash==='#settings')tab='Settings';
async function duplicateTrip(index){
 const L=rqText;
 closeMenus();
 while(autoSaving)await new Promise(resolve=>setTimeout(resolve,50));
 const original=doc, draft=structuredClone(original), data=draft.collections, items=data.experiences;
 const source=items[index],limit=MODEL.collections.find(c=>c.key==='experiences').maxItems;
 if(!source||items.length>=limit)throw Error(L('Product limit reached.','وصلت إلى الحد الأقصى للمنتجات.'));
 const copy=structuredClone(source);
 do{copy.id=newId()}while(items.some(x=>x.id===copy.id));
 const root=(source.slug||'trip').slice(0,65).replace(/-+$/,'')+'-copy';
 copy.slug=root;
 for(let n=2;items.some(x=>x.slug===copy.slug);n++)copy.slug=root+'-'+n;
 copy.published=false;
 items.push(copy);
 for(const c of data.coupons||[])if(c.tours?.includes(source.id))c.tours.push(copy.id);
 for(const row of data.recommendationRows||[])if(!row.allTrips&&row.products?.includes(source.id))row.products.push(copy.id);
 const persist=async()=>{
  doc=draft;
  try{await save()}catch(e){doc=original;if(dirty)scheduleAutosave();throw e}
 };
 const main=document.querySelector('main.workspace');
 if(main)main.inert=true;
 try{
  if(window.SFInventory){
   const state=await SFInventory.request();
   const action={type:'duplicateProduct',source:source.id,product:copy.id,version:state.version};
   await SFInventory.request(action,SFInventory.local?persist:undefined);
   if(!SFInventory.local)await persist()
  }else await persist()
 }finally{if(main)main.inert=false}
 collectionSearch.experiences='';
 justAdded='collections|experiences|'+(items.length-1);
 panel();
 toast(L('Draft copy saved. Bookings stay with the original.','تم حفظ النسخة كمسودة. الحجوزات تظل مرتبطة بالأصل.'))
}

function rowOrderView(card,row){
 const box=card.querySelector('.sf-order'),L=rqText;
 if(!box)return;
 const products=doc.collections.experiences,list=sfRowProducts(row,products);
 const used=new Set(list.map(p=>p.id)),other=products.filter(x=>!used.has(x.id));
 const name=x=>esc(x.title?.[lang]||tr(x.title)||x.slug||x.id);
 const edit=canEdit(),disable=edit?'':'disabled';
 const actions=(x,i)=>{
  const arrow=(up,label,block)=>`<button type="button" data-rank="${up?'up':'down'}" ${block?'disabled':disable} aria-label="${label} · ${name(x)}" title="${label}"><svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="${up?'M5 15l7-7 7 7':'M5 9l7 7 7-7'}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
  return arrow(true,L('Move up','لأعلى'),!i)+arrow(false,L('Move down','لأسفل'),i===list.length-1)+`<button type="button" data-rank="unlink" ${disable} title="${L('Remove from this row only','إزالة من هذا الصف فقط')}" aria-label="${L('Unlink','إزالة من الصف')} · ${name(x)}"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`
 };
 box.innerHTML=`<div class="sf-rank-header"><strong>${L('Product order','ترتيب المنتجات')} <span>${list.length}</span></strong>
 ${other.length?`<select data-rank-add aria-label="${L('Add product','إضافة منتج')}" ${disable}><option value="">＋ ${L('Add product','إضافة منتج')}</option>${other.map(x=>`<option value="${esc(x.id)}">${name(x)} · ${esc(x.slug)}</option>`).join('')}</select>`:''}</div>
 <p>${L('Enter a position or use the arrows. Changes apply only to this row.','اكتب رقم الترتيب أو استخدم الأسهم. التغيير يخص هذا الصف فقط.')}</p>
 ${row.allTrips?`<p>${L('New products join automatically. Removing one switches this row to manual selection.','تُضاف المنتجات الجديدة تلقائيًا. إزالة أي منتج تحوّل الصف للاختيار اليدوي.')}</p>`:''}
 <ol>${list.map((x,i)=>`<li data-rank-index="${i}">
 <input type="text" data-rank-number maxlength="3" value="${i+1}" inputmode="numeric" ${disable} aria-label="${L('Position','ترتيب')} · ${name(x)}">
 <img loading="lazy" src="${esc(x.image||'/assets/placeholder.webp')}" alt="">
 <div><b dir="auto">${name(x)}</b><small><bdi dir="ltr">/${esc(x.slug||x.id)}</bdi>${x.published===false?` <em>${L('Draft','مسودة')}</em>`:''}</small></div>
 ${actions(x,i)}</li>`).join('')}</ol>
 ${!list.length?`<p>${L('Add a product to start this row.','أضف منتجًا لبدء الصف.')}</p>`:''}`;
}
function changeOrder(t,action){
 const card=t.closest('.coll-item'),r=getPath(card.dataset.key);
 if(!canEdit()||busy||tab!=='Recommendation rows')return;
 const ids=sfRowProducts(r,doc.collections.experiences).map(x=>x.id);
 const i=Number(t.closest('li')?.dataset.rankIndex);
 let j=i;
 if(action==='add'){
  if(!t.value||ids.includes(t.value))return;
  ids.push(t.value);j=ids.length-1
 }else if(!ids[i])return;
 else if(action==='unlink'){
  r.allTrips=false;
  card.querySelector('[data-path$="|allTrips"]').checked=false;
  ids.splice(i,1);j=Math.min(i,ids.length-1)
 }else{
  j=action==='up'?i-1:action==='down'?i+1:Number(String(t.value).trim().replace(/[٠-٩]/g,n=>'٠١٢٣٤٥٦٧٨٩'.indexOf(n)))-1;
  if(!Number.isInteger(j)||j<0||j>=ids.length||i===j){
   if(t.tagName==='INPUT')t.value=i+1;
   return
  }
  ids.splice(j,0,...ids.splice(i,1))
 }
 r.products=ids;mark();syncRows(card);
 const line=card.querySelector('[data-rank-index="'+j+'"]');
 const focus=line?.querySelector('[data-rank="'+action+'"]:enabled')||line?.querySelector('input')||card.querySelector('[data-rank-add]');
 focus?.focus({preventScroll:true});focus?.scrollIntoView({block:'nearest'});
}
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.matches?.('[data-rank-number]')){e.preventDefault();e.target.blur()}
});
function syncRows(only){
 document.querySelectorAll('details[data-key^="collections|recommendationRows|"]').forEach(el=>{
  if(only&&el!==only)return;
  const r=getPath(el.dataset.key);if(!r)return;
  const count=sfRowProducts(r,doc.collections.experiences).filter(x=>x.published!==false).length;
  const select=el.querySelector('[data-path$="|layout"]'),L=rqText;
  if(!select)return;
  rowOrderView(el,r);
  select.disabled=count<8||!canEdit();
  select.closest('label').hidden=count<8;
  let hint=el.querySelector('.sf-mode');
  if(!hint){hint=document.createElement('div');hint.className='sf-mode';select.closest('label').before(hint)}
  hint.setAttribute('role','status');hint.setAttribute('data-no-tr','');
  hint.textContent=count+L(' published · ',' منشور · ')+(count===0?L('No trips to display','لا توجد رحلات للعرض'):count<=4?L('Single row, no arrows','صف واحد بدون أسهم'):count<8?L('Carousel with arrows · Grid available from 8 trips','عرض متحرك بأسهم · الشبكة متاحة من ٨ رحلات'):r.layout==='grid'?L('Grid · Four per row on desktop','شبكة · أربع رحلات في الصف على الكمبيوتر'):L('Carousel with arrows','عرض متحرك بأسهم'));
 })
}
let lang='',formFilter='',statusFilter='',inboxSort='received',collectionSearch={},justAdded=null;
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fullAccess=()=>['owner','admin'].includes(user?.role||'viewer');
const canEdit=()=>['owner','admin','editor'].includes(user?.role);
const ICON={search:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',cal:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',bell:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0"/></svg>',lock:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',out:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>'};
const locales=()=>MODEL.locales.map(l=>l.code),defLang=()=>MODEL.locales[0].code,multi=()=>MODEL.locales.length>1;
const dirOf=code=>MODEL.locales.find(l=>l.code===code)?.dir||'ltr';
const translatable=f=>f.translate&&multi()&&['text','textarea','richtext'].includes(f.type);
const tr=v=>v&&typeof v==='object'&&!Array.isArray(v)?(v[defLang()]||Object.values(v).find(Boolean)||''):v??'';
const productTaxonomies=['Product categories'];
const pageTab=p=>p.label,collTab=c=>c.label;
const tabs=()=>['Overview',...MODEL.pages.map(pageTab),...MODEL.collections.map(collTab),...(MODEL.forms.length?['Requests']:[]),...(window.sfDashboard&&fullAccess()?['Shared resources','Additional services','Bookings']:[]),'Reviews',...(MODEL.quotes&&user?.role!=='viewer'?['Quotations']:[]),...(MODEL.payments?['Payments']:[]),'Media library','Tracking','Settings','History','Users & access'];
const visibleTabs=()=>tabs().filter(t=>fullAccess()||!['Requests','Payments','Settings','Users & access','Tracking'].includes(t));
let pay={orders:[],setup:null},payFilter='',justLink=null;
const EXP={BHD:3,IQD:3,JOD:3,KWD:3,LYD:3,OMR:3,TND:3,JPY:0,KRW:0};const money=(minor,c)=>{const e=EXP[c]??2;try{return new Intl.NumberFormat('en',{style:'currency',currency:c,minimumFractionDigits:e,maximumFractionDigits:e}).format(minor/10**e)}catch{return (minor/10**e).toFixed(e)+' '+c}};
const PAY_LABEL={awaiting:'Awaiting payment',pending:'In checkout',paid:'Paid',failed:'Failed',cancelled:'Cancelled',refunded:'Refunded',void:'Link cancelled',review:'Needs review'};
const payOf=id=>pay.orders.find(o=>o.id===id);
const STATUSES=()=>[...new Set(MODEL.forms.flatMap(f=>f.statuses))];
const intro=t=>{const p=MODEL.pages.find(x=>x.label===t),c=MODEL.collections.find(x=>x.label===t);
 if(p)return 'Every section of the '+p.label.toLowerCase()+', in the order visitors see it. Drag a section to change its place; hide it to take it off the website without losing its content.';
 if(c)return c.help||('Add, edit, reorder and remove '+c.label.toLowerCase()+'. Publish to update the website preview.');
 return ({'Shared resources':I18N.lang==='ar'?'أدر السعة المشتركة بين خيارات الرحلات والخدمات الإضافية.':'Manage shared capacity across trip options and extras.', 'Reviews':(I18N.lang==='ar'?'إدارة تقييمات جوجل على الصفحة الرئيسية':'Manage Google Maps reviews on the homepage.'),'Tracking':I18N.lang==='ar'?'إدارة خدمات التحليل والإعلانات وموافقة الزوار واختبار الاتصال.':'Manage analytics, advertising, visitor consent and connection tests.','Overview':'Your website at a glance. Edit, then Save draft → Preview → Publish.','Import website':'Bring an existing website under this dashboard: move its content into your sections, or keep its design and edit its text, photos and links here.','Imported pages':'Pages kept from an imported website, with their original look. Edit their text, photos and links, then publish.','Quotations':'Quotes for your business clients: build them here, send a private link, and the client accepts online. Turn a request from the Requests into a quotation with one click.','Payments':'Orders, carts, customers and invoices. Payments are confirmed by the gateway itself, never by the visitor’s browser.','Requests':'Messages sent from the website forms. Status and private notes save immediately and are never shown to visitors.','Media library':'Upload photos and documents, then choose where each one appears. Uploading alone does not change the website.','Settings':'Business details, contact information, social links, legal pages and the search description.','History':'Every publication is kept. Restore any version to your draft, review it and publish again.','Users & access':'Give each team member the access they need. Changes apply immediately; no publishing is needed.'})[t]||''};
// A page's sections in the order the client chose (the first one, the hero, always stays first).
const pageSecs=p=>{const o=doc?.order?.[p.key]||[];return [...p.sections].sort((a,b)=>{const i=o.indexOf(a.key),j=o.indexOf(b.key);return (i<0?1e3+p.sections.indexOf(a):i)-(j<0?1e3+p.sections.indexOf(b):j)})};
const getPath=path=>path.split('|').reduce((o,k)=>o?.[k],doc);
function setPath(path,value,code){const parts=path.split('|');let o=doc;for(const k of parts.slice(0,-1))o=o[k];const last=parts.at(-1);if(code){if(!o[last]||typeof o[last]!=='object')o[last]={};o[last][code]=value}else o[last]=value;mark()}
const newId=()=>Math.random().toString(36).slice(2,10);
function emptyValue(f){if(f.type==='list'||f.type==='references')return [];if(f.type==='weekdays')return [0,1,2,3,4,5,6];if(f.type==='number')return f.min??0;if(f.type==='boolean')return false;if(translatable(f))return Object.fromEntries(locales().map(l=>[l,'']));return ''}
function blankItem(fields){return {id:newId(),...Object.fromEntries(fields.map(f=>[f.key,f.default!==undefined&&f.type!=='list'&&!(f.default&&typeof f.default==='object')?(translatable(f)?Object.fromEntries(locales().map((l,i)=>[l,i?'':f.default])):f.default):emptyValue(f)]))}}
// Where a list path points in the model, so nested lists know their fields.
function fieldsAt(path){const p=path.split('|');let fields=null,i=0;
 if(p[0]==='pages'){fields=MODEL.pages.find(x=>x.key===p[1]).sections.find(x=>x.key===p[2]).fields;i=3}
 else if(p[0]==='collections'){fields=MODEL.collections.find(x=>x.key===p[1]).fields;i=3}
 else if(p[0]==='settings'){fields=MODEL.settings.fields;i=1}
 for(;i<p.length;i++){const f=fields.find(x=>x.key===p[i]);if(!f)continue;if(f.type==='list'){fields=f.fields;i++}}
 return fields}
function mediaLabel(url){if(!url)return 'None';if(url.startsWith('/assets/'))return 'Built-in · '+url.split('/').pop();if(url.startsWith('https://'))return 'External photo';return media.find(x=>'/api/media/'+x.id===url)?.name||'Uploaded file'}
// Every image or file placement in the content, with a readable name.
function placements(content){const out=[];const visit=(fields,obj,label,path)=>{for(const f of fields){const v=obj?.[f.key];if(f.type==='image'||f.type==='file')out.push({path:path+'|'+f.key,label:label+' · '+f.label,url:v||'',kind:f.type});if(f.type==='list'&&Array.isArray(v))v.forEach((it,i)=>visit(f.fields,it,label+' · '+f.label+' '+(i+1),path+'|'+f.key+'|'+i))}};
 for(const p of MODEL.pages)for(const s of p.sections)visit(s.fields,content.pages[p.key][s.key],p.label+' · '+s.label,`pages|${p.key}|${s.key}`);
 for(const c of MODEL.collections)content.collections[c.key].forEach((it,i)=>visit(c.fields,it,c.singular+' · '+tr(it[c.titleField]),`collections|${c.key}|${i}`));
 visit(MODEL.settings.fields,content.settings,'Settings','settings');return out}
const usageText=(content,url)=>{const p=placements(content).filter(x=>x.url===url).map(x=>x.label);return p.length?p.join(' · '):'Not used'};
async function api(path,method='GET',data){const res=await fetch('/api/admin/'+path,{method,headers:data instanceof FormData?{'X-CSRF-Token':csrfToken}:{'Content-Type':'application/json','X-CSRF-Token':csrfToken},body:data===undefined?undefined:data instanceof FormData?data:JSON.stringify(data)});let result=await res.json();if(!res.ok)throw Object.assign(Error(result.error||'Request failed'),{status:res.status,issues:result.issues,fields:result.fields});return result}
let toastTimer;function toast(msg,kind){const el=$('#toast');kind??='ok';el.className='toast-'+kind;el.innerHTML='<span></span><button type="button" aria-label="Dismiss">×</button>';el.firstChild.textContent=msg;el.style.display='flex';el.setAttribute('role',kind==='error'?'alert':'status');el.lastChild.onclick=()=>{el.style.display='none'};clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='none',kind==='error'?12000:5000)}
function mark(){dirty=true;$('.savebar')?.removeAttribute('hidden');const s=$('#save-state');if(s){s.textContent='Unsaved changes';s.classList.add('dirty')}scheduleAutosave()}
// Autosave: the draft is saved a few seconds after the last edit (never the live website; Publish stays a separate step).
// Edits made while a save is on its way are kept and saved next. Errors keep the edits on screen and say why.
let autoTimer=null,autoSaving=false,autoBlocked='';
function autoState(text,cls){const s=$('#save-state');if(s){s.textContent=text;s.classList.toggle('dirty',cls==='dirty');s.classList.toggle('err',cls==='err')}}
function scheduleAutosave(delay=2500){if(!canEdit()||!doc)return;clearTimeout(autoTimer);autoTimer=setTimeout(autosave,delay)}
async function autosave(){if(!dirty||!canEdit())return;if(autoSaving||busy){scheduleAutosave(1500);return}
 if(autoBlocked==='conflict')return;
 autoSaving=true;const sent=JSON.stringify(doc);autoState('Saving…','dirty');
 try{const result=await api('content','PUT',{content:JSON.parse(sent),revision});revision=result.revision;autoBlocked='';
  if(JSON.stringify(doc)===sent){dirty=false;const same=JSON.stringify(result.content)===sent;
   if(!same&&!document.activeElement?.closest?.('main input,main textarea,main select,main [contenteditable]')){doc=result.content;panel()}else if(!same)doc=result.content;
   autoState('All changes saved · '+new Date().toLocaleTimeString(uiLocale(),{hour:'2-digit',minute:'2-digit'}))}
  else scheduleAutosave(1000)}
 catch(err){if(err.status===400){autoState('Not saved yet: finish the required fields, or press Save draft to see what is missing','err')}
  else if(err.status===409){autoBlocked='conflict';autoState('Not saved: changed in another window. Reload the page.','err')}
  else if(err.status===401||err.status===403)autoState('Not saved: please sign in again','err');
  else{autoState('Not saved yet: will try again','err');scheduleAutosave(10000)}}
 finally{autoSaving=false}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty){clearTimeout(autoTimer);autosave()}});

// ---------- Field editors ----------
const req=f=>f.required?' <span class="req" aria-hidden="true">*</span>':'';
const help=f=>f.help?`<small class="help-text">${esc(f.help)}</small>`:'';
function input(f,path){
 const tl=translatable(f),code=tl?lang:'',raw=getPath(path),value=tl?(raw?.[code]??''):raw??'',dir=tl?dirOf(code):'auto';
 const base=tl&&code!==defLang()?(raw?.[defLang()]||''):'';
 const attrs=`data-path="${esc(path)}" data-label="${esc(f.label)}" ${tl?`data-lang="${code}" lang="${code}" dir="${dir}"`:''} ${f.max&&['text','textarea','richtext'].includes(f.type)?`maxlength="${f.max}"`:''} ${f.required?'aria-required="true"':''} ${base?`placeholder="${esc(base.slice(0,120))}"`:f.placeholder?`placeholder="${esc(f.placeholder)}"`:''}`;
 const flag=tl?`<span class="lang-flag">${code.toUpperCase()}</span>`:'';
 const missing=tl&&code!==defLang()&&!value&&base?' missing':'';
 const counter=f.max&&['text','textarea'].includes(f.type)?`<small class="counter" data-for="${esc(path)}">${String(value).length} / ${f.max}</small>`:'';
 switch(f.type){
  case 'textarea':return `<label class="field wide${missing}"><span class="lbl"><span class="lbl">${esc(f.label)}${req(f)}</span>${flag}</span><textarea ${attrs} rows="${f.rows||3}">${esc(value)}</textarea>${counter}${help(f)}</label>`;
  case 'richtext':return `<div class="field wide${missing}"><label for="rt-${esc(path)}-${code}"><span class="lbl"><span class="lbl">${esc(f.label)}${req(f)}</span>${flag}</span></label><div class="rt-tools" role="toolbar" aria-label="Formatting"><button type="button" data-md="bold" title="Bold">B</button><button type="button" data-md="italic" title="Italic"><i>I</i></button><button type="button" data-md="link" title="Link">Link</button><button type="button" data-md="list" title="Bulleted list">• List</button><button type="button" data-md="heading" title="Heading">H</button></div><textarea id="rt-${esc(path)}-${code}" class="rt" ${attrs} rows="${f.rows||8}">${esc(value)}</textarea><small class="help-text">${f.help?esc(f.help)+' · ':''}**bold**, *italic*, [text](link), lines starting with - become a list, ## for a heading.</small></div>`;
  case 'boolean':return `<label class="check-row"><input type="checkbox" ${attrs} ${value?'checked':''}> ${esc(f.label)}${help(f)}</label>`;
  case 'select':return `<label class="field"><span class="lbl">${esc(f.label)}${req(f)}</span><select ${attrs}>${f.required?'':'<option value="">—</option>'}${f.options.map(o=>`<option value="${esc(o.value)}" ${o.value===value?'selected':''}>${esc(o.label)}</option>`).join('')}</select>${help(f)}</label>`;
  case 'reference':{const items=doc.collections[f.collection]||[],c=MODEL.collections.find(x=>x.key===f.collection);return `<label class="field"><span class="lbl">${esc(f.label)}${req(f)}</span><select ${attrs}>${f.required?'':'<option value="">—</option>'}${items.map(it=>`<option value="${esc(it.id)}" ${it.id===value?'selected':''}>${esc(tr(it[c.titleField])||it.id)}</option>`).join('')}</select>${help(f)}</label>`}
  case 'number':return `<label class="field"><span class="lbl">${esc(f.label)}${req(f)}</span><input type="number" data-number ${attrs} value="${esc(value)}" ${f.min!==undefined?`min="${f.min}"`:''} ${f.max!==undefined?`max="${f.max}"`:''} step="any">${help(f)}</label>`;
  case 'video':{
const videos=media.filter(x=>x.mime.startsWith('video/'));
return `<div class="field wide media-field"><div class="file-icon">▶</div><div><label><span class="lbl">${esc(f.label)}</span><select data-path="${esc(path)}" data-label="${esc(f.label)}" data-media><option value="">None</option>${videos.map(x=>`<option value="/api/media/${esc(x.id)}" ${value==='/api/media/'+x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>${canEdit()?`<label class="upload-inline">Upload a video<input type="file" data-video="1" data-upload-path="${esc(path)}" accept="video/mp4,video/webm"></label>`:''}${help(f)}${value?`<video controls muted playsinline style="width:100%;max-height:220px" src="${esc(value)}"></video>`:''}</div></div>`}
  case 'image':case 'file':return mediaField(f,path,value);
  case 'list':return isGallery(f)?galleryEditor(f,path):listEditor(f,path);
  case 'references':{if(path.startsWith('collections|recommendationRows|')&&f.key==='products')return '<section class="field wide sf-order" data-no-tr></section>';
  const on=Array.isArray(raw)?raw:[],items=(doc.collections[f.collection]||[]).filter(x=>f.key!=='relatedProducts'||x.id!==getPath(path.split('|').slice(0,-1).join('|'))?.id),c=MODEL.collections.find(x=>x.key===f.collection);return `<fieldset class="field wide refs"><legend><span class="lbl">${esc(f.label)}${req(f)}</span> <small class="muted">${on.length} selected</small></legend><div class="ref-chips">${items.map(it=>`<label class="ref-chip"><input type="checkbox" data-refs="${esc(path)}" value="${esc(it.id)}" ${on.includes(it.id)?'checked':''}><span data-no-tr>${esc(tr(it[c.titleField])||it.id)}</span></label>`).join('')||`<p class="empty small">Nothing in ${esc(c.label)} yet.</p>`}</div>${help(f)}</fieldset>`}
  case 'weekdays':{const on=Array.isArray(raw)?raw:[];return `<fieldset class="field wide weekdays"><legend><span class="lbl">${esc(f.label)}${req(f)}</span></legend><div class="day-chips">${WEEK.map(([d,n])=>`<label class="day-chip"><input type="checkbox" data-weekday="${esc(path)}" value="${d}" ${on.includes(d)?'checked':''}><span>${n}</span></label>`).join('')}</div>${on.length?'':'<p class="warn small">No days selected, so customers can’t pick a date for this item.</p>'}${help(f)}</fieldset>`}
  default:{const type={email:'email',url:'url',phone:'tel',date:'date',color:'color'}[f.type]||'text';return `<label class="field${missing}"><span class="lbl"><span class="lbl">${esc(f.label)}${req(f)}</span>${flag}</span><input type="${type}" ${attrs} value="${esc(value)}">${counter}${help(f)}</label>`}
 }}
function mediaField(f,path,value){const image=f.type==='image';const options=media.filter(x=>image?x.mime.startsWith('image/'):true).map(x=>({name:x.name,url:'/api/media/'+x.id}));if(value&&!options.some(x=>x.url===value))options.unshift({name:mediaLabel(value),url:value});
 return `<div class="field wide media-field">${image?`<img class="thumbnail" src="${esc(value||'/assets/placeholder.webp')}" alt="" loading="lazy">`:'<div class="file-icon" aria-hidden="true">PDF</div>'}<div><label><span class="lbl">${esc(f.label)}${req(f)}</span><select data-path="${esc(path)}" data-label="${esc(f.label)}" data-media>${f.required?'':'<option value="">None</option>'}${options.map(x=>`<option value="${esc(x.url)}" ${x.url===value?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>${canEdit()?`<label class="upload-inline">Upload a new ${image?'photo':'file'}<input type="file" data-upload-path="${esc(path)}" accept="${image?'image/jpeg,image/png,image/webp':'application/pdf,image/jpeg,image/png,image/webp'}"><small>${image?'JPG, PNG or WebP':'PDF or image'} up to 10 MB. Drag a file here or click.</small></label>`:''}${help(f)}</div></div>`}
const rowTools=(path,i,len)=>canEdit()?`<div class="row-tools">${path==='collections|experiences'?'':`<button type="button" data-move="${esc(path)}" data-index="${i}" data-direction="-1" ${i===0?'disabled':''} aria-label="Move up">↑</button><button type="button" data-move="${esc(path)}" data-index="${i}" data-direction="1" ${i===len-1?'disabled':''} aria-label="Move down">↓</button>`}<button type="button" data-dup="${esc(path)}" data-index="${i}">Duplicate</button><button type="button" class="danger" data-remove="${esc(path)}" data-index="${i}">Remove</button></div>`:'';
// The ⋯ menu on a collapsed item: open, duplicate, publish or keep as a draft, delete.
const rowMenu=(coll,it,path,i,len)=>`<span class="row-menu"><button type="button" class="menu-btn" data-menu aria-haspopup="true" aria-expanded="false" aria-label="Actions for this ${esc(coll.singular.toLowerCase())}">⋯</button><span class="menu-pop" role="menu" hidden><button type="button" role="menuitem" data-open-item="${esc(path+'|'+i)}">Edit</button>${canEdit()?`<button type="button" role="menuitem" data-dup="${esc(path)}" data-index="${i}" ${len>=coll.maxItems?'disabled':''}>Duplicate</button>${coll.publishField?`<button type="button" role="menuitem" data-pub="${esc(path+'|'+i)}">${it[coll.publishField]===false?'Publish':'Unpublish (keep as draft)'}</button>`:''}<button type="button" role="menuitem" class="danger" data-remove="${esc(path)}" data-index="${i}">Delete</button>`:''}</span></span>`;
function itemTitle(fields,item,i,fallback){const k=fields.find(f=>['text'].includes(f.type))?.key;return tr(item[k])||fallback+' '+(i+1)}
// Saturday first, as most clients' weeks start (0 = Sunday … 6 = Saturday).
const WEEK=[[6,'Sat'],[0,'Sun'],[1,'Mon'],[2,'Tue'],[3,'Wed'],[4,'Thu'],[5,'Fri']];
const presetButtons=(f,path,n,limit)=>f.presets?.length&&canEdit()&&n<limit?`<div class="presets" role="group" aria-label="Quick add"><span class="muted small">Quick add:</span>${f.presets.map((p,i)=>`<button type="button" class="chip-btn" data-preset="${esc(path)}" data-index="${i}">+ ${esc(p.label)}</button>`).join('')}</div>`:'';
function listEditor(f,path){const arr=getPath(path)||[];const limit=f.maxItems||100;
 return `<fieldset class="field wide list"><legend><span class="lbl">${esc(f.label)}${req(f)}</span> <small class="muted">${arr.length}${limit<100?' / '+limit:''}</small></legend>${help(f)}${arr.map((it,i)=>`<details class="card item" data-key="${esc(path+'|'+i)}" ${arr.length<=3||justAdded===path+'|'+i?'open':''} ${justAdded===path+'|'+i?'data-new':''}><summary><span class="num">${i+1}</span>${esc(itemTitle(f.fields,it,i,'Item'))}</summary><div class="fields">${f.fields.map(sf=>input(sf,`${path}|${i}|${sf.key}`)).join('')}</div>${rowTools(path,i,arr.length)}</details>`).join('')||'<p class="empty small">Nothing here yet.</p>'}${presetButtons(f,path,arr.length,limit)}${canEdit()&&arr.length<limit?`<button type="button" class="add-item" data-add="${esc(path)}">+ Add ${esc(f.label.toLowerCase().replace(/s$/,''))}</button>`:''}</fieldset>`}
// Fields that share a "group" are shown together under its heading (e.g. Product information, Images).
function fieldsHtml(fields,base){if(!fields.some(f=>f.group))return fields.map(f=>input(f,base+'|'+f.key)).join('')+linkedPanel(base);const out=[];let cur=null;
 for(const f of fields){const g=f.group||'';if(!cur||cur.g!==g){cur={g,html:[]};out.push(cur)}cur.html.push(input(f,base+'|'+f.key))}
 return out.map(x=>x.g?`<fieldset class="field-group"><legend>${esc(x.g)}</legend><div class="fields">${x.html.join('')}</div></fieldset>`:x.html.join('')).join('')+linkedPanel(base)}
// A destination (or any list other items link to) shows those items as checkboxes, so links can be set from either side.
function linkedPanel(base){const p=base.split('|');if(p[0]!=='collections'||p.length!==3)return '';const item=doc.collections[p[1]]?.[Number(p[2])];if(!item)return '';
 const sources=MODEL.collections.filter(c=>c.key!=='recommendationRows').flatMap(c=>c.fields.filter(f=>f.type==='references'&&f.key!=='relatedProducts'&&f.collection===p[1]).map(f=>({c,f})));if(!sources.length)return '';
 return `<fieldset class="field-group linked"><legend>Linked tours and products</legend><p class="help-text">Tick what belongs here. The same links show on each item as “${esc(sources[0].f.label)}”.</p>${sources.map(({c,f})=>`<div class="linked-list"><strong>${esc(c.label)}</strong><div class="ref-chips">${(doc.collections[c.key]||[]).map((it,i)=>`<label class="ref-chip"><input type="checkbox" data-link="${esc(c.key+'|'+i+'|'+f.key)}" value="${esc(item.id)}" ${(it[f.key]||[]).includes(item.id)?'checked':''}><span data-no-tr>${esc(tr(it[c.titleField])||it.id)}</span></label>`).join('')||'<p class="empty small">Nothing here yet.</p>'}</div></div>`).join('')}</fieldset>`}
// Photo lists (a list with only an image) are a gallery: upload several at once, reorder, remove.
const isGallery=f=>f.fields?.length===1&&f.fields[0].type==='image';
function galleryEditor(f,path){const arr=getPath(path)||[],limit=f.maxItems||100,left=limit-arr.length,k=f.fields[0].key,lib=media.filter(x=>x.mime.startsWith('image/'));
 return `<fieldset class="field wide gallery-ed"><legend><span class="lbl">${esc(f.label)}${req(f)}</span> <small class="muted">${arr.length} / ${limit}</small></legend>${help(f)}<div class="g-grid">${arr.map((it,i)=>`<figure class="g-cell"><img src="${esc(it[k]||'/assets/placeholder.webp')}" alt="" loading="lazy">${canEdit()?`<figcaption class="g-tools"><button type="button" data-move="${esc(path)}" data-index="${i}" data-direction="-1" ${i===0?'disabled':''} aria-label="Move left">←</button><button type="button" data-move="${esc(path)}" data-index="${i}" data-direction="1" ${i===arr.length-1?'disabled':''} aria-label="Move right">→</button><button type="button" class="danger" data-remove="${esc(path)}" data-index="${i}" aria-label="Remove photo">×</button></figcaption>`:''}</figure>`).join('')}${canEdit()&&left>0?`<label class="g-add upload-inline"><input type="file" multiple data-gupload="${esc(path)}" accept="image/jpeg,image/png,image/webp"><span>+ Upload images</span><small>Up to ${left} more · JPG, PNG or WebP</small></label>`:''}</div>${canEdit()&&left>0&&lib.length?`<label class="g-pick"><span class="muted small">Or add from the Media library</span><select data-gpick="${esc(path)}"><option value="">Choose a photo…</option>${lib.map(x=>`<option value="/api/media/${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>`:''}</fieldset>`}
async function galleryUpload(input){const path=input.dataset.gupload,f=listField(path),arr=getPath(path),k=f.fields[0].key,files=[...input.files].slice(0,(f.maxItems||100)-arr.length);if(!files.length)return;
 if(files.some(x=>x.size>10*1024*1024)){toast('Please choose files up to 10 MB each.','error');return}
 busy=true;$('#panel').inert=true;try{let n=0;for(const file of files){toast('Uploading '+(++n)+' of '+files.length+'…');const form=new FormData();form.append('file',await prepareImage(file));const r=await api('media','POST',form);arr.push({id:newId(),[k]:r.url})}
  mark();media=await api('media');panel();toast(files.length+' photo'+(files.length>1?'s':'')+' added. Save draft, then publish when ready.')}catch(err){media=await api('media').catch(()=>media);mark();panel();toast(err.message,'error')}finally{busy=false;$('#panel').inert=false}}
const langBar=()=>multi()?`<div class="lang-switch" role="group" aria-label="Editing language">${MODEL.locales.map(l=>`<button type="button" data-lang-switch="${l.code}" class="${l.code===lang?'on':''}" aria-pressed="${l.code===lang}">${esc(l.label)}</button>`).join('')}</div>`:'';
function missingTranslations(){if(!multi())return 0;let n=0;const check=(fields,obj)=>{for(const f of fields){const v=obj?.[f.key];if(translatable(f)&&v&&v[defLang()]&&locales().some(l=>!v[l]))n++;if(f.type==='list'&&Array.isArray(v))v.forEach(it=>check(f.fields,it))}};
 for(const p of MODEL.pages)for(const s of p.sections)check(s.fields,doc.pages[p.key][s.key]);for(const c of MODEL.collections)doc.collections[c.key].forEach(it=>check(c.fields,it));check(MODEL.settings.fields,doc.settings);return n}
function missingAlt(){let n=0;const check=(fields,obj)=>{for(const f of fields){if(f.type==='image'&&obj?.[f.key]){const alt=fields.find(x=>/alt$/i.test(x.key));if(alt&&!tr(obj[alt.key]))n++}if(f.type==='list'&&Array.isArray(obj?.[f.key]))obj[f.key].forEach(it=>check(f.fields,it))}};
 for(const p of MODEL.pages)for(const s of p.sections)check(s.fields,doc.pages[p.key][s.key]);for(const c of MODEL.collections)doc.collections[c.key].forEach(it=>check(c.fields,it));return n}
const formOf=e=>MODEL.forms.find(f=>f.key===e.payload._form)||MODEL.forms[0];
function tripLabel(created){const d=(Date.now()-Date.parse(created))/36e5;return d<1?'just now':d<24?Math.round(d)+' h ago':Math.round(d/24)+' d ago'}

function shell(){window.SFPlan?.capture();$('#app').innerHTML=`<div class="shell"><aside><div class="brand"><img src="${esc(MODEL.brand.logoLight||MODEL.brand.logo)}" alt="${esc(MODEL.brand.name)}"></div><div class="eyebrow${MODEL.product.vendor?' powered':''}">${MODEL.product.vendor?`<span>Powered by</span><img class="vendor-mark" src="/assets/truecraft-reverse.png" alt="${esc(MODEL.product.vendor)}">`:esc(MODEL.product.name)}</div><button class="mobile-menu" aria-expanded="false" aria-controls="cms-nav" data-action="menu">Menu · ${esc(tab)} ▾</button><nav id="cms-nav">${visibleTabs().filter(t=>!productTaxonomies.includes(t)||t==='Gallery').map(t=>{const group=t===MODEL.pages[0].label?'<span class="nav-group">Pages</span>':t===MODEL.collections[0]?.label?'<span class="nav-group">Content</span>':t==='Requests'||(!MODEL.forms.length&&t==='Media library')?'<span class="nav-group">Manage</span>':'';return group+`<button data-tab="${esc(t)}" class="${tab===t?'active':''}">${esc(t)}${t==='Requests'&&unreadEnquiries?` <b class="dot">${unreadEnquiries}</b>`:''}</button>`}).join('')}</nav><div class="bottom"><button type="button" class="ui-lang" data-ui-lang="${I18N.lang==='ar'?'en':'ar'}" lang="${I18N.lang==='ar'?'en':'ar'}" data-no-tr><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9s1.2-6.4 3.7-9z"/></svg>${I18N.lang==='ar'?'English':'العربية'}</button>Signed in as<br>${esc(user.email)}<br><span class="role-pill">${esc(user.role||'owner')}</span><br><br><a href="/login" target="_top" data-logout>Sign out</a>${MODEL.product.vendor?`<p class="vendor">Powered by <span data-no-tr>${MODEL.product.url?`<a href="${esc(MODEL.product.url)}" target="_blank" rel="noopener">${esc(MODEL.product.vendor)}</a>`:esc(MODEL.product.vendor)}</span>${MODEL.product.supportEmail?` · <a href="mailto:${esc(MODEL.product.supportEmail)}">Support</a>`:''}</p>`:''}</div></aside><main class="workspace"><header><div><div class="eyebrow">${esc(MODEL.brand.name)}</div><h1>${esc(tab)}${tab==='Tracking'&&!window.SFStudio?` <button type="button" class="tc-help" aria-label="${rqText('Tracking help','مساعدة التتبّع')}">?</button>`:''}</h1><p class="section-intro">${esc(intro(tab))}</p></div><div class="header-actions"><button type="button" class="button pill qs-open" data-qs aria-keyshortcuts="Control+K">${ICON.search}<span>Search</span><kbd data-no-tr>${/Mac|iPhone|iPad/.test(navigator.platform)?'⌘K':'Ctrl K'}</kbd></button>${fullAccess()&&MODEL.forms.length?`<button type="button" data-tab="Requests" class="button pill" aria-label="Requests: ${unreadEnquiries} new">${ICON.bell}Requests <strong id="unread-badge" class="count ${unreadEnquiries?'has':''}">${unreadEnquiries}</strong></button>`:''}${user?.role==='owner'&&pendingRecoveries?`<button type="button" data-tab="Users & access" class="button pill" aria-label="Recoveries: ${pendingRecoveries} pending">${ICON.lock}Recoveries <strong id="recovery-badge" class="count ${pendingRecoveries?'has':''}">${pendingRecoveries}</strong></button>`:''}<a class="button pill" href="/" target="_blank" rel="noopener">${ICON.out}View website</a><button type="button" class="button pill ui-lang-m" data-ui-lang="${I18N.lang==='ar'?'en':'ar'}" lang="${I18N.lang==='ar'?'en':'ar'}" data-no-tr aria-label="${I18N.lang==='ar'?'English':'العربية'}">${I18N.lang==='ar'?'EN':'ع'}</button></div></header><div class="savebar" ${contentTab()||dirty?'':'hidden'}><div title="Save draft stores edits · Preview shows saved edits · Publish makes them live · Ctrl+S saves"><strong id="save-state" class="state ${dirty?'dirty':''}" aria-live="polite">${dirty?'Unsaved changes':'Draft saved'}</strong><small>${published?'Last published '+new Date(published).toLocaleString(uiLocale(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'Starting content is live'}</small></div>${langBar()}<div class="actions"><button type="button" data-action="preview">Preview draft</button>${canEdit()?'<button data-action="save">Save draft</button>':''}${fullAccess()?'<button class="publish" data-action="publish">Publish changes</button>':'<span class="muted">Only admins can publish</span>'}</div></div><div id="panel"></div></main></div>`;panel()}


const productSteps=new Map();
let productFilter='',rqFrom='',rqUntil='';
const temporaryNotes=new Map();
const tripIssues=x=>inspectTrip(x,doc.collections.experiences);
function productModes(){
 return [
 ['all',rqText('All products','جميع الرحلات'),x=>true],
 ['online',rqText('Online','حجز مباشر'),x=>x.booking==='online'],
 ['inquiry',rqText('By request','حسب الطلب'),x=>x.booking==='inquiry'],
 ['draft',rqText('Drafts','المسودات'),x=>x.published===false],
 ['sold',rqText('Sold out','مكتملة'),x=>x.soldOut],
 ['check',rqText('Needs review','بحاجة للمراجعة'),x=>tripIssues(x).length]
 ]
}
function productControls(arr){
 return `<div class="v9-modes" role="group" aria-label="${rqText('Filter products','تصفية الرحلات')}">${productModes().map(([k,l,fn])=>`<button type="button" data-mode9="${k}">${l} <span>${arr.filter(fn).length}</span></button>`).join('')}</div><div class="v9-empty" hidden>${rqText('No matching products.','لا توجد رحلات مطابقة.')} <button type="button" data-mode9="reset">${rqText('Reset filters','إزالة الفلاتر')}</button></div>`
}
function applyProducts(){
 if(!$('.v9-modes'))return;
 const mode=productFilter||'all',fn=productModes().find(a=>a[0]===mode)[2],q=(collectionSearch.experiences||'').trim().toLowerCase();
 document.querySelectorAll('.v9-modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode9===mode));
 let n=0;
 for(const card of document.querySelectorAll('#panel .coll-item')){
  const x=getPath(card.dataset.key);
  card.hidden=!fn(x)||!JSON.stringify([x.title,x.slug,x.category,x.summary,x.price,x.id]).toLowerCase().includes(q);
  if(!card.hidden)n++;
 }
 $('.v9-empty').hidden=!!n||!(q||productFilter)
}
function editorHealth(card,item,tabs,show){
 const bar=document.createElement('div');bar.className='v9-check';tabs.after(bar);
 function render(){
  item=getPath(card.dataset.key);const list=tripIssues(item),problem=list[0];
  bar.classList.toggle('v9-problem',!!problem);
  bar.innerHTML=`<span role="status">${problem?list.length+' · '+rqText(problem.en,problem.ar):'✓ '+rqText('Product checks passed','اجتازت الرحلة الفحص')}</span>${problem?`<button type="button" data-fix>${rqText('Go to field','تعديل الحقل')}</button>`:''}${item.slug?`<button type="button" data-view9="${esc(item.slug)}">${rqText('Preview trip','معاينة الرحلة')} ↗</button>`:''}`
 }
 card.revealIssue=()=>{
  const problem=tripIssues(getPath(card.dataset.key))[0];if(!problem)return;
  card.open=true;show(window.SFStudio?[0,2,3,4,2,5,6][problem.step]:problem.step,false);
  const el=card.querySelector(`[data-path="${card.dataset.key}|${problem.key}"]`);
  let parent=el?.parentElement;
  while(parent&&parent!==card){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement}
  const field=el?.closest('.field')||el||bar;
  field.scrollIntoView({block:'center'});el?.focus({preventScroll:true});
  field.animate([{outline:'3px solid #c47b19'},{outline:'3px solid transparent'}],{duration:2100})
 };
 bar.onclick=e=>{if(e.target.closest('[data-fix]'))card.revealIssue()};
 card.renderChecks=render;
 function refresh(){
  queueMicrotask(()=>{
   for(const other of document.querySelectorAll('#panel .coll-item'))other.renderChecks?.();
   for(const [k,l,fn] of productModes()){
    const total=document.querySelector('.v9-modes [data-mode9="'+k+'"] span');
    if(total)total.textContent=doc.collections.experiences.filter(fn).length
   }
  })
 }
 card.addEventListener('input',refresh);card.addEventListener('change',refresh);render();
}
function checkPublish(){if(window.SFStudio&&!SFStudio.allow())return false;
 const i=doc.collections.experiences.findIndex(x=>x.published!==false&&tripIssues(x).length);
 if(i<0)return true;
 tab='Products';productFilter=collectionSearch.experiences='';shell();
 document.querySelectorAll('#panel .coll-item')[i]?.revealIssue();
 toast(rqText('Fix the highlighted product before publishing.','راجع الرحلة المحددة قبل النشر.'),'error');return false
}
function overviewV9(){
 const list=doc.collections.experiences;
 const tiles=[
 ...fullAccess()?[['Requests',overviewNew,rqText('Open requests','طلبات مفتوحة'),'']]:[],
 ['Products',list.filter(x=>x.published!==false).length,rqText('Enabled products','رحلات مفعلة'),'all'],
 ['Products',list.filter(x=>x.published===false).length,rqText('Draft products','مسودات الرحلات'),'draft'],
 ['Products',list.filter(x=>tripIssues(x).length).length,rqText('Need review','بحاجة للمراجعة'),'check']];
 return `<section class="v9-dash"><div><strong>Star Fish Cruises</strong><time>${new Date().toLocaleDateString(I18N.lang==='ar'?'ar-AE':'en-GB',{timeZone:'Asia/Dubai',dateStyle:'full'})}</time></div><div>${tiles.map(([t,n,l,k])=>`<button data-tab="${t}" data-open9="${k}"><span>${l}</span><b>${n}</b></button>`).join('')}</div></section>`
}
function dateRange9(){
 return `<details class="v9-period" ${rqFrom||rqUntil?'open':''}><summary>${rqText('Trip dates','تاريخ الرحلة')}</summary><div><label>${rqText('From','من')} <input type="date" id="from9" value="${esc(rqFrom)}"></label><label>${rqText('Until','حتى')} <input type="date" id="until9" value="${esc(rqUntil)}"></label><button type="button" data-week9>${rqText('Next 7 days','الأيام السبعة المقبلة')}</button></div></details>`
}
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.id==='from9'||t.id==='until9'){
  if(t.id==='from9')rqFrom=t.value;else rqUntil=t.value;
  if(rqFrom&&rqUntil&&rqFrom>rqUntil){if(t.id==='from9')rqUntil=$('#until9').value=rqFrom;else rqFrom=$('#from9').value=rqUntil}
  filterEnquiries()
 }
});
document.addEventListener('input',e=>{
 const t=e.target;if(t.id?.startsWith('notes-')){const x=inbox[Number(t.id.slice(6))];if(x)temporaryNotes.set(x.id,t.value)}
});
function matchDate9(row){
 if(!rqFrom&&!rqUntil)return true;
 const date=inbox[Number(row.dataset.row)]?.payload.date;
 return !!date&&(!rqFrom||date>=rqFrom)&&(!rqUntil||date<=rqUntil)
}

function setupTripEditor(){
 if(tab!=='Products')return;
 for(const card of document.querySelectorAll('#panel .coll-item')){
  const item=getPath(card.dataset.key),container=card.querySelector(':scope > .fields');
  let groups=[...container.querySelectorAll(':scope > .field-group')];if(!groups.length)continue;
  const labels=window.SFStudio?SFStudio.steps(groups,item):['Basics','Pricing','Photos','Trip details','Availability','Related products','Links'];
  if(canEdit())window.SFSearch?.editor(card,item,lang,doc);
  const tabs=document.createElement('div');tabs.className='product-steps';container.before(tabs);
  const foot=document.createElement('div');foot.className='product-next';container.after(foot);
  const show=(i,jump)=>{
   productSteps.set(item.id,i);
   groups.forEach((group,n)=>group.hidden=n!==i);
   tabs.setAttribute('role','group');tabs.setAttribute('aria-label',rqText('Product steps','خطوات المنتج'));
   tabs.innerHTML=groups.map((group,n)=>`<button type="button" aria-pressed="${n===i}" data-step="${n}"><b>${n+1}</b><span>${labels[n]||esc(group.querySelector('legend').textContent)}</span></button>`).join('');
   foot.innerHTML=`<button type="button" data-step="${i-1}" ${!i?'disabled':''}>${rqIcon('prev')}${rqText('Back','السابق')}</button><span dir="ltr" aria-live="polite">${i+1} / ${groups.length}</span>${i<groups.length-1?`<button type="button" data-step="${i+1}" class="primary"><span>${rqText('Next','التالي')}<span class="step-name"> · ${labels[i+1]}</span></span>${rqIcon('next')}</button>`:`<button type="button" data-action="save" class="primary">${rqIcon('check')}${rqText('Save draft','حفظ المسودة')}</button>`}`;
   tabs.insertAdjacentHTML('beforeend',`<select class="step-select" aria-label="${rqText('Product step','خطوة المنتج')}">${groups.map((group,n)=>`<option value="${n}" ${n===i?'selected':''}>${n+1} / ${groups.length} · ${labels[n]||esc(group.querySelector('legend').textContent)}</option>`).join('')}</select>`);
   tabs.querySelector('select').onchange=e=>show(Number(e.target.value),true);
   const active=tabs.querySelector('[aria-pressed=true]');
   const center=()=>{const a=active.getBoundingClientRect(),r=tabs.getBoundingClientRect();if(r.width)tabs.scrollLeft+=a.left-r.left+(a.width-r.width)/2};
   if(card.open)center();card.ontoggle=()=>{if(card.open)center()};
   if(jump)(active.offsetWidth?active:tabs.querySelector('select')).focus({preventScroll:true});
   if(jump)card.scrollIntoView({block:'start'})
  };
  tabs.onclick=foot.onclick=e=>{const b=e.target.closest('button[data-step]');if(b)show(+b.dataset.step,true)};
  editorHealth(card,item,tabs,show);
  show(productSteps.get(item.id)??0,false);
  const name=container.querySelector('[data-path$="|title"]'),slug=container.querySelector('[data-path$="|slug"]');
  if(name&&slug){
   let auto=slug.value.startsWith('new-');
   slug.addEventListener('input',()=>{auto=false});
   name.addEventListener('input',()=>{
    card.querySelector('.item-title').textContent=name.value||'Untitled';
    if(!auto||lang!=='en')return;
    const base=name.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').slice(0,65).replace(/^-|-$/g,'')||'new-'+item.id;
    slug.value=doc.collections.experiences.some(x=>x.id!==item.id&&x.slug===base)?base+'-'+item.id:base;
    setPath(slug.dataset.path,slug.value);
    const counter=slug.closest('label')?.querySelector('.counter');if(counter)counter.textContent=slug.value.length+' / '+slug.maxLength;
    const tag=card.querySelector('summary small');if(tag)tag.textContent='/'+slug.value;
   });
  }
 }
}


function panel(){let out='';const page=MODEL.pages.find(p=>p.label===tab),coll=MODEL.collections.find(c=>c.label===tab);
if(tab==='Overview'){const hiddenCount=doc.hidden.length,mt=missingTranslations(),ma=missingAlt();
 out=overviewV9()+`
 <div class="two-col"><div class="card"><h2>Content health</h2><ul class="health">${[[mt===0,mt?mt+' text'+(mt>1?'s are':' is')+' not translated yet':'All texts are translated',multi()],[ma===0,ma?ma+' photo'+(ma>1?'s have':' has')+' no description for screen readers and search engines':'Every photo has a description',true],[!dirty,dirty?'You have unsaved changes':'Draft is saved',true],[!hiddenCount,hiddenCount?hiddenCount+' section'+(hiddenCount>1?'s are':' is')+' hidden from the website':'All sections are shown',true]].filter(x=>x[2]).map(([ok,t])=>`<li class="${ok?'ok':'warn'}">${esc(t)}</li>`).join('')}</ul></div>
 <div class="card"><h2>Quick actions</h2><div class="actions">${MODEL.pages.map(p=>`<button data-tab="${esc(p.label)}" class="primary">Edit ${esc(p.label.toLowerCase())}</button>`).join('')}${MODEL.collections.slice(0,2).map(c=>`<button data-tab="${esc(c.label)}">${esc(c.label)}</button>`).join('')}<button data-tab="Media library">Upload photos</button>${fullAccess()?'<button data-action="backup">Export backup</button>':''}</div></div></div>
 ${fullAccess()&&MODEL.forms.length?`<div class="card"><div class="inbox-row"><h2 style="margin:0">Latest messages</h2><button data-tab="Requests">Open inbox →</button></div>${inbox.slice(0,5).map(x=>`<div class="trip-row"><span><strong data-no-tr>${esc(x.payload.name||x.payload.email||'Message')}</strong> <small class="muted">· ${esc(formOf(x).label)} · ${tripLabel(x.created)}</small></span><span class="muted ellipsis" data-no-tr>${esc(String(x.payload.message||'').slice(0,90))}</span><span class="badge status-${esc(x.status.toLowerCase().replace(/\s+/g,'-'))}">${esc(x.status)}</span></div>`).join('')||'<p class="muted">No messages yet.</p>'}</div>`:''}`}
if(page){const open=openSections(page),first=page.sections[0]?.key;out=`<div class="sec-tools"><span class="muted">${page.sections.length} sections · ${page.sections.filter(s=>doc.hidden.includes(page.key+'.'+s.key)).length} hidden</span><button type="button" class="linkish" data-sec-all="open">Open all</button><button type="button" class="linkish" data-sec-all="close">Close all</button></div>`+pageSecs(page).map(s=>{const off=doc.hidden.includes(page.key+'.'+s.key),isOpen=open.has(s.key),d=doc.pages[page.key]?.[s.key]||{},pv=tr(d.title||d.headline||d.eyebrow||'');return `<section class="card section-card ${off?'is-hidden':''} ${isOpen?'':'collapsed'}" id="sec-${s.key}" data-sec="${s.key}" ${s.key===first?'data-locked':''}><div class="section-head">${canEdit()&&s.key!==first?`<button type="button" class="sec-drag" data-sec-drag="${s.key}" aria-label="Move section: ${esc(s.label)}" title="Drag to reorder"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></button>`:(canEdit()?'<span class="sec-drag-space" aria-hidden="true"></span>':'')}<button type="button" class="sec-toggle" data-sec-toggle="${s.key}" aria-expanded="${isOpen}"><span class="chev" aria-hidden="true">▸</span><h2>${esc(s.label)}</h2>${pv?`<span class="sec-preview" data-no-tr>${esc(String(pv).slice(0,70))}</span>`:''}</button>${s.hideable?`<div class="visibility ${off?'off':''}"><span>${off?'Hidden from the website':'Shown on the website'}</span>${canEdit()?`<button type="button" data-section-toggle="${page.key}.${s.key}">${off?'Show':'Hide'}</button>`:''}</div>`:''}</div>${s.help?`<p class="muted">${esc(s.help)}</p>`:''}<div class="fields">${isOpen?(s.key==='experiences'?'<button data-tab="Recommendation rows">Manage recommendation rows</button>':fieldsHtml(s.fields,`pages|${page.key}|${s.key}`)):''}</div></section>`}).join('')+`<nav class="jump" aria-label="Jump to section">${pageSecs(page).map(s=>`<a href="#sec-${s.key}" data-sec-jump="${s.key}">${esc(s.label)}</a>`).join('')}</nav>`}
if(coll){const arr=doc.collections[coll.key],q=(collectionSearch[coll.key]||'').toLowerCase(),thumbKey=coll.fields.find(f=>f.type==='image')?.key;
 out=(coll.key==='experiences'?`<details class="v9-visibility"><summary>${rqText('Home page visibility','الظهور على الصفحة الرئيسية')}</summary>${sectionSwitch(coll)}</details>`+productControls(arr):sectionSwitch(coll))+`<div class="toolbar"><input type="search" id="coll-search" data-coll="${coll.key}" value="${esc(collectionSearch[coll.key]||'')}" placeholder="Search ${esc(coll.label.toLowerCase())}…" aria-label="Search ${esc(coll.label)}">${canEdit()&&arr.length<coll.maxItems?`<button class="primary" data-add="collections|${coll.key}">+ Add ${esc(coll.singular.toLowerCase())}</button>`:''}</div><p class="muted">${coll.key==='experiences'?`<span data-no-tr>${arr.length} ${rqText('products · Set homepage order in','منتج · رتّب منتجات الصفحة الرئيسية من')} <button type="button" class="linkish" data-tab="Recommendation rows">${rqText('Recommendation rows','صفوف التوصيات')}</button></span>`:coll.key==='recommendationRows'?arr.length+rqText(' rows',' صفوف'):`${arr.length} ${arr.length===1?'item':'items'}. Use ↑ and ↓ to change the order.`}</p>`+
 arr.map((it,i)=>{const title=tr(it[coll.titleField])||'Untitled';const match=!q||JSON.stringify(it).toLowerCase().includes(q);const path=`collections|${coll.key}`;return `<details class="card item coll-item" data-key="${esc(path+'|'+i)}" ${match?'':'hidden'} ${justAdded===path+'|'+i?'open data-new':''}><summary>${thumbKey?`<img class="mini" src="${esc(it[thumbKey]||'/assets/placeholder.webp')}" alt="" loading="lazy">`:`<span class="num">${i+1}</span>`}<span class="item-title" data-no-tr>${esc(title)}</span>${coll.slugField&&it[coll.slugField]?`<small class="muted">${coll.key==='experiences'?(it.booking==='inquiry'?rqText('By request','حسب الطلب'):rqText('Online','حجز مباشر')):'/'+esc(tr(it[coll.slugField]))}</small>`:''}${coll.publishField&&it[coll.publishField]===false?'<span class="badge draft-badge">Not published</span>':''}${coll.sell&&MODEL.payments?`<span class="price-tag ${coll.sell.soldOutField&&it[coll.sell.soldOutField]?'off':''}">${Number(it[coll.sell.priceField])>0?money(Math.round(Number(it[coll.sell.priceField])*10**(EXP[curNow()]??2)),curNow()):'No price'}${coll.sell.soldOutField&&it[coll.sell.soldOutField]?' · Sold out':''}</span>`:''}${rowMenu(coll,it,path,i,arr.length)}</summary><div class="fields">${fieldsHtml(coll.fields,`${path}|${i}`)}</div>${rowTools(path,i,arr.length)}</details>`}).join('')+(arr.length?'':`<div class="empty">No ${esc(coll.label.toLowerCase())} yet.</div>`)}
if(tab==='Requests'){const forms=MODEL.forms,list=inbox.filter(x=>(!formFilter||x.payload._form===formFilter)&&(!contactFilter||contactFilter===x.payload.preferredContact)).sort(inboxSort==='oldest'?(a,b)=>String(a.created).localeCompare(String(b.created)):(a,b)=>String(b.created).localeCompare(String(a.created)));const statuses=formFilter?forms.find(f=>f.key===formFilter).statuses:STATUSES();const counts=Object.fromEntries(statuses.map(s=>[s,list.filter(x=>x.status===s).length]));
 out=requestTools(forms,statuses,list,counts)+
 list.map(x=>{const i=inbox.indexOf(x),form=formOf(x),p=x.payload,phone=sfPhone(p.whatsapp||p.phone),pref=p.preferredContact;const show=(f,v)=>f.type==='reference'?tr((doc.collections[f.collection]||[]).find(it=>it.id===v)?.[MODEL.collections.find(c=>c.key===f.collection).titleField])||v:f.type==='select'?(f.options.find(o=>o.value===v)?.label||v):f.type==='boolean'?(v?'Yes':'No'):v;
  return `<details class="card enquiry" data-row="${i}" data-status="${esc(x.status)}" data-search="${esc((x.id+' '+JSON.stringify(p)).toLowerCase())}"><summary><div class="inbox-row"><span class="rq-info"><strong data-no-tr>${esc(p.name||p.email||'Message')}</strong> · ${esc(p.bookingType||form.label)} <small dir="ltr">#${esc(String(x.id).slice(0,8).toUpperCase())}</small> ${pref?`<span class="sf-pref ${pref==='whatsapp'?'wa':'mail'}">${rqIcon(pref==='whatsapp'?'whatsapp':'email')} ${I18N.lang==='ar'?'يفضّل':'Prefers'} ${pref==='whatsapp'?'WhatsApp':I18N.lang==='ar'?'البريد الإلكتروني':'Email'}</span>`:''}<div class="muted">${(()=>{const t=String(p.message||p.details||p.subject||(p.item?p.item+(p.date?' · '+p.date+(p.time?' · '+p.time:''):'')+(p.guests?' · '+p.guests+(p.guests===1?' guest':' guests'):''):'')||p.company||'');return t?'<span data-no-tr>'+esc(t.slice(0,90))+(t.length>90?'…':'')+'</span> · ':''})()}${new Date(x.created).toLocaleString(uiLocale(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</div></span>${p._payment&&payOf(p._payment)?`<span class="badge pay-${payOf(p._payment).status}">${esc(PAY_LABEL[payOf(p._payment).status])} · ${money(payOf(p._payment).amount,payOf(p._payment).currency)}</span>`:''}<span class="badge status-${esc(x.status.toLowerCase().replace(/\s+/g,'-'))}">${esc(x.status)}</span></div></summary><div class="fields"><div>${form.fields.filter(f=>f.key!=='poolLabel'&&!(f.key==='phone'&&p.phone===p.whatsapp)&&p[f.key]!==undefined&&p[f.key]!=='').map(f=>`<p class="payload-line"><strong>${esc(f.label)}:</strong> ${esc(show(f,p[f.key]))}</p>`).join('')}${p._payment&&payOf(p._payment)?`<p class="payload-line"><strong>Payment:</strong> ${esc(PAY_LABEL[payOf(p._payment).status])} · ${money(payOf(p._payment).amount,payOf(p._payment).currency)} · <button type="button" class="linkish" data-tab="Payments" data-focus-pay="${esc(p._payment)}">View payment</button></p>`:''}<div class="actions">${window.SFStudio?SFStudio.contact(p,x.id):p.email?`<a href="mailto:${esc(p.email)}">Email</a>`:''}${window.sfDashboard&&p.poolProduct?`<button type="button" data-pool-request="${esc(x.id)}">${rqText('Check & reserve','فحص وحجز السعة')}</button>`:''}${MODEL.quotes&&canEdit()?`<button type="button" data-q-from="${esc(x.id)}">Create quotation</button>`:''}</div></div><div><div class="quick-status" role="group" aria-label="Set status">${form.statuses.map(st=>`<button type="button" class="${st===x.status?'on':''}" data-quick-status="${i}" data-value="${esc(st)}">${esc(st)}</button>`).join('')}</div><label>Private notes<textarea id="notes-${i}">${esc(temporaryNotes.get(x.id)??x.notes)}</textarea></label><button class="primary" data-enquiry="${i}">Save notes</button> <button class="danger" data-delete-enquiry="${i}">Delete</button></div></div></details>`}).join('')+requestEmpty()}
if(tab==='Shared resources'&&fullAccess()&&window.SFDesk)out=SFDesk.shell('resources');
if(tab==='Bookings'&&fullAccess())out=window.SFPlan?SFPlan.timeline():SFDesk.shell('bookings');
if(tab==='Additional services'&&fullAccess())out=SFStudio.services();
if(tab==='Tracking')out=typeof trackingPanel==='function'?trackingPanel():'';if(tab==='Reviews')out=typeof reviewsPanel==='function'?reviewsPanel():'';if(tab==='Quotations')out=quotesPanel();if(tab==='Import website')out=importPanel();if(tab==='Imported pages')out=importedPagesPanel();
if(tab==='Payments'&&payView==='pg')out=pgPanel();
else if(tab==='Payments'&&payView==='carts')out=cartsPanel();
else if(tab==='Payments'&&payView==='customers')out=customersPanel();
else if(tab==='Payments'&&payView==='invoices')out=invoicesPanel();
else if(tab==='Payments'){const today=new Date().toISOString().slice(0,10),list=pay.orders.filter(o=>!payFilter||(payFilter==='closed'?['failed','cancelled','void'].includes(o.status):o.status===payFilter)).filter(o=>!orderUpcoming||o.activity_date&&o.activity_date>=today&&['paid','review'].includes(o.status)).sort(orderUpcoming?(a,b)=>String(a.activity_date).localeCompare(String(b.activity_date)):()=>0),cur=curNow();
 const sum=st=>pay.orders.filter(o=>o.status===st);const month=new Date().toISOString().slice(0,7),paidMonth=pay.orders.filter(o=>o.status==='paid'&&!Number(o.test_mode)&&String(o.paid_at||'').slice(0,7)===month);
 const setup=pay.setup?.providers||[],readyCount=setup.filter(g=>g.ready&&g.currencyOk).length;
 out=`<div class="grid stats pay-stats"><div class="card stat-card"><span class="muted">Paid this month</span>${moneyStat(paidMonth)}<small class="muted">${paidMonth.length} payment${paidMonth.length===1?'':'s'}</small></div><div class="card stat-card"><span class="muted">Awaiting payment</span><span class="stat">${sum('awaiting').length}</span><small class="muted">open payment links</small></div><div class="card stat-card ${sum('review').length?'attention':''}"><span class="muted">Needs review</span><span class="stat">${sum('review').length}</span><small class="muted">amount differed from the order</small></div><div class="card stat-card"><span class="muted">Paid, not marked done</span><span class="stat">${pay.orders.filter(o=>o.status==='paid'&&!o.fulfilled&&o.kind==='cart').length}</span><small class="muted">orders to deliver or confirm</small></div></div>
 ${testGateways().length?`<div class="card test-banner" role="note"><strong>Test mode is on.</strong> Payments on your website go through ${esc(testGateways().map(g=>g.label||g.name).join(', '))} with test keys: customers pay with test cards and no real money is taken. Switch to live keys before you launch. <button type="button" class="linkish" data-pay-view="pg">Open PG integration</button></div>`:''}${readyCount?'':`<div class="card attention"><strong>No payment gateway is live yet.</strong> Customers can’t pay online until one is connected. <button type="button" class="linkish" data-pay-view="pg">Set up a gateway →</button></div>`}
 <details class="card pay-link-box" ${justLink?'open':''}><summary><strong>+ Create a payment link</strong> <span class="muted">for a custom amount, a deposit or an invoice, sent by WhatsApp or email</span></summary><form id="pay-link-form"><div class="fields"><label class="field wide"><span class="lbl">What it's for <span class="req">*</span></span><input name="title" maxlength="160" required placeholder="e.g. Kitchen design, first instalment"></label><label class="field"><span class="lbl">Amount (${esc(cur)}) <span class="req">*</span></span><input name="amount" type="number" min="0" step="any" required inputmode="decimal"></label><label class="field"><span class="lbl">Customer name</span><input name="name" maxlength="120"></label><label class="field"><span class="lbl">Customer email</span><input name="email" type="email" maxlength="254"></label><label class="field"><span class="lbl">Customer phone</span><input name="phone" type="tel" maxlength="40"></label><label class="field wide"><span class="lbl">Details shown to the customer</span><textarea name="description" rows="2" maxlength="1000"></textarea></label></div><button class="primary" type="submit">Create link</button>${justLink?`<div class="new-link"><strong>Link ready</strong><input readonly value="${esc(justLink.url)}" aria-label="Payment link"><div class="actions"><button type="button" data-copy="${esc(justLink.url)}">Copy link</button><a class="button" href="${esc(justLink.url)}" target="_blank" rel="noopener">Open ↗</a><a class="button" target="_blank" rel="noopener" href="https://wa.me/${esc(String(justLink.phone||'').replace(/\D/g,''))}?text=${encodeURIComponent(justLink.title+': '+justLink.url)}">Send by WhatsApp ↗</a>${justLink.email?`<a class="button" href="mailto:${esc(justLink.email)}?subject=${encodeURIComponent(justLink.title)}&body=${encodeURIComponent('You can pay securely here: '+justLink.url)}">Send by email ↗</a>`:''}</div></div>`:''}</form></details>
 <div class="chips" role="group" aria-label="Filter payments">${[['','All',pay.orders.length],['paid','Paid'],['awaiting','Awaiting'],['pending','In checkout'],['review','Needs review'],['refunded','Refunded'],['closed','Failed or cancelled']].map(([v,l,n])=>`<button class="chip ${payFilter===v?'on':''}" data-pay-filter="${v}">${l} <b>${n??(v==='closed'?pay.orders.filter(o=>['failed','cancelled','void'].includes(o.status)).length:sum(v).length)}</b></button>`).join('')}<button class="chip chip-toggle ${orderUpcoming?'on':''}" data-order-upcoming aria-pressed="${orderUpcoming}">${ICON.cal}Upcoming activities</button></div>
 <div class="toolbar"><input type="search" id="pay-search" placeholder="Search order no., name, phone, email or item…" aria-label="Search orders"><button data-action="pay-csv">Export CSV</button></div>`+
 (list.length?'<div class="ord-head" aria-hidden="true"><span>Order</span><span>Customer</span><span>Details</span><span>Amount</span><span>Status</span></div>':'')+list.map(o=>orderCard(o,setup)).join('')+(list.length?'':`<div class="empty">${orderUpcoming?'No upcoming paid activities.':'No orders yet. Online bookings, shop orders, paid forms and payment links appear here.'}</div>`)}
if(tab==='Media library')out=`<div class="card"><h2>Upload</h2><p>Photos (JPG, PNG, WebP) and PDF documents up to 10 MB. Large photos are resized in your browser before upload.</p><label class="dropzone"><span class="dz-icon" aria-hidden="true">↑</span><span class="dz-title">Drag a file here, or <u>choose a file</u></span><input type="file" id="upload" accept="image/jpeg,image/png,image/webp,application/pdf" aria-label="Upload a file"></label></div><h2>Uploaded files</h2><div class="media-grid">${media.map(x=>`<div class="card"><img loading="lazy" decoding="async" class="thumbnail" src="${x.mime.startsWith('image/')?'/api/media/'+x.id:'/assets/placeholder.webp'}" alt=""><h3 class="filename" data-no-tr>${esc(x.name)}</h3><p class="muted">${Math.round(x.size/1024)} KB · <a href="/api/media/${x.id}" target="_blank" rel="noopener">Open ↗</a></p><div class="usage"><strong>Draft</strong><p>${esc(usageText(doc,'/api/media/'+x.id))}</p><strong>Live</strong><p>${esc(liveDoc?usageText(liveDoc,'/api/media/'+x.id):'—')}</p></div>${canEdit()?`<label>Use for<select id="placement-${x.id}"><option value="">Choose a place…</option>${placements(doc).filter(p=>x.mime.startsWith('image/')||p.kind==='file').map(p=>`<option value="${esc(p.path)}">${esc(p.label)}</option>`).join('')}</select></label><button class="primary" data-assign="${x.id}">Use file</button>`:''}${fullAccess()?`<button class="danger" data-delete-media="${esc(x.id)}">Delete</button>`:''}</div>`).join('')||'<div class="empty">No uploads yet.</div>'}</div>`;
if(tab==='Settings')out=`<div class="card"><div class="fields">${fieldsHtml(MODEL.settings.fields,'settings')}</div></div>`+(typeof backupCard==='function'&&user?.role==='owner'?backupCard():'');
if(tab==='History')out=`<p>Restore a previous publication to your draft, review it, then publish when ready.</p>${history.map(x=>`<div class="card"><div class="inbox-row"><div><strong>${new Date(x.created).toLocaleString(uiLocale(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</strong><div class="muted">Published by ${esc(x.actor)}</div></div>${fullAccess()?`<button data-restore="${x.id}">Restore to draft</button>`:'<span class="badge">Read only</span>'}</div></div>`).join('')||'<div class="empty">Your first publication will appear here.</div>'}<h2>Activity log</h2>${activity.map(x=>`<div class="card activity-row"><strong>${esc(x.action)}</strong><span>${esc(x.detail)}</span><small>${esc(x.actor)} · ${new Date(x.created).toLocaleString(uiLocale(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</small></div>`).join('')||'<div class="empty">No activity recorded yet.</div>'}`;
if(tab==='Users & access')out=`${user.role==='owner'? `<div class="card"><h2>Password recovery approvals</h2><p>Approve or reject employee requests. Approved users receive a private one-time email link when Resend is configured.</p>${recoveryRequests.filter(x=>x.status==='pending').map(x=>`<div class="member-row"><div><strong>${esc(x.email)}</strong><p class="muted">${new Date(x.created).toLocaleString(uiLocale(),{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</p></div><button data-recovery-id="${esc(x.id)}" data-recovery-email="${esc(x.email)}" data-recovery-action="approve" class="primary">Approve</button><button data-recovery-id="${esc(x.id)}" data-recovery-email="${esc(x.email)}" data-recovery-action="reject" class="danger">Reject</button></div>`).join('')||'<p class="muted">No pending password recovery requests.</p>'}</div>` : ''}<div class="grid permission-grid">${[['Admin','Everything: publish content, Requests, quotations, payments and invoices, settings and users.'],['Editor','Edit content and photos and save drafts; build and send quotations. Cannot publish, see payments, read the Requests or manage users.'],['Viewer','Read content, media and history. Cannot edit, or see messages, quotations or payments.']].map(([role,desc])=>`<div class="card"><h2>${role}</h2><p>${desc}</p></div>`).join('')}</div><div class="card"><h2>Add team member</h2><p>${user.role==='owner'?'Set a strong temporary password and share it privately.':'Add the team member, then generate a private setup link.'}</p><form id="add-user"><div class="fields"><label>Email<input id="member-email" type="email" required maxlength="254" placeholder="name@company.com"></label><label>Temporary password<input id="member-password" type="password" minlength="8" maxlength="128" autocomplete="new-password" placeholder="Letter, number and symbol" required></label><label>Access level<select id="member-role"><option value="editor">Editor — draft content only</option><option value="viewer">Viewer — read only</option><option value="admin">Admin — full access</option></select></label></div><button class="primary" type="submit">Add user access</button></form><label>Dashboard link to share<input readonly value="${esc(location.origin+'/admin')}"></label></div><div class="card"><h2>Team access</h2><p>Role changes and disabling access apply immediately. The owner’s access is protected. Email password reset sends a 30-minute, one-use link to the registered inbox. Owners can also use Forgot password from the sign-in page.</p>${users.owner.map(x=>`<div class="member-row"><strong>${esc(x.email)}</strong><span class="badge">Owner · protected</span><button data-reset-email="${esc(x.email)}">Email password reset</button></div>`).join('')}${users.members.map((x,i)=>`<div class="member-row"><div><strong>${esc(x.email)}</strong><p class="muted">${x.joined?'Account linked':'Awaiting first sign-in'} · ${x.active?'Access enabled':'Access disabled'}</p></div><label>Role<select id="role-${i}">${['admin','editor','viewer'].map(r=>`<option ${x.role===r?'selected':''}>${r}</option>`).join('')}</select></label><label><input id="active-${i}" type="checkbox" ${x.active?'checked':''}>Enabled</label><button data-member="${i}" ${x.email===user.email.toLowerCase()?'disabled':''}>Save access</button>${x.email!==user.email.toLowerCase()?`<button data-reset-email="${esc(x.email)}" ${!x.active?'disabled':''}>Email password reset</button><button data-invite="${i}">Set / reset password</button><button class="danger" data-delete-member="${i}">Delete user</button>`:''}</div>`).join('')}</div>`;


const wasOpen=new Set([...document.querySelectorAll('#panel details[open][data-key]')].map(d=>d.dataset.key)),keepScroll=scrollY,sameTab=$('#panel')?.dataset.tab===tab;if(tab==='Payments')out=payNav()+out;
if(tab==='Products'||productTaxonomies.includes(tab)){
 const sections=['Products',...productTaxonomies];
 out='<nav class="chips" aria-label="Product management">'+sections.map(label=>`<button type="button" data-tab="${esc(label)}" class="chip ${tab===label?'on':''}">${esc(label)}</button>`).join('')+'</nav>'+out;
}
if(tab==='Recommendation rows')out=`<div class="sf-note" data-no-tr>${rqText('Open a row to arrange its products. Use the arrows at the bottom to move the entire row within its page section.','افتح الصف لترتيب منتجاته. الأسهم أسفل الصف تحرّك الصف بالكامل داخل نفس القسم.')}</div>`+out;
if(tab==='Gallery')out=`<details class="card sf-map" open><summary>${I18N.lang==="ar"?"معرض الصور والفيديو":"Photo and video gallery"}</summary><div class="sf-diagram">${Array.from({length:5},(_,i)=>{const x=doc.collections.projects.find(v=>v.id===doc.pages.home.projects['tile'+i]);return `<div>${x?`<img src="${esc(x.image)}" alt="">${esc(tr(x.title))}`:'Auto'}</div>`}).join('')}</div><div class="fields">${fieldsHtml(MODEL.pages[0].sections.find(s=>s.key==='projects').fields,'pages|home|projects')}</div></details>`+out;
$('#panel').innerHTML=out;syncRows();if(tab==='Recommendation rows'&&!sameTab&&doc.collections.recommendationRows.length===1){const firstRow=$('#panel .coll-item');if(firstRow)firstRow.open=true}$('#panel').dataset.tab=tab;if(sameTab){document.querySelectorAll('#panel details[data-key]').forEach(d=>{if(wasOpen.has(d.dataset.key))d.open=true});scrollTo(0,keepScroll)}
if(tab==='Users & access'&&user.role!=='owner'){$('#member-password')?.closest('label')?.remove();const submit=$('#add-user button[type="submit"]');if(submit)submit.textContent='Add user (setup link required)'}
if(!canEdit())document.querySelectorAll('#panel [data-path],#panel [data-upload-path],#panel #upload,#panel [data-assign],#panel [data-remove],#panel [data-add],#panel [data-preset],#panel [data-weekday],#panel [data-refs],#panel [data-link],#panel [data-gupload],#panel [data-gpick],#panel [data-pub],#panel [data-move],#panel [data-dup],#panel [data-section-toggle],#panel [data-md]').forEach(el=>el.disabled=true);
if(tab==='Requests')filterEnquiries();
window.SFStudio?.decorate();setupTripEditor();window.SFProducts?.mount();if(justAdded?.startsWith('collections|experiences|'))productFilter='';applyProducts();justAdded=null;document.querySelector('[data-new]')?.scrollIntoView({block:'start'})}

// ---------- Saving, errors and events ----------
function tabForPath(parts){if(parts[0]==='pages')return MODEL.pages.find(p=>p.key===parts[1])?.label;if(parts[0]==='collections')return MODEL.collections.find(c=>c.key===parts[1])?.label;if(parts[0]==='settings')return 'Settings';return null}
function showFieldErrors(err){const issues=err.issues||[];if(!issues.length)return err.message;const first=issues[0].path.split('.');const target=tabForPath(first);
 let last=first.at(-1);if(locales().includes(last)&&lang!==last){lang=last}
 if(target&&target!==tab){tab=target}shell();const names=[];
 for(const is of issues){let parts=is.path.split('.'),code='';if(locales().includes(parts.at(-1))){code=parts.pop()}const sel=`[data-path="${CSS.escape(parts.join('|'))}"]`+(code?`[data-lang="${code}"]`:'');const el=document.querySelector(sel)||document.querySelector(`[data-path="${CSS.escape(parts.join('|'))}"]`);if(el){el.classList.add('invalid');el.setAttribute('aria-invalid','true');let d=el.closest('details');while(d){d.open=true;d=d.parentElement.closest('details')}d=el.closest('.coll-item');if(d)d.hidden=false;{const lab=(el.dataset.label||'Field')+(code&&multi()?' ('+code.toUpperCase()+')':''),msg=String(is.message);names.push(el.dataset.label&&msg.startsWith(el.dataset.label+' ')?lab+msg.slice(el.dataset.label.length):lab+': '+msg)}}}
 const firstEl=document.querySelector('.invalid');firstEl?.scrollIntoView({block:'center'});firstEl?.focus();return names.length?'Please check — '+names.slice(0,3).join(' · '):err.message}
async function save(){clearTimeout(autoTimer);while(autoSaving)await new Promise(r=>setTimeout(r,100));let result;try{result=await api('content','PUT',{content:doc,revision})}catch(err){if(err.status===400)throw Error(showFieldErrors(err));if(err.status===409)throw Error('Someone else saved this draft in another window. Copy your edits, reload the page, then save again.');throw err}doc=result.content;revision=result.revision;dirty=false;autoBlocked='';const s=$('#save-state');if(s){s.textContent='Draft saved';s.classList.remove('dirty')}toast('Draft saved. Review your changes before publishing.')}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
const rqIcons={
 channel:'M4 4h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM7 9h10M7 13h6',
 form:'M6 3h9l4 4v14H5V3h1M14 3v5h5M9 12h6M9 16h4',
 sort:'M4 6h12M4 11h8M4 16h5M18 10v10m-3-3 3 3 3-3',
 refresh:'M20 5v5h-5M4 19v-5h5M20 10a8 8 0 0 0-14-3M4 14a8 8 0 0 0 14 3',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 inbox:'M3 13 6 4h12l3 9v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1ZM3 13h5l2 3h4l2-3h5',
 email:'M3 5h18v14H3zM3 6l9 7 9-7',
 whatsapp:'M3 21l1.4-4.9A9 9 0 1 1 8 20ZM9 7c-3 1 1 9 7 9l1-2-3-1-1 1-3-3 1-1-1-3Z',
 down:'M6 9l6 6 6-6',next:'M5 12h14m-6-6 6 6-6 6',prev:'M19 12H5m6-6-6 6 6 6',
 check:'M5 12l5 5L20 7'
};
const rqIcon=k=>`<svg class="rq-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${rqIcons[k]}"/></svg>`;
const rqText=(en,ar)=>I18N.lang==='ar'?ar:en;
let inboxQuery='';
function requestTools(forms,statuses,list,counts){
 const select=(id,k,label,values,current)=>`<label class="rq-field">${rqIcon(k)}<select id="${id}" aria-label="${label}">${values.map(([key,name])=>`<option value="${esc(key)}" ${current===key?'selected':''}>${esc(name)}</option>`).join('')}</select>${rqIcon('down')}</label>`;
 const showStatus=(key,label,n)=>`<button type="button" data-filter="${esc(key)}" aria-pressed="${statusFilter===key}"><span>${esc(label)}</span><b>${n}</b></button>`;
 return `<section class="rq-tools" aria-label="${rqText('Request filters','تصفية الطلبات')}">
 <div class="rq-top"><select id="rq-status" aria-label="${rqText('Status','الحالة')}">${['',...statuses].map(k=>`<option value="${esc(k)}" ${k===statusFilter?'selected':''}>${esc(k||rqText('All statuses','كل الحالات'))} (${k?counts[k]:list.length})</option>`).join('')}</select><div class="rq-tabs" role="group" aria-label="${rqText('Status','الحالة')}">${showStatus('',rqText('All','الكل'),list.length)}${statuses.map(s=>showStatus(s,s,counts[s])).join('')}</div>
 <div class="rq-actions"><button type="button" data-tab="Requests" data-refresh title="${rqText('Refresh','تحديث')}" aria-label="${rqText('Refresh','تحديث')}">${rqIcon('refresh')}</button><button type="button" data-action="csv" aria-label="${rqText('Export CSV','تصدير CSV')}" title="${rqText('Export CSV','تصدير CSV')}">${rqIcon('download')}<span>${rqText('Export CSV','تصدير CSV')}</span></button></div></div>
 <div class="rq-fields"><label class="rq-field rq-search">${ICON.search}<input id="enquiry-search" type="search" autocomplete="off" value="${esc(inboxQuery)}" placeholder="${rqText('Search requests…','بحث في الطلبات…')}" aria-label="${rqText('Search requests','بحث في الطلبات')}"></label>
 ${select('rq-channel','channel',rqText('Preferred contact','وسيلة التواصل'),[['',rqText('All channels','كل القنوات')],['whatsapp','WhatsApp'],['email','Email']].map(([key,label])=>[key,label+' ('+inbox.filter(x=>!key||x.payload.preferredContact===key).length+')']),contactFilter)}
 ${select('rq-form','form',rqText('Request type','نوع الطلب'),[['',rqText('All forms','كل النماذج')],...forms.map(f=>[f.key,f.label])],formFilter)}
 ${select('inbox-sort','sort',rqText('Sort by date','الترتيب حسب التاريخ'),[['received','Newest first'],['oldest','Oldest first']],inboxSort)}</div>${dateRange9()}</section>
 <div class="rq-meta"><span id="rq-result" role="status"></span><button type="button" data-reset-inbox hidden>${rqText('Clear filters','مسح الفلاتر')}</button></div>`
}
function requestEmpty(){
 return `<div class="rq-empty" hidden>${rqIcon('inbox')}<h2>${inbox.length?rqText('No matching requests','لا توجد طلبات مطابقة'):rqText('No requests yet','لا توجد طلبات حتى الآن')}</h2><p>${inbox.length?rqText('Try another search or clear your filters.','جرّب بحثًا آخر أو امسح الفلاتر.'):rqText('New trip enquiries and booking requests will appear here.','ستظهر استفسارات الرحلات وطلبات الحجز هنا.')}</p></div>`
}
function filterEnquiries(){
 const search=$('#enquiry-search');if(!search)return;
 inboxQuery=search.value;const q=inboxQuery.trim().toLowerCase();let n=0;
 document.querySelectorAll('#panel .enquiry').forEach(x=>{x.hidden=!matchDate9(x)||!x.dataset.search.includes(q)||!!statusFilter&&statusFilter!==x.dataset.status;if(!x.hidden)n++});
 $('#rq-status').value=statusFilter;document.querySelectorAll('.rq-tabs [data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filter===statusFilter)));
 $('.rq-empty').hidden=n!==0;
 $('#rq-result').textContent=rqText(n===1?'1 request':n+' requests','عدد الطلبات '+n);
 $('[data-reset-inbox]').hidden=!(rqFrom||rqUntil||q||statusFilter||formFilter||contactFilter);
 $('.rq-actions [data-action="csv"]').disabled=n===0;
}

document.addEventListener('input',e=>{const t=e.target;if(t.classList?.contains('invalid')){t.classList.remove('invalid');t.removeAttribute('aria-invalid')}
 if(t.dataset.path&&canEdit()&&!busy&&t.tagName!=='SELECT'&&t.type!=='checkbox'){setPath(t.dataset.path,t.dataset.number!==undefined?(t.value===''?0:Number(t.value)):t.value,t.dataset.lang);const c=document.querySelector(`.counter[data-for="${CSS.escape(t.dataset.path)}"]`);if(c)c.textContent=t.value.length+' / '+t.maxLength;t.closest('.missing')?.classList.toggle('missing',!t.value)}
 if(t.id==='enquiry-search'&&tab==='Requests')filterEnquiries();
 if(t.id==='pay-search'){const q=t.value.toLowerCase();document.querySelectorAll('.pay-item').forEach(d=>d.hidden=!!q&&!d.dataset.search.includes(q))}
 if(t.id==='coll-search'){collectionSearch[t.dataset.coll]=t.value;if(t.dataset.coll==='experiences')return applyProducts();const q=t.value.toLowerCase();document.querySelectorAll('.coll-item').forEach(d=>{d.hidden=!!q&&!d.textContent.toLowerCase().includes(q)&&!Array.from(d.querySelectorAll('input,textarea')).some(i=>i.value.toLowerCase().includes(q))})}});
document.addEventListener('change',async e=>{const t=e.target;if(t.id==='rq-status'){statusFilter=t.value;filterEnquiries();return}
 if(['inbox-sort','rq-form','rq-channel'].includes(t.id)){
 if(t.id==='rq-channel')contactFilter=t.value;
 if(t.id==='inbox-sort')inboxSort=t.value;
 if(t.id==='rq-form')formFilter=t.value;
 panel();$('#'+t.id).focus({preventScroll:true});return
}if(!canEdit()||busy)return;if(t.dataset.uploadPath){await uploadToField(t);return}
 if(t.dataset.gupload){await galleryUpload(t);return}
 if(t.dataset.gpick){const path=t.dataset.gpick,f=listField(path),arr=getPath(path);if(t.value&&arr.length<(f.maxItems||100)){arr.push({id:newId(),[f.fields[0].key]:t.value});mark();panel()}return}
 if(t.hasAttribute('data-rank-number')){changeOrder(t,'number');return}
 if(t.hasAttribute('data-rank-add')){changeOrder(t,'add');return}
 if(t.dataset.path?.endsWith('|allTrips')&&!t.checked){
  const row=getPath(t.closest('.coll-item').dataset.key);
  row.products=sfRowProducts(row,doc.collections.experiences).map(x=>x.id)
 }
 if(t.dataset.refs!==undefined){const path=t.dataset.refs,boxes=[...document.querySelectorAll(`[data-refs="${CSS.escape(path)}"]`)];setPath(path,boxes.filter(b=>b.checked).map(b=>b.value));const lg=t.closest('fieldset')?.querySelector('legend small');if(lg)lg.textContent=boxes.filter(b=>b.checked).length+' selected';syncRows();return}
 if(t.dataset.link!==undefined){const [ck,i,fk]=t.dataset.link.split('|'),it=doc.collections[ck]?.[Number(i)];if(!it)return;const list=Array.isArray(it[fk])?it[fk]:[];it[fk]=t.checked?[...new Set([...list,t.value])]:list.filter(x=>x!==t.value);mark();return}
 if(t.dataset.weekday!==undefined){const path=t.dataset.weekday,boxes=[...document.querySelectorAll(`[data-weekday="${CSS.escape(path)}"]`)];setPath(path,boxes.filter(b=>b.checked).map(b=>Number(b.value)).sort((a,b)=>a-b));panel();return}
 if(t.dataset.path&&(t.tagName==='SELECT'||t.type==='checkbox')){setPath(t.dataset.path,t.type==='checkbox'?t.checked:t.value,t.dataset.lang);if(t.dataset.media!==undefined||t.dataset.path.startsWith('pages|home|projects|tile'))panel();else if(t.dataset.path.endsWith('|allTrips')||t.dataset.path.endsWith('|layout'))syncRows(t.closest('.coll-item'));return}
 if(t.id!=='upload')return;const file=t.files[0];if(!file)return;try{toast('Uploading…');const fd=new FormData();fd.append('file',file.type.startsWith('image/')?await prepareImage(file):file);await api('media','POST',fd);media=await api('media');panel();toast('Upload complete. Choose where to use it below.')}catch(err){toast(err.message,'error')}});
// Item menus close on outside click or Escape; clicks inside a menu never fold or unfold the item.
function closeMenus(){document.querySelectorAll('.menu-pop:not([hidden])').forEach(p=>{p.hidden=true;p.previousElementSibling?.setAttribute('aria-expanded','false')})}
document.addEventListener('click',e=>{if(e.target.closest('summary .row-menu'))e.preventDefault();else if(!e.target.closest('.row-menu'))closeMenus()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.menu-pop:not([hidden])')){closeMenus();e.stopPropagation()}},true);
// Markdown helpers for rich text fields
document.addEventListener('click',e=>{const b=e.target.closest('[data-md]');if(!b)return;const ta=b.closest('.field').querySelector('textarea');const [s,en]=[ta.selectionStart,ta.selectionEnd],sel=ta.value.slice(s,en)||'text';const wrap={bold:['**','**'],italic:['*','*'],link:['[','](https://)'],list:['\n- ',''],heading:['\n## ','']}[b.dataset.md];ta.setRangeText(wrap[0]+sel+wrap[1],s,en,'end');ta.focus();ta.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('click',async e=>{let t=e.target.closest('button');if(!t||t.dataset.md||busy||t.closest('#trk-form'))return;try{
 if(t.dataset.rank){changeOrder(t,t.dataset.rank);return}
 if(t.dataset.mode9){
  productFilter=t.dataset.mode9==='reset'?'':t.dataset.mode9;
  if(!productFilter)collectionSearch.experiences=$('#coll-search').value='';
  applyProducts();return
 }
 if(t.dataset.view9){
  const w=window.open('about:blank','_blank');
  try{
   if(dirty&&canEdit())await save();
   const path='/products/'+encodeURIComponent(t.dataset.view9),params='?preview=1&lang='+(lang||defLang());
   const url=typeof offlineFixtures==='undefined'?path+params:location.href.split(/[?#]/)[0]+params+'#'+path;
   if(w){w.opener=null;w.location.href=url}else location.href=url;
  }catch(err){w?.close();throw err}
  return
 }
 if(t.hasAttribute('data-week9')){
  rqFrom=$('#from9').value=new Date(Date.now()+4*3600000).toISOString().slice(0,10);
  rqUntil=$('#until9').value=new Date(Date.parse(rqFrom)+6*86400000).toISOString().slice(0,10);
  filterEnquiries();return
 }
 if(t.dataset.tab==='Products'){productFilter=t.dataset.open9||'';collectionSearch.experiences=''}
 if(t.dataset.tab==='Requests'&&!t.hasAttribute('data-refresh'))rqFrom=rqUntil='';
 if(t.dataset.tab){if(t.dataset.tab==='Requests'&&!t.hasAttribute('data-refresh')){contactFilter=formFilter=statusFilter=inboxQuery=''}if(!visibleTabs().includes(t.dataset.tab))return;tab=t.dataset.tab;if(t.dataset.sview)payView=t.dataset.sview;if(tab==='Overview'){const sum=await api('summary');overviewNew=sum.newEnquiries||0;unreadEnquiries=sum.unreadEnquiries||0;pendingRecoveries=sum.pendingRecoveries||0;if(fullAccess())inbox=await api('enquiries').catch(()=>inbox)}if((tab==='Payments'||tab==='Requests'||tab==='Overview')&&MODEL.payments&&fullAccess())pay=await api('payments').catch(()=>pay);if(tab==='Payments'&&MODEL.payments&&fullAccess())await Promise.all([loadPg().catch(()=>{}),loadSales('carts'),['customers','invoices'].includes(payView)?loadSales(payView):null]);if(tab!=='Payments')justLink=null;if(tab==='Quotations')await loadQuotes();if(tab==='Tracking'&&typeof loadTracking==='function')await loadTracking();if(tab==='Reviews'&&typeof loadReviews==='function')await loadReviews();if(tab==='Settings'&&user?.role==='owner'&&typeof loadBackup==='function')loadBackup();if(tab==='Import website'||tab==='Imported pages'){impPage=null;await loadImport()}if(tab==='Requests'){inbox=await api('enquiries');await api('notifications/ack','POST',{});unreadEnquiries=0}if(tab==='History'){[history,activity]=await Promise.all([api('history'),api('activity')])}if(tab==='Users & access'){users=await api('users');if(user.role==='owner')recoveryRequests=await api('recovery')}shell();scrollTo(0,0);if(t.dataset.focusPay){const d=document.querySelector(`[data-pay-id="${CSS.escape(t.dataset.focusPay)}"]`);if(d){d.open=true;qsReveal(d)}}return}
 if(t.dataset.recoveryId){if(user.role!=='owner')return;if(!confirm((t.dataset.recoveryAction==='approve'?'Approve':'Reject')+' recovery for '+t.dataset.recoveryEmail+'?'))return;t.disabled=true;try{const answer=await api('recovery/decide','POST',{id:t.dataset.recoveryId,decision:t.dataset.recoveryAction});recoveryRequests=await api('recovery');const sum=await api('summary');pendingRecoveries=sum.pendingRecoveries||0;panel();toast(answer.message)}catch(err){toast(err.message,'error')}finally{t.disabled=false}return}
 if(t.dataset.langSwitch){lang=t.dataset.langSwitch;shell();return}
 if(t.hasAttribute('data-reset-inbox')){rqFrom=rqUntil=inboxQuery=formFilter=contactFilter=statusFilter='';panel();$('#enquiry-search').focus();return}
 if(t.dataset.filter!==undefined){statusFilter=t.dataset.filter;filterEnquiries();return}
 if(t.dataset.payFilter!==undefined){payFilter=t.dataset.payFilter;panel();return}
 if(t.dataset.copy){try{await navigator.clipboard.writeText(t.dataset.copy);toast('Copied.')}catch{prompt('Copy this link:',t.dataset.copy)}return}
 if(t.dataset.payCheck||t.dataset.paySave||t.dataset.payStatus){busy=true;t.disabled=true;try{
  if(t.dataset.payCheck){const r=await api('payments/check','POST',{id:t.dataset.payCheck});toast('Gateway says: '+(PAY_LABEL[r.status]||r.status)+'.')}
  if(t.dataset.paySave){const id=t.dataset.paySave;await api('payments','PUT',{id,note:$('#pay-note-'+CSS.escape(id)).value,fulfilled:$('#pay-done-'+CSS.escape(id)).checked});toast('Saved.')}
  if(t.dataset.payStatus){const o=payOf(t.dataset.id),words={paid:'Mark this as paid outside the website (cash or bank transfer)?',refunded:'Mark this payment as refunded? Make sure the money was refunded in the gateway’s dashboard.',void:'Cancel this payment link? The customer will no longer be able to pay it.'};if(o?.status==='review'&&t.dataset.payStatus==='paid')words.paid='Confirm this payment after checking the amount in the gateway’s dashboard?';if(!confirm(words[t.dataset.payStatus]))return;await api('payments','PUT',{id:t.dataset.id,status:t.dataset.payStatus});toast(PAY_LABEL[t.dataset.payStatus]+'.')}
  const open=[...document.querySelectorAll('.pay-item[open]')].map(d=>d.dataset.payId);pay=await api('payments');panel();open.forEach(id=>{const d=document.querySelector(`[data-pay-id="${CSS.escape(id)}"]`);if(d)d.open=true})
 }catch(err){toast(err.message,'error')}finally{busy=false;t.disabled=false}return}
 if(t.dataset.quickStatus!==undefined){const i=Number(t.dataset.quickStatus);busy=true;try{await api('enquiries','PUT',{id:inbox[i].id,status:t.dataset.value,notes:$('#notes-'+i).value});temporaryNotes.delete(inbox[i].id);inbox=await api('enquiries');overviewNew=inbox.filter(x=>x.status===formOf(x).statuses[0]).length;panel();document.querySelector(`[data-quick-status="${i}"]`)?.closest('details')?.setAttribute('open','');toast('Marked as '+t.dataset.value+'.')}catch(err){toast(err.message,'error')}finally{busy=false}return}
 busy=true;t.disabled=true;const act=t.dataset.action;
 if(act==='menu'){const aside=t.closest('aside'),open=aside.classList.toggle('expanded');t.setAttribute('aria-expanded',String(open));return}
 if(t.dataset.sectionToggle){const key=t.dataset.sectionToggle;doc.hidden=doc.hidden.includes(key)?doc.hidden.filter(x=>x!==key):[...doc.hidden,key];mark();panel();toast('Section '+(doc.hidden.includes(key)?'hidden':'shown')+' in your draft. Preview and publish when ready.');return}
 if(t.dataset.menu!==undefined){const pop=t.nextElementSibling,open=pop.hidden;closeMenus();pop.hidden=!open;t.setAttribute('aria-expanded',String(open));if(open)pop.querySelector('button')?.focus();return}
 if(t.dataset.openItem){closeMenus();const d=document.querySelector(`details[data-key="${CSS.escape(t.dataset.openItem)}"]`);if(d){d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'})}return}
 if(t.dataset.pub){closeMenus();const p=t.dataset.pub.split('|'),c=MODEL.collections.find(x=>x.key===p[1]),it=doc.collections[p[1]]?.[Number(p[2])];if(!c?.publishField||!it)return;it[c.publishField]=it[c.publishField]===false;mark();panel();toast(it[c.publishField]?'Published. It shows on the website after you publish changes.':'Kept as a draft. It is hidden from the website after you publish changes.');return}
 if(t.dataset.preset){const path=t.dataset.preset,f=listField(path),preset=f?.presets?.[Number(t.dataset.index)],arr=getPath(path);if(!preset||!Array.isArray(arr)||arr.length>=(f.maxItems||100))return;
  arr.push(presetItem(f,preset));justAdded=path+'|'+(arr.length-1);mark();panel();return}
 if(t.dataset.add){const path=t.dataset.add,arr=getPath(path),parts=path.split('|');
  const item=blankItem(parts[0]==='collections'&&parts.length===2?MODEL.collections.find(c=>c.key===parts[1]).fields:listFields(path));if(parts[0]==='collections'&&parts.length===2){const c=MODEL.collections.find(c=>c.key===parts[1]);const tf=c.fields.find(f=>f.key===c.titleField);item[c.titleField]=translatable(tf)?Object.fromEntries(locales().map((l,i)=>[l,i?'':'New '+c.singular.toLowerCase()])):'New '+c.singular.toLowerCase();if(c.slugField)item[c.slugField]='new-'+item.id}
  if(path==='collections|experiences'){item.published=false;item.booking='inquiry';collectionSearch.experiences=''}arr.push(item);justAdded=path+'|'+(arr.length-1);mark();panel();return}
 if(t.dataset.move){const arr=getPath(t.dataset.move),i=Number(t.dataset.index),j=i+Number(t.dataset.direction);if(j>=0&&j<arr.length){[arr[i],arr[j]]=[arr[j],arr[i]];justAdded=t.dataset.move+'|'+j;mark();panel();toast('Moved. The website shows items in this order.')}return}
 if(t.dataset.dup==='collections|experiences'){
  if(canEdit())await duplicateTrip(Number(t.dataset.index));
  return
 }
 if(t.dataset.dup){const arr=getPath(t.dataset.dup),i=Number(t.dataset.index),copy=structuredClone(arr[i]);copy.id=newId();const parts=t.dataset.dup.split('|');if(parts[0]==='collections'&&parts.length===2){const c=MODEL.collections.find(c=>c.key===parts[1]);if(c.slugField){const stem=String(tr(copy[c.slugField])||'item').slice(0,65)+'-copy';copy[c.slugField]=arr.some(x=>x[c.slugField]===stem)?stem+'-'+copy.id:stem}}arr.splice(i+1,0,copy);justAdded=t.dataset.dup+'|'+(i+1);mark();panel();return}
 if(t.dataset.remove){const arr=getPath(t.dataset.remove),i=Number(t.dataset.index);if(!confirm('Remove this item from the draft? The live website changes only after you publish.'))return;const removed=arr.splice(i,1)[0];const parts=t.dataset.remove.split('|');if(parts[0]==='collections'&&parts.length===2){let cleared=0;const walk=(fields,obj)=>{for(const f of fields){if(f.type==='reference'&&f.collection===parts[1]&&obj?.[f.key]===removed.id){obj[f.key]='';cleared++}if(f.type==='references'&&f.collection===parts[1]&&Array.isArray(obj?.[f.key])&&obj[f.key].includes(removed.id)){obj[f.key]=obj[f.key].filter(x=>x!==removed.id);cleared++}if(f.type==='list'&&Array.isArray(obj?.[f.key]))obj[f.key].forEach(it=>walk(f.fields,it))}};for(const p of MODEL.pages)for(const s of p.sections)walk(s.fields,doc.pages[p.key][s.key]);for(const c of MODEL.collections)doc.collections[c.key].forEach(it=>walk(c.fields,it));walk(MODEL.settings.fields,doc.settings);if(cleared)toast('Removed. '+cleared+' link'+(cleared>1?'s':'')+' to it were cleared.')}mark();panel();return}
 if(t.dataset.deleteMember!==undefined){const email=users.members[Number(t.dataset.deleteMember)].email;if(!confirm('Delete access for '+email+' immediately?'))return;await api('users','DELETE',{email});users=await api('users');panel();toast('User access deleted.');return}
 if(t.dataset.deleteEnquiry!==undefined){const x=inbox[Number(t.dataset.deleteEnquiry)];if(!confirm('Permanently delete this message and its notes?'))return;await api('enquiries','DELETE',{id:x.id});inbox=await api('enquiries');panel();toast('Message deleted.');return}
 if(t.dataset.deleteMedia){if(!confirm('Permanently delete this file? It must be removed from your saved draft and the live site first.'))return;await api('media','DELETE',{id:t.dataset.deleteMedia});media=await api('media');panel();toast('File deleted.');return}
 if(t.dataset.member){const i=Number(t.dataset.member);await api('users','PUT',{email:users.members[i].email,role:$('#role-'+i).value,active:$('#active-'+i).checked});users=await api('users');panel();toast('Access updated.');return}
 if(t.dataset.assign){const path=$('#placement-'+t.dataset.assign).value;if(!path){toast('Choose where to use the file first.','error');return}setPath(path,'/api/media/'+t.dataset.assign);panel();toast('Placed. Save draft, preview, then publish.')}
 if(act==='save'){await save();panel()}
 if(act==='preview'){const w=window.open('about:blank','_blank');if(dirty&&canEdit())await save();const url='/?preview=1'+(lang&&lang!==defLang()?'&lang='+lang:'');if(w){w.opener=null;w.location.href=url}else location.href=url;panel()}
 if(act==='publish'){if(!checkPublish())return;const areas=liveDoc?[...new Set([...MODEL.pages.filter(p=>JSON.stringify(doc.pages[p.key])!==JSON.stringify(liveDoc.pages?.[p.key])).map(p=>p.label),...MODEL.collections.filter(c=>JSON.stringify(doc.collections[c.key])!==JSON.stringify(liveDoc.collections?.[c.key])).map(c=>c.label),...(JSON.stringify(doc.settings)!==JSON.stringify(liveDoc.settings)?['Settings']:[]),...(JSON.stringify(doc.hidden)!==JSON.stringify(liveDoc.hidden)?['Hidden sections']:[]),...(JSON.stringify(doc.order||{})!==JSON.stringify(liveDoc.order||{})?['Section order']:[])])]:[];if(liveDoc&&!areas.length&&!dirty){toast('Nothing to publish: the live website already matches your draft.');return}if(!confirm('Update the website preview?'+(areas.length?'\n\nChanged: '+areas.join(', '):'')))return;if(dirty)await save();const r=await api('publish','POST',{revision});published=r.updated;liveDoc=structuredClone(doc);history=await api('history');shell();toast('Preview updated. Refresh the website to see your changes.')}
 if(t.dataset.enquiry){const i=Number(t.dataset.enquiry);await api('enquiries','PUT',{id:inbox[i].id,status:inbox[i].status,notes:$('#notes-'+i).value});temporaryNotes.delete(inbox[i].id);inbox=await api('enquiries');panel();toast('Notes saved.')}
 if(t.dataset.restore){if(dirty&&!confirm('Replace your unsaved edits with this published version?'))return;const r=await api('restore','POST',{id:t.dataset.restore,revision});doc=r.content;revision=r.revision;dirty=false;shell();toast('Version restored to draft. Review before publishing.')}
 if(act==='backup')download(MODEL.brand.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-content-backup.json',JSON.stringify(doc,null,2),'application/json');
 if(act==='pay-csv')ordersCsv();
 if(act==='csv'){const forms=formFilter?MODEL.forms.filter(f=>f.key===formFilter):MODEL.forms;const keys=[...new Set(forms.flatMap(f=>f.fields.map(x=>x.key)))];const rows=[...document.querySelectorAll('#panel .enquiry:not([hidden])')].map(el=>inbox[Number(el.dataset.row)]);csvFile('messages.csv',['received','form','status',...keys,'private notes'],rows.map(x=>[x.created,formOf(x).label,x.status,...keys.map(k=>x.payload[k]),x.notes]))}
}catch(err){toast(err.message,'error')}finally{busy=false;t.disabled=false}});
function listField(path){const parts=path.split('|');let fields=null,i=0;if(parts[0]==='pages'){fields=MODEL.pages.find(x=>x.key===parts[1]).sections.find(x=>x.key===parts[2]).fields;i=3}else if(parts[0]==='collections'){fields=MODEL.collections.find(x=>x.key===parts[1]).fields;i=3}else{fields=MODEL.settings.fields;i=1}
 let f=null;for(;i<parts.length;i++){f=fields.find(x=>x.key===parts[i]);if(f?.type==='list'&&i<parts.length-1){fields=f.fields;i++}}return f}
const listFields=path=>listField(path)?.fields||[];
// A quick-add preset fills a new list item (e.g. Adult, 12+); texts fill every language that has one.
function presetItem(f,preset){const item=blankItem(f.fields);for(const sf of f.fields){const v=preset.values?.[sf.key];if(v===undefined)continue;
 if(translatable(sf))item[sf.key]=Object.fromEntries(locales().map((l,i)=>[l,typeof v==='object'&&v?String(v[l]??''):i?'':String(v)]));
 else if(sf.type==='number')item[sf.key]=Number(v)||0;else if(sf.type==='boolean')item[sf.key]=Boolean(v);else item[sf.key]=translatable(sf)?v:typeof v==='object'&&v?String(v[defLang()]??''):String(v)}
 return item}
async function uploadToField(input){const path=input.dataset.uploadPath,file=input.files[0];if(!file)return;
if(input.dataset.video){
 if(!['video/webm','video/mp4'].includes(file.type)||file.size>20971520)return toast('Choose a WebM or MP4 video up to 20 MB.','error');
 const v=document.createElement('video'),url=URL.createObjectURL(file);
 const ok=await new Promise(resolve=>{v.onloadedmetadata=()=>resolve(v.videoWidth>0&&v.duration>0&&v.duration<=30);v.onerror=()=>resolve(false);v.preload='metadata';v.src=url;setTimeout(()=>resolve(false),12000)});
 URL.revokeObjectURL(url);if(!ok)return toast('Choose a playable video of 30 seconds or less.','error')
}else if(file.size>10*1024*1024){toast('Please choose a file up to 10 MB.','error');return}
 busy=true;input.disabled=true;$('#panel').inert=true;try{toast('Uploading…');const form=new FormData();form.append('file',file.type.startsWith('image/')?await prepareImage(file):file);const result=await api('media','POST',form);setPath(path,result.url);media=await api('media');panel();toast('Attached. Save draft, then publish when ready.')}catch(err){toast(err.message,'error')}finally{busy=false;input.disabled=false;$('#panel').inert=false}}
document.addEventListener('submit',async e=>{if(e.target.id!=='add-user')return;e.preventDefault();if(busy||!fullAccess())return;busy=true;try{const email=$('#member-email').value.trim(),password=$('#member-password')?.value||'';
if(user.role!=='owner'){
 await api('users','POST',{email,role:$('#member-role').value,active:true});
 users=await api('users');panel();toast('User access added. Generate a private setup link to let them set their password.');return;
}
if(password.length<8||password.length>128||!/[a-zA-Z]/.test(password)||!/[0-9]/.test(password)||!/[^a-zA-Z0-9]/.test(password))throw Error('Password needs a letter, number and symbol.');
await api('users','POST',{email,role:$('#member-role').value,active:true});
try{await api('set-user-password','POST',{email,password});}catch(err){users=await api('users');panel();throw Error('User access was created, but password setup failed. Use a private setup link: '+err.message);}
users=await api('users');panel();toast('User created. Share the temporary password privately.')}catch(err){toast(err.message,'error')}finally{busy=false}});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
(async()=>{try{const session=await fetch('/api/auth/session').then(r=>r.json());csrfToken=session.csrf||'';MODEL=await fetch('/api/schema').then(r=>r.json());I18N.add(MODEL.adminText?.ar);lang=MODEL.locales[0].code;document.title=MODEL.brand.name+' · '+MODEL.product.name;let r=await api('content');doc=r.content;revision=r.revision;user=r.user;published=r.published;I18N.remember(user.email,MODEL.adminLanguage);const initial=await Promise.all([api('media'),api('summary'),fetch('/api/content').then(r=>r.ok?r.json():null).catch(()=>null)]);media=initial[0];overviewNew=initial[1].newEnquiries||0;unreadEnquiries=initial[1].unreadEnquiries||0;pendingRecoveries=initial[1].pendingRecoveries||0;liveDoc=initial[2];if(fullAccess())inbox=await api('enquiries');if(fullAccess()&&MODEL.payments)pay=await api('payments').catch(()=>pay);if(tab==='Payments'&&payView==='carts')await loadSales('carts');shell()}catch(err){$('#loading').textContent=err.message;if(err.status===401)$('#loading').insertAdjacentHTML('afterend','<a class="button primary" href="/login" target="_top">Sign in</a>');else if(err.status===403)$('#loading').insertAdjacentHTML('afterend','<a class="button" href="/login" target="_top">Switch account</a>');}})();

document.addEventListener('click',async e=>{const t=e.target.closest('[data-logout],[data-invite]');if(!t)return;e.preventDefault();try{if(t.hasAttribute('data-logout')){await fetch('/api/auth/logout',{method:'POST',headers:{'X-CSRF-Token':csrfToken}});location.href='/login';return;}if(!confirm('Generate a private password setup link? Existing sessions for this user will be signed out.'))return;const r=await api('invite','POST',{email:users.members[Number(t.dataset.invite)].email});prompt('Private, one-use link. Expires in 24 hours. Share only with this person:',location.origin+'/set-password#'+r.token);}catch(err){toast(err.message,'error')}});

document.addEventListener('click',async e=>{const b=e.target.closest('[data-reset-email]');if(!b)return;if(!confirm('Send a one-time reset link to this account’s registered email?'))return;b.disabled=true;try{const r=await api('password-reset','POST',{email:b.dataset.resetEmail});toast(r.message)}catch(err){toast(err.message,'error')}finally{b.disabled=false}});

// Resize photographic uploads before transfer. PDFs and SVG logos are never converted.
async function prepareImage(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024)return file;
 let bitmap;try{bitmap=await createImageBitmap(file);const scale=Math.min(1,3000/Math.max(bitmap.width,bitmap.height));
 if(scale===1)return file;const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.93));
 return blob&&blob.size<file.size?new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp'}):file;
 }catch{return file}finally{bitmap?.close()}
}

// Enquiry alert polling is visual only; acknowledgement is stored server-side per account.
setInterval(async()=>{if(!user||!fullAccess()||document.hidden)return;try{const s=await api('summary');unreadEnquiries=s.unreadEnquiries||0;overviewNew=s.newEnquiries||0;pendingRecoveries=s.pendingRecoveries||0;const rb=document.getElementById('recovery-badge');if(rb){rb.textContent=String(pendingRecoveries);rb.classList.toggle('has',pendingRecoveries>0)}const n=document.getElementById('unread-badge');if(n){n.textContent=String(unreadEnquiries);n.classList.toggle('has',unreadEnquiries>0)}if(tab==='Overview'&&!dirty)panel();}catch{}},60000);



document.addEventListener('keydown',async e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(!canEdit()||busy||!doc)return;busy=true;try{await save();panel()}catch(err){toast(err.message,'error')}finally{busy=false}}});

// Drag-and-drop onto any upload area
document.addEventListener('dragover',e=>{const z=e.target.closest?.('.dropzone,.upload-inline');if(!z)return;e.preventDefault();z.classList.add('over')});
document.addEventListener('dragleave',e=>{e.target.closest?.('.dropzone,.upload-inline')?.classList.remove('over')});
document.addEventListener('drop',e=>{const z=e.target.closest?.('.dropzone,.upload-inline');if(!z)return;e.preventDefault();z.classList.remove('over');const input=z.querySelector('input[type=file]');if(!input||input.disabled||!e.dataTransfer.files.length)return;const dt=new DataTransfer();dt.items.add(e.dataTransfer.files[0]);input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}))});

document.addEventListener('submit',async e=>{if(e.target.id!=='pay-link-form')return;e.preventDefault();const f=e.target,b=f.querySelector('[type=submit]');f.querySelectorAll('.invalid').forEach(x=>x.classList.remove('invalid'));const v=Object.fromEntries(new FormData(f));v.amount=Number(v.amount);
 b.disabled=true;try{const r=await api('payments/links','POST',v);justLink={url:r.url,title:v.title,email:v.email,phone:v.phone};pay=await api('payments');panel();toast('Payment link created. Copy it or send it to the customer.')}catch(err){(err.fields||[]).forEach(k=>f.elements[k]?.classList.add('invalid'));toast(err.message,'error')}finally{b.disabled=false}});

// ---------- Payments → PG integration ----------
let payView=location.hash==='#carts'?'carts':'orders',pgData=null,pgCountry='',pgOpen=null,pgResult=null,pgShow={};
const PG_COUNTRIES=['Egypt','UAE','KSA','Kuwait','Qatar','Bahrain','Oman','Jordan','International'];
const PG_HOOK_MANUAL={stripe:'In Stripe: Developers → Webhooks → Add endpoint. Choose the events checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed and checkout.session.expired, then paste the signing secret above.',myfatoorah:'In MyFatoorah: Integration Settings → Webhook Settings → enable and paste this URL.',ngenius:'In N-Genius: Settings → Integrations → Webhooks → add this URL for payment events.'};
const pgPreview=window.sfGatewayPreview===true;
const pgStorageKey=key=>'sf-pg-preview-v1-'+key;
async function loadPg(){
 pgData=await api('payments/gateways');
 if(!pgPreview)return;
 for(const g of pgData.gateways){
  const mode=localStorage.getItem(pgStorageKey(g.key));
  g.mode=mode==='live'?'live':'test';
  g.source=['live','test'].includes(mode)?'preview':null;
  g.live=g.enabled=false;
  g.test=null;
 }
}
function pgPreviewCheck(form,g){
 const out=form.querySelector('[data-pg-feedback]');
 const missing=g.fields.filter(f=>f.required&&!form.elements[f.name]?.value.trim());
 for(const f of g.fields)form.elements[f.name]?.setAttribute('aria-invalid',String(missing.includes(f)));
 if(missing.length){
  out.textContent='Complete the required sample fields: '+missing.map(f=>f.label).join(', ');
  form.elements[missing[0].name]?.focus();
  return
 }
 const mode=form.elements.mode.value==='live'?'live':'test';
 try{localStorage.setItem(pgStorageKey(g.key),mode)}
 catch{out.textContent='Browser storage is unavailable. Nothing saved.';return}
 g.mode=mode;g.source='preview';pgShow={};
 form.reset();panel();
 const result=document.querySelector('[data-pg-feedback]');
 result.textContent='Required fields complete. Preview saved in this browser. No credentials saved or verified. No gateway connected.';
 result.focus()
}
document.addEventListener('click',e=>{
 const sample=e.target.closest('[data-pg-sample]');
 if(!pgPreview||!sample)return;
 const form=sample.form;
 for(const input of form.querySelectorAll('.pg-input input')){
  input.value=input.name==='integrationIds'?'12345':'demo_'+form.elements.mode.value+'_'+input.name;
  input.removeAttribute('aria-invalid')
 }
 form.querySelector('[data-pg-feedback]').textContent='Sample values filled. Run the preview check below.'
});
document.addEventListener('change',e=>{
 const form=e.target.closest('#pg-form');
 if(!pgPreview||!form||e.target.name!=='mode')return;
 for(const input of form.querySelectorAll('.pg-input input')){
  input.value='';input.removeAttribute('aria-invalid')
 }
 form.querySelector('[data-pg-feedback]').textContent='Mode changed. Enter sample values for this mode.'
});
function pgField(g,f){const saved=g.saved[f.name],err=pgResult?.key===g.key&&pgResult.fields?.includes(f.name),id='pg-'+g.key+'-'+f.name;
 if(f.type==='select')return `<label class="field ${err?'pg-err':''}"><span class="lbl">${esc(f.label)}${f.required?' <span class="req">*</span>':''}</span><select id="${id}" name="${esc(f.name)}">${f.options.map(([v,l])=>`<option value="${esc(v)}" ${(saved||f.options[0][0])===v?'selected':''}>${esc(l)}</option>`).join('')}</select>${f.help?`<small class="help-text">${esc(f.help)}</small>`:''}</label>`;
 const show=pgShow[id],ph=pgPreview&&g.mode==='test'?(f.placeholder||'').replace(/live/gi,'test'):f.placeholder;return `<label class="field wide ${err?'pg-err':''}"><span class="lbl">${esc(f.label)}${f.required?' <span class="req">*</span>':''}${saved?' <span class="saved-tag">Saved</span>':''}</span><span class="pg-input"><input id="${id}" name="${esc(f.name)}" type="${f.secret&&!show?'password':'text'}" autocomplete="off" spellcheck="false" autocapitalize="off" ${err?'aria-invalid="true"':''} placeholder="${esc(f.secret&&saved?saved+' — leave empty to keep':(!f.secret&&saved?'':ph))}" data-ph="${esc(f.placeholder||'')}" value="${f.secret?'':esc(saved||'')}">${f.secret?`<button type="button" class="ghost" data-pg-show="${id}" aria-label="${show?'Hide':'Show'} ${esc(f.label)}">${show?'Hide':'Show'}</button>`:''}</span>${f.help?`<small class="help-text">${esc(f.help)}</small>`:''}</label>`}
// Gateway setup is a box with steps: country → gateway → currency check → live keys → test.
let pgWiz=null;
const PG_REGION={paymob:{Egypt:'eg',UAE:'uae',KSA:'ksa',Oman:'oman'},geidea:{Egypt:'eg',KSA:'ksa',UAE:'uae'},myfatoorah:{Kuwait:'kw',UAE:'kw',Bahrain:'kw',Jordan:'kw',Oman:'kw',KSA:'sa',Qatar:'qa',Egypt:'eg'},ngenius:{KSA:'ksa'}};
const pgRegion=(g,country)=>g.saved?.region||PG_REGION[g.key]?.[country]||g.fields.find(f=>f.name==='region')?.options?.[0]?.[0]||'';
const pgCurrencies=(g,country)=>{const r=pgRegion(g,country);return (r&&g.regionCurrencies?.[r])||g.currencies||null};
const pgTakes=(g,country,c)=>{const l=pgCurrencies(g,country);return !l||l.includes(c)};
function pgCurrencyStep(g,country){const cur=pgData.currency,list=pgCurrencies(g,country);if(pgTakes(g,country,cur))return `<p class="state ok">✓ ${esc(g.name)} accepts ${esc(cur)}, your website currency.</p>`;
 const fx=g.fx||pgWiz?.fx||{},opts=(list||[]).filter(c=>(salesData.settings?.currencies||[]).includes(c)),take=fx.currency||opts[0]||list?.[0];
 return `<div class="pg-cur notice"><p><strong>${esc(g.name)} doesn’t accept ${esc(cur)}</strong>${country?` for accounts in ${esc(country)}`:''}. It accepts: <strong>${esc((list||[]).join(', '))}</strong>. How should customers be charged?</p>
 <label class="radio-card"><input type="radio" name="pgcur" value="fx" ${pgWiz?.curChoice!=='switch'?'checked':''}><span><strong>Charge in <select id="pg-fx-cur">${(list||[]).map(c=>`<option ${c===take?'selected':''}>${esc(c)}</option>`).join('')}</select> at my exchange rate</strong><span class="fx-row">1 ${esc(cur)} = <input id="pg-fx-rate" type="number" min="0" step="any" inputmode="decimal" value="${esc(fx.rate||'')}" placeholder="e.g. 50"> <span data-fx-cur>${esc(take)}</span></span><small class="muted">Prices stay in ${esc(cur)} on the website. At checkout the customer sees the amount that will be charged. Update the rate whenever you need.</small></span></label>
 ${opts.length?`<label class="radio-card"><input type="radio" name="pgcur" value="switch" ${pgWiz?.curChoice==='switch'?'checked':''}><span><strong>Change the website currency to <select id="pg-new-cur">${opts.map(c=>`<option>${esc(c)}</option>`).join('')}</select></strong><small class="muted">All prices are then in this currency. Prices are not converted: check your product prices after changing.</small></span></label>`:''}
 <div class="actions"><button type="button" class="primary" data-pg-cur-save="${g.key}">Continue</button><button type="button" class="ghost" data-pg-step="gateway">Choose another gateway</button></div></div>`}
function pgSetup(g,country){const r=pgResult?.key===g.key?pgResult:g.test?{ok:g.test.ok,message:g.test.message,advice:g.test.advice,old:true,at:g.test.at}:null,region=pgRegion(g,country);
 return `<div class="pg-keys" id="pg-setup-${g.key}">${g.source==='server'?`<p class="notice">${esc(g.name)} keys are set in the server settings. Test them here, or save new keys to replace them.</p>`:''}${g.unreadable?`<p class="notice bad">The saved keys can’t be read (the server’s encryption key changed). Paste the keys again.</p>`:''}
 <p class="muted"><strong>Where to find the keys:</strong> ${esc(g.where)} <a href="${esc(g.docs)}" target="_blank" rel="noopener">Open ${esc(g.name)} ↗</a></p>
 <form id="pg-form" data-key="${g.key}" autocomplete="off" novalidate>
 ${pgPreview?`<p class="notice">Preview only. Use fictional values. Both modes simulate setup. Never enter real credentials.</p>`:''}<fieldset class="pg-mode"><legend>Which keys are you adding?</legend><label><input type="radio" name="mode" value="live" ${g.mode!=='test'?'checked':''}> <span><strong>Live keys</strong><small>${pgPreview?'Preview live settings only.':'Real payments from your customers.'}</small></span></label><label><input type="radio" name="mode" value="test" ${g.mode==='test'?'checked':''}> <span><strong>Test keys</strong><small>${pgPreview?'Preview sandbox settings only.':'Try the checkout with test cards. No real money is taken.'}</small></span></label></fieldset>
 <div class="fields">${g.fields.map(f=>f.name==='region'?`<input type="hidden" name="region" value="${esc(region)}">`:pgField(g,f)).join('')}</div>
 ${pgPreview?`<div class="actions"><button type="button" class="ghost" data-pg-sample>Fill sample values</button></div><p role="status" tabindex="-1" data-pg-feedback></p>`:''}
 <div class="actions"><button class="primary" type="submit">${pgPreview?'Save &amp; check preview':'Save &amp; test'}</button>${g.source==='preview'?'<button type="button" class="danger" data-pg-disconnect="'+g.key+'">Remove preview</button>':''}${g.source==='dashboard'?`<button type="button" class="danger" data-pg-disconnect="${g.key}">Disconnect</button>`:''}</div></form>
 ${r?`<div class="pg-result ${r.ok?'ok':'bad'}" role="${r.ok?'status':'alert'}" tabindex="-1"><strong>${r.ok?'✓ Confirmed — '+esc(g.name)+' is connected':'✕ Not connected'}</strong><p>${esc(r.message||'')}</p>${!r.ok&&r.advice?`<p class="advice">${esc(r.advice)}</p><a class="button" href="${esc(g.support)}" target="_blank" rel="noopener">Contact ${esc(g.name)} support ↗</a>`:''}${r.old&&r.at?`<small class="muted">Last tested ${new Date(r.at).toLocaleString(uiLocale())}</small>`:''}
  ${r.ok&&g.usable?`<label class="switch"><input type="checkbox" data-pg-enable="${g.key}" ${g.enabled?'checked':''}> <span>Use ${esc(g.name)} for online payments</span></label>`:''}</div>`:''}
 ${g.webhook?`<details class="gw-url"><summary>Payment notification URL (advanced)</summary><code>${esc(g.webhook)}</code><button type="button" data-copy="${esc(g.webhook)}">Copy</button><small class="muted">${esc(PG_HOOK_MANUAL[g.key]||'Sent to '+g.name+' automatically with each payment. Nothing to set up.')}</small></details>`:''}</div>`}
function pgWizard(){const w=pgWiz,gs=pgData.gateways,g=gs.find(x=>x.key===w.key),list=w.country?gs.filter(x=>x.countries.includes(w.country)):[];
 const step=(n,title,done,body,edit)=>`<li class="wiz-step ${done?'done':''}"><div class="wiz-head"><span class="wiz-n">${done?'✓':n}</span><strong>${title}</strong>${done&&edit?`<button type="button" class="linkish" data-pg-step="${edit}">Change</button>`:''}</div>${body?`<div class="wiz-body">${body}</div>`:''}</li>`;
 const curOk=g&&(pgTakes(g,w.country,pgData.currency)||g.fx&&w.curDone||w.curDone);
 return `<section class="card pg-wizard" id="pg-wizard"><div class="pg-head"><h2>Payment gateway setup</h2><button type="button" class="ghost" data-pg-close aria-label="Close">✕</button></div><ol class="wiz">
 ${w.country?step(1,g?'Gateway: '+esc(g.name):'Choose your payment gateway',Boolean(g),g&&w.stage!=='gateway'?'':`<div class="pg-choose">${list.map(x=>`<button type="button" class="pg-option ${w.key===x.key?'on':''}" data-pg-pick="${x.key}"><strong>${esc(x.name)}</strong><small>${esc(x.methods)}</small>${x.live?'<span class="pg-pill ok">Connected</span>':''}</button>`).join('')}</div><small class="muted">Only the gateways that work in ${esc(w.country)} are shown.</small>`,'gateway'):''}
 ${g?step(2,'Currency',curOk,curOk?'':pgCurrencyStep(g,w.country)):''}
 ${g&&curOk?step(3,'Secret key and test',g.test?.ok,pgSetup(g,w.country)):''}</ol></section>`}
function pgPanel(){if(!pgData)return '<div class="empty">Loading gateways…</div>';const gs=pgData.gateways,mine=gs.filter(g=>g.source||g.live).sort((a,b)=>(b.live-a.live)||a.position-b.position),live=mine.filter(g=>g.live);
 return `${pgData.encryption?'':`<div class="card attention"><strong>Gateway keys can’t be saved yet.</strong> ${esc(pgData.encryptionHelp)}</div>`}
 <div class="card pg-intro"><div class="pg-intro-head"><h2>Your payment gateways</h2><button type="button" class="primary" data-pg-new>+ Add payment gateway</button></div>
 <p class="muted">Website currency: <strong>${esc(pgData.currency)}</strong> <button type="button" class="linkish" data-pay-view="invoices">Change</button></p><p class="cur-note">Make sure every payment gateway you use supports your website currency (${esc(pgData.currency)}). A gateway that doesn’t is marked below and can charge in its own currency at your exchange rate.</p><p class="muted">Customers don’t choose a gateway: they pay with the main one (card, Apple Pay, Google Pay or a wallet on its secure page). If it can’t open a payment page, the next one is used automatically.</p>
 ${mine.length?`<ul class="pg-mine">${mine.map(g=>{const [cls,label]=pgStatus(g),main=live[0]?.key===g.key,conv=g.fx&&!g.currencyOk;return `<li><div><strong>${esc(g.name)}</strong>${main?' <span class="badge pay-paid">Main</span>':''} <span class="pg-pill ${cls}">${esc(label)}</span><small class="muted">${esc(g.methods)}${conv?` · charges in ${esc(g.fx.currency)} at 1 ${esc(pgData.currency)} = ${esc(g.fx.rate)} ${esc(g.fx.currency)}`:''}</small></div><span class="pg-move">${g.live&&!main?`<button type="button" data-pg-main="${g.key}">Make main</button>`:''}<button type="button" class="ghost" data-pg-open="${g.key}">Manage</button></span></li>`}).join('')}</ul>`:`<p class="notice">No payment gateway yet, so customers send booking requests instead of paying online. Press <strong>Add payment gateway</strong> ${pgPreview?'to preview setup.':'to connect yours.'}</p>`}</div>
 ${pgWiz?pgWizard():''}`}
const pgStatus=g=>g.source==='preview'?['idle',g.mode==='live'?'Live preview · offline':'Test preview · offline']:g.live&&g.mode==='test'?['test','Test mode']:g.live?['ok','Live']:g.test&&!g.test.ok?['bad','Needs attention']:!g.usable?['muted','Currency not set']:g.test?.ok?['idle','Connected · off']:g.source==='server'?['idle','Keys on server']:g.source?['idle','Not tested']:['none','Not set up'];
async function pgSubmit(form){const key=form.dataset.key,g=pgData.gateways.find(x=>x.key===key),fields={};if(pgPreview)return pgPreviewCheck(form,g);for(const f of g.fields){const el=form.elements[f.name];if(!el)continue;fields[f.name]=el.value.trim()}
 const mode=form.elements.mode?.value||'live';const b=form.querySelector('[type=submit]');b.disabled=true;b.textContent='Testing with '+g.name+'…';
 try{const r=await api('payments/gateways/test','POST',{key,mode,fields});pgResult={key,...r};pgShow={}}catch(err){pgResult={key,ok:false,message:err.message,advice:'',fields:err.fields||[]}}
 await loadPg().catch(()=>{});panel();document.querySelector('.pg-result')?.scrollIntoView({block:'nearest'});document.querySelector('.pg-result')?.focus?.();
 toast(pgResult.ok?g.name+' connected.':g.name+' not connected — see the advice.',pgResult.ok?'ok':'error')}
document.addEventListener('submit',e=>{if(e.target.id!=='pg-form')return;e.preventDefault();pgSubmit(e.target)});
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset?.pgEnable)return;t.disabled=true;try{await api('payments/gateways/enable','POST',{key:t.dataset.pgEnable,enabled:t.checked});await loadPg();panel();toast(t.checked?'Shown at checkout.':'Hidden from checkout.')}catch(err){t.checked=!t.checked;toast(err.message,'error')}finally{t.disabled=false}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-pay-view],[data-pg-country],[data-pg-open],[data-pg-close],[data-pg-show],[data-pg-main],[data-pg-disconnect],[data-pg-new],[data-pg-pick],[data-pg-step],[data-pg-cur-save]');if(!b)return;
 const focusWiz=()=>document.getElementById('pg-wizard')?.scrollIntoView({block:'start',behavior:'smooth'});
 if(b.dataset.payView){payView=b.dataset.payView;if(payView==='pg'&&!pgData)await loadPg().catch(err=>toast(err.message,'error'));if(['carts','customers','invoices','pg'].includes(payView))await loadSales(payView==='pg'?'invoices':payView);if(payView==='orders')pay=await api('payments').catch(()=>pay);panel();return}
 if(b.dataset.pgNew!==undefined){pgWiz={stage:'gateway',country:'UAE'};pgResult=null;panel();focusWiz();return}
 if(b.dataset.pgCountry!==undefined){pgWiz={...pgWiz,country:b.dataset.pgCountry,stage:'gateway',key:null,curDone:false};panel();return}
 if(b.dataset.pgPick){pgWiz={...pgWiz,key:b.dataset.pgPick,stage:'',curDone:false};pgResult=null;pgShow={};panel();document.querySelector('#pg-wizard .wiz-step:last-child')?.scrollIntoView({block:'nearest'});return}
 if(b.dataset.pgStep){pgWiz={...pgWiz,stage:b.dataset.pgStep,...(b.dataset.pgStep==='country'?{key:null}:{}),curDone:false};panel();return}
 if(b.dataset.pgOpen){const g=pgData.gateways.find(x=>x.key===b.dataset.pgOpen);pgWiz={country:'UAE',key:g.key,stage:'',curDone:true};pgResult=null;pgShow={};panel();focusWiz();return}
 if(b.dataset.pgClose!==undefined){pgWiz=null;pgResult=null;panel();return}
 if(b.dataset.pgShow){const input=document.getElementById(b.dataset.pgShow);pgShow[b.dataset.pgShow]=input.type==='password';input.type=input.type==='password'?'text':'password';b.textContent=input.type==='password'?'Show':'Hide';b.setAttribute('aria-label',b.textContent+' '+input.name);return}
 if(b.dataset.pgCurSave){const key=b.dataset.pgCurSave,choice=document.querySelector('[name=pgcur]:checked')?.value;try{
  if(pgPreview){
   const rate=Number(document.getElementById('pg-fx-rate')?.value);
   if(choice!=='switch'&&!(rate>0&&Number.isFinite(rate))){toast('Enter a positive exchange rate.','error');return}
   pgWiz={...pgWiz,curDone:true};panel();toast('Currency step previewed. Website prices are unchanged.');return
  }
  if(choice==='switch'){const c=document.getElementById('pg-new-cur').value;if(!confirm('Change the website currency to '+c+'? Prices are not converted.'))return;await api('sales/settings','PUT',{currency:c});toast('Website currency is now '+c+'.')}
  else{const rate=Number(document.getElementById('pg-fx-rate').value),c=document.getElementById('pg-fx-cur').value;if(!(rate>0)){document.getElementById('pg-fx-rate').classList.add('invalid');toast('Enter the exchange rate, e.g. 1 '+pgData.currency+' = 50 '+c,'error');return}
   const fx={...(salesData.settings?.settings?.fx||{}),[key]:{currency:c,rate}};await api('sales/settings','PUT',{fx});toast('Customers will be charged in '+c+'.')}
  await Promise.all([loadPg(),loadSales('invoices')]);pgWiz={...pgWiz,curDone:true};panel()}catch(err){toast(err.message,'error')}return}
 if(b.dataset.pgMain){const live=pgData.gateways.filter(g=>g.live).sort((a,c)=>a.position-c.position).map(g=>g.key);const keys=[b.dataset.pgMain,...live.filter(k=>k!==b.dataset.pgMain)];
  try{await api('payments/gateways/order','POST',{keys});await loadPg();panel();toast('Main gateway changed.')}catch(err){toast(err.message,'error')}return}
 if(b.dataset.pgDisconnect){const g=pgData.gateways.find(x=>x.key===b.dataset.pgDisconnect);if(pgPreview){if(!confirm('Remove the saved '+g.name+' preview?'))return;localStorage.removeItem(pgStorageKey(g.key));pgResult=pgWiz=null;pgShow={};await loadPg();panel();return}
 if(!confirm('Disconnect '+g.name+'? Its saved keys are deleted and customers can no longer pay with it.'))return;try{await api('payments/gateways','DELETE',{key:g.key});pgResult=null;pgWiz=null;await loadPg();panel();toast(g.name+' disconnected.')}catch(err){toast(err.message,'error')}}});
document.addEventListener('change',e=>{if(e.target.id==='pg-fx-cur'){const s=document.querySelector('[data-fx-cur]');if(s)s.textContent=e.target.value}});

// Money in stat boxes: the currency code small, the total large, always inside the box; one line per currency when several were used.
const curNow=()=>pay?.setup?.currency||(typeof salesData!=='undefined'&&salesData.settings?.settings?.currency)||MODEL.payments?.currency||'EGP';
const testGateways=()=>(pay.setup?.providers||[]).filter(g=>g.ready&&g.currencyOk&&g.mode==='test');
const paidThisMonth=()=>{const m=new Date().toISOString().slice(0,7);return pay.orders.filter(o=>o.status==='paid'&&!Number(o.test_mode)&&String(o.paid_at||'').slice(0,7)===m)};
function moneyStat(orders){const by={};for(const o of orders)by[o.currency]=(by[o.currency]||0)+o.amount;const main=curNow(),keys=Object.keys(by).sort((a,b)=>(b===main)-(a===main)||by[b]-by[a]);if(!keys.length)keys.push(main);
 const fmt=(minor,c)=>{const e=EXP[c]??2,v=minor/10**e;return new Intl.NumberFormat('en',{minimumFractionDigits:v%1?e:0,maximumFractionDigits:e}).format(v)};
 return `<span class="stat money" title="${esc(keys.map(c=>c+' '+fmt(by[c]||0,c)).join(' · '))}"><small class="cur">${esc(keys[0])}</small><span class="num-fit">${fmt(by[keys[0]]||0,keys[0])}</span></span>${keys.slice(1).map(c=>`<small class="stat-more">+ ${esc(c)} ${fmt(by[c],c)}</small>`).join('')}`}

// On a list's tab: whether the website shows it (the page sections that use this list), with an on/off switch.
function sectionSwitch(coll){const uses=[];for(const p of MODEL.pages)for(const sec of p.sections){const src=doc.pages[p.key]?.[sec.key]?.source??sec.fields.find(f=>f.key==='source')?.default;if(src===coll.key&&sec.hideable)uses.push({p,sec,key:p.key+'.'+sec.key})}
 if(!uses.length)return '';return `<div class="card visibility-bar">${uses.map(u=>{const off=doc.hidden.includes(u.key);return `<label class="switch"><input type="checkbox" data-section-toggle="${esc(u.key)}" ${off?'':'checked'} ${canEdit()?'':'disabled'}> <span><strong>Show on the website</strong> <small class="muted">“${esc(u.sec.label)}” section on the ${esc(u.p.label.toLowerCase())}${off?' · hidden: its menu link and pages are off too':''}</small></span></label>`}).join('')}</div>`}
document.addEventListener('change',e=>{const t=e.target;if(!t.matches?.('input[type=checkbox][data-section-toggle]'))return;const key=t.dataset.sectionToggle;doc.hidden=t.checked?doc.hidden.filter(x=>x!==key):[...new Set([...doc.hidden,key])];mark();panel();toast((t.checked?'Shown':'Hidden')+' in your draft. Publish to update the website.')});


// The draft / publish bar belongs to website content; it stays out of Requests, Quotations, Payments and Users unless there are unsaved edits.
const contentTab=()=>!['Shared resources','Additional services','Bookings','Requests','Quotations','Payments','Users & access','Import website','Imported pages','Tracking','Reviews'].includes(tab);

// Long pages: sections fold to their name and headline; the ones you open are remembered while you work.
function openSections(page){let v=null;try{v=JSON.parse(sessionStorage.getItem('open-sections:'+page.key)||'null')}catch{}return new Set(Array.isArray(v)?v:[page.sections[0]?.key])}
function saveOpenSections(page,set){try{sessionStorage.setItem('open-sections:'+page.key,JSON.stringify([...set]))}catch{}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-sec-toggle],[data-sec-all],[data-sec-jump]');if(!b)return;const page=MODEL.pages.find(p=>p.label===tab);if(!page)return;const set=openSections(page);
 if(b.dataset.secJump){e.preventDefault();set.add(b.dataset.secJump);saveOpenSections(page,set);panel();document.getElementById('sec-'+b.dataset.secJump)?.scrollIntoView({block:'start'});return}
 if(b.dataset.secAll){saveOpenSections(page,new Set(b.dataset.secAll==='open'?page.sections.map(s=>s.key):[]));panel();return}
 const k=b.dataset.secToggle;set.has(k)?set.delete(k):set.add(k);saveOpenSections(page,set);const y=b.getBoundingClientRect().top;panel();const nb=document.querySelector(`[data-sec-toggle="${k}"]`);if(nb)scrollBy(0,nb.getBoundingClientRect().top-y)});

// Dashboard language switch (English / Arabic). The choice is remembered on this device for this user.
document.addEventListener('click',e=>{const b=e.target.closest('[data-ui-lang]');if(!b)return;I18N.set(b.dataset.uiLang,user?.email);shell()});

// ---------- Getting started (Overview) ----------
// A short checklist for a new client. Each step ticks itself off; the list disappears when all are done.
let setupLoaded=false;
const setupKey=()=>'oc-setup-hidden:'+(user?.email||'');
const setupHidden=()=>{try{return localStorage.getItem(setupKey())==='1'}catch{return false}};
function setupSteps(){const st=doc.settings||{},contact=MODEL.settings.fields.filter(f=>['email','phone'].includes(f.type)).some(f=>String(tr(st[f.key])||'').trim());
 const steps=[{t:'Add your business details',d:'Name, phone, email and address in Settings.',ok:contact,go:'data-tab="Settings"'},
  {t:'Upload your own photos',d:'Replace the sample photos with your own.',ok:media.length>0,go:'data-tab="Media library"'}];
 if(MODEL.payments){steps.push({t:'Connect a payment gateway',d:'So customers can pay online.',ok:!!pay.setup?.providers?.some(g=>g.ready&&g.currencyOk),go:'data-setup-go="pg"'},
  {t:'Set your booking email',d:'Confirmations go to customers, alerts come to you.',ok:!!salesData.settings?.settings?.bookingEmail,go:'data-setup-go="invoices"'})}
 steps.push({t:'Add your team',d:'Give each person their own sign-in.',ok:(users.members||[]).length>0,go:'data-tab="Users & access"'},
  {t:'Publish your website',d:'Make your edits live.',ok:!!published&&!dirty,go:'data-action="publish"'});
 return steps}
function setupCard(){if(!fullAccess()||setupHidden())return '';
 if(!setupLoaded){setupLoaded=true;Promise.all([MODEL.payments&&!salesData.settings?api('sales/settings').then(r=>{salesData.settings=r}).catch(()=>{}):null,api('users').then(r=>{users=r}).catch(()=>{})]).then(()=>{if(tab==='Overview')panel()})}
 const steps=setupSteps(),done=steps.filter(x=>x.ok).length;if(done===steps.length)return '';
 return `<section class="card setup-card" aria-labelledby="setup-title"><div class="setup-head"><div><h2 id="setup-title">Set up your website</h2><p class="muted">${done} of ${steps.length} done</p></div><div class="setup-bar" role="progressbar" aria-label="Set up your website" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="${done}"><i style="width:${Math.round(done/steps.length*100)}%"></i></div><button type="button" class="linkish" data-setup-hide>Hide this list</button></div><ol class="setup-steps">${steps.map(x=>`<li class="${x.ok?'ok':''}"><span class="tick" aria-hidden="true">${x.ok?'✓':''}</span><div><strong>${esc(x.t)}</strong><small class="muted">${esc(x.d)}</small></div>${x.ok?'<span class="done-tag">Done</span>':`<button type="button" ${x.go}>Start</button>`}</li>`).join('')}</ol></section>`}
document.addEventListener('click',async e=>{const h=e.target.closest('[data-setup-hide],[data-setup-go]');if(!h)return;
 if(h.dataset.setupHide!==undefined){try{localStorage.setItem(setupKey(),'1')}catch{}panel();return}
 document.querySelector('nav [data-tab="Payments"]')?.click();await waitFor(()=>tab==='Payments'&&document.querySelector(`[data-pay-view="${h.dataset.setupGo}"]`));document.querySelector(`[data-pay-view="${h.dataset.setupGo}"]`)?.click()});
const waitFor=(test,ms=3000)=>new Promise(res=>{const t0=Date.now();(function loop(){const v=test();if(v||Date.now()-t0>ms)return res(v);setTimeout(loop,40)})()});

// ---------- Page sections: drag the handle (or use the arrow keys on it) to change the order ----------
let secDrag=null;
function moveSection(key,beforeKey){const page=MODEL.pages.find(p=>p.label===tab);if(!page||!canEdit())return false;
 const now=pageSecs(page).map(s=>s.key),list=now.filter(k=>k!==key);let i=beforeKey?list.indexOf(beforeKey):list.length;if(i<1)i=1;list.splice(i,0,key);
 if(list.join()===now.join())return false;doc.order={...(doc.order||{}),[page.key]:list};mark();panel();return true}
document.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-sec-drag]');if(!h||e.button>0)return;e.preventDefault();const card=h.closest('.section-card');secDrag={key:h.dataset.secDrag,card,target:undefined,moved:false,y:e.clientY};card.classList.add('dragging');try{h.setPointerCapture(e.pointerId)}catch{}});
document.addEventListener('pointermove',e=>{if(!secDrag)return;if(Math.abs(e.clientY-secDrag.y)<4&&!secDrag.moved)return;secDrag.moved=true;
 if(e.clientY<70)scrollBy(0,-14);else if(e.clientY>innerHeight-70)scrollBy(0,14);
 const cards=[...document.querySelectorAll('.section-card[data-sec]')].filter(c=>c!==secDrag.card&&!c.hasAttribute('data-locked'));let target=null;
 for(const c of cards){const r=c.getBoundingClientRect();if(e.clientY<r.top+r.height/2){target=c;break}}
 document.querySelectorAll('.drop-before,.drop-after').forEach(x=>x.classList.remove('drop-before','drop-after'));
 if(target)target.classList.add('drop-before');else cards.at(-1)?.classList.add('drop-after');secDrag.target=target?target.dataset.sec:null});
const endDrag=()=>{if(!secDrag)return;const d=secDrag;secDrag=null;d.card.classList.remove('dragging');document.querySelectorAll('.drop-before,.drop-after').forEach(x=>x.classList.remove('drop-before','drop-after'));
 if(d.moved&&d.target!==undefined&&moveSection(d.key,d.target)){document.querySelector(`[data-sec-drag="${d.key}"]`)?.focus();toast('Moved. Save draft, then publish to update the website.')}};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
document.addEventListener('keydown',e=>{const h=e.target.closest?.('[data-sec-drag]');if(!h||!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();const page=MODEL.pages.find(p=>p.label===tab);const keys=pageSecs(page).map(s=>s.key),i=keys.indexOf(h.dataset.secDrag);
 const moved=e.key==='ArrowUp'?(i>1&&moveSection(keys[i],keys[i-1])):(i<keys.length-1&&moveSection(keys[i],keys[i+2]||null));if(moved){document.querySelector(`[data-sec-drag="${keys[i]}"]`)?.focus();toast('Moved. Save draft, then publish to update the website.')}});

// ---------- Quick search (Ctrl+K / ⌘K) ----------
function qsItems(){const out=[],T=window.I18N?I18N.t:x=>x;const add=(kind,label,go,extra='',ui=false)=>out.push({kind,label,go,hay:(label+' '+T(label)+' '+kind+' '+T(kind)+' '+extra).toLowerCase(),ui});
 for(const t of visibleTabs())add('Page',t,()=>goTab(t),'',true);
 for(const p of MODEL.pages)for(const s of p.sections)add(p.label,s.label,async()=>{await goTab(p.label);document.querySelector(`[data-sec-jump="${s.key}"]`)?.click()},'',true);
 for(const c of MODEL.collections)(doc.collections[c.key]||[]).forEach((it,i)=>add(c.label,String(tr(it[c.titleField])||'Untitled'),async()=>{collectionSearch[c.key]='';await goTab(c.label);const d=document.querySelector(`details[data-key="${CSS.escape('collections|'+c.key+'|'+i)}"]`);if(d){d.open=true;qsReveal(d)}},JSON.stringify(it).slice(0,400)));
 if(fullAccess()){inbox.forEach(x=>{const p=x.payload;add('Message',String(p.name||p.email||'Message')+' · '+(formOf(x)?.label||''),async()=>{await goTab('Requests');const q=$('#enquiry-search');if(q){q.value=String(p.email||p.name||'');q.dispatchEvent(new Event('input',{bubbles:true}))}const d=[...document.querySelectorAll('details.enquiry')].find(el=>!el.hidden&&el.offsetParent);if(d){d.open=true;qsReveal(d)}},[p.email,p.phone,p.company,p.message].join(' '))});
  (pay.orders||[]).forEach(o=>{const c=o.customer||{};add('Order',(o.number?'#'+o.number+' · ':'')+(c.name||c.email||'')+' · '+(o.title||''),async()=>{await goTab('Payments');const q=$('#pay-search');if(q){q.value=String(o.number||c.email||'');q.dispatchEvent(new Event('input',{bubbles:true}))}const d=document.querySelector(`[data-pay-id="${CSS.escape(o.id)}"]`);if(d){d.open=true;qsReveal(d)}},[c.email,c.phone,o.invoice_no].join(' '))})}
 return out}
async function goTab(t){if(tab!==t){document.querySelector(`nav [data-tab="${CSS.escape(t)}"]`)?.click();await waitFor(()=>tab===t&&$('#panel')?.children.length)}else panel();await new Promise(r=>setTimeout(r,60))}
let qsList=[],qsSel=0;
const qsReveal=el=>{el.scrollIntoView({block:'start'});scrollBy(0,-(document.querySelector('.savebar:not([hidden])')?.offsetHeight||0)-24)};
function qsOpen(){if($('#qs'))return;const box=document.createElement('div');box.id='qs';box.className='qs';box.innerHTML=`<div class="qs-box" role="dialog" aria-modal="true" aria-label="Quick search"><input type="search" id="qs-input" placeholder="Search pages, items, orders, customers, messages…" aria-label="Search anything" autocomplete="off" role="combobox" aria-expanded="true" aria-controls="qs-list"><ul id="qs-list" role="listbox"></ul><p class="qs-foot muted"><kbd>↑</kbd><kbd>↓</kbd> to move · <kbd>Enter</kbd> to open · <kbd>Esc</kbd> to close</p></div>`;document.body.append(box);qsDraw('');$('#qs-input').focus()}
function qsClose(){$('#qs')?.remove()}
function qsDraw(q){q=q.trim().toLowerCase();const all=qsItems();qsList=(q?all.filter(x=>q.split(/\s+/).every(w=>x.hay.includes(w))).sort((a,b)=>(b.label.toLowerCase().startsWith(q)?1:0)-(a.label.toLowerCase().startsWith(q)?1:0)):all.filter(x=>x.kind==='Page')).slice(0,12);qsSel=0;
 $('#qs-list').innerHTML=qsList.length?qsList.map((x,i)=>`<li role="option" id="qs-${i}" aria-selected="${i===qsSel}" data-qs-i="${i}"><span class="qs-kind">${esc(x.kind)}</span><span class="qs-label" ${x.ui?'':'data-no-tr'}>${esc(x.label)}</span></li>`).join(''):`<li class="muted qs-none">${q?'No results.':'Type to search.'}</li>`;$('#qs-input').setAttribute('aria-activedescendant',qsList.length?'qs-0':'')}
function qsMark(){document.querySelectorAll('#qs-list [data-qs-i]').forEach(li=>li.setAttribute('aria-selected',String(Number(li.dataset.qsI)===qsSel)));const li=$('#qs-'+qsSel);li?.scrollIntoView({block:'nearest'});$('#qs-input').setAttribute('aria-activedescendant',li?li.id:'')}
async function qsGo(i){const x=qsList[i];if(!x)return;qsClose();try{await x.go()}catch(err){toast(err.message,'error')}}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&user){e.preventDefault();$('#qs')?qsClose():qsOpen();return}
 if(!$('#qs'))return;if(e.key==='Escape'){e.preventDefault();qsClose();document.querySelector('[data-qs]')?.focus()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(qsList.length){qsSel=(qsSel+(e.key==='ArrowDown'?1:-1)+qsList.length)%qsList.length;qsMark()}}else if(e.key==='Enter'&&e.target.id==='qs-input'){e.preventDefault();qsGo(qsSel)}});
document.addEventListener('input',e=>{if(e.target.id==='qs-input')qsDraw(e.target.value)});
document.addEventListener('click',e=>{if(e.target.closest('[data-qs]')){qsOpen();return}const li=e.target.closest('[data-qs-i]');if(li){qsGo(Number(li.dataset.qsI));return}if(e.target.id==='qs')qsClose()});

// Gateway keys: placeholders follow the chosen mode, so a test key is shown as an example when Test keys is picked.
document.addEventListener('change',e=>{if(e.target.name!=='mode'||!e.target.closest('#pg-form'))return;const test=e.target.value==='test';
 e.target.closest('#pg-form').querySelectorAll('input[placeholder]').forEach(i=>{const p=i.getAttribute('data-ph')||i.getAttribute('placeholder');i.setAttribute('data-ph',p);i.setAttribute('placeholder',test?p.replace(/live/g,'test').replace(/LIVE/g,'TEST'):p)})});
