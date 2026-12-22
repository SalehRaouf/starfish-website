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
function sfEventList(){
 const t=trLabel;
 return [
  ['page_view',t('Page views','مشاهدات الصفحات'),t('Count visits to site pages, including trip pages.','يسجّل زيارات صفحات الموقع، بما فيها صفحات الرحلات.')],
  ['view_item',t('Product views','مشاهدات المنتجات'),t('Count visits to a trip’s details, even when Page views is off.','يسجّل فتح تفاصيل رحلة، حتى لو أوقفت مشاهدات الصفحات.')],
  ['whatsapp',t('WhatsApp clicks','ضغطات واتساب'),t('Count clicks on WhatsApp links. This does not confirm that a message was sent.','يسجّل الضغط على رابط واتساب، ولا يؤكد إرسال رسالة.')],
  ['lead',t('Submitted enquiries','الاستفسارات المرسلة'),t('Count successfully submitted enquiries. Switching this off stops lead tracking in the browser and on the server. Requests still reach the CMS.','يسجّل الاستفسارات المرسلة بنجاح. إيقافه يمنع تتبّعها في المتصفح والخادم، وتستمر الطلبات في الوصول إلى لوحة التحكم.')]
 ]
}
function sfTrackingHelp(){
 const t=trLabel;
 return `<div class="tc-guide"><p>${t('Open a provider above, copy its public ID into the matching field and enable it. Never enter a password or secret key.','افتح المنصة من رابطها، وانسخ المعرّف العام في الخانة المناسبة ثم فعّلها. لا تُدخل كلمات مرور أو مفاتيح سرية.')}</p>
 <h3>${t('Events and privacy','الأحداث والخصوصية')}</h3>
 <p>${t('Choose the actions to measure, then select Save settings. No separate event IDs are needed.','اختر الأحداث التي تريد قياسها ثم اضغط على «حفظ الإعدادات». لا تحتاج إلى معرّف منفصل لكل حدث.')}</p>
 <dl>${sfEventList().map(([,label,meaning])=>`<dt>${label}</dt><dd>${meaning}</dd>`).join('')}</dl>
 <p>${t('Preview sends no tracking data. On the live site, changes apply on reload and require visitor consent. These switches control website events. Review any automatic tags in your provider dashboard separately.','المعاينة لا ترسل بيانات تتبّع. في الموقع المنشور تُطبّق الإعدادات بعد إعادة تحميل الصفحة وبموافقة الزائر. تتحكم المفاتيح في أحداث الموقع، وراجع التتبّع التلقائي بشكل منفصل داخل كل منصة.')}</p></div>`
}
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
 <section class="card" data-no-tr aria-labelledby="tc-events-title">
 <h2 id="tc-events-title">${t('Events and privacy','الأحداث والخصوصية')}</h2>
 <div class="track-events">${sfEventList().map(([key,label])=>`<label class="tc-event">
 <span>${label}</span><input type="checkbox" role="switch" name="event_${key}" ${trk.events?.[key]!==false?'checked':''}></label>`).join('')}</div></section>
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
 values.events=Object.fromEntries(sfEventList().map(([key])=>[key,form.elements['event_'+key].checked]));
 const normalized=sfIdentifiers(values);return Object.fromEntries(Object.keys(values).map(k=>[k,normalized[k]]))
}
document.addEventListener('input',e=>{
 const f=e.target.closest('#trk-form');if(!f)return;
 sfStopCheck();
 f.querySelector('#sf-overlap').hidden=!(f.elements.gtmOn?.checked&&['ga4','meta','clarity','tiktok','snap'].some(k=>f.elements[k+'On']?.checked));
 f.querySelector('output').textContent=trLabel('Unsaved settings','إعدادات غير محفوظة');
 if(e.target.name?.startsWith('event_'))return;
 f.querySelectorAll('[data-state]').forEach(el=>{el.textContent='';el.style.color=''})
});
document.addEventListener('click',e=>{
 if(e.target.matches?.('.tc-help')){
  const d=document.createElement('dialog');d.className='tc-help-dialog';d.setAttribute('data-no-tr','');
  d.setAttribute('aria-label',trLabel('Tracking','التتبّع'));
  d.innerHTML=`<form method="dialog"><button>${trLabel('Close','إغلاق')}</button></form>`+sfTrackingHelp();
  document.body.append(d);d.onclose=()=>d.remove();d.showModal();return
 }
 if(e.target.id==='trk-live'&&trk?.live)sfTestTags(e.target.form);
 if(e.target.id==='trk-check'&&checkTracking(e.target.form))e.target.form.querySelector('output').textContent=trLabel('Format checked locally. Account access was not tested.','تم فحص الصيغة محليًا دون الاتصال بالحساب.')
});
document.addEventListener('submit',async e=>{
 const form=e.target;if(form.id!=='trk-form')return;e.preventDefault();
 if(busy||!fullAccess())return;
 sfStopCheck();const values=checkTracking(form);if(!values)return;
 busy=true;const button=form.querySelector('[type=submit]');button.disabled=true;form.inert=true;
 try{if(typeof tcSaveOptions==='function'){await tcSaveOptions(form,values);return}trk=await api('tracking','PUT',values);form.querySelector('output').textContent=trLabel('Settings saved','تم حفظ الإعدادات')}
 catch(err){toast(err.message,'error')}finally{button.disabled=false;form.inert=false;busy=false}
});

function sfTestTags(form){
 sfStopCheck();
 const values=checkTracking(form),out=form.querySelector('output'),t=trLabel;
 if(!values)return;
 if(Object.keys(values).some(k=>k==='events'?Object.keys(values.events).some(e=>values.events[e]!== (trk.events?.[e]!==false)):values[k]!==trk[k])){out.textContent=t('Save changes first.','احفظ التعديلات أولًا.');return}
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
