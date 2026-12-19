let trk=null;
async function loadTracking(){
 trk=null;
 try{trk=await api('tracking')}catch(e){toast(e.message,'error')}
}
const trLabel=(en,ar)=>I18N.lang==='ar'?ar:en;
function trackingPanel(){
 const t=trLabel;
 if(!trk)return '<button type="button" data-tab="Tracking">'+t('Load settings','تحميل الإعدادات')+'</button>';
 const provider=(key,title,label,example)=>`<section class="card">
 <header><span class="track-icon ${key}">${key==='ga4'?'G':'∞'}</span><h2>${title}</h2></header>
 <label class="field"><span class="lbl">${label}</span><input autocomplete="off" dir="ltr" name="${key}" maxlength="22" ${key==='meta'?'inputmode="numeric"':''} placeholder="${example}" value="${esc(trk[key])}"></label>
 <label class="check-row"><input type="checkbox" name="${key}On" ${trk[key+'On']?'checked':''}> ${t('Enable after launch and consent','تفعيل بعد الإطلاق وموافقة الزائر')}</label>
 <small data-state="${key}"></small></section>`;
 return `<form id="trk-form" data-no-tr>
 <div class="track-note">${trk.live?t('Production settings · Changes apply on the next page load after saving.','إعدادات الموقع المنشور · تطبق بعد الحفظ وإعادة التحميل.'):t('Preview mode · No data goes to Google or Meta. You can save IDs and test the format here.','وضع المعاينة · لن تُرسل أي بيانات إلى جوجل أو ميتا. يمكنك حفظ المعرّفات وفحص صيغتها هنا.')}</div>
 <div class="track-grid">${provider('ga4','Google Analytics 4',t('Measurement ID','معرّف القياس'),'G-XXXXXXXXXX')}${provider('meta','Meta Pixel',t('Pixel ID','معرّف البكسل'),'123456789012345')}</div>
 <div class="card"><h2>${t('Visitor choices','اختيارات الزائر')}</h2>
 <p>${t('Analytics and advertising are optional and off by default. Visitors can change their choice in the footer. Use public IDs only. Never paste passwords, tokens or scripts.','التحليلات والإعلانات اختيارية ومتوقفة افتراضيًا. يمكن للزائر تعديل موافقته من أسفل الصفحة. أدخل معرّفات عامة فقط، بدون كلمات مرور أو رموز سرية أو أكواد.')}</p>
 <div class="track-events">${[t('Page views','مشاهدات الصفحات'),t('Trip views','مشاهدات الرحلات'),t('WhatsApp clicks','ضغطات واتساب'),t('Submitted enquiries','الطلبات المرسلة')].map(x=>'<span>'+x+'</span>').join('')}</div></div>
 <div class="track-actions"><button type="submit" class="primary">${t('Save settings','حفظ الإعدادات')}</button><button type="button" id="trk-check">${t('Check ID format','فحص المعرّفات')}</button><output role="status"></output></div></form>`
}
function checkTracking(form){
 const t=trLabel,values={};
 let bad;
 for(const key of ['ga4','meta']){
  const input=form.elements[key],state=form.querySelector('[data-state="'+key+'"]');
  values[key]=input.value.trim();values[key+'On']=form.elements[key+'On'].checked;
  try{
   sfIdentifiers({[key]:values[key],[key+'On']:values[key+'On']});
   input.removeAttribute('aria-invalid');state.style.color='#226052';
   state.textContent=!values[key]?t('No ID entered','لم يتم إدخال المعرّف'):t('Valid format','صيغة صحيحة')+' · '+(!values[key+'On']?t('Off','متوقف'):trk.live?t('Consent required','يتطلب موافقة'):t('Preview only','معاينة فقط'))
  }catch{
   input.setAttribute('aria-invalid','true');bad||=input;state.style.color='#a53126';
   state.textContent=key==='ga4'?t('Use G- followed by letters or digits.','استخدم G- ثم أحرف إنجليزية كبيرة أو أرقام.'):t('Enter a numeric Pixel ID.','أدخل رقم البكسل.')
  }
 }
 form.querySelector('output').textContent='';
 if(bad){bad.focus();return}
 return sfIdentifiers(values)
}
document.addEventListener('input',e=>{
 const f=e.target.closest('#trk-form');if(!f)return;
 f.querySelector('output').textContent=trLabel('Unsaved settings','إعدادات غير محفوظة');
 f.querySelectorAll('[data-state]').forEach(el=>el.textContent='')
});
document.addEventListener('click',e=>{
 if(e.target.id==='trk-check'&&checkTracking(e.target.form))e.target.form.querySelector('output').textContent=trLabel('Format checked locally. Account access was not tested.','تم فحص الصيغة محليًا دون الاتصال بالحساب.')
});
document.addEventListener('submit',async e=>{
 const form=e.target;if(form.id!=='trk-form')return;e.preventDefault();
 if(busy||!fullAccess())return;
 const values=checkTracking(form);if(!values)return;
 busy=true;const button=form.querySelector('[type=submit]');button.disabled=true;
 try{trk=await api('tracking','PUT',values);form.querySelector('output').textContent=trLabel('Settings saved','تم حفظ الإعدادات')}
 catch(err){toast(err.message,'error')}finally{button.disabled=false;busy=false}
});
