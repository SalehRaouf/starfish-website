let trk=null;
const sfServices={
 ga4:['Google Analytics 4','Measurement ID','معرّف القياس','G-XXXXXXXXXX','https://analytics.google.com/','G'],
 gtm:['Google Tag Manager','Container ID','معرّف الحاوية','GTM-XXXXXXX','https://tagmanager.google.com/','◇'],
 clarity:['Microsoft Clarity','Project ID','معرّف المشروع','abc123def4','https://clarity.microsoft.com/','C'],
 tiktok:['TikTok Pixel','Pixel ID','معرّف البكسل','C1A2B3C4D5E6F7G8H9I0','https://ads.tiktok.com/','♪'],
 snap:['Snapchat Pixel','Pixel ID','معرّف البكسل','xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx','https://ads.snapchat.com/','S'],
 meta:['Meta Pixel','Pixel ID','معرّف البكسل','123456789012345','https://business.facebook.com/events_manager2/','∞']
};
const tcKeys=()=>Object.keys(sfServices).filter(k=>!trk?.allowed||trk.allowed.includes(k));
let sfStopCheck=()=>{};

async function loadTracking(){
 trk=null;
 try{trk=await api('tracking')}catch(e){toast(e.message,'error')}
}
const trLabel=(en,ar)=>I18N.lang==='ar'?ar:en;
function trackingPanel(){
 const t=trLabel;
 if(!trk)return '<button type="button" data-tab="Tracking">'+t('Load settings','تحميل الإعدادات')+'</button>';
 if(!tcKeys().length)return '<p class="track-note">'+t('Tracking is unavailable for this project.','التتبع غير متاح لهذا المشروع.')+'</p>';
 const provider=(key,[title,en,ar,example,url,symbol])=>`<section class="card">
 <header><span class="track-icon ${key}">${symbol}</span><h2>${title}</h2></header>
 <label class="field"><span class="lbl">${t(en,ar)}</span><input autocomplete="off" dir="ltr" name="${key}" maxlength="40" ${key==='meta'?'inputmode="numeric"':''} placeholder="${example}" value="${esc(trk[key]||'')}"></label>
 <label class="check-row"><input type="checkbox" name="${key}On" ${trk[key+'On']?'checked':''}> ${t('Enable after launch and consent','تفعيل بعد الإطلاق وموافقة الزائر')}</label>
 <div class="track-bottom"><small aria-live="polite" data-state="${key}">${!trk[key]?t('Not configured','غير مُعدّ'):!trk[key+'On']?t('Off','متوقف'):trk.live?t('Enabled · Untested','مفعّل · لم يُفحص'):t('Preview only','معاينة فقط')}</small>
 <a href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${t('Open','فتح')} ${title}">${t('Open','فتح')} ${title} ↗</a></div></section>`;
 return `<form id="trk-form" class="trk">
 <div class="track-note">${trk.live?t('Production settings · Changes apply on the next page load after saving.','إعدادات الموقع المنشور · تطبق بعد الحفظ وإعادة التحميل.'):t('Preview mode · No data goes to tracking services. You can save IDs and test the format here.','وضع المعاينة · لن تُرسل أي بيانات إلى خدمات التتبّع. يمكنك حفظ المعرّفات وفحص صيغتها هنا.')}</div>
 <div class="track-grid" data-no-tr>${tcKeys().map(k=>provider(k,sfServices[k])).join('')}</div>
 <p class="track-note" id="sf-overlap" ${trk.gtmOn&&(trk.ga4On||trk.metaOn||trk.clarityOn||trk.tiktokOn||trk.snapOn)?'':'hidden'}>${t('Check your GTM container for duplicate tags. Enable each service in one place only.','راجع الحاوية لتجنب تكرار البيانات. فعّل كل خدمة من مكان واحد فقط.')}</p>
 <div class="card"><h2>${t('Events and privacy','الأحداث والخصوصية')}</h2>
 <p>${t('Check visitor consent settings before enabling any service. Use public IDs only. Never paste passwords, tokens or scripts.','راجع إعدادات موافقة الزوار قبل تشغيل أي خدمة. أدخل معرّفات عامة فقط، بدون كلمات مرور أو رموز سرية أو أكواد.')}</p>
 <div class="track-events">${[t('Page views','مشاهدات الصفحات'),t('Product views','مشاهدات المنتجات'),t('WhatsApp clicks','ضغطات واتساب'),t('Submitted enquiries','الطلبات المرسلة')].map(x=>'<span>'+x+'</span>').join('')}</div></div>
 ${typeof tcProviderOptions==='function'?tcProviderOptions(trk):''}
 <div class="track-actions"><button type="submit" class="primary">${t('Save settings','حفظ الإعدادات')}</button><button type="button" id="trk-check">${t('Check ID format','فحص المعرّفات')}</button><button type="button" id="trk-live" ${trk.live?'':'disabled'}>${t('Test live site','فحص الموقع المنشور')}</button><output role="status"></output></div></form>`
}
function checkTracking(form){
 const t=trLabel,values={};
 let bad;
 for(const key of tcKeys()){
  const input=form.elements[key],state=form.querySelector('[data-state="'+key+'"]');
  values[key]=input.value.trim();values[key+'On']=form.elements[key+'On'].checked;
  try{
   sfIdentifiers({[key]:values[key],[key+'On']:values[key+'On']});
   input.removeAttribute('aria-invalid');state.style.color='#226052';
   state.textContent=!values[key]?t('No ID entered','لم يتم إدخال المعرّف'):t('Valid format','صيغة صحيحة')+' · '+(!values[key+'On']?t('Off','متوقف'):trk.live?t('Consent required','يتطلب موافقة'):t('Preview only','معاينة فقط'))
  }catch{
   input.setAttribute('aria-invalid','true');bad||=input;state.style.color='#a53126';
   state.textContent=t('Expected format · ','الصيغة المطلوبة · ')+sfServices[key][3]

  }
 }
 form.querySelector('output').textContent='';
 if(bad){bad.focus();return}
 const normalized=sfIdentifiers(values);return Object.fromEntries(Object.keys(values).map(k=>[k,normalized[k]]))
}
document.addEventListener('input',e=>{
 const f=e.target.closest('#trk-form');if(!f)return;
 sfStopCheck();
 f.querySelector('#sf-overlap').hidden=!(f.elements.gtmOn?.checked&&['ga4','meta','clarity','tiktok','snap'].some(k=>f.elements[k+'On']?.checked));
 f.querySelector('output').textContent=trLabel('Unsaved settings','إعدادات غير محفوظة');
 f.querySelectorAll('[data-state]').forEach(el=>{el.textContent='';el.style.color=''})
});
document.addEventListener('click',e=>{
 if(e.target.id==='trk-live'&&trk?.live)sfTestTags(e.target.form);
 if(e.target.id==='trk-check'&&checkTracking(e.target.form))e.target.form.querySelector('output').textContent=trLabel('Format checked locally. Account access was not tested.','تم فحص الصيغة محليًا دون الاتصال بالحساب.')
});
document.addEventListener('submit',async e=>{
 const form=e.target;if(form.id!=='trk-form')return;e.preventDefault();
 if(busy||!fullAccess())return;
 sfStopCheck();const values=checkTracking(form);if(!values)return;
 busy=true;const button=form.querySelector('[type=submit]');button.disabled=true;
 try{if(typeof tcSaveOptions==='function'){await tcSaveOptions(form,values);return}trk=await api('tracking','PUT',values);form.querySelector('output').textContent=trLabel('Settings saved','تم حفظ الإعدادات')}
 catch(err){toast(err.message,'error')}finally{button.disabled=false;busy=false}
});

function sfTestTags(form){
 sfStopCheck();
 const values=checkTracking(form),out=form.querySelector('output'),t=trLabel;
 if(!values)return;
 if(Object.keys(values).some(k=>values[k]!==trk[k])){out.textContent=t('Save changes first.','احفظ التعديلات أولًا.');return}
 const active=tcKeys().filter(k=>trk[k+'On']);
 if(!active.length){out.textContent=t('Enable and save at least one service.','فعّل خدمة واحدة على الأقل واحفظ الإعدادات.');return}
 if(!window.BroadcastChannel||!crypto.randomUUID){out.textContent=t('Use a browser with HTTPS support.','استخدم متصفحًا يدعم HTTPS.');return}
 const id=crypto.randomUUID(),ch=new BroadcastChannel('truecraft-'+id);
 const status={loaded:t('Script loaded','تم تحميل الكود'),error:t('Load failed','فشل التحميل'),pending:t('Awaiting consent','بانتظار الموافقة'),declined:t('No consent','بدون موافقة'),loading:t('Loading…','جارٍ التحميل…')};
 const done=new Set();
 const state=k=>form.querySelector('[data-state="'+k+'"]');
 for(const k of active)state(k).textContent=t('Waiting for site…','بانتظار الموقع…');
 out.textContent=t('Check consent in the new tab. Confirm event delivery in each provider dashboard.','راجع الموافقة في التبويب الجديد وتأكد من وصول الأحداث داخل كل منصة.');
 const timer=setTimeout(()=>{
  for(const key of active)if(!done.has(key))state(key).textContent=t('Timed out · Retry','انتهت المهلة · أعد المحاولة');
  ch.close()
 },60000);
 sfStopCheck=()=>{clearTimeout(timer);ch.close()};
 ch.onmessage=({data})=>{
  const {key,result,identifier}=data||{};
  if(!active.includes(key)||identifier!==values[key]||!Object.hasOwn(status,result))return;
  const label=state(key);label.textContent=status[result];
  label.style.color=result==='error'?'#a53126':result==='loaded'?'#17634d':'#685317';
  if(['loaded','error','declined'].includes(result))done.add(key);
  if(done.size===active.length)sfStopCheck()
 };
 window.open('/#sf-check-'+id,'_blank','noopener,noreferrer')
}
