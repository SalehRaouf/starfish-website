if(!window.sfServer&&'serviceWorker' in navigator)navigator.serviceWorker.register('/review-worker.js').catch(()=>{});
window.OC_BASE='';
window.ORIGINAL_SITE={api:'',turnstileSiteKey:''};
document.documentElement.classList.add('js');
function sfPhone(raw){
 const input=String(raw||'').trim().replace(/[٠-٩]/g,d=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[\s().-]/g,'');
 if(!/^\+?\d+$/.test(input))return '';
 let d=input.replace(/^\+|^00/,'');
 if(/^05\d{8}$/.test(d))d='971'+d.slice(1);
 if(/^5\d{8}$/.test(d))d='971'+d;
 return /^[1-9]\d{7,14}$/.test(d)&&!/^9715\d{0,7}$/.test(d)?d:'';
}
const sfOnline=Boolean(window.sfServer);if(sfOnline)document.getElementById('local-review')?.remove();
// Resolve references in row order. New products join automatic rows at the end.
function sfRowProducts(row,products){
 const pool=new Map(products.map(x=>[x.id,x])),result=[];
 for(const key of row.products||[]){
  if(pool.has(key)){result.push(pool.get(key));pool.delete(key)}
 }
 if(row.allTrips)result.push(...pool.values());
 return result
}
function sfMigrate(state){
 for(const settings of [state.live?.settings,state.draft?.settings]){
  if(!settings)continue;
  if(!settings.phone||settings.phone==='+971 2 000 0000')settings.phone='+971 50 448 0980';
  if(!settings.whatsapp||settings.whatsapp==='971500000000')settings.whatsapp='971504480980';
 }
}


const nativeFetch=window.fetch.bind(window), fixtures=nativeFetch('/review-data.json').then(r=>r.json());
const reviewKey='starfish-tideline-review-5';
window.fetch=async(input,options={})=>{
 const url=new URL(String(input),location.href),path=url.pathname;
 if(!path.startsWith('/api/'))return nativeFetch(input,options);
 const f=await fixtures,state=JSON.parse(localStorage.getItem(reviewKey)||'null')||{draft:f['/api/admin/content'].content,live:f['/api/admin/content'].content,inbox:f['/api/admin/enquiries'],revision:0,history:[]};
 const method=options.method||'GET',data=typeof options.body==='string'?JSON.parse(options.body):{};
 const reply=(obj,status=200)=>new Response(JSON.stringify(obj),{status}),save=()=>localStorage.setItem(reviewKey,JSON.stringify(state));
 if(window.sfProductDemo&&window.sfDashboard&&!state.demoSeed){
  state.demoSeed=true;
  state.inbox.unshift({id:'DEMO003',created:new Date().toISOString(),status:'Open',notes:'',payload:{name:'Demo · Party of 3',email:'guest@starfish.example',phone:'+971500000000',_form:'bookingRequest',item:'Sunset Barbecue Cruise',date:new Date(Date.now()+28*3600000).toISOString().slice(0,10),time:'16:00',guests:3,preferredContact:'email',bookingType:'Booking request',poolProduct:'sunset-bbq',poolOption:'example-1',poolLabel:'Shared cruise',poolUnits:1,poolAmounts:{},poolExtras:[]}});save()
 }

 sfMigrate(state);
 if(path==='/api/tracking'||path==='/api/admin/tracking'){
  if(sfOnline)return nativeFetch(input,{...options,cache:'no-store'});
  if(path==='/api/tracking')return reply({});
  if(method==='PUT'){
   try{state.tracking={...sfIdentifiers(data),serverGa4:false,serverMeta:false}}catch{return reply({error:'Check your IDs.'},400)}
   save()
  }
  return reply({...state.tracking,live:false})
 }
 if(sfOnline&&['/api/admin/content','/api/admin/publish','/api/admin/media','/api/content'].includes(path)){
   const res=await nativeFetch(input,{...options,cache:'no-store'});
   if(!res.ok||path==='/api/admin/publish'||path==='/api/admin/media')return res;
   const row=await res.json();
   if(path==='/api/admin/content')return reply({...f[path],...row});
   if(row.content)state.live=row.content;
 }
 if(sfOnline&&(/^\/api\/(forms\/bookingRequest|carts(?:\/[^/]+)?|admin\/(enquiries|sales\/carts|summary|notifications\/ack))$/.test(path))){
   return nativeFetch(input,{...options,cache:'no-store'})
 }
 if(path==='/api/carts'&&method==='POST'){
  state.carts||=[];state.carts=state.carts.filter(x=>x.id!==data.id);
  if(!data.discard&&!data.completed&&data.lines.length){
   const now=new Date().toISOString();
   state.carts.unshift({...data,status:'open',updated:now,created:now,items:data.lines.length,currency:'AED',amount:data.lines.reduce((n,l)=>n+l.unit*l.qty,0)});
  }
  save();return reply({ok:true})
 }
 if(path.startsWith('/api/carts/')&&method==='GET'){
  const cart=state.carts?.find(c=>c.id===path.split('/').pop());
  return cart?reply({lines:cart.lines}):reply({error:'Unavailable'},404)
 }
 if(path==='/api/admin/sales/carts'){
  if(method==='DELETE'){state.carts=(state.carts||[]).filter(x=>x.id!==data.id);save()}
  return reply({carts:state.carts||[]})
 }

 if(path==='/api/admin/media'){
  if(method==='GET')return reply((await reviewMediaStore('readonly',s=>s.getAll())).map(({file,...row})=>row));
  if(method==='POST'){
   const file=options.body.get('file');if(!file||!['image/jpeg','image/png','image/webp','application/pdf','video/mp4','video/webm'].includes(file.type)||file.size>(file.type.startsWith('video/')?20971520:10485760))return reply({error:'Choose a supported photo or PDF up to 10 MB.'},400);
   const id=crypto.randomUUID(),record={id,file,name:file.name,mime:file.type,size:file.size,created:new Date().toISOString()};
   await reviewMediaStore('readwrite',s=>s.put(record));return reply({id,url:'/api/media/'+id},201)
  }
  if(method==='DELETE'){const url='/api/media/'+data.id;if(JSON.stringify([state.live,state.draft]).includes(url))return reply({error:'Remove the file from your content first.'},409);await reviewMediaStore('readwrite',s=>s.delete(data.id));return reply({ok:true})}
 }
 if(path==='/api/auth/session')return reply({csrf:'preview'});
 if(path.startsWith('/api/forms/')&&method==='POST'){
  const v=data.fields||{},key=path.split('/').pop();
  if(!v.name||!(v.email||sfPhone(v.whatsapp))||!Number.isInteger(Number(v.guests))||v.guests<1)return reply({error:'Enter name, phone, email and number of guests.'},400);
  if(!state.inbox.some(x=>x.id===data.requestId)){const product=state.live.collections.experiences.find(x=>'experiences/'+x.id===v.item);state.inbox.unshift({id:data.requestId,status:'Open',created:new Date().toISOString(),notes:'',payload:{...v,notification:'Local preview',_form:key,...(product?{item:product.title[data.lang]||product.title.en}:{})}});save()}
  return reply({ok:true,message:'Your request has been received.'},201)
 }
 if(path==='/api/admin/content'){
  if(method==='PUT'){if(data.revision!==state.revision)return reply({error:'Refresh to load the latest draft.'},409);state.draft=data.content;state.revision++;save()}
  return reply({...f[path],content:state.draft,revision:state.revision})
 }
 if(path==='/api/admin/publish'&&method==='POST'){if(state.draft.collections.experiences.some(x=>x.booking==='online'&&x.published!==false))return new Response('Payment gateway required',{status:409});state.live=state.draft;save();return reply({updated:new Date().toISOString()})}
 if(path==='/api/content'){
  const lang=url.searchParams.get('lang');if(!lang)return reply(state.live);
  const local=v=>Array.isArray(v)?v.map(local):v&&typeof v==='object'?((Object.hasOwn(v,'en')||Object.hasOwn(v,'ar'))&&Object.keys(v).every(k=>k==='ar'||k==='en')?v[lang]||v.en||'':Object.fromEntries(Object.entries(v).map(([k,x])=>[k,local(x)]))):v;
  const content=local(state.live);if(window.sfProductDemo)for(const trip of content.collections.experiences)trip.booking='inquiry';for(const k of content.hidden||[]){const [p,s]=k.split('.');if(content.pages[p])delete content.pages[p][s]}const codes=content.collections.coupons||[];window.sfPromotion=code=>codes.find(p=>p.code?.toUpperCase()===code);delete content.collections.coupons;for(const k in content.collections)content.collections[k]=content.collections[k].filter(item=>item.published!==false);content.lang=lang;content.dir=lang==='ar'?'rtl':'ltr';return reply(content)
 }
 if(path==='/api/admin/enquiries'){
  if(method==='PUT'){const item=state.inbox.find(x=>x.id===data.id);if(item){item.status=data.status;item.notes=data.notes;save()}}
  if(method==='DELETE'){state.inbox=state.inbox.filter(x=>x.id!==data.id);save()}
  return reply(state.inbox)
 }
 if(path==='/api/admin/summary')return reply({...f[path],newEnquiries:state.inbox.filter(x=>x.status==='Open').length});
 if(path==='/api/admin/notifications/ack')return reply({ok:true});
 if(path.startsWith('/api/availability/'))return reply({...f['/api/availability/experiences/coastal-cruise'],today:new Date().toISOString().slice(0,10)});
 if(path==='/api/admin/sales/settings'){
  const current=state.invoiceSettings||{...f[path],defaults:{...f[path].defaults,phone:state.live.settings.phone}};
  if(method==='PUT'){
   const {nextNumber=current.nextNumber,...fields}=data;
   if(!Number.isSafeInteger(+nextNumber)||+nextNumber<current.nextNumber||!(+fields.vatRate>=0&&+fields.vatRate<=50))return reply({error:'Check VAT and invoice number.'},400);
   state.invoiceSettings={...current,settings:{...current.settings,...fields},nextNumber:+nextNumber};save();
  }
  return reply(state.invoiceSettings||current)
 }
 if(method==='GET'&&Object.hasOwn(f,path))return reply(f[path]);

 if(path==='/api/admin/sales/customers')return reply({customers:[]});
 return reply({error:'This operation requires the deployed CMS server.'},403)
};
window.sfGatewayPreview=true;
document.addEventListener('submit',async event=>{
 const form=event.target.closest('form[data-checkout]');if(!form)return;
 event.preventDefault();event.stopImmediatePropagation();const status=form.querySelector('.form-status')||document.querySelector('.checkout .order-box .form-status');
 if(form.elements.phone){for(const n of ['phone','whatsapp']){const el=form.elements[n];if(el)el.setCustomValidity((n==='phone'||!form.elements.sameWa?.checked)&&!sfPhone(el.value)?'Enter a valid number including country code.':'')}}
 if(!form.reportValidity()||form.dataset.finished)return;
 if(form.dataset.checkout==='cart'){
 if(window.sfProductDemo&&window.SFOnline)return SFOnline.start(form);
 form.dataset.finished='1';if(!await window.sfFinishCart(form)){delete form.dataset.finished;return}
 }
 const ar=document.documentElement.lang==='ar';
 const message=ar?'تمت تجربة الحجز. لم يتم تحصيل أي مبلغ أو تأكيد حجز فعلي.':'Showcase checkout complete. No payment was taken or reservation made.';
 (form.querySelector('[type=submit]')||document.querySelector('[form=sf-buy]')).disabled=true;
 if(form.id==='sf-buy')document.querySelectorAll('.drop,.edit-line,.promo button,.promo input').forEach(b=>b.disabled=true);status.textContent=message;status.setAttribute('tabindex','-1');status.focus();
},true);
