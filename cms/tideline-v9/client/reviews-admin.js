'use strict';
// Original CMS dashboard: Reviews. New reviews wait here; approve to show them on the website, hide to take one down.
// Loaded after admin.js and uses its helpers.
var rvw=null,rvwFilter='pending';
async function loadReviews(){await loadGoogleSettings();if(!MODEL.collections.some(c=>c.reviews))return;try{rvw=await api('reviews?status='+encodeURIComponent(rvwFilter))}catch(err){rvw={reviews:[],counts:{}};toast(err.message,'error')}}
const rvwItem=(col,id)=>{const c=MODEL.collections.find(x=>x.key===col),it=(doc?.collections?.[col]||[]).find(x=>x.id===id),v=it&&c?it[c.titleField]:'';return (v&&typeof v==='object'?(v[MODEL.locales[0].code]||Object.values(v)[0]):v)||(c?c.singular||c.label:col)};
const rvwStars=n=>`<span class="rvw-stars" aria-label="${n} / 5">${'★'.repeat(n)}<span>${'★'.repeat(5-n)}</span></span>`;
function productReviewsPanel(){if(!rvw)return '<p class="muted">Loading…</p>';const mod=['owner','admin','editor'].includes(user?.role),del=fullAccess(),n=k=>rvw.counts?.[k]||0;
 const tabs=[['pending','Waiting'],['approved','Shown on the website'],['hidden','Hidden'],['all','All']];
 return `<div class="seg" role="tablist" aria-label="Reviews">${tabs.map(([k,l])=>`<button type="button" role="tab" class="${rvwFilter===k?'on':''}" aria-selected="${rvwFilter===k}" data-rvw-filter="${k}">${esc(l)}${k!=='all'?` <span class="count${k==='pending'&&n(k)?' has':''}">${n(k)}</span>`:''}</button>`).join('')}</div>
 ${rvw.reviews.length?`<div class="rvw-list">${rvw.reviews.map(r=>`<article class="card rvw" data-id="${esc(r.id)}"><header>${rvwStars(r.rating)}<strong>${esc(r.name)}</strong>${r.verified?`<span class="badge status-confirmed">✓ Verified booking</span>`:''}<span class="badge rvw-${esc(r.status)}">${esc(r.status==='approved'?'Shown':r.status==='hidden'?'Hidden':'Waiting')}</span><time class="small muted">${esc(new Date(r.created).toLocaleDateString(uiLocale()))}</time></header>
  <p class="small muted">${esc(rvwItem(r.collection,r.item_id))}${r.lang?' · '+esc(r.lang.toUpperCase()):''}</p>${r.body?`<p class="rvw-text">${esc(r.body)}</p>`:''}
  ${mod?`<div class="actions">${r.status!=='approved'?`<button type="button" class="primary" data-rvw-set="approved">${esc('Approve')}</button>`:''}${r.status!=='hidden'?`<button type="button" data-rvw-set="hidden">${esc('Hide')}</button>`:''}${del?`<button type="button" class="danger" data-rvw-del>${esc('Delete')}</button>`:''}</div>`:''}</article>`).join('')}</div>`
 :`<div class="card empty"><p class="muted">${esc(rvwFilter==='pending'?'No reviews are waiting. New reviews from your website appear here first.':'No reviews here yet.')}</p></div>`}
 <p class="help-text">${esc('Reviews appear on the trip or product page only after you approve them. Customers who booked get an email after their trip with a link to review it; those reviews are marked “Verified booking”. Approved ratings are also shown to Google as stars.')}</p>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-rvw-filter],[data-rvw-set],[data-rvw-del]');if(!b||tab!=='Reviews'||busy)return;
 if(b.dataset.rvwFilter){rvwFilter=b.dataset.rvwFilter;busy=true;try{await loadReviews();panel()}finally{busy=false}return}
 const id=b.closest('[data-id]')?.dataset.id;if(!id)return;
 if('rvwDel' in b.dataset&&!confirm('Delete this review for good?'))return;
 busy=true;b.disabled=true;try{if('rvwDel' in b.dataset)await api('reviews/'+id,'DELETE');else await api('reviews/'+id,'PUT',{status:b.dataset.rvwSet});await loadReviews();panel();toast('Saved')}catch(err){toast(err.message,'error')}finally{busy=false;b.disabled=false}});

let gPlace={},checkedPlace='';
async function googleSettings(body){
 const r=await fetch('/manage-reviews?lang='+(I18N.lang==='ar'?'ar':'en'),body?{method:'POST',headers:{'Content-Type':'application/json','X-SF-Settings':'reviews'},body:JSON.stringify(body)}:{cache:'no-store'});
 if(!r.ok)throw Error();
 return r.json()
}
async function loadGoogleSettings(){
 checkedPlace='';
 try{gPlace=await googleSettings()}catch{gPlace={}}
}
function reviewsPanel(){
 const ar=I18N.lang==='ar',t=(a,b)=>ar?b:a;
 return `<section class="card" id="google-settings">
 <div class="inbox-row"><h2>Google Reviews</h2><strong>${gPlace.enabled&&gPlace.ready?t('Live','مفعّل'):t('Hidden','مخفي')}</strong></div>
 <p>${t('What Our Guests Say · Homepage, before FAQs','آراء ضيوفنا · الصفحة الرئيسية قبل الأسئلة الشائعة')}</p>
 <p class="muted">${gPlace.ready?t('Places API key configured. Test the listing before publishing.','مفتاح جوجل متاح. اختبر النشاط قبل النشر.'):t('To go live, set GOOGLE_PLACES_API_KEY on the CMS server with Places API (New) enabled. Never enter a secret here.','للتفعيل أضف GOOGLE_PLACES_API_KEY على سيرفر لوحة التحكم وفعّل Places API (New). لا تكتب المفتاح هنا.')}</p>
 <label class="field"><span class="lbl">Google Place ID</span><input dir="ltr" maxlength="255" id="g-place" placeholder="ChIJ…" value="${esc(localStorage.getItem('sf-g-place')||gPlace.id||'')}"></label>
 <a href="https://developers.google.com/maps/documentation/places/web-service/place-id" target="_blank" rel="noopener">${t('Find your Place ID','البحث عن معرّف المكان')} ↗</a>
 <p class="help-text">${t('Drafts stay in this browser.','المسودة محفوظة في هذا المتصفح.')} ${gPlace.persistent?'':t('On this preview server, live changes reset on server restart.','تغييرات النشر مؤقتة وتُعاد للإعدادات الأصلية عند إعادة تشغيل سيرفر المعاينة.')}</p>
 <div class="actions" style="display:flex;gap:10px;flex-wrap:wrap">
 <button type="button" data-g-action="draft">${t('Save ID locally','حفظ المعرّف محليًا')}</button>
 <button type="button" data-g-action="test">${t('Test connection','اختبار الربط')}</button>
 <button type="button" class="primary" data-g-action="enable" disabled>${t('Publish reviews','نشر التقييمات')}</button>
 <button type="button" data-g-action="disable" ${gPlace.enabled?'':'disabled'}>${t('Hide section','إخفاء القسم')}</button>
 ${window.sfDashboard?`<a class="button" target="_blank" rel="noopener" href="?site=1&sampleReviews=1#guest-reviews">${t('Preview sample cards','معاينة تجريبية')} ↗</a>`:''}</div>
 <p role="status" id="g-status"></p></section>${MODEL.collections.some(c=>c.reviews)?productReviewsPanel():''}`
}
document.addEventListener('input',e=>{if(e.target.id==='g-place'){checkedPlace='';document.querySelector('[data-g-action="enable"]').disabled=true;document.querySelector('#g-status').textContent=''}});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-g-action]');if(!b||b.disabled)return;
 const root=b.closest('#google-settings'),field=root.querySelector('#g-place'),id=field.value.trim(),action=b.dataset.gAction,msg=root.querySelector('#g-status'),t=(a,c)=>I18N.lang==='ar'?c:a;
 if(action!=='disable'&&!/^[\w-]{10,255}$/.test(id)){msg.textContent=t('Enter a Place ID, not a Maps link.','أدخل معرّف المكان بدل رابط الخرائط.');return}
 if(action==='draft'){localStorage.setItem('sf-g-place',id);msg.textContent=t('Draft saved locally.','تم حفظ المسودة محليًا.');return}
 if(action!=='disable'&&!gPlace.ready){msg.textContent=t('The server needs a Google Places API key first.','مفتاح Google Places مطلوب على السيرفر أولًا.');return}
 if(action==='enable'&&checkedPlace!==id)return;
 const buttons=root.querySelectorAll('button');buttons.forEach(x=>x.disabled=true);field.disabled=true;msg.textContent='…';
 try{
  const {place,...status}=await googleSettings({action,id});gPlace=status;
  if(action==='test'){checkedPlace=id;msg.textContent=[place.displayName.text,place.rating?place.rating+' ★':'—',place.userRatingCount||0].join(' · ')}
  else{if(action==='enable')localStorage.setItem('sf-g-place',id);checkedPlace='';if(root.isConnected){panel();toast(t('Reviews updated','تم تحديث التقييمات'))}}
 }catch{checkedPlace='';msg.textContent=t('Connection failed. Check the Place ID, API access and quota.','تعذر الاتصال. تحقق من المعرّف وصلاحيات جوجل وحد الاستخدام.')}
 finally{field.disabled=false;buttons.forEach(x=>x.disabled=x.dataset.gAction==='enable'?!checkedPlace:x.dataset.gAction==='disable'?!gPlace.enabled:false)}
});
