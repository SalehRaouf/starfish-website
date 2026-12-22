// Offline fixture only. No payment credentials or payment provider calls.
globalThis.SFOnline=(()=>{
 const L=(e,a)=>document.documentElement.lang==='ar'?a:e;
 const E=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 let busy=false;
 async function start(form){
  if(busy||form.dataset.finished)return;
  const submit=document.querySelector('[form="sf-buy"][type="submit"]'),status=document.querySelector('.checkout .order-box .form-status');
  const batch=crypto.randomUUID();
  busy=true;submit.disabled=true;status.textContent=L('Checking all departures…','بنتحقق من جميع المواعيد…');
  const reset=msg=>{window.dispatchEvent(new Event('sf-capacity'));busy=false;submit.disabled=false;status.textContent=msg};
  let held;
  try{
   const lines=JSON.parse(form.dataset.lines).map(l=>SFTripPools.order(l)?.line);
   if(!lines.length||lines.some(x=>!x))throw Error('Missing option');
   const summary=JSON.parse(form.dataset.summary);
   if(lines.some((x,i)=>x.cents!==summary[i].unit))throw Error('Price changed');
   held=await SFInventory.request({type:'hold',batch,version:SFTripPools.version(),lines,customer:form.elements.name.value});
  }catch(err){
   reset(err.message==='Not enough capacity'?L('These trips no longer fit together. Edit your time or group size. No seats were held.','السعة لا تكفي لكل الرحلات. عدّل المواعيد أو عدد الضيوف. لم يُحجز أي مقعد.'):L('Recheck the option and price. Refresh and select your departure again.','راجع الخيار والسعر، وحدّث الصفحة واختر موعدًا من جديد.'));return
  }
  status.textContent='';
  const rows=held.bookings.filter(b=>b.batch===batch),end=rows[0].holdUntil;
  const dlg=document.createElement('dialog');dlg.className='sf-demo-pay';dlg.setAttribute('aria-labelledby','sf-pay-title');
  dlg.innerHTML=`<small>${L('STAR FISH  /  TEST CHECKOUT','ستار فيش  /  دفع تجريبي')}</small><h2 id="sf-pay-title">${L('Your places are held','حجز مؤقت لمقاعدك')}</h2>
   <div class="sf-timer"><span>${L('Time left to pay','الوقت المتبقي للدفع')}</span><b dir="ltr" role="timer"></b></div>
   ${rows.map((b,i)=>`<p><strong>${E(JSON.parse(form.dataset.summary)[i].name)} · ${E(b.title)}</strong><br><bdi>${b.date} · ${b.start} – ${b.end}</bdi> · ${b.guests} ${L('guests','ضيوف')}</p>`).join('')}
   <div class="charges">${document.querySelector('.checkout .charges').innerHTML}</div>
   <p>${L('Preview only. No card details or real charges.','معاينة فقط. لا تدخل أي بيانات دفع ولن يتم خصم أي مبلغ.')}</p>
   <button type="button" class="btn" data-outcome="approve">${L('Simulate successful payment','محاكاة نجاح الدفع')}</button>
   <div class="sf-demo-actions"><button type="button" data-outcome="decline">${L('Simulate decline','محاكاة رفض الدفع')}</button><button type="button" data-outcome="release">${L('Cancel & release','إلغاء وإتاحة المقاعد')}</button></div>`;
  document.body.append(dlg);dlg.showModal();
  let ending=false;
  const tick=()=>{
   const seconds=Math.max(0,Math.ceil((end-Date.now())/1000));
   dlg.querySelector('[role=timer]').textContent=[Math.floor(seconds/60),seconds%60].map(x=>String(x).padStart(2,'0')).join(':');
   if(!seconds)finish('release')
  };
  const timer=setInterval(tick,500);
  const leave=()=>finish('release');
  window.addEventListener('popstate',leave);
  window.addEventListener('pagehide',leave);
  async function finish(type){
   if(ending)return;ending=true;clearInterval(timer);
   window.removeEventListener('popstate',leave);window.removeEventListener('pagehide',leave);
   dlg.querySelectorAll('button').forEach(n=>n.disabled=true);
   try{await SFInventory.request({type,batch})}
   catch{dlg.close();dlg.remove();reset(L('This hold expired or was released. Check availability and try again.','انتهت المهلة أو تم تحرير المقاعد. راجع التوفر وحاول مجددًا.'));return}
   if(type!=='approve'){
    dlg.close();dlg.remove();
    reset(type==='decline'?L('Payment declined. Places released. Your details are ready to retry.','رُفض الدفع. عادت المقاعد للإتاحة وبياناتك جاهزة لإعادة المحاولة.'):L('Hold released. No booking made.','تم تحرير المقاعد دون تأكيد الحجز.'));return
   }
   form.dataset.finished='1';busy=false;window.dispatchEvent(new Event('sf-capacity'));
   await window.sfFinishCart(form);
   const ref=rows.map(x=>E(x.ref)).join(' · ');
   const msg=L('Test booking confirmed','تم تأكيد الحجز التجريبي');
   status.textContent=msg+' · '+ref;
   document.querySelectorAll('[data-modify],[data-drop],[data-promo]').forEach(n=>n.disabled=true);
   dlg.innerHTML=`<small>STAR FISH · DEMO</small><h2>${msg}</h2><div class="sf-timer"><bdi>${ref}</bdi></div><p>${L('Your test booking now counts toward capacity. No money was collected.','تم خصم المقاعد من السعة التجريبية. لم يتم تحصيل أي مبلغ.')}</p><button class="btn" type="button">${L('Explore more trips','استكشف الرحلات')}</button>`;
   dlg.querySelector('button').onclick=()=>{dlg.close();dlg.remove();location.hash='#/trips';location.reload()}
  }
  dlg.addEventListener('cancel',e=>{if(!ending){e.preventDefault();leave()}});
  dlg.addEventListener('click',e=>{const n=e.target.closest('[data-outcome]');if(n)finish(n.dataset.outcome)});
  tick()
 }
 return {start}
})();
