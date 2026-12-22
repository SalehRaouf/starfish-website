// The private preview uses its own inventory. The standalone website contains a sample only.
globalThis.SFTripPools=(()=>{
 let state,L,E;const online=new Set();
 const selected=new Map();
 const forTrip=id=>state?.options.filter(o=>o.product===id)||[];
 const choice=id=>forTrip(id).find(o=>o.id===selected.get(id)?.option)||forTrip(id)[0];
 const names={'Shared safari':'سفاري مشتركة','Fishing trip':'رحلة صيد','Shared cruise':'رحلة مشتركة','Private boat':'قارب خاص'};
 const label=o=>L(o.name,o.ar||names[o.name]||o.name);
 const extraRows=o=>state.services.filter(s=>s.id!=='ride'&&o.services.includes(s.id));
 const required=o=>Object.fromEntries(extraRows(o).map(x=>[x.id,x.min||0]));
 const currency=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:2})+' '+L('AED','درهم');
 async function load(items,ml,esc){
  L=ml;E=esc;selected.clear();
  state=await SFInventory.request();
  online.clear();
  if(globalThis.sfProductDemo)for(const x of items)if(x.booking==='online')online.add(x.id);
  const products=new Set(items.filter(x=>x.booking==='inquiry'||online.has(x.id)).map(x=>x.id));
  state.options=state.options.filter(o=>products.has(o.product));
  for(const x of items){
   if(!products.has(x.id))continue;
   const slots=forTrip(x.id).flatMap(o=>o.slots);
   const offers=forTrip(x.id).map(o=>({price:o.pricing==='item'?o.price:o.adult,market:o.marketPrice,per:o.pricing})).sort((a,b)=>a.price-b.price);
   if(offers.length){x.price=offers[0].price;x.marketPrice=offers[0].market||0;x.poolBasis=offers[0].per}
   if(!slots.length&&online.has(x.id))x.soldOut=true;
   if(slots.length&&forTrip(x.id).some(o=>o.days))x.days=[...new Set(forTrip(x.id).flatMap(o=>o.days||x.days||[0,1,2,3,4,5,6]))];
   if(slots.length)x.departures=slots.map(({start,end})=>({time:start,end}))
  }
 }
 function getQuote(o,date,start,guests,units,amounts){
  try{
   const services=Object.keys(amounts).filter(k=>amounts[k]>0);
   return SFPool.quote(state,{option:o.id,date,start,guests,units,services,amounts}).left
  }catch{return 0}
 }
 function details(id,date,start,guests){
  const o=choice(id);
  if(!o)return null;
  const {units=1,amounts=required(o),total}=selected.get(id)||{};
  const extras=extraRows(o).filter(x=>amounts[x.id]>0);
  const summary=[label(o)+(o.pricing==='item'?' × '+units:''),...extras.map(x=>label(x)+' × '+amounts[x.id])];
  if(total!=null)summary.push(currency(total));
  const info={poolProduct:id,poolOption:o.id,poolExtras:extras.map(x=>x.id),poolUnits:units,poolAmounts:amounts,poolLabel:summary.join(' · ')};
  return {info,left:getQuote(o,date,start,guests,units,amounts)}
 }
 function full(id,d){
  const [date,time]=d.split(' ');
  return !!forTrip(id).length&&!forTrip(id).some(o=>o.slots.some(a=>(!time||time===a.start)&&getQuote(o,date,a.start,1,1,required(o))>0))
 }
 const unit=o=>!o.unitName||o.unitName==='Boat'?L('Boat','قارب'):o.unitName;
 function left(id,date,start){
  const o=choice(id);if(!o)return null;
  const amounts=required(o);
  try{return SFPool.remaining(state,{option:o.id,date,start,amounts,services:Object.keys(amounts).filter(k=>amounts[k]>0)})}catch{return 0}
 }
 function pick(id,key){
   if(selected.get(id)?.option!==key&&forTrip(id).some(o=>o.id===key))selected.set(id,{option:key})
  }
  function markup(id){
  if(!choice(id))return '';
  const options=forTrip(id);
  const cards=options.length===1?'':`<strong>${L('Choose your experience','اختر تجربتك')}</strong><div class="sf-option-cards">${options.map(o=>`<button type="button" data-opt-card="${E(o.id)}" aria-pressed="${o===choice(id)}"><span>${o.pricing==='item'?L('Private charter','حجز خاص'):L('Per guest','حجز للفرد')}</span><b>${E(label(o))}</b>${o.summary||o.summaryAr?`<small>${E(L(o.summary||'',o.summaryAr||o.summary||''))}</small>`:''}</button>`).join('')}</div>`;
  return `<div class="sf-pool-choice">${cards}<select hidden data-pool-pick aria-label="${L('Trip option','خيار الرحلة')}">${options.map(o=>`<option value="${E(o.id)}" ${o===choice(id)?'selected':''}>${E(label(o))}</option>`).join('')}</select><div data-unit-hint hidden></div><div data-optional></div><div role="status" hidden></div><button class="btn btn-line" type="button" data-ask-alt hidden>${L('Ask about alternatives','اسأل عن موعد بديل')}</button></div>`
 }
 function sync(form,id,v,base,fare){
  const box=form.querySelector('.sf-pool-choice');if(!box)return;
  const opt=box.querySelector('select').value,group=box.querySelector('[data-optional]');
  const o=forTrip(id).find(x=>x.id===opt);
  if(!o)return;
  const item=o.pricing==='item',guests=v.guests||v.qty;
  if(box.querySelectorAll){
   for(const btn of box.querySelectorAll('[data-opt-card]'))btn.setAttribute('aria-pressed',String(btn.dataset.optCard===opt));
   const baseFare=form.querySelector('.base-fare');
   if(baseFare)baseFare.innerHTML=`<span>${E(label(o))}</span><strong>${currency(item?o.price:o.adult)}</strong><small>${item?L('Per private trip','للرحلة الخاصة'):L('Per adult','للبالغ')}</small>`;
  }
  if(group.dataset.option!==opt){
   group.dataset.option=opt;
   const boat=!o.unitName||/^boats?$/i.test(o.unitName);
   const caption=boat?L('Number of boats','عدد القوارب'):unit(o);
   group.innerHTML=(item?`<div class="sf-unit-row"><div><b>${E(caption)}</b><small>${o.capacity} ${boat?L('guests per boat','ضيوف لكل قارب'):L('guests per booking','ضيوف لكل حجز')}</small></div>
    <div class="stepper" dir="ltr" role="group" aria-label="${E(caption)}"><button type="button" data-step="-1" aria-label="${L('Decrease','تقليل')}" disabled>−</button><input type="number" readonly data-pool-units min="1" max="1000" step="1" value="1" aria-label="${E(caption)}"><button type="button" data-step="1" aria-label="${L('Increase','زيادة')}">+</button></div></div>`:'')+
    extraRows(o).map(s=>`<label>${/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s.image)?`<img alt="" src="${E(s.image)}">`:''}<span>${E(label(s))} · ${currency(s.price||0)}<small>${s.min?L('Required','إلزامي'):L('Optional','اختياري')} · ${s.min||0}–${s.max||1}</small></span><input type="number" data-pool-extra="${s.id}" min="${s.min||0}" max="${s.max||1}" step="1" value="${s.min||0}"></label>`).join('');
   for(const tier of v.tierList||[]){
    const n=form.elements['tier_'+tier.id]?.closest('.tier-row')?.querySelector('small');
    if(!n)continue;
    if(!n.dataset.original)n.dataset.original=n.textContent;
    const age=n.dataset.original.split(' · ')[0];
    n.textContent=item?age:age+' · '+currency(o[tier.id]??tier.price)
   }
  }
  const hint=box.querySelector('[data-unit-hint]');
  if(hint){
   const price=item?o.price:o.adult;
   hint.hidden=!(o.marketPrice>price);hint.innerHTML=`${o.marketPrice>price?'<s>'+currency(o.marketPrice)+'</s> ':''}<strong>${currency(price)}</strong> / ${item?E(unit(o)):L('adult','بالغ')}`
  }
  const units=Number(group.querySelector('[data-pool-units]')?.value??1);
  const amounts=Object.fromEntries([...group.querySelectorAll('[data-pool-extra]')].map(n=>[n.dataset.poolExtra,Number(n.value)]));
  const costs=SFPool.price(state,o,v.tiers,guests,units,amounts,base);
  selected.set(id,{option:opt,units,amounts,total:costs.total});
  const r=details(id,v.date,v.time,guests),bad=!r.left||[...group.querySelectorAll('input')].some(n=>!n.value||!n.validity.valid);
  const msg=box.querySelector('[role=status]');
  msg.classList.toggle('full',bad);
  const n=left(id,v.date,v.time);
  const counter=group.querySelector('[data-pool-units]');
  if(counter){
   const control=counter.parentElement;
   control.querySelector('[data-step="-1"]').disabled=units<=1;
   control.querySelector('[data-step="1"]').disabled=units>=Number(counter.max);
  }
  const stock=n===0?L('Fully booked or unavailable','مكتمل الحجز أو غير متاح'):L('Adjust your group or try another time.','غيّر العدد أو جرّب موعدًا آخر.');
  msg.textContent=!v.time?'':item&&guests>o.capacity*units?L('Add another boat or reduce guests.','أضف قاربًا آخر أو قلل عدد الضيوف.'):bad?stock:n>0&&n<5&&!item?L('Limited seats available','مقاعد محدودة متبقية'):'';
  msg.hidden=!msg.textContent;
  if(bad){form.querySelector('[type=submit]').disabled=true;const add=form.querySelector('[data-book-cart]');if(add)add.disabled=true}
  if(box.querySelectorAll){
   const alternative=box.querySelector('[data-ask-alt]');
   alternative.hidden=online.has(id)||!(bad&&v.time&&n>0&&!r.left&&guests>0&&(!item||guests<=units*o.capacity)&&![...group.querySelectorAll('input')].some(n=>!n.value||!n.validity.valid));
  }
  if(!v.time){form.querySelector('[data-recap]').innerHTML='<p>'+E(label(o))+' · '+guests+' '+L('guests','ضيوف')+'</p>';return costs.total}
  const recap=form.querySelector('[data-recap]'),slot=o.slots.find(x=>x.start===v.time);
  const row=(title,n)=>`<div class="sf-amount"><span>${E(title)}</span><b>${E(fare(n))}</b></div>`;
  recap.innerHTML=`<p><bdi>${E(v.date)} · ${E(v.time)} – ${E(slot?.end||'')}</bdi></p><p>${E(label(o))} · ${guests} ${L('guests','ضيوف')}</p>`+
   (item||!v.tiers?row(item?units+' × '+unit(o):label(o),costs.fare):(v.tierList||[]).filter(t=>v.tiers[t.id]).map(t=>row(v.tiers[t.id]+' × '+t.label,v.tiers[t.id]*(o[t.id]??t.price))).join(''))+
   extraRows(o).filter(x=>amounts[x.id]).map(x=>row(amounts[x.id]+' × '+label(x),amounts[x.id]*(x.price||0))).join('');
  form.querySelector('.fare-total').hidden=false;
  form.querySelector('[data-inline-total]').textContent=fare(costs.total);
  return costs.total
 }
 function order(l){
  const p=l.pool,o=forTrip(l.id).find(o=>o.id===p?.poolOption);
  if(!o||!online.has(l.id))return null;
  const units=p.poolUnits||1,amounts=p.poolAmounts||{},guests=l.tiers?Object.values(l.tiers).reduce((a,b)=>a+b,0):l.guests||l.qty;
  const price=SFPool.price(state,o,l.tiers,guests,units,amounts,0).total;
  const services=Object.keys(amounts).filter(k=>amounts[k]>0);
  const description=[label(o)+(o.pricing==='item'?' × '+units:''),...extraRows(o).filter(x=>amounts[x.id]).map(x=>label(x)+' × '+amounts[x.id])].join(' · ');
  const line={product:l.id,option:o.id,date:l.date,start:l.time,units,amounts,services,guests,tiers:l.tiers,cents:Math.round(price*100)};
  return {price,description,line,guests}
 }
 function restore(f,p){
  const el=f.querySelector('[data-pool-pick]');if(!el||!p)return;
  el.value=p.poolOption;if(!el.value){el.selectedIndex=0;return}
  el.dispatchEvent(new Event('change',{bubbles:true}));
  const units=f.querySelector('[data-pool-units]');if(units)units.value=p.poolUnits||1;
  for(const input of f.querySelectorAll('[data-pool-extra]'))input.value=p.poolAmounts?.[input.dataset.poolExtra]||0
 }
 async function refresh(){
  if(!state)return false;
  const updated=await SFInventory.request();
  if(state.configVersion!==updated.configVersion){location.reload();return false}if(state.version===updated.version)return false;
  state.version=updated.version;state.bookings=updated.bookings;return true
 }
 return {pick,load,details,full,markup,sync,choice,left,order,restore,refresh,version:()=>state.configVersion}
})();
