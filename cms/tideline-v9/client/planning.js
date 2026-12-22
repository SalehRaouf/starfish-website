'use strict';
globalThis.SFPlan=(()=>{
 const L=(en,ar)=>I18N.lang==='ar'?ar:en, E=x=>esc(String(x??'')),dateNow=()=>new Date(Date.now()+14400000).toISOString().slice(0,10);
 const clock=d=>new Date(d+'T00:00:00Z'),shift=(d,n)=>new Date(+clock(d)+86400000*n).toISOString().slice(0,10);
 const nice=(d,props)=>clock(d).toLocaleDateString(L('en-GB','ar-EG'),{timeZone:'UTC',...props});
 const days=()=>L(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']);
 const button=(a,t,v='',c='')=>`<button type="button" data-plan="${a}" data-val="${E(v)}" class="${c}">${t}</button>`;
 const named=x=>x?.title?.[I18N.lang]||x?.title?.en||x?.name||'—';
 const title=o=>L(o.name,o.ar||o.name);
 const all=[0,1,2,3,4,5,6];
 function repeat(o,x){
  const list=o?.days||x.days||all,each=list.length===7;
  return `<fieldset class="pl-repeat"><legend>${L('Repeats','التكرار')}</legend><div class="pl-switch">
   <label><input type="radio" name="repeat" value="all" ${each?'checked':''}>${L('Every day','كل يوم')}</label>
   <label><input type="radio" name="repeat" value="custom" ${each?'':'checked'}>${L('Specific days','أيام محددة')}</label></div>
   <div class="pl-days">${days().map((d,i)=>`<label><input type="checkbox" name="week" value="${i}" ${list.includes(i)?'checked':''}>${d}</label>`).join('')}</div></fieldset>`
 }
 function schedule(o){
  const ds=o.days||all;
  return `<div class="pl-dates"><span>${ds.length===7?L('Every day','كل يوم'):ds.map(i=>days()[i]).join(' · ')}</span> <bdi>${E(o.from)} — ${E(o.to)}</bdi></div>
   <div class="pl-slots">${o.slots.map(t=>`<span><bdi>${E(t.start)} – ${E(t.end)}</bdi> · ${t.qty} ${o.pricing==='item'?L('units','وحدات'):L('seats','مقاعد')}</span>`).join('')}</div>
   <small>${L('Duration','مدة الرحلة')} ${[...new Set(o.slots.map(t=>{const m=v=>+v.slice(0,2)*60+ +v.slice(3);return m(t.end)-m(t.start)}))].join(' / ')} ${L('min','دقيقة')} · ${L('Buffer','التجهيز')} ${o.buffer||0} ${L('min','دقيقة')}</small>`
 }
 let savedNav;
 function capture(){
  const n=document.getElementById('cms-nav');if(!n?.querySelector('[data-group]'))return;
  savedNav={scroll:n.closest('aside').scrollTop,inner:n.scrollTop,open:[...n.querySelectorAll('details[open]')].map(el=>el.dataset.group)}
 }
 function restore(n){
  const last=savedNav;
  for(const d of n.querySelectorAll('details')){
   const selected=!!d.querySelector('button.active');
   d.classList.toggle('current',selected);
   if(last)d.open=selected||last.open.includes(d.dataset.group)
  }
  if(!last)return;
  function move(){
   if(!n.isConnected)return;
   const a=n.closest('aside');a.scrollTop=last.scroll;n.scrollTop=last.inner;
   const row=n.querySelector('.active');if(!row||getComputedStyle(a).position!=='fixed')return;
   const b=row.getBoundingClientRect(),frame=a.getBoundingClientRect();
   if(b.bottom>frame.bottom)a.scrollTop+=b.bottom-frame.bottom+12;
   if(b.top<frame.top)a.scrollTop+=b.top-frame.top-12
  }
  move();requestAnimationFrame(move)
 }
 function policyText(p,ar=false){
  if(p.type==='full')return ar?'استرداد كامل عند الإلغاء.':'Fully refundable on cancellation.';
  if(p.type==='none')return ar?'الحجز غير قابل للاسترداد.':'This booking is non-refundable.';
  const sorted=p.rules.slice().sort((a,b)=>b.hours-a.hours);
  const lines=sorted.map((r,i)=>{
   const end=sorted[i-1]?.hours;
   const period=ar?end?`من ${r.hours} إلى أقل من ${end} ساعة`:`${r.hours} ساعة أو أكثر`:end?`${r.hours} to under ${end} hours`:`${r.hours} hours or more`;
   return ar?`${period} قبل الرحلة — خصم ${r.fee}٪ واسترداد ${100-r.fee}٪.`:`${period} before departure — ${r.fee}% fee, ${100-r.fee}% refund.`
  });
  const last=sorted.at(-1).hours;
  lines.push(ar?`أقل من ${last} ساعة قبل الرحلة — خصم ${p.late}٪ واسترداد ${100-p.late}٪.`:`Under ${last} hours before departure — ${p.late}% fee, ${100-p.late}% refund.`);
  return lines.join('\n')
 }
 function cancellation(g,x){
  const field=g.querySelector('[data-path$="|cancellation"]')?.closest('.field');if(!field)return;
  field.hidden=true;
  const root=document.createElement('div');root.className='pl-policy wide';field.after(root);
  const seed={type:'rules',rules:[{hours:48,fee:0},{hours:24,fee:50},{hours:12,fee:75}],late:100};
  let p=structuredClone(x.refundPolicy||seed),mode=x.refundPolicy?.type||'';
  const draw=()=>{
   root.innerHTML=`<div class="sx-line"><h3>${L('Cancellation policy','سياسة الإلغاء')}</h3>${button('policy',L('Edit policy','تعديل السياسة'))}</div>
    <p>${E(mode?policyText(p,I18N.lang==='ar'):x.cancellation?.[I18N.lang]||L('Choose a refund policy for this trip.','اختر سياسة الاسترداد للرحلة.'))}</p>`;
   root.querySelector('button').onclick=edit
  };
  function edit(){
   let draft=structuredClone(p),type=mode||'rules';
   const f=SFStudio.dialog(L('Cancellation policy','سياسة الإلغاء'),`<div class="pl-choices">${[['full','Fully refundable','استرداد كامل'],['none','Non-refundable','غير قابل للاسترداد'],['rules','Set penalties','تحديد الخصومات']].map(([k,en,ar])=>`<label><input type="radio" name="policy" value="${k}" ${k===type?'checked':''}>${L(en,ar)}</label>`).join('')}</div><div data-penalty></div><p class="sx-info" data-sample></p>`,async()=>{
    if(!update())throw Error(L('Set unique hours. Fees cannot decrease closer to departure.','حدد ساعات مختلفة ولا تقلّل الخصم عند اقتراب الرحلة.'));
    mode=type;p=structuredClone(draft);x.refundPolicy=p;x.cancellation={en:policyText(p),ar:policyText(p,true)};mark();draw()
   },L('Apply policy','اعتماد السياسة'));
   const area=f.querySelector('[data-penalty]'),preview=f.querySelector('[data-sample]');
   function update(){
    draft.type=type;
    const sorted=[...draft.rules].sort((a,b)=>b.hours-a.hours);
    const invalid=type==='rules'&&sorted.some((r,i)=>r.hours<1||i&&(sorted[i-1].hours===r.hours||sorted[i-1].fee>r.fee)||r.fee>draft.late);
    preview.textContent=invalid?L('Check overlapping hours and fees.','راجع تداخل الساعات ونسب الخصم.'):policyText(draft,I18N.lang==='ar');return !invalid
   }
   function render(){
    area.hidden=type!=='rules';if(area.hidden){area.innerHTML='';update();return}
    area.innerHTML=[...draft.rules,{fee:draft.late}].map((r,i)=>`<div class="pl-rule"><label>${L('Cancellation fee','نسبة الخصم')} <input type="range" min="0" max="100" step="1" value="${r.fee}" data-fee="${i}"></label><b>${r.fee}%</b>${r.hours!=null?`<label>${L('Hours before','قبل الرحلة بساعات')}<input type="number" required min="1" max="8760" data-hours="${i}" value="${r.hours}"></label>`:`<span>${L('After final cutoff','بعد آخر مهلة')}</span>`}${i<draft.rules.length&&draft.rules.length>1?button('minus','×',i):''}</div>`).join('')+(draft.rules.length<6?button('plus',L('＋ Add cutoff','＋ إضافة فترة')):'');update()
   }
   f.oninput=e=>{
    const n=e.target,d=n.dataset;
    if(n.name==='policy'){type=n.value;render();return}
    if(d.hours!=null)draft.rules[+d.hours].hours=+n.value;
    if(d.fee!=null){const r=draft.rules[+d.fee];if(r)r.fee=+n.value;else draft.late=+n.value;n.closest('.pl-rule').querySelector('b').textContent=n.value+'%'}
    update()
   };
   area.onclick=e=>{const {plan,val}=e.target.dataset;if(!plan)return;if(plan==='minus')draft.rules.splice(+val,1);else draft.rules.push({hours:Math.max(1,Math.floor(Math.min(...draft.rules.map(r=>r.hours))/2)),fee:draft.late});render()};render()
  }
  draw()
 }
 function enhance(bas,price,details,links,x){
  for(const g of [bas,details]){
   const box=document.createElement('div');box.className='pl-import';
   box.innerHTML=button('import',L('Import from text or PDF','استيراد من نص أو PDF'));
   g.querySelector('legend').after(box);box.querySelector('button').onclick=()=>SFReader.open(x)
  }
  const duration=details.querySelector('[data-path$="|duration"]');
  duration?.insertAdjacentHTML('afterend',`<small>${L('Shown on trip cards and in the trip summary. Edit departure times in Pricing & availability.','تظهر على بطاقة الرحلة والملخص. عدّل المواعيد من الأسعار والإتاحة.')}</small>`);
  cancellation(details,x);
  if(links){
   links.querySelector('.help-text').textContent=L('Select the codes restricted to this trip. Codes with no selected trips apply to all products.','اختر أكواد الخصم المرتبطة بهذه الرحلة. الكود بدون رحلات محددة يسري على كل الرحلات.');
   links.insertAdjacentHTML('beforeend',button('coupon',L('＋ Create coupon','＋ إنشاء كوبون')));
   links.querySelector('[data-plan=coupon]').onclick=()=>{
    const f=SFStudio.dialog(L('Create coupon','إنشاء كوبون'),`<label>${L('Promo code','كود الخصم')}<input name="code" required pattern="[A-Za-z0-9_\\-]+" maxlength="32"></label><label>${L('Discount (%)','الخصم (%)')}<input name="pct" type="number" min="1" max="100" required></label><p>${E(named(x))}</p>`,async(f,z)=>{
     const code=z.get('code').toUpperCase();
     if(doc.collections.coupons.some(c=>c.code.toUpperCase()===code))throw Error(L('This code is in use.','الكود مستخدم بالفعل.'));
     doc.collections.coupons.push({id:crypto.randomUUID(),code,discountType:'percent',value:+z.get('pct'),minimum:0,starts:'',ends:'',maxUses:0,tours:[x.id],note:'',active:true});mark();panel()
    })
   }
  }
 }

 let day=dateNow(),view='month',filter='',product='',epoch=0;
 const status=()=>({request:L('Requested','طلب جديد'),confirmed:L('Confirmed','مؤكد'),held:L('On hold','معلّق'),cancelled:L('Cancelled','ملغي'),closed:L('Closed','مغلق')});
 function events(s,inbox){
  const out=s.bookings.map(b=>({...b,key:b.id,status:b.cancelled?'cancelled':b.holdUntil?'held':'confirmed',row:inbox.find(r=>'REQ-'+r.id===b.ref)}));
  for(const row of inbox){
   const p=row.payload||{};
   if(!SFPool.date(p.date)||out.some(b=>b.row?.id===row.id))continue;
   if(!p.poolProduct&&!p.item&&p._form!=='bookingRequest')continue;
   out.push({key:row.id,row,ref:'#'+row.id,product:p.poolProduct||p.product||(/^experiences\//.test(p.item)?p.item.slice(12):(typeof doc!=='undefined'&&p.item?doc.collections.experiences.find(x=>[x.title?.en,x.title?.ar,x.title].includes(p.item))?.id:'')),option:p.poolOption,date:p.date,start:p.time||'',guests:+p.guests||0,title:p.item,status:/cancel/i.test(row.status)?'cancelled':/hold/i.test(row.status)?'held':/done|closed/i.test(row.status)?'closed':'request'})
  }
  return out.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))
 }
 function timeline(){
  const cycle=++epoch;
  queueMicrotask(async()=>{
   const root=document.querySelector('#pl-calendar');if(!root)return;
   try{
    const [s,inbox]=await Promise.all([SFInventory.request(),api('enquiries')]);
    if(cycle!==epoch||!root.isConnected)return;
    SFProducts.calendarData(s,inbox);
    const items=events(s,inbox),trips=doc.collections.experiences,find=(xs,k)=>xs.find(x=>x.id===k),trip=k=>find(trips,k);
    const name=b=>trip(b.product)?named(trip(b.product)):b.title||L('Other enquiry','طلب آخر');
    const tag=b=>`<span class="pl-status ${b.status}">${status()[b.status]}</span>`;
    const act=(b)=>`<button type="button" class="pl-event ${b.status}" data-plan="record" data-val="${items.indexOf(b)}"><bdi>${E(b.start)}</bdi> ${E(name(b))}</button>`;
    function inspect(b){
     const opt=find(s.options,b.option),guest=b.row?.payload?.name||b.customer||b.ref;
     const f=SFStudio.dialog(name(b),`<div class="sx-line"><b>${E(guest)}</b>${tag(b)}</div><p>${E(b.ref)} · ${b.date} · ${E(b.start)} · ${b.guests} ${L('guests','ضيوف')}</p>
      ${slots(b.date,b.product,b.option,b.start)}
      <div class="sx-line">${b.status==='request'&&opt?button('reserve',L('Review & reserve','مراجعة وتأكيد'),'','primary'):''}${b.id&&!b.cancelled?button('cancel',L('Cancel booking','إلغاء الحجز'),'','danger'):''}${b.row?button('request',L('Open request','فتح الطلب')):''}</div>`);
     f.onclick=async e=>{
      const a=e.target.dataset.plan;if(!a)return;
      try{
       if(a==='cancel'){
        if(!confirm(L('Cancel and release this capacity?','إلغاء الحجز وإعادة السعة؟')))return;
        await SFInventory.request({type:'cancel',id:b.id});f.closest('dialog').close();panel()
       }
       if(a==='book'){f.closest('dialog').close();return book(e.target.dataset.val,b.date,s)}
       if(a==='reserve'){f.closest('dialog').close();await SFDesk.popup('bookings',{row:b.row,date:b.date})}
       if(a==='request'){
        f.closest('dialog').close();await goTab('Requests');
        const i=globalThis.SFPlan.rowIndex(b.row.id),el=document.querySelector('[data-row="'+i+'"]');
        if(el){el.open=true;el.scrollIntoView({block:'center'})}
       }
      }catch(err){toast(err.message,'error')}
     }
    }
    function slots(d,pid,highlight,time){
     const content=s.options.filter(o=>!pid||o.product===pid).filter(o=>!product||pid||o.product===product).map(o=>{
      const x=trip(o.product);if(!x)return '';
      const closed=x.soldOut||x.published===false||x.closedDates?.some(z=>z.date===d)||!(o.days||x.days||all).includes(clock(d).getUTCDay())||o.from&&(d<o.from||d>o.to);
      const rows=o.slots.slice().sort((a,b)=>a.start.localeCompare(b.start)).map(t=>{
       const relevant=s.bookings.filter(b=>!b.cancelled&&b.date===d&&b.option===o.id&&b.start===t.start);
       if(closed&&!relevant.length&&!(highlight===o.id&&time===t.start))return '';
       const required=s.services.filter(v=>o.services.includes(v.id)&&v.min);
       const q={date:d,option:o.id,start:t.start,services:required.map(v=>v.id),amounts:Object.fromEntries(required.map(v=>[v.id,v.min]))};
       const left=closed?0:SFPool.remaining(s,q);
       const total=hold=>relevant.filter(b=>!!b.holdUntil===hold).reduce((v,b)=>v+b.qty,0);
       const used=total(false),hold=total(true),unit=o.pricing==='item'?L('units','وحدات'):L('seats','مقاعد');
       const limits=SFPool.quote(s,{...q,guests:1,units:1}).limits.slice(1);
       return `<div class="pl-slot ${o.id===highlight&&time===t.start?'selected':''}"><bdi>${t.start} – ${t.end}</bdi><div><progress max="${t.qty}" value="${Math.max(0,t.qty-left)}"></progress><small>${used} ${L('confirmed','مؤكد')} · ${hold} ${L('held','معلّق')} · ${t.qty} ${unit}</small>
         ${limits.map(v=>`<small>${E(v.label)} · ${v.used}/${v.qty} ${L('used','مستخدم')}</small>`).join('')}</div><b>${closed?L('Closed','مغلق'):left?left+' '+L('left','متاح'):L('Full','مكتمل')}</b>
         ${!closed&&left&&d>=dateNow()?button('book',L('Reserve','حجز'),o.id+'|'+t.start):''}</div>`
      }).join('');
      return rows?`<section class="pl-block"><h4>${E(named(x))} · ${E(title(o))}</h4>${rows}</section>`:''
     }).join('');
     return content||`<p>${L('No scheduled departures.','لا توجد مواعيد مجدولة.')}</p>`
    }
    function render(){
     const dt=clock(day),first=day.slice(0,8)+'01',monday=d=>shift(d,-((clock(d).getUTCDay()+6)%7));
     const start=view==='month'?monday(first):view==='week'?monday(day):day;
     const last=new Date(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+1,0)).getUTCDate();
     const count=view==='month'?Math.ceil((last+(clock(first).getUTCDay()+6)%7)/7)*7:view==='week'?7:1;
     const active=items.filter(b=>(!filter||b.status===filter)&&(!product||b.product===product)),on=d=>active.filter(b=>b.date===d),entries=on(day);
     const options=(xs,val)=>xs.map(([k,t])=>`<option value="${E(k)}" ${val===k?'selected':''}>${E(t)}</option>`).join('');
     root.innerHTML=`<div class="pl-top"><div class="pl-switch">${[['month','Month','شهر'],['week','Week','أسبوع'],['day','Day','يوم']].map(([k,en,ar])=>button('view',L(en,ar),k,k===view?'on':'')).join('')}</div>
     <select aria-label="${L('Product','المنتج')}" data-filter="product">${options([['',L('All products','كل الرحلات')],...trips.map(x=>[x.id,named(x)])],product)}</select>
     <select aria-label="${L('Status','الحالة')}" data-filter="status">${options([['',L('All statuses','كل الحالات')],...Object.entries(status())],filter)}</select>${button('refresh',L('Refresh','تحديث'))}</div>
     <div class="pl-top">${button('move',L('‹','›'),'-1')}<h2>${nice(day,{month:'long',year:'numeric',...view==='month'?{}:{day:'numeric'}})}</h2>${button('move',L('›','‹'),'1')}${button('today',L('Today','اليوم'))}<input aria-label="${L('Go to date','اختيار تاريخ')}" type="date" data-filter="date" value="${day}"></div>
     <div class="pl-legend">${Object.keys(status()).map(k=>tag({status:k})).join('')}</div>
     ${view==='day'?'':`<div class="pl-grid ${view}">${[1,2,3,4,5,6,0].map(i=>`<strong>${days()[i]}</strong>`).join('')}
      ${Array.from({length:count},(_,i)=>{
       const d=shift(start,i),list=on(d),n=view==='month'?2:6;
       return `<div class="pl-cell ${d===day?'picked':''} ${view==='month'&&d.slice(0,7)!==day.slice(0,7)?'outside':''}">${button('day',`<span>${+d.slice(-2)}</span>${list.length?'<b>'+list.length+'</b>':''}`,d)}${list.slice(0,n).map(act).join('')}${list.length>n?button('day','+'+(list.length-n),d):''}</div>`
      }).join('')}</div>`}
     <div class="pl-agenda"><h3>${nice(day,{weekday:'long',day:'numeric',month:'long'})} · ${entries.length}</h3>
      ${entries.map(b=>`<button type="button" data-plan="record" data-val="${items.indexOf(b)}"><bdi>${E(b.start||'—')}</bdi><b>${E(name(b))}</b><span>${b.guests} ${L('guests','ضيوف')}</span>${tag(b)}</button>`).join('')||`<p>${L('No matching bookings or requests.','لا توجد طلبات أو حجوزات مطابقة.')}</p>`}
      <h3>${L('Departure capacity · Abu Dhabi time','سعة الرحلات · توقيت أبوظبي')}</h3>${slots(day)}</div>`
    }
    root.onchange=e=>{const k=e.target.dataset.filter,v=e.target.value;if(k==='product')product=v;if(k==='status')filter=v;if(k==='date'&&SFPool.date(v))day=v;render()};
    root.onclick=e=>{
     const b=e.target.closest('[data-plan]');if(!b)return;
     const {plan:a,val:v}=b.dataset;
     if(a==='record'){day=items[+v].date;render();return inspect(items[+v])}
     if(a==='refresh')return panel();
     if(a==='book')return book(v,day,s);
     if(a==='view')view=v;
     if(a==='today')day=dateNow();
     if(a==='day')day=v;
     if(a==='move'){
      if(view==='month'){const d=clock(day.slice(0,8)+'01');d.setUTCMonth(d.getUTCMonth()+Number(v));day=d.toISOString().slice(0,10)}
      else day=shift(day,(view==='week'?7:1)*Number(v))
     }
     render();if(a==='day')root.querySelector('.pl-agenda').scrollIntoView({block:'nearest'})
    };
    root.dataset.date=day;render();
    const expiry=s.bookings.filter(b=>b.holdUntil&&!b.cancelled).map(b=>b.holdUntil);
    if(expiry.length)setTimeout(()=>{if(root.isConnected&&cycle===epoch&&!document.querySelector('dialog[open]'))panel()},Math.max(100,Math.min(...expiry)-Date.now()+30))
   }catch(e){root.textContent=e.message}
  });
  return '<div id="pl-calendar" class="card" data-no-tr></div>'
 }
 async function book(v,d,s){
  const [option,start]=v.split('|'),o=s.options.find(x=>x.id===option);
  if(o)await SFDesk.popup('bookings',{option,start,product:o.product,date:d})
 }
 return {timeline,events,repeat,schedule,enhance,policyText,capture,restore,rowIndex:id=>inbox.findIndex(r=>r.id===id)}
})();

