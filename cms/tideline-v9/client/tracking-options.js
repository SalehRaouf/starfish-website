// Server credentials stay on the host. Check only previously saved integrations.
const tcChannels=['ga4','meta'];
function tcAvailability(v,dirty=false){
 const t=trLabel;
 if(!v.live)return t('Live tests are off in preview.','الاختبار الفعلي غير متاح في المعاينة.');
 if(dirty)return t('Save your changes before testing.','احفظ التعديلات قبل الاختبار.');
 if(v.events?.lead===false)return t('Submitted enquiries is off.','تتبّع الاستفسارات المرسلة متوقف.');
 if(!tcChannels.some(k=>v.providers?.[k]))return t('Add server credentials in your hosting settings first.','أضف مفاتيح الخادم في إعدادات الاستضافة أولًا.');
 if(!tcChannels.some(k=>v.providers?.[k]&&v[k+'On']&&v[k]&&v[k==='ga4'?'serverGa4':'serverMeta']))return t('Enable a service and its server events, then save.','فعّل الخدمة وأحداث الخادم ثم احفظ الإعدادات.');
 return ''
}
function tcProviderOptions(v){
 const t=trLabel,reason=tcAvailability(v);
 const platforms=['GA4','Meta','TikTok','Snapchat'];
 const rows=[
  [t('Page view','زيارة الصفحة'),'page_view','PageView','page','PAGE_VIEW'],
  [t('Trip view','عرض الرحلة'),'view_item','ViewContent','ViewContent','VIEW_CONTENT'],
  [t('WhatsApp click','ضغطة واتساب'),'whatsapp_click','Contact','Contact','CUSTOM_EVENT_1'],
  [t('Enquiry sent','إرسال استفسار'),'generate_lead','Lead','SubmitForm','SIGN_UP']
 ];
 return `<details class="card tc-server" data-no-tr><summary>${t('Server events and event map','أحداث الخادم وخريطة الأحداث')}</summary>
 <p>${t('Only submitted enquiries count as leads. Server tests use sample data.','الاستفسارات المرسلة فقط تُحتسب كعملاء محتملين. الاختبار يستخدم بيانات تجريبية.')}</p>
 <div class="tc-channels">${tcChannels.map(k=>{
 const ready=!!v.providers?.[k],on=v[k==='ga4'?'serverGa4':'serverMeta'];
 return `<label><input type="checkbox" name="server${k}" ${on?'checked':''} ${ready?'':'disabled'}>
 <span><strong dir="ltr">${k==='ga4'?'GA4 Measurement Protocol':'Meta Conversions API'}</strong>
 <small class="${ready?'ready':''}">${ready?t('Credentials configured','المفاتيح متاحة'):t('Server credentials required','مفاتيح الخادم مطلوبة')}</small></span></label>`
 }).join('')}</div>
 <div class="tc-test"><button type="button" id="tc-lead-test" aria-describedby="tc-result" ${reason?'disabled':''}>${t('Test server settings','اختبار إعدادات الخادم')}</button><span role="status" id="tc-result">${reason}</span></div>
 <h3 id="tc-map-title">${t('Event map','خريطة الأحداث')}</h3>
 <div class="tc-map"><table aria-labelledby="tc-map-title">
 <thead><tr>${[t('Visitor action','إجراء الزائر'),...platforms].map(x=>`<th scope="col">${x}</th>`).join('')}</tr></thead>
 <tbody>${rows.map(([action,...events])=>`<tr><th scope="row">${action}</th>${events.map((event,i)=>`<td><span aria-hidden="true">${platforms[i]}</span><code dir="ltr">${event}</code></td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`
}
function tcTestState(form,dirty){
 const reason=tcAvailability(trk,dirty);
 form.querySelector('#tc-lead-test').disabled=!!reason;
 form.querySelector('#tc-result').textContent=reason
}
document.addEventListener('input',e=>{
 const form=e.target.closest('#trk-form');
 if(form)tcTestState(form,true)
});
async function tcSaveOptions(form,values){
 values.serverGa4=form.elements.serverga4.checked;values.serverMeta=form.elements.servermeta.checked;
 trk=await api('tracking','PUT',values);
 tcTestState(form,false);
 form.querySelector('output').textContent=trLabel('Settings saved','تم حفظ الإعدادات')
}
document.addEventListener('click',async e=>{
 const b=e.target;if(b.id!=='tc-lead-test'||b.disabled||!trk.live||busy)return;
 const form=b.form,result=form.querySelector('#tc-result');
 b.disabled=true;form.inert=true;
 result.textContent=trLabel('Testing saved settings…','جارٍ اختبار الإعدادات المحفوظة…');
 try{
  const response=await api('tracking/test','POST',{});
  const labels={accepted:trLabel('Accepted','تم القبول'),rejected:trLabel('Rejected','تم الرفض'),unavailable:trLabel('Unavailable','غير متاح'),test_code_required:trLabel('Test code required','رمز الاختبار مطلوب')};
  result.textContent=Object.entries(response).map(([key,v])=>(key==='ga4'?'GA4':'Meta')+' · '+(labels[v]||v)).join(' / ')||trLabel('No active server integrations.','لا توجد خدمات خادم مفعلة.')
 }catch(err){result.textContent=err.message}finally{b.disabled=false;form.inert=false}
});
