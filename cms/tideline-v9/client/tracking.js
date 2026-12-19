(()=>{
 if(!window.sfServer||new URLSearchParams(location.search).has('preview'))return;
 const key='sf-permissions-v1';
 let cfg,choice={},last='',ready=false;
 const allowed=()=>/^\/(?:about|contact|trips|privacy|terms|products\/[a-z0-9-]+)?\/?$/i.test(location.pathname)&&!location.hash.startsWith('#/')&&!location.hash.startsWith('#review=');
 function script(src){const el=document.createElement('script');el.async=true;el.src=src;document.head.append(el)}
 function start(){
  if(ready||!allowed())return;
  ready=true;
  if(choice.ga4&&cfg.ga4){
   window.dataLayer=window.dataLayer||[];
   window.gtag=function(){window.dataLayer.push(arguments)};
   gtag('js',new Date());gtag('config',cfg.ga4,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
   script('https://www.googletagmanager.com/gtag/js?id='+cfg.ga4)
  }
  if(choice.meta&&cfg.meta){
   const q=window.fbq=function(){q.callMethod?q.callMethod.apply(q,arguments):q.queue.push(arguments)};
   q.queue=[];q.push=q;q.loaded=true;q.version='2.0';window._fbq=q;
   q('set','autoConfig',false,cfg.meta);q('init',cfg.meta);
   script('https://connect.facebook.net/en_US/fbevents.js')
  }
 }
 function emit(name){
  if(!cfg||!allowed()||(!choice.ga4&&!choice.meta))return;
  start();
  const path=location.pathname;
  if(name==='page_view'){
   if(last===path)return;
   last=path;
  }
  const events={page_view:['page_view','PageView'],lead:['generate_lead','Lead'],whatsapp:['whatsapp_click','Contact']};
  if(!Object.hasOwn(events,name))return;
  function send(ga,meta){
   if(choice.ga4&&cfg.ga4)window.gtag?.('event',ga,{page_location:location.origin+path});
   if(choice.meta&&cfg.meta)window.fbq?.('track',meta)
  }
  send(...events[name]);
  if(name==='page_view'&&path.startsWith('/products/'))send('view_item','ViewContent')
 }
 window.ocTrack=emit;
 document.addEventListener('click',e=>{if(e.target.closest('a[href^="https://wa.me/"]'))emit('whatsapp')},true);
 function prefs(){
  if(document.querySelector('#sf-permissions'))return;
  const ar=document.documentElement.lang==='ar',d=document.createElement('dialog');
  d.id='sf-permissions';d.setAttribute('aria-labelledby','sf-permissions-title');
  d.innerHTML=`<form method="dialog"><h2 id="sf-permissions-title">${ar?'إعدادات الخصوصية':'Privacy choices'}</h2><p>${ar?'اختر الخدمات الاختيارية. يمكنك التعديل في أي وقت من أسفل الصفحة.':'Choose which optional services we may use. You can change this in the footer.'}</p>
  ${cfg.ga4?'<label><input type="checkbox" name="ga4"> Google Analytics · '+(ar?'قياس الزيارات':'Site analytics')+'</label>':''}
  ${cfg.meta?'<label><input type="checkbox" name="meta"> Meta Pixel · '+(ar?'قياس الإعلانات':'Ad measurement')+'</label>':''}
  <div><button value="none">${ar?'رفض الكل':'Reject all'}</button><button value="save">${ar?'حفظ اختياراتي':'Save choices'}</button></div></form>`;
  document.body.append(d);
  for(const el of d.querySelectorAll('input'))el.checked=!!choice[el.name];
  d.onclose=()=>{
   const next={};
   for(const el of d.querySelectorAll('input'))next[el.name]=d.returnValue==='save'&&el.checked;
   d.remove();if(!d.returnValue)return;
   const reload=ready;choice=next;
   try{localStorage.setItem(key,JSON.stringify({choice,ids:cfg}))}catch{}
   if(reload){location.reload();return}
   emit('page_view')
  };d.showModal()
 }
 function footer(){
  const foot=document.querySelector('#foot');if(!cfg||!foot?.firstElementChild||foot.querySelector('.sf-privacy'))return;
  const b=document.createElement('button');b.className='sf-privacy';b.textContent=document.documentElement.lang==='ar'?'إعدادات الخصوصية':'Privacy choices';b.onclick=prefs;foot.append(b)
 }
 window.ocCookieRefresh=footer;
 fetch('/api/tracking').then(r=>r.ok?r.json():{}).then(ids=>{
  if(!ids.ga4&&!ids.meta)return;
  cfg=ids;let saved;
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  let tries=0;const init=()=>{
   if(++tries>100)return;
   if(!document.querySelector('#foot')?.firstElementChild)return setTimeout(init,150);
   footer();
   if(saved&&JSON.stringify(saved.ids)===JSON.stringify(cfg)){choice=saved.choice||{};emit('page_view')}
   else if(allowed())prefs()
  };init()
 }).catch(()=>{})
})();
