// Deployment secrets are never sent to the dashboard or preview.
function tcProviderOptions(v){
 const t=trLabel;
 return `<details class="card"><summary>${t('Server events and event map','أحداث الخادم وخريطة الأحداث')}</summary>
 <p>${t('Only submitted enquiries count as leads. Server credentials belong in hosting settings. Tests use synthetic data.','تُسجل الاستفسارات المرسلة فقط كعملاء محتملين. تُحفظ المفاتيح في إعدادات الاستضافة وتستخدم الاختبارات بيانات تجريبية.')}</p>
 ${['ga4','meta'].map(k=>`<label class="check-row"><input type="checkbox" name="server${k}" ${v['server'+(k==='ga4'?'Ga4':'Meta')]?'checked':''} ${v.providers?.[k]?'':'disabled'}>${k==='ga4'?'GA4 Measurement Protocol':'Meta Conversions API'} · ${v.providers?.[k]?t('Configured','مُعدّ'):t('Requires server credentials','يحتاج مفاتيح الخادم')}</label>`).join('')}
 <button type="button" id="tc-lead-test" ${v.live?'':'disabled'}>${t('Test saved server settings','اختبار إعدادات الخادم المحفوظة')}</button>
 <p role="status" id="tc-result"></p>
 <div style="overflow:auto"><table dir="ltr"><thead><tr><th>GA4</th><th>Meta</th><th>TikTok</th><th>Snapchat</th></tr></thead>
 <tbody>${[['page_view','PageView','page','PAGE_VIEW'],['view_item','ViewContent','ViewContent','VIEW_CONTENT'],['whatsapp_click','Contact','Contact','CUSTOM_EVENT_1'],['generate_lead','Lead','SubmitForm','SIGN_UP']].map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div></details>`
}
async function tcSaveOptions(form,values){
 values.serverGa4=form.elements.serverga4.checked;values.serverMeta=form.elements.servermeta.checked;
 trk=await api('tracking','PUT',values);
 form.querySelector('output').textContent=trLabel('Settings saved','تم حفظ الإعدادات')
}
document.addEventListener('click',async e=>{
 const b=e.target;if(b.id!=='tc-lead-test'||!trk.live||busy)return;
 b.disabled=true;
 try{
  const result=await api('tracking/test','POST',{});
  document.querySelector('#tc-result').textContent=Object.entries(result).map(([key,v])=>key+' · '+v).join(' / ')||trLabel('No active server integrations.','لا توجد خدمات خادم مفعلة.')
 }catch(err){toast(err.message,'error')}finally{b.disabled=false}
});
