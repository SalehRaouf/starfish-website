'use strict';
globalThis.SFStudio=(()=>{
 const L=(a,b)=>I18N.lang==='ar'?b:a,E=x=>esc(String(x??'')),by=(list,id)=>list.find(x=>x.id===id);
 const trips=()=>doc.collections.experiences,now=()=>new Date(Date.now()+14400000).toISOString().slice(0,10);
 const label=o=>L(o.name,o.ar||o.name);
 let state;
 const btn=(action,title,id='',cls='')=>`<button type="button" class="${cls}" data-studio="${action}" data-ref="${E(id)}">${title}</button>`;
 const help=k=>`<button class="sf-tip" aria-label="${L('Help','مساعدة')}" type="button" data-studio="help" data-ref="${E(k)}">?</button>`;
 const input=(caption,key,val='',type='text',props='')=>`<label>${caption}<input type="${type}" name="${key}" value="${E(val)}" ${props}></label>`;
 const num=(title,k,val,min=0,max=100000,step=1)=>input(title,k,val,'number',`min="${min}" max="${max}" step="${step}" required`);
 const heading=(title,more='')=>`<div class="sx-line"><h3>${title}</h3>${more}</div>`;
 const txt={
  Overview:['Review new messages and items needing attention, then open a shortcut.','راجع الرسائل الجديدة والتنبيهات وافتح القسم المطلوب من الاختصارات.'],
  'Home page':['Edit banners and text. Drag sections to change their order, then preview the page.','عدّل صور البانر والنصوص واسحب الأقسام لترتيبها ثم راجع المعاينة.'],
  'About us':['Update the homepage introduction, company story and team visibility.','عدّل مقدمة الصفحة الرئيسية وقصة الشركة وظهور الفريق.'],
  'Recommendation rows':['Choose the products, their order and how each row appears.','حدد الرحلات وترتيبها وطريقة عرض كل صف.'],
  'Product categories':['Group similar trips to make filtering easier.','اجمع الرحلات المتشابهة لتسهيل البحث.'],
  Gallery:['Select photos and videos, then arrange the featured image and the smaller tiles.','اختر الصور والفيديو ورتّب الصورة الرئيسية ومربعات المعرض.'],
  Team:['Add team photos and roles. Show the team from About us.','أضف صور الفريق وأدواره وفعّل ظهوره من صفحة من نحن.'],
  Blog:['Write articles and choose which ones to publish.','اكتب المقالات وحدد ما تريد نشره.'],
  FAQs:['Add common questions and concise answers in both languages.','أضف الأسئلة المتكررة وإجابات مختصرة باللغتين.'],
  Coupons:['Review discount amounts, dates and eligible products.','راجع قيمة الخصم وفترة الصلاحية والمنتجات المشمولة.'],
  Reviews:['Manage guest feedback and the Google reviews section.','راجع آراء الضيوف وإعدادات تقييمات جوجل.'],
  Quotations:['Prepare a quote for a customer and review its items before sharing.','جهّز عرض السعر وراجع بنوده قبل مشاركته.'],
  Settings:['Edit contact information, social links and general website preferences.','عدّل بيانات الاتصال وروابط التواصل وإعدادات الموقع العامة.'],
  'Media library':['Upload files and select them again when editing a product or page.','ارفع الملفات لاستخدامها في صفحات الموقع والرحلات.'],
  Tracking:['Set provider IDs and check the events sent by the website. Preview tests use sample data.','اضبط معرفات التتبع وراجع الأحداث. تجارب المعاينة تستخدم بيانات تجريبية.'],
  History:['Review earlier publications. Save your current work before restoring a version.','راجع الإصدارات السابقة واحفظ تعديلاتك قبل استعادة إصدار قديم.'],
  'Users & access':['Manage staff access and assign roles to each team member.','أدر صلاحيات الدخول وحدد دور كل عضو في الفريق.'],
  orders:['Review the recorded payment state and delivery status. Confirm external payments only after receipt.','راجع حالة العملية والتسليم. لا تسجّل دفعة خارجية إلا بعد استلامها.'],
  carts:['Open a saved cart, check the guest’s details and prepare a follow-up message.','افتح السلة وراجع التفاصيل وجهّز رسالة متابعة للعميل.'],
  invoices:['Set invoice details and currency before taking payments.','حدّد بيانات الفاتورة والعملة قبل استقبال المدفوعات.'],
  customers:['Review customer details and open previous orders.','راجع بيانات العميل وطلباته السابقة.'],
  pg:['Preview the setup steps. Test settings cannot enable online booking.','راجع خطوات الربط. الإعدادات التجريبية لا تفعّل الحجز الإلكتروني.'],
  Options:['Create a separate option for each experience, such as Economy or Elite. Its pricing model is fixed once saved.','أنشئ خيارًا لكل تجربة مثل الاقتصادية أو المميزة. لا يمكن تغيير نموذج التسعير بعد الحفظ.'],
  'Pricing & availability':['Set each option’s rates, selling dates, operating days, departure times and turnaround. See occupied seats in Operations → Bookings calendar.','اضبط سعر كل خيار وفترة البيع والأيام والمواعيد ووقت التجهيز. راجع السعة المحجوزة في التشغيل ← تقويم الحجوزات.'],
  Pricing:['Set each option’s selling price. A higher market price appears crossed out. Enter 0 to hide it.','حدد سعر بيع كل خيار. يظهر سعر السوق مشطوبًا إذا كان أعلى. اكتب صفرًا لإخفائه.'],
  Availability:['Choose a date and time to see confirmed guests, holds and remaining capacity across shared boats.','اختر اليوم والوقت لمراجعة الضيوف المؤكدين والحجوزات المؤقتة والسعة المشتركة.'],
  Buffer:['Enter working hours in Abu Dhabi time. A departure is included only if the trip ends by closing. Turnaround time is reserved after each departure.','أدخل ساعات العمل بتوقيت أبوظبي. يجب أن تنتهي الرحلة قبل الإغلاق أو عنده. تُحجز مهلة التجهيز بعد كل رحلة.'],
  Pool:['A shared passenger uses one seat. A private boat can reserve all 10 seats even with two guests. Only link a boat when the trips share it.','يحجز كل ضيف مقعدًا في الرحلة المشتركة. القارب الخاص يحجز كل المقاعد حتى لو كان عليه ضيفان. اربط الرحلات التي تستخدم نفس القارب.'],
  Bookings:['A confirmed booking uses capacity. Cancelling releases it. Marking a message Done only closes the conversation.','الحجز المؤكد يخصم السعة والإلغاء يعيدها. إنهاء الطلب يُغلق المحادثة فقط.'],
  Requests:['Reply by either channel. Review & reserve checks capacity before confirmation. Done only updates the conversation.','يمكن الرد بالطريقتين. اختر مراجعة وتأكيد للتحقق من السعة. إنهاء الطلب يغيّر حالة المحادثة فقط.'],
  'Additional services':['Add a photo and a unit price, then link one or more products. A minimum of zero makes the service optional.','أضف صورة وسعر الوحدة واربط الخدمة برحلة أو أكثر. الحد الأدنى صفر يجعل الخدمة اختيارية.'],
  'Shared resources':['Create a boat or staff pool and define its hours and quantity. Link it from Products → Options.','حدد سعة القارب أو الفريق وأوقات العمل ثم اربطه من المنتجات ← الخيارات.'],
  Products:['Start with the trip name. Add options, enter rates, then check availability. Open Photos and Trip details to complete the listing.','ابدأ باسم الرحلة، ثم أضف الخيارات والأسعار وراجع الإتاحة. أكمل الصور والتفاصيل قبل النشر.'],
  Payments:['Review orders and recover carts here. Only a verified live gateway can accept online bookings.','راجع الطلبات وتابع السلات. الحجز الإلكتروني يتطلب بوابة دفع فعلية مفعلة.'],
  Basics:['Set the product name, link, category, visibility and booking mode.','حدد الاسم والرابط والتصنيف والظهور وطريقة الحجز.'],
  Photos:['Select a cover first, then arrange the other photos.','حدد الغلاف ثم رتّب بقية الصور.'],
  'Trip details':['Explain the route, meeting point, inclusions and what guests should bring.','وضّح المسار ونقطة الالتقاء وما يشمله السعر وماذا يحضر الضيوف.'],
  'Related products':['Select trips to recommend alongside this one.','حدد الرحلات التي تقترحها بجانب هذه الرحلة.'],
  Links:['Connect this product to related website content.','اربط الرحلة بالمحتوى المرتبط بها في الموقع.']
 };
 function dialog(title,content,save,caption=L('Save','حفظ')){
  const d=document.createElement('dialog');d.className='sx-dialog';d.setAttribute('data-no-tr','');
  d.setAttribute('aria-label',title);
  d.innerHTML=`<form><div class="sx-top"><h2>${E(title)}</h2><button type="button" class="sx-x" aria-label="${L('Close','إغلاق')}">×</button></div><div class="sx-main">${content}</div><div class="sx-bottom"><span role="alert"></span>${save?`<button class="primary" type="submit">${caption}</button>`:''}</div></form>`;
  document.body.append(d);const f=d.querySelector('form');f.querySelector('.sx-x').onclick=()=>d.close();
  f.onsubmit=async e=>{e.preventDefault();if(!save||f.inert)return;f.inert=true;
   try{await save(f,new FormData(f));d.close()}catch(err){f.querySelector('[role=alert]').textContent=err.message}finally{f.inert=false}};
  d.onclose=()=>d.remove();d.showModal();return f
 }
 const payReady=()=>!globalThis.sfProductDemo&&!pgPreview&&pgData?.gateways?.some(g=>g.live&&g.enabled&&g.mode==='live'&&(g.currencyOk||g.fx));
 function allow(){
  if(trips().some(x=>x.published!==false&&x.importSchedule?.boat&&!state?.options?.some(o=>o.product===x.id&&o.pricing==='item'))){
   toast(L('Review and save the imported private boat option before publishing.','راجع واحفظ خيار القارب الخاص المستورد قبل النشر.'),'error');return false
  }
  if(payReady()||!trips().some(x=>x.booking==='online'&&x.published!==false))return true;
  toast(L('Connect a live payment gateway or choose Request booking.','فعّل بوابة دفع حقيقية أو اختر طلب حجز.'),'error');return false
 }
 function decorate(){
  const nav=document.querySelector('#cms-nav');if(!nav)return;
  const h=document.querySelector('.workspace header h1');if(h){h.querySelector('.sf-tip')?.remove();h.insertAdjacentHTML('beforeend',help(tab==='Payments'?payView:tab))}
  if(tab==='Additional services'||tab==='Bookings'){
   const p=document.querySelector('.workspace .section-intro');if(p)p.textContent=L(...txt[tab])
  }
  const old=[...nav.querySelectorAll('[data-tab]:not([data-sview]),[data-sview=orders]')],links=new Map(old.map(b=>[b.dataset.tab,b]));
  const cart=[['orders','Orders','الطلبات'],['carts','Carts','السلات'],['customers','Customers','العملاء'],['invoices','Invoice settings','إعدادات الفواتير'],['pg','Payment integration','بوابات الدفع']];
  const groups=[['Pages','الصفحات',MODEL.pages.map(pageTab)],['Content management','إدارة المحتوى',[...MODEL.collections.map(collTab),'Additional services']],['Operations','التشغيل',['Requests','Bookings','Shared resources','Quotations','Reviews']],['Payments','المدفوعات',['Payments']],['Manage','الإدارة',['Media library','Tracking','Settings','History','Users & access']]];
  SFPlan.capture();
  const saved=new Set([...nav.querySelectorAll('details[open]')].map(n=>n.dataset.group));
  nav.replaceChildren();if(links.has('Overview'))nav.append(links.get('Overview'));
  for(const [en,ar,keys] of groups){
   const items=keys.map(k=>links.get(k)).filter(Boolean);if(!items.length)continue;
   const block=document.createElement('details');block.dataset.group=en;
   block.open=saved.has(en)||keys.includes(tab)||tab==='Overview'&&en==='Content management';
   block.innerHTML=`<summary>${L(en,ar)}</summary>`;
   if(en==='Payments')block.insertAdjacentHTML('beforeend',cart.map(([key,e,a])=>`<button type="button" data-tab="Payments" data-sview="${key}" class="${tab==='Payments'&&key===payView?'active':''}">${L(e,a)}</button>`).join(''));
   else block.append(...items);
   nav.append(block)
  }
  for(const b of old)if(!nav.contains(b)&&b.dataset.tab!=='Payments')nav.append(b);
  for(const k of ['Bookings','Additional services','Shared resources']){
   const el=links.get(k);if(el)el.textContent=L(k,{'Bookings':'الحجوزات','Additional services':'الخدمات الإضافية','Shared resources':'الموارد المشتركة'}[k])
  }
  SFPlan.restore(nav);
  if(tab==='Bookings'){if(h)h.firstChild.textContent=L('Bookings calendar','تقويم الحجوزات');links.get('Bookings').textContent=L('Bookings calendar','تقويم الحجوزات')}
  else if(links.has('Bookings'))links.get('Bookings').textContent=L('Bookings calendar','تقويم الحجوزات');
 }
 const keys=['Basics','Options','Pricing & availability','Photos','Trip details','Related products','Coupons'];
 function steps(groups,x){
  const [bas,price,photos,details,avail,rel,links]=groups;
  const opt=document.createElement('fieldset');opt.className='field-group sx-options';opt.innerHTML='<legend></legend>';price.before(opt);
  const selector=price.querySelector('[data-path$="|booking"]');
  if(selector){
   const field=selector.closest('.field')||selector.closest('label')||selector;
   bas.querySelector('.fields').append(field);field.querySelector('.help-text')?.remove();
   if(!payReady()){
    if(x.booking==='online'||!x.booking)x.booking=selector.value='inquiry';
    selector.insertAdjacentHTML('afterend',`<small class="sx-muted">${L('Online booking requires a live payment gateway.','الحجز الإلكتروني يحتاج بوابة دفع مفعّلة.')}</small>`);
    selector.addEventListener('change',()=>{if(selector.value==='online'&&!payReady()){selector.value=x.booking='inquiry';toast(L('Connect a live gateway first. Request booking is still active.','فعّل بوابة دفع أولًا. ما زال طلب الحجز هو الوضع الحالي.'),'error')}},true)
   }
  }
  const move=document.createElement('div');move.className='sx-rates';price.querySelector('legend').after(move);
  const cal=document.createElement('div');cal.className='sx-board pd';avail.querySelector('legend').after(cal);
  if(avail.remove){
   avail.remove();avail.classList.add('pl-setup');avail.querySelector('legend').textContent=L('Calendar exceptions','استثناءات التقويم');price.append(avail);
   if(canEdit())SFPlan.enhance(bas,price,details,links,x)
  }
  groups.splice(0,groups.length,...[bas,opt,price,photos,details,rel,links].filter(Boolean));
  const names=L(keys,['الأساسيات','الخيارات','الأسعار والإتاحة','الصور','تفاصيل الرحلة','رحلات مرتبطة','الكوبونات']);
  groups.forEach((g,i)=>{g.querySelector('legend').innerHTML=E(names[i])+' '+help(keys[i])});
  return names
 }
 function contact(p,ref){
  const item=by(trips(),p.poolProduct||p.product||p.experience)||trips().find(t=>tr(t.title)===p.item||t.title?.en===p.item);
  const link=item?.slug?siteURL()+'#/products/'+encodeURIComponent(item.slug):siteURL()+'#/trips';
  const person=String(p.name||'').trim().split(/\s+/)[0],what=p.item||tr(item?.title)||L('your trip','رحلتك');
  const msg=L(`Hi ${person}, this is the Star Fish Cruises team. We’re following up on your request for ${what} (#${ref}).`,`أهلًا ${person}، معك فريق ستار فيش. بنتابع طلبك بخصوص ${what} رقم ${ref}.`)+'\n'+[p.date,p.time,p.guests?L(p.guests+' guests',p.guests+' ضيوف'):''].filter(Boolean).join(' · ')+'\n'+link+'\n'+L('Do these details still work for you?','هل التفاصيل دي لسه مناسبة لحضرتك؟');
  const phone=sfPhone(p.whatsapp||p.phone);
  const mail=p.email?`<a class="button ${p.preferredContact==='whatsapp'?'':'primary'}" href="mailto:${encodeURIComponent(p.email).replace('%40','@')}?subject=${encodeURIComponent('Star Fish Cruises · '+ref)}&amp;body=${encodeURIComponent(msg)}">${rqIcon('email')} ${L('Reply by email','رد بالبريد')}</a>`:'';
  const wa=phone?`<a class="button ${p.preferredContact==='whatsapp'?'primary':''}" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(msg)}">${rqIcon('whatsapp')} ${L('WhatsApp','واتساب')}</a>`:'';
  return p.preferredContact==='whatsapp'?wa+mail:mail+wa
 }
 const siteURL=()=>location.protocol==='file:'?(localStorage.getItem('sf-public-url')||'https://starfish-cruises-preview.onrender.com/') :location.origin+'/';

 const kind=o=>o.pricing==='item'?L('Per item','للوحدة'):L('Per person','للفرد');
 async function commit(kind,value,remove=false,version=state.version){
  state=await SFInventory.request({kind,value,id:value.id,type:remove?'remove':'save',version});
  if(tab==='Additional services')document.querySelector('#panel').innerHTML=serviceList();
  else await SFProducts.mount();
  toast(L('Saved in this browser','تم الحفظ في هذا المتصفح'))
 }
 function paint(card,x,s,root,board){
  state=s;const os=s.options.filter(o=>o.product===x.id),cal=card.querySelector('.sx-board'),rates=card.querySelector('.sx-rates');if(!cal||!rates)return;
  const controls=card.querySelector('.sx-options legend');controls.innerHTML=L('Options','الخيارات')+' '+help('Options');
  root.innerHTML=heading(L('Ways to book','خيارات الرحلة'),btn('option',L('＋ Add option','＋ إضافة خيار'),x.id,'primary'))+
   os.map(o=>`<article class="sx-row"><div><span class="sx-chip">${kind(o)}</span><h3>${E(label(o))}</h3>${o.summary?`<p>${E(L(o.summary,o.summaryAr||o.summary))}</p>`:''}<small>${E(o.from)} — ${E(o.to)} · ${o.slots.length} ${L('departures','مواعيد')} · ${o.pricing==='item'?o.capacity+' '+L('guests per unit','ضيف لكل وحدة'):L('Shared seats','مقاعد للأفراد')}</small></div><div>${btn('edit',L('Edit option','تعديل الخيار'),o.id)}${btn('delete',L('Remove','حذف'),o.id,'danger')}</div></article>`).join('')+
   (!os.length?`<p>${L('Add your first option to set its schedule and prices.','أضف خيارك الأول لتحديد المواعيد والأسعار.')}</p>`:'');
  if(x.importSchedule?.boat&&!os.some(v=>v.pricing==='item'))root.insertAdjacentHTML('beforeend',`<p class="sx-info">${L('Private boat ready to review · Add option','قارب خاص جاهز للمراجعة · أضف خيارًا')} · AED ${E(x.importSchedule.boat)}</p>`);
  const defaults=rates.nextElementSibling;
  if(defaults)for(const el of defaults.children){
   const keep=el.querySelector('[data-path$="|minGuests"],[data-path$="|maxGuests"]');
   el.hidden=!!os.length&&!keep
  }
  for(const field of cal.parentElement.querySelectorAll(':scope > .fields > *'))if(field.matches?.('.weekdays')||field.querySelector('[data-path$="|seats"],[data-add$="|departures"],[data-path*="|departures|"]'))field.hidden=!!os.length;
  const extras=s.services.filter(v=>v.products?.includes(x.id));
  rates.innerHTML=os.map(o=>`<article class="sx-row"><div><span class="sx-chip">${kind(o)}</span><h3>${E(label(o))}</h3><small>${o.pricing==='item'?E(o.unitName)+' · AED '+o.price:bands(x,o).map(b=>E(L(b.en,b.ar||b.en))+' · AED '+b.price).join('  /  ')}</small>${SFPlan.schedule(o)}</div><div>${btn('rate',L('Edit price','تعديل السعر'),o.id)}${btn('schedule',L('Edit availability','تعديل الإتاحة'),o.id,'primary')}</div></article>`).join('')+
   heading(L('Additional services','الخدمات الإضافية')+' '+help('Additional services'),btn('attach',L('＋ Attach service','＋ ربط خدمة'),x.id))+
   extras.map(v=>`<p>${E(label(v))} · AED ${v.price}</p>`).join('')+(os.length?heading(L('Group size per booking','عدد الضيوف لكل حجز')):'');
  cal.innerHTML='';
 }
 function bands(x,o){
  if(o.bands)return o.bands;
  const list=x.pricing?.length?x.pricing:[{id:'adult',label:{en:'Adult',ar:'بالغ'},ageMin:12,ageMax:0}];
  return list.map(b=>({id:b.id,en:b.label?.en||b.id,ar:b.label?.ar||'',lo:b.ageMin||0,hi:b.ageMax||120,price:o[b.id]??b.price??0}))
 }
 function option(x,o,scheduling=false){
  const version=state.version,first=o?.slots[0],a=o||{id:crypto.randomUUID(),product:x.id,pricing:'person',name:'',needs:[],services:[],adult:x.price||0,child:0,infant:0,price:x.price||0,capacity:x.maxGuests||10,marketPrice:x.marketPrice||0};
  const preset=x.importSchedule||{};
  if(!o){
   if(preset.boat&&!state.options.some(t=>t.product===x.id&&t.pricing==='item')){
    a.pricing='item';a.price=preset.boat;a.name='Private boat';a.ar='قارب خاص'
   }
   a.buffer=preset.buffer||0;a.minutes=preset.minutes;
   if(preset.generated&&x.departures?.length&&x.departures.every(r=>r.time&&r.end&&r.end>r.time)){
    a.slots=x.departures.map(r=>({start:r.time,end:r.end,qty:a.pricing==='item'?1:x.seats||x.maxGuests||10}));
    a.open=a.slots[0].start;a.close=a.slots.at(-1).end
   }
  }
  const isItem=a.pricing==='item';
  const type=o?`<div class="sx-info">${kind(a)} · ${L('Locked for this option','ثابت لهذا الخيار')}</div>`:
   `<div class="sx-grid">${['person','item'].map((k,i)=>`<label class="sx-tile"><input type="radio" name="model" value="${k}" ${k===a.pricing?'checked':''}><b>${kind({pricing:k})}</b><small>${i?L('Sell the whole boat, group or unit.','سعر موحد للقارب أو المجموعة أو الوحدة.'):L('Charge each guest by age.','سعر لكل ضيف حسب عمره.')}</small></label>`).join('')}</div>`;
  const half=`<div class="sx-grid">${input('English','title',a.name,'text','required maxlength="90"')}${input('العربية','ar',a.ar,'text','maxlength="90"')}</div>`;
  const slot=t=>`<div class="sx-grid sx-slot">${input(L('Start','البداية'),'start',t.start,'time','required')}${input(L('End','النهاية'),'end',t.end,'time','required')}${num(L('Quantity','الكمية'),'qty',t.qty,1)}<button type="button" data-drop aria-label="${L('Remove','حذف')}">×</button></div>`;
  const pool=n=>`<div class="sx-grid sx-need"><label>${L('Resource','المورد')}<select name="resource" required>${state.resources.map(r=>`<option value="${E(r.id)}" ${n.resource===r.id?'selected':''}>${E(r.name)}</option>`).join('')}</select></label><label>${L('Reserve for each','احجز لكل')}<select name="per">${[['guest','Guest','ضيف'],['unit','Whole unit','وحدة كاملة'],['booking','Booking','حجز']].map(([k,en,ar])=>`<option value="${k}" ${n.per===k?'selected':''}>${L(en,ar)}</option>`).join('')}</select></label>${num(L('Places used','الأماكن المستخدمة'),'use',n.units,1)}<button type="button" data-drop aria-label="${L('Remove','حذف')}">×</button></div>`;
  const f=dialog(o?L('Edit option','تعديل الخيار'):L('Create option','إنشاء خيار'),`<div class="sx-track"></div>
   <section>${heading(L('Option name','اسم الخيار'),help('Options'))}${half}
   <div class="sx-grid">${input('Short description','summary',a.summary,'text','maxlength="160"')}${input('وصف مختصر','summaryAr',a.summaryAr,'text','maxlength="160"')}</div>
   ${heading(L('Pricing model','طريقة التسعير'))}${type}
   <div class="sx-grid" data-unit>${input(L('Unit name','اسم الوحدة'),'unitName',a.unitName||'Boat','text','maxlength="50"')}${num(L('Guests per unit','السعة لكل وحدة'),'capacity',a.capacity||10,1)}</div></section>
   <section hidden>${heading(L('Operating calendar','تقويم التشغيل'),help('Buffer'))}${SFPlan.repeat(a,x)}
   <div class="sx-grid">${input(L('From','من'),'from',a.from||now(),'date','required')}${input(L('Until','حتى'),'to',a.to||new Date(Date.now()+180*86400000).toISOString().slice(0,10),'date','required')}</div>
   <div class="sx-grid">${input(L('Opens','بدء التشغيل'),'open',a.open||first?.start||'08:00','time','required')}${input(L('Closes','نهاية التشغيل'),'close',a.close||'20:00','time','required')}</div>
   <div class="sx-grid">${num(L('Duration (min)','المدة بالدقائق'),'minutes',a.minutes||(first?(+first.end.slice(0,2)- +first.start.slice(0,2))*60+ +first.end.slice(3)- +first.start.slice(3):120),1,1439)}${num(L('Buffer (min)','التجهيز بالدقائق'),'buffer',a.buffer||0,0,1439)}${num(L('Seats per trip','مقاعد لكل رحلة'),'limit',first?.qty||a.slots?.[0]?.qty||(isItem?1:x.seats||x.maxGuests||10),1)}</div>
   <div class="sx-info" data-preview></div><div class="sx-line"><button type="button" data-generate>${L('Use these times','اعتماد المواعيد')}</button><button type="button" data-manual>${L('＋ Manual departure','＋ موعد يدوي')}</button></div><div data-times>${(a.slots||[]).map(slot).join('')}</div></section>
   <section hidden>${heading(L('Shared capacity','السعة المشتركة'),help('Pool'))}<p>${L('Leave empty if this option has its own inventory.','اتركه فارغًا إذا كان الخيار له سعة مستقلة.')}</p><div data-links>${a.needs.map(pool).join('')}</div>
   ${state.resources.length?`<button type="button" data-pair>${L('＋ Link a resource','＋ ربط مورد')}</button>`:L('Create a resource in Operations first.','أنشئ موردًا من التشغيل أولًا.')}<div data-explain class="sx-info"></div></section>
   <div class="sx-line"><button type="button" data-back>${L('Back','السابق')}</button><button type="button" data-next class="primary">${L('Continue','متابعة')} →</button></div>`,
   async(f,z)=>{
    if(step!==2){show(step+1);throw Error('')}
    const item=model()==='item',get=k=>z.get(k).trim(),data={...a,name:get('title'),ar:get('ar'),summary:get('summary'),summaryAr:get('summaryAr'),pricing:model(),per:item?'booking':'guest',unitName:get('unitName')||'Boat',capacity:+get('capacity'),days:get('repeat')==='all'?[0,1,2,3,4,5,6]:z.getAll('week').map(Number),from:get('from'),to:get('to'),open:get('open'),close:get('close'),minutes:+get('minutes'),buffer:+get('buffer'),slots:z.getAll('start').map((start,i)=>({start,end:z.getAll('end')[i],qty:+z.getAll('qty')[i]})),needs:z.getAll('resource').map((resource,i)=>({resource,units:+z.getAll('use')[i],per:z.getAll('per')[i]}))};
    if(!o&&!item){data.price=x.price||0;data.bands=bands(x,{});for(const b of data.bands)if(['adult','child','infant'].includes(b.id))data[b.id]=b.price}
    await commit('options',data,false,version)
   },L('Save option','حفظ الخيار'));
  const find=q=>f.querySelector(q),v=f.elements,model=()=>o?o.pricing:v.model.value;
  let step=0,generated,changed=!o&&!a.slots?.length;
  f.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&step<2){e.preventDefault();find('[data-next]').click()}});
  const render=()=>{
   const item=model()==='item';find('[data-unit]').hidden=!item;
   v.limit.parentElement.firstChild.textContent=item?L('Units per trip','وحدات لكل رحلة'):L('Seats per trip','مقاعد لكل رحلة');
   try{generated=SFPool.schedule(v.open.value,v.close.value,+v.minutes.value,+v.buffer.value,+v.limit.value);
    find('[data-preview]').textContent=generated.slots.map(t=>t.start+' – '+t.end).join('   •   ')+(generated.skipped?L(' · Outside hours from ',' · خارج ساعات العمل من ')+generated.skipped:'')||L('No departure fits','لا توجد رحلة مناسبة')
   }catch{generated=null;find('[data-preview]').textContent=L('Check operating hours.','راجع ساعات التشغيل.')}
   find('[data-times]').hidden=changed;
   find('[data-preview]').hidden=!changed;
   find('[data-generate]').textContent=changed?L('Adjust generated times','تعديل المواعيد المقترحة'):L('Auto-generate times','إنشاء المواعيد تلقائيًا');
   find('[data-manual]').hidden=changed&&!!generated?.slots.length;
   find('[data-explain]').textContent=[...f.querySelectorAll('.sx-need')].map(r=>{
    const res=by(state.resources,r.querySelector('select').value),units=r.querySelector('[name=use]').value,per=r.querySelector('[name=per]').selectedOptions[0].textContent;
    return res.name+' · '+units+' / '+per+' · '+L('Pool capacity ','سعة المورد ')+res.windows[0].qty
   }).join(' • ');find('[data-explain]').hidden=!find('[data-explain]').textContent
  };
  function show(i){
   step=i;[...f.querySelectorAll('section')].forEach((el,n)=>el.hidden=n!==i);
   find('.sx-track').innerHTML=L(['Option','Schedule','Resources'],['الخيار','المواعيد','الموارد']).map((s,n)=>`<span class="${n===i?'on':''}">${n+1} · ${s}</span>`).join('');
   find('[data-back]').hidden=!i;find('[data-next]').hidden=i===2;find('[type=submit]').hidden=i!==2;
   find('[role=alert]').textContent='';find('.sx-main').scrollTop=0;render()
  }
  const generate=()=>{if(!generated?.slots.length)return false;find('[data-times]').innerHTML=generated.slots.map(slot).join('');changed=false;return true};
  f.oninput=e=>{if(e.target.name==='model'){v.limit.value=model()==='item'?1:x.maxGuests||10;changed=true}
   if(['minutes','buffer','open','close','limit'].includes(e.target.name))changed=true;
   if(e.target.closest('.sx-slot'))changed=false;render()};
  f.onclick=e=>{
   const b=e.target;if(b.hasAttribute('data-drop')){if(b.closest('.sx-slot'))changed=false;b.parentElement.remove();render()}
   if(b.hasAttribute('data-generate')){if(changed)generate();else changed=true;render()}
   if(b.hasAttribute('data-manual')){find('[data-times]').insertAdjacentHTML('beforeend',slot({start:'',end:'',qty:v.limit.value}));changed=false;render()}
   if(b.hasAttribute('data-pair')){const r=state.resources.find(r=>![...f.querySelectorAll('[name=resource]')].some(n=>n.value===r.id));if(!r){find('[role=alert]').textContent=L('All resources are linked.','كل الموارد مرتبطة بالفعل.');return}
    find('[data-links]').insertAdjacentHTML('beforeend',pool({resource:r.id,per:model()==='item'?'unit':'guest',units:model()==='item'?r.windows[0].qty:1}));render()}
   if(b.hasAttribute('data-back'))show(step-1);
   if(b.hasAttribute('data-next')){
    const fail=msg=>find('[role=alert]').textContent=msg;
    if(step===1&&v.repeat.value==='custom'&&!f.querySelector('[name=week]:checked'))return fail(L('Select at least one day.','اختر يومًا على الأقل.'));
    if(step===1&&changed&&!generate())return fail(L('No departure fits these hours.','لا يوجد موعد مناسب.'));
    render();const bad=[...find('section:not([hidden])').querySelectorAll('input,select')].find(n=>!n.checkValidity());if(bad)return bad.reportValidity();
    if(step===1){
     const times=[...f.querySelectorAll('.sx-slot')].map(r=>[r.querySelector('[name=start]').value,r.querySelector('[name=end]').value]).sort();
     const m=t=>+t.slice(0,2)*60+ +t.slice(3);
     if(v.from.value>v.to.value||!times.length||times.some(([a,z],i)=>a>=z||a<v.open.value||z>v.close.value||i&&m(a)<m(times[i-1][1])+ +v.buffer.value))return fail(L('Check dates, hours and gaps between departures.','راجع التواريخ والساعات والفواصل بين الرحلات.'));
    }
    show(step+1)
   }
  };show(scheduling?1:0)
 }

 function rate(o){
  const version=state.version,item=o.pricing==='item',x=by(trips(),o.product);
  const row=b=>`<div class="sx-band" data-id="${E(b.id)}">${input('English','en',b.en,'text','required maxlength="40"')}${input('العربية','ar',b.ar,'text','maxlength="40"')}${num(L('Age from','من عمر'),'lo',b.lo,0,120)}${num(L('To','إلى'),'hi',b.hi,0,120)}${num(L('Net · AED','الصافي · درهم'),'cost',b.price,0,999999,.01)}${b.id==='adult'?'':`<button type="button" data-del aria-label="${L('Remove','حذف')}">×</button>`}</div>`;
  const f=dialog(label(o),`${heading(kind(o),help('Pricing'))}${item?num(L('Net price per ','سعر الوحدة ')+E(o.unitName)+' · AED','price',o.price,0,999999,.01):`<div data-bands>${bands(x,o).map(row).join('')}</div><button type="button" data-plus>${L('＋ Add guest category','＋ إضافة فئة ضيوف')}</button>`}
  ${num(L('Market price · AED (0 to hide)','سعر السوق · درهم (صفر للإخفاء)'),'market',o.marketPrice||0,0,999999,.01)}`,async(f,z)=>{
   let data={...o,marketPrice:+z.get('market')};
   if(item)data.price=+z.get('price');
   else{
    data.bands=[...f.querySelectorAll('.sx-band')].map((el,i)=>({id:el.dataset.id,en:z.getAll('en')[i].trim(),ar:z.getAll('ar')[i].trim(),lo:+z.getAll('lo')[i],hi:+z.getAll('hi')[i],price:+z.getAll('cost')[i]}));
    for(const key of ['adult','child','infant'])data[key]=by(data.bands,key)?.price||0
   }
   await commit('options',data,false,version);
   const os=state.options.filter(v=>v.product===x.id);
   x.price=Math.min(...os.map(v=>v.pricing==='item'?v.price:v.adult));x.marketPrice=os.find(v=>(v.pricing==='item'?v.price:v.adult)===x.price)?.marketPrice||0;
   mark()
  });
  if(!item)f.onclick=e=>{
   if(e.target.hasAttribute('data-del'))e.target.parentElement.remove();
   if(e.target.hasAttribute('data-plus'))f.querySelector('[data-bands]').insertAdjacentHTML('beforeend',row({id:'guest_'+crypto.randomUUID().slice(0,8),en:'Senior',ar:'كبار السن',lo:60,hi:120,price:o.adult}))
  }
 }
 const picture=v=>/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v.image)?`<img class="sx-img" alt="" src="${E(v.image)}">`:'';
 function serviceList(){
  return `<section class="card sx-services" data-no-tr>${heading(L('Additional services','الخدمات الإضافية')+' · '+state.services.length,btn('newservice',L('＋ New service','＋ خدمة جديدة'),'','primary'))}
   ${state.services.map(v=>`<article class="sx-row">${picture(v)}<div><b>${E(label(v))}</b><p>AED ${v.price} · ${v.min}–${v.max}</p><small>${trips().filter(x=>v.products?.includes(x.id)).map(x=>E(tr(x.title))).join(' · ')||L('Unassigned','غير مرتبطة')}</small></div><div>${btn('service',L('Edit','تعديل'),v.id)}${btn('unservice',L('Remove','حذف'),v.id,'danger')}</div></article>`).join('')||`<div class="sx-info">${L('Offer a birthday cake, a jet ski ride or another extra. Choose the trips that offer it.','أضف تورتة عيد ميلاد أو جولة جت سكي واختر الرحلات المناسبة لها.')}</div>`}</section>`
 }
 function services(){
  queueMicrotask(async()=>{try{state=await SFInventory.request();if(tab==='Additional services')document.querySelector('#panel').innerHTML=serviceList()}catch(e){toast(e.message,'error')}});
  return L('Loading…','جارٍ التحميل…')
 }
 const tick=(k,id,name,on)=>`<label class="sx-tile"><input type="checkbox" value="${E(id)}" name="${k}" ${on?'checked':''}><b>${E(name)}</b></label>`;
 function service(v,product){
  const version=state.version;
  const a=v||{id:crypto.randomUUID(),price:0,min:0,max:1,products:product?[product]:[]};
  const f=dialog(v?label(v):L('New service','خدمة جديدة'),`<div class="sx-grid">${input('Service name','title',a.name,'text','required maxlength="95"')}${input('اسم الخدمة','ar',a.ar,'text','maxlength="95"')}</div>
  ${picture(a)}${input(L('Image · JPG, PNG or WebP up to 500 KB','صورة حتى ٥٠٠ كيلوبايت'),'file','','file','accept="image/jpeg,image/png,image/webp"')}
  <div class="sx-grid">${num(L('Unit price · AED','سعر الوحدة بالدرهم'),'price',a.price,0,999999,.01)}${num(L('Minimum','الحد الأدنى'),'min',a.min)}${num(L('Maximum','الحد الأقصى'),'max',a.max,1)}</div>
  ${heading(L('Linked products','الرحلات المرتبطة'),help('Additional services'))}${trips().map(x=>tick('products',x.id,tr(x.title),a.products?.includes(x.id))).join('')}`,async(f,z)=>{
    const file=z.get('file');let image=a.image||'';
    if(file?.size){
     if(file.size>500000||!/^image\/(jpeg|webp|png)$/.test(file.type))throw Error(L('Choose a supported image under 500 KB.','اختر صورة مدعومة أقل من ٥٠٠ كيلوبايت.'));
     image=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})
    }
    await commit('services',{...a,needs:[],name:z.get('title').trim(),ar:z.get('ar'),image,price:+z.get('price'),min:+z.get('min'),max:+z.get('max'),products:z.getAll('products')},false,version)
   })
 }
 function attach(id){
  const version=state.version;
  const f=dialog(L('Attach services','ربط الخدمات'),state.services.map(v=>tick('selected',v.id,label(v)+' · AED '+v.price,v.products?.includes(id))).join('')+btn('createHere',L('＋ Create new service','＋ إنشاء خدمة جديدة'),id),async(f,z)=>{
   state=await SFInventory.request({type:'linkServices',product:id,services:z.getAll('selected'),version});await SFProducts.mount()
  })
 }
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-studio]');if(!b)return;
  e.preventDefault();const {studio:k,ref:id}=b.dataset;
  try{
   if(k==='help'){
    if(id==='Tracking')return dialog(L('Tracking','التتبّع'),sfTrackingHelp());
    const copy=txt[id]?L(...txt[id]):I18N.t(intro(id)||L('Review and update this section.','راجع هذا القسم وعدّل محتواه.'));
    return dialog(L('How it works','شرح القسم'),`<p>${E(copy)}</p>`)
   }
   if(!fullAccess()||!state)return;
   const o=by(state.options,id),v=by(state.services,id);
   if(k==='option')option(by(trips(),id));
   if(k==='edit')option(by(trips(),o.product),o);
   if(k==='rate')rate(o);
   if(k==='schedule')option(by(trips(),o.product),o,true);
   if(k==='attach')attach(id);
   if(k==='createHere'){b.closest('dialog').close();service(null,id)}
   if(k==='newservice'||k==='service')service(v);
   if(k==='delete'||k==='unservice'){
    if(confirm(L('Remove this entry? Existing reservations are protected.','حذف العنصر؟ الحجوزات القائمة محمية.')))await commit(k==='delete'?'options':'services',k==='delete'?o:v,true)
   }
  }catch(err){toast(err.message,'error')}
 });
 return {hasOptions:id=>!!state?.options.some(o=>o.product===id),dialog,steps,paint,option,services,contact,allow,decorate,siteURL}
})();
