'use strict';
// Same content rules for editor, browser navigation and initial HTML.
globalThis.SFSearch=(()=>{
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const plain=v=>String(v||'').replace(/<[^>]*>/g,' ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*#]+/g,'').replace(/\s+/g,' ').trim();
 const clip=(v,n=160)=>{v=plain(v);return v.length<=n?v:v.slice(0,n-1).replace(/\s+\S*$/,'')+'…'};
 const local=(v,l)=>typeof v==='string'?v:v?.[l]||v?.en||'';
 const route=(p,l)=>p+(l==='ar'?'?lang=ar':'');
 const cleanPath=p=>p.replace(/\/+$/,'')||'/';
 const safe=x=>x.published!==false&&/^[a-z0-9_-]+$/i.test(x.slug||'');
 function pages(c){
  const pages=['/','/trips','/about','/contact'];
  for(const k of ['privacy','terms'])if(local(c.settings[k],'en'))pages.push('/'+k);
  for(const x of c.collections.experiences.filter(safe))pages.push('/products/'+x.slug);
  if(!c.hidden?.includes('home.journal')&&c.pages.home.journal){
   const posts=(c.collections.posts||[]).filter(safe);
   if(posts.length)pages.push('/blog',...posts.map(x=>'/blog/'+x.slug))
  }
  return [...new Set(pages)]
 }
 function meta(c,path,lang,origin){
  path=cleanPath(path);const ar=lang==='ar',l=v=>local(v,lang),pick=(en,arab)=>ar?arab:en;
  const s=c.settings,h=c.pages.home,brand=l(s.siteName)||'Star Fish',city=pick('Abu Dhabi','أبوظبي');
  const [_,kind,slug,extra]=path.split('/'),product=kind==='products',post=kind==='blog'&&!!slug;
  const item=product||post?(c.collections[product?'experiences':'posts']||[]).find(v=>safe(v)&&v.slug===slug):null;
  const names={trips:pick('Boat trips in Abu Dhabi','رحلات بحرية في أبوظبي'),contact:pick('Contact us','تواصل معنا'),about:pick('About us','من نحن'),blog:pick('Trip journal','مدونة الرحلات'),terms:pick('Terms and conditions','الشروط والأحكام'),privacy:pick('Privacy policy','سياسة الخصوصية')};
  const name=plain(item?l(item.title):kind?names[kind]:l(h.hero?.title)||city);
  const valid=!!name&&!extra&&(!slug||!!item)&&(!product||!!item)&&(!post||!c.hidden?.includes('home.journal')&&!!h.journal)&&(!['terms','privacy'].includes(kind)||!!l(s[kind]));
  const title=plain(l(item?.seoTitle))||[name,product&&!/abu dhabi|أبوظبي/i.test(name)?city:'',brand].filter(Boolean).join(' | ');
  const desc=clip(item?l(item.seoDescription)||l(item.summary)||l(item.excerpt)||l(item.details)||l(item.body)||[name,city,brand].join(' · '):
   ({about:l(c.pages.about?.story?.body),trips:l(h.experiences?.intro)||l(s.tagline),contact:l(h.contact?.intro)||pick('Contact Star Fish to arrange a boat trip in Abu Dhabi.','تواصل مع ستار فيش لتنظيم رحلتك البحرية في أبوظبي.'),terms:l(s.terms),privacy:l(s.privacy),blog:l(h.journal?.intro)||name})[kind]||l(s.seoDescription)||l(s.tagline)||l(h.hero?.text)||title);
  let image='';const pic=item?.image||item?.cover||h.hero?.image;
  if(pic&&origin)try{const url=new URL(pic,origin);if(/^https?:$/.test(url.protocol))image=url.href}catch{}
  return {valid,name,title,desc,path,lang,image,url:origin?origin+route(path,lang):'',origin,brand,type:product?'TouristTrip':post?'BlogPosting':kind?'WebPage':'WebSite',alt:l(item?.imageAlt)||name}
 }
 function tags(m,indexable=true){
  const {title,desc,url,type,name,image,brand,origin,path,lang}=m;
  if(!m.valid)return '';
  const pairs={'og:type':type==='BlogPosting'?'article':'website','og:locale':lang==='ar'?'ar_AE':'en_AE','og:title':title,'og:description':desc,'og:site_name':brand,'og:image':image,'og:image:alt':image?m.alt:'','og:url':url,'twitter:card':image?'summary_large_image':'summary','twitter:title':title,'twitter:description':desc,'twitter:image':image};
  const base=`<meta data-sfseo name="description" content="${esc(desc)}">`+Object.entries(pairs).filter(([,v])=>v).map(([k,v])=>`<meta data-sfseo ${k.startsWith('og:')?'property':'name'}="${k}" content="${esc(v)}">`).join('');
  if(!indexable||!url)return base;
  const links=`<link data-sfseo rel="canonical" href="${esc(url)}">`+['en','ar','x-default'].map(l=>`<link data-sfseo rel="alternate" hreflang="${l}" href="${esc(origin+route(path,l))}">`).join('');
  const json={'@context':'https://schema.org','@type':type,name,description:desc,url,...(image?{image}:{}),...(type==='TouristTrip'?{provider:{'@type':'Organization',name:brand,url:origin+'/'}}:{inLanguage:lang})};
  return base+links+'<script data-sfseo type="application/ld+json">'+JSON.stringify(json).replace(/</g,'\\u003c')+'<\/script>'
 }
 function render(c,path,lang,privatePage){
  if(!document.head)return;
  const prod=!!document.querySelector('meta[name=sf-public]'),m=meta(c,path,lang,prod?location.origin:'');
  for(const tag of document.head.querySelectorAll('[data-sfseo],meta[name=description],meta[property="og:type"]'))tag.remove();
  if(m.valid&&!privatePage){document.title=m.title;document.head.insertAdjacentHTML('beforeend',tags(m,prod))}
  else document.head.insertAdjacentHTML('beforeend','<meta data-sfseo name="description" content="">');
  if(privatePage||!m.valid)document.head.insertAdjacentHTML('beforeend','<meta data-sfseo name="robots" content="noindex,nofollow">')
 }
 function editor(card,x,lang,c){
  const root=card.querySelector('.field-group .fields'),title=root?.querySelector('[data-path$="|title"]');if(!title)return;
  const area=document.createElement('details');area.className='wide seo-preview';area.dataset.noTr='';root.append(area);
  const ar=lang==='ar',l=(a,b)=>ar?b:a;
  area.innerHTML=`<summary>${l('Search preview & SEO','معاينة البحث وتهيئة الصفحة')}</summary><div data-result></div>`+[['seoTitle',l('Search title','عنوان البحث'),100],['seoDescription',l('Search description','وصف البحث'),200],['imageAlt',l('Describe the cover photo','وصف صورة الغلاف'),160]].map(([k,label,n])=>`<label class="field"><span>${label}</span><textarea data-path="${esc(card.dataset.key+'|'+k)}" data-lang="${lang}" dir="auto" rows="2" maxlength="${n}">${esc(x[k]?.[lang])}</textarea></label>`).join('');
  function refresh(){
   const slug=x.slug||'new',m=meta({...c,collections:{experiences:[{...x,slug,published:true}]}},'/products/'+slug,lang,'');
   const checks=[];
   if(!x.title?.[lang]||x.title[lang]==='New product')checks.push(l('Add a trip name','أضف اسم الرحلة'));
   if(!x.summary?.[lang]&&!x.details?.[lang]&&!x.seoDescription?.[lang])checks.push(l('Write a specific description','أضف وصفًا خاصًا بالرحلة'));
   if(!x.imageAlt?.[lang])checks.push(l('Describe the cover photo','أضف وصفًا للصورة'));
   if(c.collections.experiences.some(o=>o.id!==x.id&&(o.slug===slug||((o.seoTitle?.[lang]||o.title?.[lang])&& (o.seoTitle?.[lang]||o.title?.[lang])===(x.seoTitle?.[lang]||x.title?.[lang])))))checks.push(l('Check duplicate title or URL','راجع تكرار العنوان أو الرابط'));
   if(m.title.length>65)checks.push(l('Consider shortening the title','يفضل اختصار العنوان'));
   area.querySelector('[data-result]').innerHTML=`<small dir="ltr">${esc(route(m.path,lang))}</small><b>${esc(m.title)}</b><p>${esc(m.desc)}</p><p class="seo-note">${esc(checks.join(' · '))}</p>`
  }
  card.addEventListener('input',()=>queueMicrotask(refresh));area.addEventListener('toggle',refresh);refresh()
 }
 return {pages,meta,tags,render,editor,esc,route}
})();

