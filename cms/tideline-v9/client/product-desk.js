'use strict';
globalThis.SFProducts=(()=>{
 const L=(e,a)=>I18N.lang==='ar'?a:e,E=v=>esc(String(v??'')),by=(arr,id)=>arr.find(x=>x.id===id);
 const trip=id=>by(doc.collections.experiences,id);
 const name=id=>trip(id)?.title?.[I18N.lang]||tr(trip(id)?.title)||id;
 const today=()=>new Date(Date.now()+14400000).toISOString().slice(0,10);
 const add=(date,n)=>new Date(Date.parse(date)+86400000*n).toISOString().slice(0,10);
 const pretty=d=>new Date(d+'T12:00Z').toLocaleDateString(I18N.lang==='ar'?'ar-EG':'en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
 const btn=(action,id,text,c='',attr='')=>`<button type="button" data-pd="${action}" data-pid="${E(id)}" class="${c}" ${attr}>${text}</button>`;
 const line=(a,b)=>`<div class="pd-line"><div>${a}</div>${b}</div>`;
 const badge=(txt,c='')=>`<span class="pd-badge ${c}">${txt}</span>`;
 const money=n=>'AED '+Number(n||0).toLocaleString('en-US',{maximumFractionDigits:2});
 const mode=o=>o.pricing==='item'?L('Per item','لكل وحدة'):L('Per person','لكل فرد');
 const unit=o=>E(o.unitName||L('Item','وحدة'));
 const options=id=>s.options.filter(o=>o.product===id);
 const active=b=>!b.cancelled;
 let s,rows=[],seq=0;
 const picks=new Map();let deadline;
 const when=x=>{
  const times=[...new Set(options(x.id).flatMap(o=>o.slots.map(t=>t.start)))].sort();
  const a=picks.get(x.id)||{};
  const start=times.includes(a.start)?a.start:times.includes('16:00')?'16:00':times[0];
  const date=a.date|| (globalThis.sfProductDemo?add(today(),1):today());
  return {times,start,date}
 };
 function base(o,date,start){
  const mandatory=s.services.filter(r=>o.services.includes(r.id)&&r.min);
  return {date,start,option:o.id,guests:1,units:1,services:mandatory.map(r=>r.id),amounts:Object.fromEntries(mandatory.map(r=>[r.id,r.min]))}
 }
 function open(x,date){
  return x&&!x.soldOut&&x.published!==false&&date>=today()&&!x.closedDates?.some(c=>c.date===date)&&(!Array.isArray(x.days)||x.days.includes(new Date(date+'T00:00Z').getUTCDay()))
 }
 function relevant(r,idx){
  const q=r.line,id=q.uses[idx-1]?.resource;
  return s.bookings.filter(b=>active(b)&&q.date===b.date&&(idx?b.start<SFPool.until(q)&&q.start<SFPool.until(b)&&b.uses.some(u=>u.resource===id):b.option===q.option&&b.start===q.start))
 }
 function ledger(r,idx){
  const list=relevant(r,idx),id=r.line.uses[idx-1]?.resource;
  if(!list.length)return '';
  return list.map(b=>line(`<strong>${E(name(b.product))}</strong> · ${E(b.title)}<small>${E(b.ref)} · ${b.holdUntil?L('Payment hold','حجز مؤقت'):b.source==='online'?L('Online · Test paid','دفع تجريبي'):L('Confirmed','مؤكد')} ${E(b.customer)} · <bdi>${b.start} – ${b.end}</bdi> · ${b.guests} ${L('guests','ضيوف')}${id?' · '+b.uses.find(u=>u.resource===id).units+' '+L('units used','وحدة مستخدمة'):''}</small>`,btn('cancel',b.id,L('Cancel booking','إلغاء الحجز'),'danger'))).join('')
 }
 function detail(o,x,date,start){
  const item=o.pricing==='item',slot=o.slots.find(t=>t.start===start);
  const amount=item?o.price:o.adult;
  const price=`<div class="pd-fare">${o.marketPrice>amount?'<s>'+money(o.marketPrice)+'</s> ':''}<b>${money(amount)}</b> / ${item?unit(o):L('adult','بالغ')}</div>`;
  let html=line(badge(mode(o))+`<h3>${E(o.name)}</h3>`,btn('edit',o.id,L('Edit option','تعديل الخيار')))+price+
   `<small>${item?L('One flat price for up to ','سعر واحد لما يصل إلى ')+o.capacity+L(' guests per unit',' ضيوف في الوحدة'):L('Child','طفل')+' '+money(o.child)+' · '+L('Infant','رضيع')+' '+money(o.infant)}</small>`;
  const links=o.needs.map(n=>`<span>${E(by(s.resources,n.resource)?.name)} × ${n.units} ${({guest:L('per guest','لكل ضيف'),unit:L('per unit','لكل وحدة'),booking:L('per booking','لكل حجز')})[n.per]}</span>`).join('');
  html+=`<div class="pd-links">${links||L('Independent inventory','سعة مستقلة')}</div>`;
  if(!slot)return html+badge(L('No departure at this time','لا يوجد موعد في هذه الساعة'),'subtle');
  const q=base(o,date,start),r=SFPool.quote(s,q),own=r.limits[0],all=relevant(r,0),count=all.filter(b=>!b.holdUntil);
  const closed=!open(x,date)||o.from&&(date<o.from||date>o.to)||r.limits.some(l=>!l.qty);
  const left=closed?0:SFPool.remaining(s,q);
  const status=closed?L('Unavailable','غير متاح'):!left?L('Fully booked','مكتمل الحجز'):left+' '+(item?L(left===1?'unit left':'units left','وحدة متاحة'):L(left===1?'seat left':'seats left',left===1?'مقعد متاح':'مقاعد متاحة'));
  html+=`<section>${line(`<bdi>${start} – ${slot.end}</bdi>`,badge(status,closed||!left?'bad':left<3?'low':''))}
  <small>${count.length} ${L(count.length===1?'confirmed booking':'confirmed bookings',count.length===1?'حجز مؤكد':'حجوزات مؤكدة')} · ${count.reduce((n,b)=>n+b.guests,0)} ${L('guests on this option','ضيوف لهذا الخيار')}</small>
  ${all.length>count.length?badge(all.filter(b=>b.holdUntil).reduce((n,b)=>n+b.guests,0)+L(' guests on payment hold',' ضيوف بانتظار الدفع'),'low'):''}
  ${r.limits.map((l,i)=>{
   const label=i?E(l.label):L('This option','هذا الخيار');
   const n=relevant(r,i).length;
   return `<details class="pd-ledger"><summary>${line('<b>'+label+'</b>',`<bdi>${l.used} / ${l.qty}</bdi>`)}<progress value="${l.used}" max="${l.qty||1}"></progress>
    <small>${!l.qty?L('Outside resource hours','خارج فترة توفر المورد'):i?L('Peak usage · ','أقصى استخدام · ')+Math.max(0,l.qty-l.used)+L(' free',' متاح'):item?L('Units sold','وحدات مباعة'):L('Seats sold','مقاعد مباعة')} · ${n?L('View bookings','عرض الحجوزات')+' ('+n+') ⌄':L('No bookings','لا حجوزات')}</small></summary>${ledger(r,i)}</details>`
  }).join('')}
  ${closed?`<small>${L('Check the product calendar, selling dates and resource hours.','تحقق من تقويم المنتج وفترة البيع ومواعيد المورد.')}</small>`:''}
  ${x.booking==='online'?`<small>${L('Online · Confirmed after test payment','أونلاين · تأكيد بعد الدفع التجريبي')}</small>`:btn('book',o.id,left?L('＋ Confirm booking','＋ تأكيد حجز'):L('Check other times','مراجعة مواعيد أخرى'),'primary')}</section>`;
  return html
 }

 function week(x,date,start,os){
  if(!start)return '';
  const o=os.find(v=>v.slots.some(t=>t.start===start));
  const days=Array.from({length:7},(_,i)=>{
   const d=add(date,i);
   const n=open(x,d)&&(!o.from||d>=o.from&&d<=o.to)?SFPool.remaining(s,base(o,d,start)):0;
   return btn('day',x.id,`<small>${pretty(d)}</small><b>${n||L('Closed','مغلق')}</b>`,'',`data-date="${d}" aria-pressed="${i===0}"`)
  }).join('');
  const checks=os.map(v=>{
   const slot=v.slots.find(t=>t.start===start);
   if(!slot)return '';
   const n=open(x,date)&&(!v.from||date>=v.from&&date<=v.to)?SFPool.remaining(s,base(v,date,start)):0;
   const note=!n?L('Unavailable. Check the calendar or linked resources.','غير متاح. راجع التقويم والموارد المرتبطة.'):n<slot.qty?L('Availability is limited. Review allocations before confirming.','المتاح محدود. راجع الحجوزات قبل التأكيد.'):!v.needs.length?L('No shared resource linked. Check for overlap with other trips.','لا يوجد مورد مشترك. راجع التداخل مع الرحلات الأخرى.'):L('All places available.','السعة متاحة بالكامل.');
   const other=!n?alternatives({...base(v,date,start),guests:x.minGuests||1}).filter(a=>a.date>date||a.start>start)[0]:null;
   const jump=other?btn('day',x.id,L('Try ','جرّب ')+pretty(other.date)+' · '+other.start,'',`data-date="${other.date}" data-when="${other.start}"`):'';
   return line(`<b>${E(v.name)}</b> · ${n} / ${slot.qty}<br>${note} ${jump}`,btn('edit',v.id,L('Inspect','مراجعة')))
  }).join('');
  return `<div class="sf-week"><strong>${E(o.name)} · ${start} · ${o.pricing==='item'?L('Units left','وحدات متاحة'):L('Seats left','مقاعد متاحة')}</strong><div>${days}</div></div>
  <details class="sf-check"><summary>✧ ${L('Availability assistant','مساعد الإتاحة')} · ${pretty(date)}</summary>${checks}</details>`
 }
 function board(x){
  const os=options(x.id),{times,start,date}=when(x);
  const pick=times.length?`<div class="pd-calendar"><label>${L('Departure date','تاريخ الرحلة')}<input type="date" data-pdate="${E(x.id)}" value="${date}"></label><div><small>${L('Abu Dhabi time','توقيت أبوظبي')}</small><div class="pd-pills">${times.map(t=>btn('time',x.id,t,'',`data-when="${t}" aria-pressed="${start===t}"`)).join('')}</div></div>${btn('resource',x.id,L('Manage resources','إدارة الموارد'))}</div>`:'';
  return pick+week(x,date,start,os)+`<div class="pd-cards">${os.map(o=>'<article>'+detail(o,x,date,start)+'</article>').join('')}</div>`
 }
 function fromRow(row){
  const p=row.payload;
  return {option:p.poolOption,date:p.date,start:p.time,guests:+p.guests,units:+(p.poolUnits||1),services:p.poolExtras||[],amounts:p.poolAmounts||{}}
 }
 function alternatives(q){
  const o=by(s.options,q.option),x=o&&trip(o.product),out=[];
  if(!x||!SFPool.date(q.date)||q.guests<(x.minGuests||1)||q.guests>(x.maxGuests||100000))return out;
  for(let i=0;i<=14&&out.length<3;i++){
   const date=add(q.date,i);
   if(!open(x,date))continue;
   for(const t of o.slots){
    if(date===q.date&&t.start===q.start)continue;
    try{if(SFPool.quote(s,{...q,date,start:t.start}).left)out.push({date,start:t.start})}catch{}
    if(out.length===3)break
   }
  }
  return out
 }
 function contact(p,choices){
  if(!p||!choices.length)return '';
  const message=L('Hello, we can offer another time for your group of ','أهلًا، نقدر نوفر موعدًا بديلًا لمجموعتكم المكونة من ')+p.guests+' · '+choices.map(a=>a.date+' '+a.start).join(' / ')+L(' (Abu Dhabi time). Would any of these work for you?',' بتوقيت أبوظبي. هل يناسبكم أحد هذه المواعيد؟');
  const phone=String(p.whatsapp||p.phone||'').replace(/[^0-9]/g,'');
  const email=String(p.email||'');
  const mail=p.preferredContact==='email'&&/^[^@\s?&]+@[^@\s?&]+$/.test(email);
  if(!mail&&!/^\d{8,15}$/.test(phone))return '';
  const url=(mail?'mailto:'+encodeURIComponent(email)+'?subject=Star%20Fish&body=':'https://wa.me/'+phone+'?text=')+encodeURIComponent(message);
  return `<a class="pd-contact" href="${E(url)}" target="_blank" rel="noopener">${L('Offer alternatives via ','اقترح البدائل عبر ')}${mail?'Email':'WhatsApp'} ↗</a>`
 }
 function conflict(q,r,id='',payload){
  const missing=r.limits.map((l,i)=>({l,i,free:Math.max(0,l.qty-l.used)})).filter(({l})=>!l.left);
  const choices=alternatives(q);
  return `<div class="pd-warning">${missing.map(({l,i,free})=>`<strong>${E(l.label)} · ${l.qty?L('Short by ','العجز ')+(l.units-free):L('Closed for this departure','غير متاح في هذا الموعد')}</strong>
   <p>${l.units} ${L('needed','مطلوب')} · ${free} ${L('available','متاح')} · ${l.used} / ${l.qty} ${L('in use','مستخدم')}</p>${ledger(r,i)}`).join('')||L('Check selling dates and the maximum group size.','راجع فترة البيع وسعة الوحدة.')}
  <h3>${L('Alternatives for the full group','بدائل للمجموعة بالكامل')}</h3><small>${choices.length?L('Check with the guest before confirming a new time.','اتفق مع العميل قبل تأكيد الموعد الجديد.'):L('No match in the next 14 days. Check another date or option.','لا يوجد بديل خلال ١٤ يومًا. راجع موعدًا أو خيارًا آخر.')}</small>
  <div class="pd-pills">${choices.map(a=>btn('suggest',id,pretty(a.date)+' · '+a.start,'',`data-date="${a.date}" data-when="${a.start}"`)).join('')}</div>${contact(payload,choices)}</div>`
 }
 function problems(){
  return rows.flatMap(row=>{
   if(!row.payload.poolOption||/^(done|closed|cancelled)$/i.test(row.status)||s.bookings.some(b=>active(b)&&b.ref==='REQ-'+row.id))return [];
   const q=fromRow(row),o=by(s.options,q.option);
   try{
    const r=SFPool.quote(s,q);
    if(r.left&&open(trip(o.product),q.date))return [];
    return [{row,q,o,r}]
   }catch{return [{row,q,o}]}
  })
 }
 const which=id=>[...document.querySelectorAll('#panel .coll-item')].find(c=>getPath(c.dataset.key).id===id);
 function alerts(){
  const list=problems();
  if(!list.length)return '';
  return `<div class="pd-alert" role="status"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 18h18l-2-3V9a7 7 0 0 0-14 0v6zM10 21q2 2 4 0"/></svg><div><b>${list.length} ${L('capacity alert','تنبيه سعة')}${list.length>1&&I18N.lang!=='ar'?'s':''}</b>${list.map(({row,q,o,r})=>{
   const lim=r?.limits.find(l=>!l.left);
   return line(`<strong>${E(name(o?.product||row.payload.poolProduct))} · ${E(q.date)} · ${E(q.start)}</strong><small>${E(row.payload.name)} · ${E(q.guests)} ${L('guests requested','ضيوف مطلوبين')} · ${lim?E(lim.label)+' · '+(lim.qty-lim.used)+L(' left · short by ',' متاح · العجز ')+(lim.units-lim.qty+lim.used):L('Review the schedule','راجع الموعد')}</small>`,btn('review',row.id,L('Review conflict','مراجعة التعارض'),'pd-resolve'))
  }).join('')}</div></div>`
 }

 function paint(){
  const panel=document.getElementById('panel');
  let alert=panel.querySelector('.pd-head');
  if(!alert){alert=document.createElement('div');alert.className='pd pd-head';alert.setAttribute('data-no-tr','');panel.prepend(alert)}
  alert.innerHTML=alerts();
  if(tab==='Requests'){
   for(const el of panel.querySelectorAll('[data-pool-request]')){
    const row=by(rows,el.dataset.poolRequest);if(!row)continue;
    const found=s.bookings.find(b=>active(b)&&b.ref==='REQ-'+row.id);
    el.textContent=found?L('Confirmed','مؤكد')+' · '+found.date+' '+found.start:L('Review & reserve','مراجعة وتأكيد');
    el.disabled=!!found
   }
  }
  if(tab!=='Products')return;
  for(const card of panel.querySelectorAll('.coll-item')){
   const x=getPath(card.dataset.key),g=card.querySelectorAll(':scope > .fields > .field-group')[1];if(!g)continue;
   let root=g.querySelector('.pd-board');
   if(!root){
    root=document.createElement('div');root.className='pd pd-board';root.setAttribute('data-no-tr','');
    const leg=g.querySelector('legend');leg.textContent=L('Options','الخيارات');
    leg.after(root);
    if(!globalThis.SFStudio)root.insertAdjacentHTML('afterend',`<h3 class="pd-standard">${L('Product defaults · Booking mode & age bands','بيانات المنتج · نوع الحجز والفئات العمرية')}</h3>`);
   }
   if(globalThis.SFStudio)SFStudio.paint(card,x,s,root,()=>board(x));else root.innerHTML=board(x);
   const tag=card.querySelector('summary .price-tag');
   if(tag){
    const os=options(x.id),{start,date}=when(x);
    const p=os.find(o=>o.slots.some(t=>t.start===start));
    let desc='';
    if(p&&open(x,date)){
     const n=SFPool.remaining(s,base(p,date,start));
     desc=' · '+pretty(date)+' '+start+' · '+(n?n+(p.pricing==='item'?L(' units',' وحدة'):L(n===1?' seat':' seats',' مقاعد')):L('Unavailable','غير متاح'))
    }
    tag.innerHTML=btn('focus',x.id,(os.length?os.length+' '+L(os.length===1?'option':'options','خيارات'):L('Set up options','إعداد الخيارات'))+desc,'pd-focus');
   }
  }
 }
 async function mount(){
  const cycle=++seq;
  if(!['Products','Requests','Overview'].includes(tab)||!fullAccess())return;
  try{
   const [data,msg]=await Promise.all([SFInventory.request(),api('enquiries')]);
   if(cycle!==seq)return;
   s=data;rows=msg;paint();
   if(typeof setTimeout==='function'){
    clearTimeout(deadline);
    const due=s.bookings.filter(b=>active(b)&&b.holdUntil).map(b=>b.holdUntil);
    if(due.length)deadline=setTimeout(mount,Math.max(100,Math.min(...due)-Date.now()+50))
   }
  }catch(e){console.error(e);toast(L('Unable to load product availability','تعذر عرض سعة المنتج'),'error')}
 }
 async function action(b){
  const {pd:a,pid:id,when:t,date:d}=b.dataset;
  if(a==='cancel'){
   if(!confirm(L('Cancel this booking and release capacity across every linked trip?','إلغاء الحجز وإعادة السعة لكل الرحلات المرتبطة؟')))return;
   await SFInventory.request({type:'cancel',id});
   await mount();SFDesk.refreshQuote();toast(L('Capacity released','تم تحرير السعة'));return
  }
  if(a==='review'||a==='suggest'){
   if(a==='suggest'&&document.querySelector('#pool-editor')){
    const f=document.querySelector('#pool-editor');f.elements.date.value=d;f.elements.start.value=t;
    f.elements.start.dispatchEvent(new Event('change',{bubbles:true}));f.elements.date.focus();return
   }
   const row=by(rows,id);
   return SFDesk.popup('bookings',{row,date:row.payload.date,start:row.payload.time})
  }
  const o=by(s.options,id),x=trip(['edit','book'].includes(a)?o.product:id);
  const {start,date}=when(x);
  if(a==='mode'){
   const select=which(id).querySelector('select[data-path$="|booking"]');if(!select)return;
   select.value=b.dataset.mode;select.dispatchEvent(new Event('change',{bubbles:true}));return
  }
  if(a==='day'){picks.set(id,{date:d,start:t||start});paint();return}if(a==='time'){picks.set(id,{date,start:t});paint();return}
  if(a==='focus'){
   const card=which(id);card.open=true;card.querySelector('.product-steps [data-step="'+(options(id).length?2:1)+'"]').click();return
  }
  if(a==='edit'&&globalThis.SFStudio)return SFStudio.option(x,o);
  if(a==='resource')return SFDesk.popup('resources',{date,product:id});
  return SFDesk.popup(a==='book'?'bookings':'options',{option:['book','edit'].includes(a)?id:null,product:x.id,start,date,item:a==='item'})
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-pd]');if(!b||!fullAccess())return;e.preventDefault();
  action(b).catch(err=>toast(err.message,'error'))
 });
 document.addEventListener('change',e=>{
  if(e.target.dataset.path?.endsWith('|booking')&&tab==='Products')mount();
  const id=e.target.dataset.pdate;
  if(id&&SFPool.date(e.target.value)){picks.set(id,{...when(trip(id)),date:e.target.value});paint()}
 });
 if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(e.key==='sf-product-inventory-2'||e.key==='starfish-products-demo-2')mount()});
 if(typeof window!=='undefined')window.addEventListener('focus',()=>{if(!document.querySelector('#pool-editor')&&s)mount()});
 document.addEventListener('DOMContentLoaded',()=>{if(!seq&&document.querySelector('#panel .coll-item'))mount()});
 function follow(product,date,start){picks.set(product,{date,start})}
 return {calendarData:(data,msg)=>{s=data;rows=msg},mount,conflict,alternatives,when,problems,follow}
})();
