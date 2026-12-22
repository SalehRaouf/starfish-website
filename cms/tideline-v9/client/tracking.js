(()=>{
 if(!window.sfServer||new URLSearchParams(location.search).has('preview'))return;
 const key='sf-permissions-v1';
 let cfg,events={},choice={},last='',ready=false;
 const allowed=()=>/^\/(?:about|contact|trips|privacy|terms|products\/[a-z0-9-]+)?\/?$/i.test(location.pathname)&&!location.hash.startsWith('#/')&&!location.hash.startsWith('#review=');
 const check=location.hash.match(/^#sf-check-([a-f0-9-]{36})$/);
 const channel=check&&window.BroadcastChannel?new BroadcastChannel('truecraft-'+check[1]):null;
 function report(key,result){channel?.postMessage({key,result,identifier:cfg[key]})}
 function consentStatus(){for(const k of Object.keys(cfg))if(cfg[k]&&!choice[k])report(k,'declined')}
 function script(key,src){
  const el=document.createElement('script');el.async=true;el.src=src;
  el.onload=()=>report(key,'loaded');el.onerror=()=>report(key,'error');
  report(key,'loading');document.head.append(el)
 }
 function start(){
  if(ready||!allowed())return;
  ready=true;
  const loaded={};
  if(choice.tiktok&&cfg.tiktok&&!loaded.tiktok){loaded.tiktok=true;window.TiktokAnalyticsObject='ttq';const ttq=window.ttq=window.ttq||[];
  ttq.methods=['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie','holdConsent','revokeConsent','grantConsent'];
  ttq.setAndDefer=(t,e)=>{t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};ttq.methods.forEach(m=>ttq.setAndDefer(ttq,m));
  ttq.instance=t=>{const e=ttq._i[t]||[];ttq.methods.forEach(m=>ttq.setAndDefer(e,m));return e};
  ttq.load=(id,o)=>{const u='https://analytics.tiktok.com/i18n/pixel/events.js';ttq._i=ttq._i||{};ttq._i[id]=[];ttq._i[id]._u=u;ttq._t=ttq._t||{};ttq._t[id]=+new Date;ttq._o=ttq._o||{};ttq._o[id]=o||{};script('tiktok',u+'?sdkid='+encodeURIComponent(id)+'&lib=ttq')};
  ttq.load(cfg.tiktok)}
 if(choice.snap&&cfg.snap&&!loaded.snap){loaded.snap=true;const a=window.snaptr=function(){a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};a.queue=[];
  script('snap','https://sc-static.net/scevent.min.js');snaptr('init',cfg.snap,{})}
  if((choice.ga4&&cfg.ga4)||(choice.gtm&&cfg.gtm)){
   window.dataLayer=window.dataLayer||[];
   window.gtag=function(){window.dataLayer.push(arguments)};
   window.gtag('consent','default',{analytics_storage:choice.ga4?'granted':'denied',ad_storage:choice.gtm?'granted':'denied',ad_user_data:'denied',ad_personalization:'denied'})
  }
  if(choice.gtm&&cfg.gtm){
   window.dataLayer=window.dataLayer||[];
   window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
   script('gtm','https://www.googletagmanager.com/gtm.js?id='+cfg.gtm)
  }
  if(choice.clarity&&cfg.clarity){
   const clarity=window.clarity=window.clarity||function(){(clarity.q=clarity.q||[]).push(arguments)};
   clarity('consentv2',{analytics_Storage:'granted',ad_Storage:'denied'});
   script('clarity','https://www.clarity.ms/tag/'+cfg.clarity)
  }
  if(choice.ga4&&cfg.ga4){
   window.dataLayer=window.dataLayer||[];
   window.gtag=function(){window.dataLayer.push(arguments)};
   gtag('js',new Date());gtag('config',cfg.ga4,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});
   script('ga4','https://www.googletagmanager.com/gtag/js?id='+cfg.ga4)
  }
  if(choice.meta&&cfg.meta){
   const q=window.fbq=function(){q.callMethod?q.callMethod.apply(q,arguments):q.queue.push(arguments)};
   q.queue=[];q.push=q;q.loaded=true;q.version='2.0';window._fbq=q;
   q('set','autoConfig',false,cfg.meta);q('init',cfg.meta);
   script('meta','https://connect.facebook.net/en_US/fbevents.js')
  }
 }
 window.sfLeadInfo=()=>{
  if(!cfg||!allowed()||events.lead===false)return;
  const result={};
  const cookie=k=>document.cookie.split('; ').find(x=>x.startsWith(k+'='))?.slice(k.length+1)||'';
  if(choice.ga4&&cfg.ga4){result.ga4=cfg.ga4;result.ga=cookie('_ga').split('.').slice(-2).join('.')}
  if(choice.meta&&cfg.meta){result.meta=cfg.meta;result.fbp=cookie('_fbp')}
  return result
 };
 function emit(name,details={}){
  if(!cfg||!allowed()||!Object.keys(cfg).some(k=>cfg[k]&&choice[k]))return;
  start();
  const path=location.pathname;
  if(name==='page_view'){
   if(last===path)return;
   last=path;
  }
  const eventNames={page_view:['page_view','PageView'],lead:['generate_lead','Lead'],whatsapp:['whatsapp_click','Contact']};
  if(!Object.hasOwn(eventNames,name))return;
  function send(ga,meta){
   if(choice.gtm&&cfg.gtm)window.dataLayer.push({event:'sf_'+ga,sf_path:path});
   if(choice.ga4&&cfg.ga4&&!(name==='lead'&&details.gaRecorded))window.gtag?.('event',ga,{page_location:location.origin+path});
   if(choice.tiktok&&cfg.tiktok){
    if(ga==='page_view')window.ttq.page();
    else window.ttq.track(({view_item:'ViewContent',generate_lead:'SubmitForm',whatsapp_click:'Contact'})[ga])
   }
   if(choice.snap&&cfg.snap)window.snaptr('track',({page_view:'PAGE_VIEW',view_item:'VIEW_CONTENT',generate_lead:'SIGN_UP',whatsapp_click:'CUSTOM_EVENT_1'})[ga]);
   if(choice.meta&&cfg.meta)window.fbq?.('track',meta,{},name==='lead'&&details.eventId?{eventID:details.eventId}:undefined)
  }
  if(events[name]!==false)send(...eventNames[name]);
  if(name==='page_view'&&events.view_item!==false&&path.startsWith('/products/'))send('view_item','ViewContent')
 }
 window.ocTrack=emit;
 document.addEventListener('click',e=>{if(e.target.closest('a[href^="https://wa.me/"]'))emit('whatsapp')},true);
 function prefs(){
  if(document.querySelector('#sf-permissions'))return;
  const ar=document.documentElement.lang==='ar',d=document.createElement('dialog');
  d.id='sf-permissions';d.setAttribute('aria-labelledby','sf-permissions-title');
  d.innerHTML=`<form method="dialog"><h2 id="sf-permissions-title">${ar?'إعدادات الخصوصية':'Privacy choices'}</h2><p>${ar?'اختر الخدمات الاختيارية. يمكنك التعديل في أي وقت من أسفل الصفحة.':'Choose which optional services we may use. You can change this in the footer.'}</p>
  ${cfg.ga4?'<label><input type="checkbox" name="ga4"> Google Analytics · '+(ar?'قياس الزيارات':'Site analytics')+'</label>':''}
  ${cfg.gtm?'<label><input type="checkbox" name="gtm"> Google Tag Manager · '+(ar?'وسوم التحليلات والتسويق':'Analytics and marketing tags')+'</label>':''}
  ${cfg.clarity?'<label><input type="checkbox" name="clarity"> Microsoft Clarity · '+(ar?'تسجيل الجلسات وخرائط التفاعل':'Session recordings and heatmaps')+'</label>':''}
  ${cfg.tiktok?'<label><input type="checkbox" name="tiktok"> TikTok Pixel · '+(ar?'قياس الإعلانات':'Ad measurement')+'</label>':''}
  ${cfg.snap?'<label><input type="checkbox" name="snap"> Snapchat Pixel · '+(ar?'قياس الإعلانات':'Ad measurement')+'</label>':''}
  ${cfg.meta?'<label><input type="checkbox" name="meta"> Meta Pixel · '+(ar?'قياس الإعلانات':'Ad measurement')+'</label>':''}
  <div><button value="none">${ar?'رفض الكل':'Reject all'}</button><button value="save">${ar?'حفظ اختياراتي':'Save choices'}</button></div></form>`;
  document.body.append(d);
  for(const el of d.querySelectorAll('input'))el.checked=!!choice[el.name];
  d.onclose=()=>{
   const next={};
   for(const el of d.querySelectorAll('input'))next[el.name]=d.returnValue==='save'&&el.checked;
   d.remove();if(!d.returnValue)return;
   const reload=ready;
   if(choice.clarity&&!next.clarity)window.clarity?.('consentv2',{analytics_Storage:'denied',ad_Storage:'denied'});
   choice=next;consentStatus();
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
  // Keep consent tied to provider IDs, independently of event preferences.
  const {events:flags,...providers}=ids;
  events=flags||{};
  if(!Object.values(providers).some(Boolean))return;
  cfg=providers;let saved;
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  let tries=0;const init=()=>{
   if(++tries>100)return;
   if(!document.querySelector('#foot')?.firstElementChild)return setTimeout(init,150);
   footer();
   if(saved&&JSON.stringify(saved.ids)===JSON.stringify(cfg)){choice=saved.choice||{};consentStatus();emit('page_view')}
   else if(allowed()){for(const k of Object.keys(cfg))report(k,'pending');prefs()}
  };init()
 }).catch(()=>{})
})();
