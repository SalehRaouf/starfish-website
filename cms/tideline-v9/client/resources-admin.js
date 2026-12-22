'use strict';
globalThis.SFDesk=(()=>{
 const L=(en,ar)=>I18N.lang==='ar'?ar:en, E=v=>esc(String(v??''));
 const today=()=>new Date(Date.now()+14400000).toISOString().slice(0,10);
 const uid=()=>crypto.randomUUID();
 const labels=()=>({resources:L('Resources','الموارد'),options:L('Options','الخيارات'),services:L('Additional services','خدمات إضافية'),bookings:L('Bookings','الحجوزات')});
 const kinds=()=>({boat:L('Boat','قارب'),staff:L('Staff','فريق العمل'),vehicle:L('Vehicle','مركبة'),equipment:L('Equipment','معدات'),room:L('Room','غرفة'),other:L('Other','أخرى')});
 const bases=()=>({unit:L('Per unit','لكل وحدة'),booking:L('Per booking','لكل حجز'),guest:L('Per guest','لكل ضيف')});
 const find=(rows,id)=>rows.find(x=>x.id===id);
 const trips=()=>doc.collections.experiences||[];
 const tripName=id=>tr(find(trips(),id)?.title)||id;
 const opts=(pairs,value)=>pairs.map(([k,v])=>`<option value="${E(k)}" ${value===k?'selected':''}>${E(v)}</option>`).join('');
 const select=(label,k,pairs,value)=>`<label>${label}<select name="${k}" required>${opts(pairs,value)}</select></label>`;
 const field=(label,k,v='',type='text')=>`<label>${label}<input name="${k}" type="${type}" value="${E(v)}" required ${type==='number'?'min="1" max="100000" step="1"':'maxlength="100"'}></label>`;
 const btn=(action,text,id='',cls='')=>`<button class="${cls}" type="button" data-pool="${action}" data-key="${E(id)}">${text}</button>`;
 const title=(a,b)=>`<div class="pool-line"><h2>${a}</h2>${b||''}</div>`;
 let state,view='resources',editor=null,day='',ticket=null,pending=false,epoch=0;
 const target=()=>document.getElementById('sf-pool');
 const instructions=()=>({
  resources:L('Set dates and hours for each asset. One calendar row repeats daily throughout its date range.','حدّد أيام وساعات كل مورد. تتكرر الفترة يوميًا بين التاريخين.'),
  services:L('A service only consumes units when selected with an option.','تُخصم وحدات الخدمة عند اختيارها مع أحد الخيارات فقط.'),
  options:L('Create a named option inside a trip. Give it its own departure limits, requirements and optional services.','أنشئ خيارًا داخل الرحلة وحدد سعة كل موعد والموارد والخدمات المتاحة.'),
  bookings:L('Only confirmed bookings use capacity. Cancelling returns the original allocation.','الحجوزات المؤكدة فقط تخصم من السعة، والإلغاء يعيد الوحدات المحجوزة.')
 })[view];
 function shell(kind){if(kind){view=kind;editor=null}
  const cycle=++epoch;
  queueMicrotask(()=>refresh(cycle));
  return '<div id="sf-pool" data-no-tr><p role="status">'+L('Loading inventory…','جارٍ تحميل الموارد…')+'</p></div>'
 }
 async function refresh(cycle=++epoch){
  try{
   const data=await SFInventory.request();
   if(!target()||cycle!==epoch)return;
   state=data;editor=null;day=day||today();
   if(ticket){view='bookings';editor=booking(ticket);ticket=null}
   render()
  }catch{if(target()&&cycle===epoch)target().innerHTML=`<p role="alert">${L('Could not load inventory.','تعذر تحميل الموارد.')}</p>${btn('refresh',L('Retry','إعادة المحاولة'))}`}
 }
 let dialog=null,lockedProduct='',linkedRow=null;
 function dismiss(){
  const el=dialog;dialog=null;editor=null;lockedProduct='';linkedRow=null;
  if(el){el.close();el.remove();if(typeof tab!=='undefined'&&tab==='Bookings')panel();else SFProducts.mount()}
 }
 async function popup(kind,p){
  if(dialog||!fullAccess())return;
  const data=await SFInventory.request();
  if(dialog)return;
  state=data;view=kind;day=p.date||today();lockedProduct=p.product||'';linkedRow=p.row||null;
  const x=find(trips(),p.product),o=find(state.options,p.option);
  if(kind==='bookings'){
   if(!o&&!find(state.options,p.row?.payload.poolOption))return toast(L('This option is no longer available.','الخيار غير متاح حاليًا.'),'error');
   editor=p.row?booking(p.row):{...booking(),product:p.product,option:p.option,date:day,start:p.start,guests:x?.minGuests||1};
  }else if(kind==='resources'){
   editor=p.resource?structuredClone(find(state.resources,p.resource)):null;
  }else {
   const rate=(key,def)=>x.pricing?.find(a=>a.id===key)?.price??def;
   editor=o?structuredClone(o):{id:uid(),name:'',product:p.product,from:day,to:defaultWindow().to,
     adult:rate('adult',x.price||0),child:rate('child',0),infant:rate('infant',0),price:x.price||0,
     marketPrice:x.marketPrice||0,pricing:p.item?'item':'person',capacity:x.maxGuests||10,unitName:'Boat',
     slots:[{start:'09:00',end:'11:00',qty:p.item?1:x.maxGuests||10}],services:[],needs:[]}
  }
  dialog=document.createElement('dialog');dialog.className='pd-modal';
  dialog.setAttribute('aria-label',labels()[view]);
  dialog.innerHTML=`<div class="pd-top"><b>${E(x?tripName(x.id):labels()[view])}</b><button type="button" data-pool="exit" aria-label="${L('Close','إغلاق')}">×</button></div><div id="sf-pool" data-no-tr></div>`;
  document.body.append(dialog);
  dialog.addEventListener('cancel',e=>{e.preventDefault();if(!pending)dismiss()});
  dialog.showModal();render()
 }
 async function refreshQuote(){
  if(!dialog||view!=='bookings')return;
  state=await SFInventory.request();quote()
 }
 function render(){
  const root=target();if(!root)return;
  if(dialog){
   if(!editor&&view!=='resources')return dismiss();
   root.innerHTML='<div id="pool-error" role="alert"></div>'+(editor?(view==='bookings'?bookingForm():editForm()):catalog());
   if(editor&&view==='bookings')quote();
   if(editor&&view==='options')example();
   dialog.scrollTop=0;return
  }
  root.innerHTML=`<div class="pool-hint">${SFInventory.local?L('Local preview · Saved in this browser only','معاينة محلية · الحفظ داخل المتصفح فقط'):L('Shared CMS preview · Temporary inventory resets on redeploy. Use test references only.','معاينة مشتركة · تُمسح البيانات عند إعادة النشر. استخدم مراجع تجريبية فقط.')} · ${L('Abu Dhabi time','توقيت أبوظبي')}</div>
   <div class="pool-line pool-nav" hidden><div>${Object.entries(labels()).map(([k,v])=>btn('view',v+' · '+state[k].filter(x=>!x.cancelled).length,k,view===k?'primary':'')).join('')}</div>${btn('refresh',L('Refresh','تحديث'))}</div>
   <p role="alert" id="pool-error"></p>
   ${editor?(view==='bookings'?bookingForm():editForm()):catalog()}`;
  if(editor&&view==='bookings')quote();if(editor&&view==='options')example()
 }
 const windows=(x,kind)=>x.map(a=>`<div class="pool-slot"><bdi>${a.start} – ${a.end}</bdi> <span>${a.qty} ${kind}</span></div>`).join('');
 function catalog(){
  const t=labels()[view],record=state[view],isB=view==='bookings',isR=view==='resources';
  const action={resources:L('New resource','إضافة مورد'),options:L('New option','إضافة خيار'),services:L('New service','إضافة خدمة'),bookings:L('Confirm booking','تأكيد حجز')}[view];
  const header=`<div class="pool-line pool-head"><h2>${t}</h2>${isR||isB?field(L('Calendar date','تاريخ التقويم'),'poolDay',day,'date'):''}<div class="sx-line">${btn('refresh',L('Refresh','تحديث'))}${btn('add','＋ '+action,'','primary')}</div></div>`;
  const rows=isB?record.filter(b=>b.date===day).reverse():record;
  const cards=rows.map(x=>{
   if(isB)return `<article class="card">${title(E(x.ref)+(x.source==='online'?' · '+(x.holdUntil&&!x.cancelled?L('Payment hold','حجز مؤقت'):x.confirmedAt?L('Online · Test paid','دفع تجريبي'):L('Released','تم التحرير'))+' · '+E(x.customer):''),x.cancelled?L('Cancelled','ملغي'):btn('cancel',L('Cancel booking','إلغاء الحجز'),x.id,'danger'))}
   <b>${E(tripName(x.product))} · ${E(x.title)}</b><p><bdi>${x.start} – ${x.end}</bdi> · ${x.guests} ${L('guests','ضيوف')}</p>
   <p>${x.extras.map(E).join(' · ')}</p>${x.uses.map(u=>`<div class="pool-slot">${E(find(state.resources,u.resource)?.name||'—')} <b>× ${u.units}</b></div>`).join('')}</article>`;
   let body='';
   if(isR){
    const active=x.windows.filter(w=>w.from<=day&&day<=w.to);
    body=`<small>${E(kinds()[x.kind]||'')} · ${x.windows.length} ${L('calendar entries','فترات')}</small>`;
    body+=active.map(w=>{
     const n=SFPool.peak(state,{date:day,...w},x.id);
     return `<div class="pool-slot"><bdi>${w.start} – ${w.end}</bdi><strong>${n} / ${w.qty} ${L('peak use','أقصى استخدام')}</strong></div><progress max="${w.qty}" value="${n}"></progress>`
    }).join('')||`<p>${L('Closed on this date','غير متاح في هذا اليوم')}</p>`;
    body+=`<p>${[...state.options,...state.services].filter(o=>o.needs.some(n=>n.resource===x.id)).map(o=>E(o.product?tripName(o.product)+' / '+o.name:o.name)).join(' · ')||L('No links yet','لم يتم الربط بعد')}</p>`
   }else{
    if(!x.product)body=`<small>AED ${E(x.price)} · ${E(x.min)}–${E(x.max)}</small>`;
    if(x.product)body=`<b>${E(tripName(x.product))}</b><p>${x.pricing==='item'?L('Per unit','للوحدة')+' · AED '+E(x.price):L('Per person','للشخص')+' · AED '+E(x.adult)}</p>${windows(x.slots,x.per==='guest'?L('guests','ضيوف'):L('bookings','حجوزات'))}`;
    body+=x.needs.map(n=>`<p>${E(find(state.resources,n.resource).name)} × ${n.units} · ${bases()[n.per]}</p>`).join('');
    body+=(x.services||[]).map(k=>`<small>＋ ${E(find(state.services,k).name)} </small>`).join('')
   }
   return `<article class="card">${title(E(x.name),btn('edit',L('Edit','تعديل'),x.id))}${body}</article>`
  }).join('');
  if(isR&&SFInventory.local&&state.version===0&&trips().length>=2){
   return header+`<article class="card pool-example"><h2>${L('Try a shared boat','جرّب قاربًا مشتركًا')}</h2>
    <p>${L('Two cruises share 10 seats at 16:00. Confirm six guests on one trip, then check the other trip or the private boat. Optional transfers have four seats. All prices are examples.','رحلتان تشتركان في ١٠ مقاعد الساعة ٤ عصرًا. أكّد ٦ ضيوف في الأولى وراجع المتاح في الثانية أو القارب الخاص. النقل الاختياري يسع ٤ أشخاص. الأسعار تجريبية.')}</p>
    ${btn('demo',L('Load example','تحميل المثال'))}</article>`
  }
  const strip=isR||isB?`<div class="sf-week"><strong>${L('Active bookings by date','الحجوزات النشطة حسب اليوم')}</strong><div>${Array.from({length:7},(_,i)=>{
  const date=new Date(Date.parse(day)+86400000*i).toISOString().slice(0,10);
  const n=state.bookings.filter(b=>!b.cancelled&&b.date===date).length;
  return btn('pickDay',`<small>${new Date(date+'T12:00Z').toLocaleDateString(L('en-GB','ar-EG'),{weekday:'short',day:'numeric',month:'short'})}</small><b>${n}</b>`,date,i?'':'primary')
 }).join('')}</div></div>`:'';
  return header+strip+(cards?`<div class="pool-grid">${cards}</div>`:`<div class="card pool-empty">${isB?L('No bookings for this date.','لا حجوزات لهذا اليوم.'):L('No entries yet. Use the button above to get started.','لا توجد عناصر بعد. ابدأ من الزر بالأعلى.')}</div>`)
 }
 const defaultSlot=()=>({start:'09:00',end:'11:00',qty:1});
 const defaultWindow=()=>({...defaultSlot(),from:day,to:new Date(Date.parse(day)+29*86400000).toISOString().slice(0,10),end:'18:00'});
 function row(k,v){
  return `<div class="pool-fields pool-row" data-list="${k}">${k==='needs'?
   select(L('Resource','المورد'),'resource',state.resources.map(r=>[r.id,r.name]),v.resource)+field(L('Units','الوحدات'),'units',v.units,'number')+select(L('Consumption','الاستهلاك'),'per',Object.entries(bases()),v.per):
   (k==='windows'?field(L('From date','من تاريخ'),'from',v.from,'date')+field(L('Through','إلى تاريخ'),'to',v.to,'date'):'')+field(L('Starts','البداية'),'start',v.start,'time')+field(L('Ends','النهاية'),'end',v.end,'time')+field(L('Quantity','الكمية'),'qty',v.qty,'number')}
   ${btn('drop',L('Remove','إزالة'),'','danger')}</div>`
 }
 const group=(k,name)=>`<section>${title(name,btn('append',L('＋ Add','＋ إضافة'),k))}<div data-rows="${k}">${editor[k].map(x=>row(k,x)).join('')}</div></section>`;
 const extras=rows=>rows.map(x=>`<label class="pool-check"><input type="checkbox" name="extra" value="${x.id}" ${editor.services.includes(x.id)?'checked':''}>${E(x.name)}</label>`).join('');
 const numeric=(label,k,v=0,step='0.01')=>`<label>${label}<input type="number" name="${k}" min="0" step="${step}" value="${E(v)}" required></label>`;
 const foot=(label)=>`<footer class="pool-line">${btn('close',L('Back','رجوع'))}<span role="alert"></span><button class="primary" type="submit">${label}</button></footer>`;
 function editForm(){
  const isO=view==='options',isR=view==='resources',x=editor;
  const models=()=>`<div class="pd-model" role="group" aria-label="${L('Pricing model','نموذج التسعير')}">${['person','item'].map((key,i)=>`<label><input type="radio" name="pricing" value="${key}" ${(x.pricing||'person')===key?'checked':''}><span><b>${i?L('Per item','لكل وحدة'):L('Per person','لكل فرد')}</b><small>${i?L('One price for a boat, group or trip','سعر موحد لقارب أو مجموعة أو رحلة'):L('Charge each guest by age band','احسب سعر كل ضيف حسب عمره')}</small></span></label>`).join('')}</div>`;
  return `<form class="card" id="pool-editor">${title(labels()[view],find(state[view],x.id)?btn('remove',L('Delete','حذف'),x.id,'danger'):'')}
  <div class="pool-fields">${field(L('Name','الاسم'),'name',x.name)}${isR?select(L('Type','النوع'),'kind',Object.entries(kinds()),x.kind):isO?(lockedProduct?`<input type="hidden" name="product" value="${E(lockedProduct)}">`:select(L('Product','المنتج'),'product',trips().map(t=>[t.id,tr(t.title)]),x.product)):''}</div>
  ${isO?`<h3>01 · ${L('How do you charge?','طريقة التسعير')}</h3>${models()}<h3>02 · ${L('Selling dates & rates','فترة البيع والأسعار')}</h3><div class="pool-fields">${field(L('Sell from','بداية البيع'),'from',x.from||day,'date')}${field(L('Through','إلى تاريخ'),'to',x.to||defaultWindow().to,'date')}</div>
  <div data-person ${x.pricing==='item'?'hidden':''}><div class="pool-fields">${numeric(L('Adult · AED','بالغ · درهم'),'adult',x.adult)}${numeric(L('Child · AED','طفل · درهم'),'child',x.child)}${numeric(L('Infant · AED','رضيع · درهم'),'infant',x.infant)}</div></div>
  <div data-unit ${x.pricing==='item'?'':'hidden'}><div class="pool-fields"><label>${L('Item name · Boat, group, trip','اسم الوحدة · قارب أو مجموعة أو رحلة')}<input name="unitName" value="${E(x.unitName||'Boat')}" maxlength="40"></label>${numeric(L('Price per unit · AED','سعر الوحدة · درهم'),'price',x.price)}${field(L('Guests per unit','ضيوف لكل وحدة'),'capacity',x.capacity||10,'number')}</div></div>
  <div class="pool-fields">${numeric(L('Market price · AED (0 to hide)','سعر السوق · درهم (صفر للإخفاء)'),'marketPrice',x.marketPrice||0)}</div>
  <div class="pool-hint" id="pd-example">${L('The selling price above is the net price. Slot quantity counts guests for per-person pricing and whole units for per-item pricing.','سعر البيع أعلاه هو السعر الصافي. كمية الموعد تُحسب بالضيوف عند البيع للفرد وبالوحدات الكاملة عند البيع للوحدة.')}</div>`:''}
  ${view==='services'?`<div class="pool-fields">${numeric(L('Unit price · AED','سعر الوحدة · درهم'),'price',x.price)}${numeric(L('Minimum required','الحد الأدنى المطلوب'),'min',x.min,'1')}${field(L('Maximum','الحد الأقصى'),'max',x.max||1,'number')}</div>`:''}
  ${isR?group('windows',L('Availability calendar','تقويم الإتاحة')):''}
  ${isO?'<h3>03 · '+L('Schedule & inventory','المواعيد والسعة')+'</h3>':''}${isO?group('slots',L('Departure times & quantity','المواعيد والكميات')):''}
  ${isO?`<p>${L('Sharing a 10-seat boat? Allocate 1 seat per guest for shared trips or 10 seats per unit for a private boat.','لمشاركة قارب من ١٠ مقاعد، خصص مقعدًا لكل ضيف في الرحلة المشتركة أو ١٠ مقاعد لكل وحدة في الرحلة الخاصة.')}</p>`:''}
  ${!isR?group('needs',L('Required resources','الموارد المطلوبة')):''}
  ${isO&&state.services.length?`<section><h2>${labels().services}</h2>${extras(state.services)}</section>`:''}
  <p>${L('Changes apply to new bookings. Existing reservations keep their allocations.','التعديلات للحجوزات الجديدة. الحجوزات السابقة تحتفظ بوحداتها.')}</p>
  ${foot(L('Save','حفظ'))}</form>`
 }
 function example(){
  const f=document.querySelector?.('#pool-editor');if(!f||view!=='options')return;
  const z=f.elements,person=z.pricing.value==='person',qty=Number(z.capacity.value)||1;
  for(const inp of f.querySelectorAll('[data-unit] input,[data-person] input'))inp.required=!inp.closest('[hidden]')&&inp.name!=='unitName';
  const val=person?2*Number(z.adult.value)+Number(z.child.value):Number(z.price.value);
  const txt=person?L('2 adults + 1 child','بالغان وطفل'):L('1 unit · up to ','وحدة واحدة · حتى ')+qty+L(' guests',' ضيوف');
  const nb=f.querySelector('#pd-example');
  nb.innerHTML=`<b>${txt} = AED ${val.toLocaleString('en-US',{maximumFractionDigits:2})}</b><br>${person?L('Slot quantity is the number of guests.','الكمية في كل موعد هي عدد الضيوف.'):L('Slot quantity is the number of whole units.','الكمية في كل موعد هي عدد الوحدات الكاملة.') }`;
  for(const input of f.querySelectorAll('[data-list=slots] [name=qty]'))input.parentElement.firstChild.textContent=person?L('Guest places','عدد المقاعد'):L('Whole units','عدد الوحدات');
 }
 function booking(row){
  const p=row?.payload||{},o=find(state.options,p.poolOption)||state.options.find(x=>x.product===p.poolProduct)||state.options[0];
  if(!o)return null;
  return {id:uid(),ref:row?'REQ-'+row.id:'',option:o.id,date:p.date||day,start:p.time||o.slots[0].start,guests:p.guests||1,units:p.poolUnits||1,amounts:p.poolAmounts||{},services:p.poolExtras||[],linked:!!row,product:p.poolProduct}
 }
 function bookingForm(){
  const b=editor,o=find(state.options,b.option);
  const available=state.options.filter(a=>!b.product||a.product===b.product);
  if(!o||!available.length)return btn('close',L('Create an option first','أضف خيارًا أولًا'));
  const services=state.services.filter(x=>o.services.includes(x.id));
  return `<form class="card" id="pool-editor"><h2>${L('Confirm a booking','تأكيد حجز')}</h2>
  ${linkedRow?`<div class="pool-hint">${E(linkedRow.payload.name)} · ${E(linkedRow.payload.date)} · ${E(linkedRow.payload.time)} · ${E(linkedRow.payload.guests)} ${L('guests','ضيوف')}<br>${E(linkedRow.payload.whatsapp||linkedRow.payload.phone||'')} ${E(linkedRow.payload.email||'')} ${E(linkedRow.payload.preferredContact||'')}</div>`:''}
  <div class="pool-fields">${select(L('Product · Option','المنتج · الخيار'),'option',available.map(a=>[a.id,tripName(a.product)+' · '+a.name]),b.option)}
  ${field(L('Reference','مرجع الحجز'),'ref',b.ref).replace('<input',b.linked?'<input readonly':'<input')}
  ${field(L('Date','التاريخ'),'date',b.date,'date')}${select(L('Departure','الموعد'),'start',o.slots.map(a=>[a.start,a.start+' – '+a.end]),b.start)}
  ${field(L('Guests','الضيوف'),'guests',b.guests,'number')}${o.pricing==='item'?field(L('Units','الوحدات'),'units',b.units||1,'number'):''}</div>
  ${services.length?`<section><h2>${labels().services}</h2>${services.map(x=>numeric(E(x.name)+' · '+(x.min||0)+'–'+(x.max||1),'svc_'+x.id,b.amounts?.[x.id]??x.min??0,'1')).join('')}</section>`:''}
  <section id="pool-quote" aria-live="polite"></section>${foot(L('Confirm & reserve','تأكيد وحجز السعة'))}</form>`
 }
 function read(f){
  const data=Object.fromEntries(new FormData(f));
  const x={id:editor.id},services=[...f.querySelectorAll('[name=extra]:checked')].map(n=>n.value);
  if(view==='bookings'){
   const amounts=Object.fromEntries([...f.querySelectorAll('[name^=svc_]')].map(n=>[n.name.slice(4),Number(n.value)]));
   return {...x,ref:data.ref.trim(),option:data.option,date:data.date,start:data.start,guests:Number(data.guests),units:Number(data.units||1),services:Object.keys(amounts).filter(k=>amounts[k]>0),amounts}
  }
  x.name=data.name.trim();
  if(view==='options')Object.assign(x,{product:data.product,pricing:data.pricing,unitName:data.unitName.trim()||'Item',marketPrice:+data.marketPrice,per:data.pricing==='person'?'guest':'booking',adult:+data.adult,child:+data.child,infant:+data.infant,capacity:+data.capacity,price:+data.price,from:data.from,to:data.to,services,slots:[],needs:[]});
  if(view==='services')Object.assign(x,{price:+data.price,min:+data.min,max:+data.max,needs:[]});
  if(view==='resources')Object.assign(x,{kind:data.kind,windows:[]});
  for(const el of f.querySelectorAll('[data-list]')){
   const v=Object.fromEntries([...el.querySelectorAll('input,select')].map(n=>[n.name,n.type==='number'?Number(n.value):n.value]));
   x[el.dataset.list].push(v)
  }
  return x
 }
 function quote(){
  const f=document.querySelector('#pool-editor'),out=document.querySelector('#pool-quote');if(!f||!out)return;
  const submit=f.querySelector('button[type=submit]');submit.disabled=true;
  try{
   const b=read(f),r=SFPool.quote(state,b),x=find(trips(),r.line.product);
   const blocked=!x||x.soldOut||x.published===false||b.date<today()||x.closedDates?.some(a=>a.date===b.date)||
    (Array.isArray(x.days)&&!find(state.options,b.option)?.days&&!x.days.includes(new Date(b.date+'T00:00Z').getUTCDay()))||
    b.guests<(x.minGuests||1)||b.guests>(x.maxGuests||100000);
   const duplicate=state.bookings.some(a=>!a.cancelled&&a.ref.toLowerCase()===b.ref.toLowerCase());
   out.innerHTML=title(duplicate?L('Already confirmed','تم تأكيد الحجز سابقًا'):blocked?L('Check trip dates, status and group size','تحقق من التاريخ وحالة الرحلة وعدد الضيوف'):r.left?L('Available for this group','متاح لهذه المجموعة'):L('Insufficient capacity','السعة غير كافية'))+
   r.limits.map(a=>`<div class="pool-slot"><b>${E(a.label)}</b><span>${a.qty-a.used} ${L('free','متاح')} · ${a.units} ${L('needed','مطلوب')} · ${a.left} ${L('groups fit','مجموعات ممكنة')}</span></div>`).join('');
   if(dialog&&!r.left)out.innerHTML+='<div class="pd">'+SFProducts.conflict(b,r,'',linkedRow?.payload)+'</div>';
   if(dialog&&r.left&&linkedRow&&(b.start!==linkedRow.payload.time||b.date!==linkedRow.payload.date||b.guests!==+linkedRow.payload.guests||b.option!==linkedRow.payload.poolOption||b.units!==+(linkedRow.payload.poolUnits||1)))out.innerHTML+=`<p class="pool-hint">${L('Changed from the original request. Confirm only after the guest agrees.','تم تعديل الطلب الأصلي. لا تؤكد قبل موافقة الضيف.')}</p>`;
   submit.disabled=pending||blocked||duplicate||r.left<1;return !submit.disabled
  }catch{out.textContent=L('Choose a valid date and group size.','اختر تاريخًا وعددًا صالحين.');return false}
 }
 function notice(msg){
  const el=target()?.querySelector('footer [role=alert],#pool-error');
  const field=target()?.querySelector('footer [role=alert]')||el;
  if(field)field.textContent=msg
 }
 async function commit(a){
  if(pending)return;pending=true;
  const cycle=++epoch;
  const f=target();if(f)f.inert=true;
  try{
   const next=await SFInventory.request({...a,version:state.version});
   if(!target()||epoch!==cycle)return;
   if(dialog&&a.type==='confirm')SFProducts.follow(find(next.options,a.option).product,a.date,a.start);
   if(dialog&&a.type==='save'&&a.kind==='options'){
    const x=a.value;
    const current=SFProducts.when(find(trips(),x.product));
    SFProducts.follow(x.product,current.date>=x.from&&current.date<=x.to?current.date:x.from,x.slots.some(t=>t.start===current.start)?current.start:x.slots[0].start)
   }
   state=next;editor=null;
   if(dialog&&view==='resources')SFProducts.mount();
   if(a.date)day=a.date;
   render();toast(L('Inventory updated','تم تحديث الموارد'))
  }catch(e){
   if(target()&&cycle===epoch)notice(L(e.message+' · Check availability or refresh.',I18N.t(e.message)+' · تحقق من السعة أو حدّث البيانات.'))
  }finally{pending=false;if(f)f.inert=false}
 }
 document.addEventListener('submit',e=>{
  if(e.target.id!=='pool-editor')return;
  e.preventDefault();if(!fullAccess()||pending)return;
  const x=read(e.target);
  if(view==='bookings'){if(quote())commit({type:'confirm',...x})}
  else commit({type:'save',id:x.id,kind:view,value:x})
 });
 document.addEventListener('change',e=>{
  const n=e.target;
  if(!n.closest('#sf-pool'))return;
  if(n.name==='pricing'){
   n.form.querySelector('[data-person]').hidden=n.value==='item';
   n.form.querySelector('[data-unit]').hidden=n.value!=='item';
   if(!find(state.options,editor.id)){
    for(const input of n.form.querySelectorAll('[data-list=slots] [name=qty]'))input.value=n.value==='item'?1:n.form.elements.capacity.value;
   }
   example();return
  }
  if(n.name==='poolDay'&&n.value){day=n.value;render();return}
  if(view==='bookings'&&editor){
   if(n.name==='option'){
    const value=read(n.form);
    editor={...editor,...value,services:[],amounts:{},units:1,start:find(state.options,value.option).slots[0].start};render()
   }else quote()
  }
 });
 document.addEventListener('input',e=>{if(e.target.closest('#pool-editor')&&view==='options')example();if(e.target.closest('#pool-editor')&&view==='bookings'&&e.target.name!=='option')quote()});
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-pool],[data-pool-request]');
  if(!b||!fullAccess()||pending)return;
  const {pool:a,key:k,poolRequest}=b.dataset;
  if(a==='pickDay'){day=k;render();return}
  if(poolRequest&&globalThis.SFProducts){
   const row=find(inbox,poolRequest);if(row)popup('bookings',{row,date:row.payload.date}).catch(e=>toast(e.message,'error'));return
  }
  if(poolRequest){
   ticket=find(inbox,poolRequest);
   document.querySelector('nav [data-tab="Shared resources"]').click();return
  }
  if(!target()||!state)return;
  if(a==='exit'){dismiss();return}
  if(a==='refresh'){refresh();return}
  if(a==='demo'&&SFInventory.local&&state.version===0){
   commit(SFPool.sample(trips().map(t=>t.id),day));return
  }
  if(a==='view'){view=k;editor=null}
  if(a==='close')editor=null;
  if(a==='add'){
   if(view==='bookings'&&!state.options.length)return notice(L('Create an option first.','أضف خيارًا أولًا.'));
   if(view==='services'&&!state.resources.length)return notice(L('Add a resource first.','أضف موردًا أولًا.'));
   editor=view==='bookings'?booking():{id:uid(),name:'',windows:[defaultWindow()],slots:[defaultSlot()],per:'booking',services:[],needs:[]}
  }
  if(a==='edit')editor=structuredClone(find(state[view],k));
  if(a==='append'){
   if(k==='needs'&&!state.resources.length)return notice(L('Add a resource first.','أضف موردًا أولًا.'));
   const privateUnit=view==='options'&&target().querySelector('[name=pricing]:checked')?.value==='item';
   const first=state.resources[0];
   const suggested=privateUnit&&first?.kind==='boat'&&first.windows[0].qty===Number(target().querySelector('[name=capacity]').value)?first.windows[0].qty:1;
   target().querySelector('[data-rows="'+k+'"]').insertAdjacentHTML('beforeend',row(k,k==='windows'?defaultWindow():k==='slots'?defaultSlot():{per:view==='services'?'unit':target().querySelector('[name=pricing]:checked')?.value==='person'?'guest':'unit',units:suggested}));
   if(view==='options')example();return
  }
  if(a==='drop'){b.closest('[data-list]').remove();return}
  if(a==='cancel'||a==='remove'){
   if(confirm(a==='cancel'?L('Cancel this booking and release its units?','إلغاء الحجز وإعادة السعة؟'):L('Delete this record?','حذف هذا العنصر؟')))commit({type:a,kind:view,id:k});
   return
  }
  render()
 });
 I18N.add({'Shared resources':'الموارد المشتركة','Not enough capacity':'السعة غير كافية','Calendar windows overlap':'توجد فترات متداخلة','Inventory changed. Refresh and retry':'تغيرت السعة. حدّث الصفحة وأعد المحاولة','Resource capacity already in use':'السعة مستخدمة بحجوزات حالية','Unknown record':'العنصر مرتبط بسجل آخر','Add at least one time slot':'أضف فترة واحدة على الأقل'});
 return {shell,popup,refreshQuote}
})();
