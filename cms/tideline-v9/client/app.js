'use strict';
// The site normally lives at the root of its domain. A copy shown inside another page (the review copy) sets OC_BASE to its own address.
const BASE=(()=>{const b=String(window.OC_BASE||'');return /^\/[^\s?#"'<>\\]*$/.test(b)?b.replace(/\/$/,''):''})(),PATH=()=>{const p=location.pathname;return BASE&&p.startsWith(BASE)?(p.slice(BASE.length)||'/'):p};
// Original CMS starter website. Every section is drawn from the published content (/api/content)
// and the project model (/api/schema), so a new client only needs a new project.config.json.
(async()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const br=v=>esc(v).replace(/\n/g,'<br>');
const CFG=window.ORIGINAL_SITE||{},API=CFG.api||'';
const params=new URLSearchParams(location.search),preview=params.has('preview');
const UI={
 en:{reviews:'Reviews',noReviews:'No reviews yet. Be the first to share your experience.',writeReview:'Write a review',yourRating:'Your rating',yourName:'Your name',yourReview:'Your review (optional)',sendReview:'Send review',reviewThanks:'Thank you! Your review will appear after we check it.',reviewVerified:'Verified booking',reviewOf:(a,n)=>a+' out of 5 · '+n+(n===1?' review':' reviews'),chooseRating:'Please choose a rating.',reviewFrom:'Thanks for travelling with us! Tell others how it was.',star:n=>n+(n===1?' star':' stars'),from:'From',departure:'Departure time',chooseTime:'Please choose a departure time.',pickupLabel:'Hotel or pickup address',pickupHelp:'Optional. We pick you up from here.',pickupShort:'Pickup',coupon:'Coupon code',apply:'Apply',couponOk:(c,a)=>'Coupon '+c+' applied: −'+a,couponErr:{invalid:'This coupon code isn’t valid.',notYet:'This coupon isn’t active yet.',expired:'This coupon has expired.',minimum:a=>'This coupon needs an order of at least '+a+'.',usedUp:'This coupon has been used up.',notApply:'This coupon doesn’t apply to this order.'},discount:'Discount',cookies:'Cookie settings',inPlace:p=>'Book in '+p,overview:'Overview',highlights:'Highlights',itinerary:'Itinerary',included:'What’s included',excluded:'Not included',knowBefore:'Know before you go',bring:'What to bring',meeting:'Meeting point',openMap:'Open in Maps',cancellation:'Cancellation policy',languages:'Languages',duration:'Duration',groupSize:(a,b)=>a>1?a+'–'+b+' travellers':'Up to '+b+' travellers',travellers:'Travellers',ages:(a,b)=>'Age '+a+'–'+b,agesPlus:a=>'Age '+a+'+',free:'Free',travellersCheck:(a,b)=>a>1?'Please choose '+a+' to '+b+' travellers.':'Please choose up to '+b+' travellers.',payingTraveller:'Please add at least one paying traveller.',noDates:'No dates are open for online booking right now. Send us a request and we will find a day for you.',left:n=>n+' left',full:'Full',prevMonth:'Previous month',nextMonth:'Next month',pickDate:'Pick a date in the calendar',photoN:(i,n)=>'Photo '+i+' of '+n,viewLarger:'View larger',prevPhoto:'Previous photo',nextPhoto:'Next photo',close:'Close',dateFull:'That day is full. Please choose another date.',more:'Read more',back:'Back',all:'All',send:'Send message',sending:'Sending…',required:'Required',menu:'Menu',view:'View project',contact:'Contact',call:'Call',email:'Email',whatsapp:'WhatsApp',map:'Open map',privacy:'Privacy Policy',terms:'Terms and Conditions',rights:'All rights reserved.',powered:'Powered by',notFound:'This page could not be found.',home:'Back to home',choose:'Choose…',error:'Something went wrong. Please try again or contact us directly.',check:'Please check the highlighted fields.',down:'We’ll be right back.',downText:'The website could not load. Please refresh in a moment.',latest:'More from the blog',allPosts:'View all posts',blog:'Blog',minutes:'min read',addCart:'Add to cart',added:'Added to cart',buy:'Buy now',soldOut:'Sold out',cart:'Cart',emptyCart:'Your cart is empty.',total:'Total',checkout:'Checkout',continue:'Continue shopping',remove:'Remove',yourDetails:'Your details',name:'Full name',email:'Email',phone:'Phone (optional)',payWith:'Pay with',pay:'Pay',payNow:'Pay securely',redirecting:'Opening the secure payment page…',secure:'You will pay on the gateway’s secure page. We never see your card details.',noPay:'Online payment is not available right now. Please contact us to complete your order.',paid:'Payment received',paidText:'Thank you. A receipt is on its way to your email.',pending:'Confirming your payment…',pendingText:'This usually takes a few seconds. You can keep this page open.',slow:'We are still waiting for confirmation from the payment provider. If you were charged, we will confirm by email; you do not need to pay again.',failed:'The payment did not go through',failedText:'No money was taken. You can try again or choose another method.',tryAgain:'Try again',linkTitle:'Payment request',linkPaid:'This payment has already been made. Thank you.',linkVoid:'This payment link is no longer active.',order:'Your order',unknownPay:'We could not find this payment on this device. If you completed it, a confirmation will arrive by email.',bookNow:'Book now',bookPay:'Book now & pay',checkAvail:'Check availability',perPerson:'per guest',perBooking:'per booking',was:'Usual price',youSave:'You save',date:'Date',chooseDate:'Please choose a date',guests:'Guests',quantity:'Quantity',guestsN:n=>n+' guest'+(n===1?'':'s'),whatsappNo:'WhatsApp number',sameWa:'My WhatsApp is the same number',phoneReq:'Phone',emailOpt:'Email (optional)',message:'Message (optional)',sendRequest:'Send request',requestTitle:'Request to book',requestNote:'We’ll check availability and confirm with you. Nothing is charged now.',requestSent:'Request sent',requestText:c=>'Thank you. '+c+' has your request and will get back to you shortly.',sendWa:'Send it on WhatsApp too',fullyBooked:'Fully booked',payOn:g=>'You’ll pay on the secure '+g+' page. We never see your card details.',testNote:'Test mode: pay with a test card. No real money is taken.',chargeNote:(c,r,base)=>'Your card is charged in '+c+' (1 '+base+' = '+r+' '+c+').',chargeTotal:m=>'Total charged: '+m+'.',orderNo:'Order',confirmed:'Booking confirmed',invoice:'View your invoice',details:'Details',addedShort:'Added',restoring:'Restoring your cart…',dateGone:'An item’s date has passed and was removed from your cart.',pickNew:'Choose a new date'},
 ar:{reviews:'التقييمات',noReviews:'لا توجد تقييمات بعد. كن أول من يشارك تجربته.',writeReview:'اكتب تقييمك',yourRating:'تقييمك',yourName:'اسمك',yourReview:'رأيك (اختياري)',sendReview:'إرسال التقييم',reviewThanks:'شكرًا لك! سيظهر تقييمك بعد مراجعته.',reviewVerified:'حجز مؤكد',reviewOf:(a,n)=>a+' من 5 · '+n+' تقييم',chooseRating:'يرجى اختيار التقييم.',reviewFrom:'شكرًا لسفرك معنا! أخبر الآخرين عن تجربتك.',star:n=>n+' نجوم',from:'يبدأ من',departure:'موعد الانطلاق',chooseTime:'يرجى اختيار موعد الانطلاق.',pickupLabel:'الفندق أو عنوان الاستلام',pickupHelp:'اختياري. نستلمك من هنا.',pickupShort:'الاستلام',coupon:'كود الخصم',apply:'تطبيق',couponOk:(c,a)=>'تم تطبيق الكود '+c+': −'+a,couponErr:{invalid:'كود الخصم غير صحيح.',notYet:'هذا الكود لم يبدأ بعد.',expired:'انتهت صلاحية هذا الكود.',minimum:a=>'هذا الكود يحتاج طلبًا بقيمة '+a+' على الأقل.',usedUp:'تم استخدام هذا الكود بالكامل.',notApply:'هذا الكود لا ينطبق على هذا الطلب.'},discount:'الخصم',cookies:'إعدادات الكوكيز',inPlace:p=>'احجز في '+p,overview:'نظرة عامة',highlights:'أبرز ما في الرحلة',itinerary:'برنامج الرحلة',included:'يشمل',excluded:'لا يشمل',knowBefore:'معلومات قبل الرحلة',bring:'ماذا تحضر معك',meeting:'نقطة التجمع',openMap:'افتح الخريطة',cancellation:'سياسة الإلغاء',languages:'اللغات',duration:'المدة',groupSize:(a,b)=>a>1?'من '+a+' إلى '+b+' مسافرين':'حتى '+b+' مسافرين',travellers:'المسافرون',ages:(a,b)=>'العمر '+a+'–'+b,agesPlus:a=>'العمر '+a+'+',free:'مجانًا',travellersCheck:(a,b)=>a>1?'يرجى اختيار من '+a+' إلى '+b+' مسافرين.':'يرجى اختيار حتى '+b+' مسافرين.',payingTraveller:'يرجى إضافة مسافر واحد على الأقل بسعر.',noDates:'لا توجد تواريخ متاحة للحجز أونلاين الآن. أرسل لنا طلبًا وسنجد لك يومًا مناسبًا.',left:n=>'متبقي '+n,full:'مكتمل',prevMonth:'الشهر السابق',nextMonth:'الشهر التالي',pickDate:'اختر تاريخًا من التقويم',photoN:(i,n)=>'صورة '+i+' من '+n,viewLarger:'عرض أكبر',prevPhoto:'الصورة السابقة',nextPhoto:'الصورة التالية',close:'إغلاق',dateFull:'هذا اليوم مكتمل. يرجى اختيار تاريخ آخر.',more:'اقرأ المزيد',back:'رجوع',all:'الكل',send:'إرسال الرسالة',sending:'جارٍ الإرسال…',required:'مطلوب',menu:'القائمة',view:'عرض المشروع',contact:'تواصل',call:'اتصال',email:'البريد',whatsapp:'واتساب',map:'افتح الخريطة',privacy:'سياسة الخصوصية',terms:'الشروط والأحكام',rights:'جميع الحقوق محفوظة.',powered:'مدعوم من',notFound:'تعذر العثور على هذه الصفحة.',home:'العودة للرئيسية',choose:'اختر…',error:'حدث خطأ. حاول مرة أخرى أو تواصل معنا مباشرة.',check:'يرجى مراجعة الحقول المحددة.',down:'سنعود قريباً.',downText:'تعذر تحميل الموقع. يرجى التحديث بعد قليل.',latest:'المزيد من المدونة',allPosts:'كل المقالات',blog:'المدونة',minutes:'دقائق قراءة',addCart:'أضف إلى السلة',added:'تمت الإضافة إلى السلة',buy:'اشترِ الآن',soldOut:'نفدت الكمية',cart:'السلة',emptyCart:'سلتك فارغة.',total:'الإجمالي',checkout:'إتمام الشراء',continue:'متابعة التسوق',remove:'إزالة',yourDetails:'بياناتك',name:'الاسم بالكامل',email:'البريد الإلكتروني',phone:'الهاتف (اختياري)',payWith:'الدفع عبر',pay:'ادفع',payNow:'ادفع بأمان',redirecting:'جارٍ فتح صفحة الدفع الآمنة…',secure:'ستدفع في صفحة الدفع الآمنة لمزوّد الخدمة، ولا نطّلع على بيانات بطاقتك.',noPay:'الدفع الإلكتروني غير متاح حالياً. يرجى التواصل معنا لإتمام طلبك.',paid:'تم استلام الدفع',paidText:'شكراً لك. سيصلك الإيصال على بريدك الإلكتروني.',pending:'جارٍ تأكيد الدفع…',pendingText:'يستغرق ذلك عادةً بضع ثوانٍ. يمكنك إبقاء هذه الصفحة مفتوحة.',slow:'ما زلنا ننتظر التأكيد من مزوّد الدفع. إذا تم الخصم من حسابك فسنؤكد لك بالبريد، ولا داعي للدفع مرة أخرى.',failed:'لم تتم عملية الدفع',failedText:'لم يتم خصم أي مبلغ. يمكنك المحاولة مرة أخرى أو اختيار وسيلة أخرى.',tryAgain:'حاول مرة أخرى',linkTitle:'طلب دفع',linkPaid:'تم سداد هذا المبلغ بالفعل. شكراً لك.',linkVoid:'رابط الدفع هذا لم يعد فعّالاً.',order:'طلبك',unknownPay:'لم نجد هذه العملية على هذا الجهاز. إذا أتممت الدفع فسيصلك التأكيد بالبريد.',bookNow:'احجز الآن',bookPay:'احجز وادفع الآن',checkAvail:'تحقق من التوفر',perPerson:'للفرد',perBooking:'للحجز',was:'السعر المعتاد',youSave:'وفّرت',date:'التاريخ',chooseDate:'يرجى اختيار التاريخ',guests:'عدد الأفراد',quantity:'الكمية',guestsN:n=>n===1?'فرد واحد':n===2?'فردان':n+' '+(n<=10?'أفراد':'فرداً'),whatsappNo:'رقم واتساب',sameWa:'رقم واتساب هو نفس رقم الهاتف',phoneReq:'رقم الهاتف',emailOpt:'البريد الإلكتروني (اختياري)',message:'رسالة (اختياري)',sendRequest:'أرسل الطلب',requestTitle:'طلب حجز',requestNote:'سنتحقق من التوفر ونؤكد معك. لن يتم خصم أي مبلغ الآن.',requestSent:'تم إرسال الطلب',requestText:c=>'شكراً لك. وصل طلبك إلى '+c+' وسيتم التواصل معك قريباً.',sendWa:'أرسله على واتساب أيضاً',fullyBooked:'مكتمل الحجز',payOn:g=>'ستدفع في صفحة '+g+' الآمنة، ولا نطّلع على بيانات بطاقتك.',testNote:'وضع التجربة: ادفع ببطاقة تجريبية. لن يُخصم أي مبلغ حقيقي.',chargeNote:(c,r,base)=>'سيتم الخصم من بطاقتك بعملة '+c+' (1 '+base+' = '+r+' '+c+').',chargeTotal:m=>'إجمالي المبلغ المخصوم: '+m+'.',orderNo:'الطلب',confirmed:'تم تأكيد الحجز',invoice:'عرض الفاتورة',details:'التفاصيل',addedShort:'تمت الإضافة',restoring:'جارٍ استعادة سلتك…',dateGone:'انتهى موعد أحد العناصر فتمت إزالته من سلتك.',pickNew:'اختر موعداً جديداً'}};
let MODEL,C,lang,t,PAY=null;
const store={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let cart=store.get('cart',[]),cartId=store.get('cartId',null);const uuid=()=>crypto.randomUUID();if(!cartId){cartId=uuid();store.set('cartId',cartId)}

async function load(){
 MODEL=await fetch(API+'/api/schema').then(r=>{if(!r.ok)throw Error();return r.json()});
 const codes=MODEL.locales.map(l=>l.code);
 lang=params.get('lang')||(()=>{try{return localStorage.getItem('lang')}catch{return null}})()||(codes.includes(navigator.language.slice(0,2))?navigator.language.slice(0,2):codes[0]);
 if(!codes.includes(lang))lang=codes[0];
 if(document.querySelector('meta[name=sf-public]')?.content==='1'&&!params.has('lang'))lang='en';
 t=(k,...a)=>{const v=(UI[lang]||UI.en)[k]??UI.en[k];return typeof v==='function'?v(...a):v};
 if(MODEL.payments)PAY=await fetch(API+'/api/payments/options').then(r=>r.ok?r.json():null).catch(()=>null);
 if(preview){const r=await fetch('/api/admin/content',{cache:'no-store'});if(!r.ok)throw Error('preview');C=localize((await r.json()).content);$('#preview-bar').hidden=false}
 else{const r=await fetch(API+'/api/content?lang='+lang);if(!r.ok)throw Error();C=await r.json()}
 if(window.SFTripPools)await SFTripPools.load(C.collections.experiences,ml,esc);
}
// In preview the draft arrives with every language; keep the chosen one (falling back to the first).
function localize(doc){const codes=MODEL.locales.map(l=>l.code),def=codes[0];
 const isTr=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length&&Object.keys(v).every(k=>codes.includes(k));
 const walk=v=>Array.isArray(v)?v.map(walk):isTr(v)?(v[lang]||v[def]||''):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,walk(x)])):v;
 const out=walk(doc);for(const key of out.hidden||[]){const [p,s]=key.split('.');if(out.pages[p])delete out.pages[p][s]}
 out.lang=lang;out.dir=MODEL.locales.find(l=>l.code===lang)?.dir||'ltr';return out}

// Small, safe Markdown: text is escaped first, links are limited to web, mail, phone and in-page targets.
function md(src){const safeUrl=u=>/^(https?:|mailto:|tel:|#|\/)/i.test(u)?u:'#';
 const inline=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(_,a,u)=>{const url=safeUrl(u.replace(/&amp;/g,'&'));return `<a href="${esc(url)}"${/^https?:/i.test(url)?' target="_blank" rel="noopener"':''}>${a}</a>`});
 return String(src||'').split(/\n{2,}/).map(block=>{const lines=block.split('\n');
  if(lines.every(l=>/^\s*-\s+/.test(l)))return '<ul>'+lines.map(l=>'<li>'+inline(l.replace(/^\s*-\s+/,''))+'</li>').join('')+'</ul>';
  if(/^##\s+/.test(block))return '<h3>'+inline(lines[0].replace(/^##\s+/,''))+'</h3>'+(lines.length>1?'<p>'+lines.slice(1).map(inline).join('<br>')+'</p>':'');
  return '<p>'+lines.map(inline).join('<br>')+'</p>'}).join('')}

const coll=k=>C.collections[k]||[],modelColl=k=>MODEL.collections.find(c=>c.key===k);
const title=(k,item)=>item?.[modelColl(k)?.titleField]||'';
const img=(src,alt,cls='',eager)=>src?`<img class="${cls}" src="${esc(src)}" alt="${esc(alt||'')}" ${eager?'fetchpriority="high"':'loading="lazy"'} decoding="async">`:'';
const head=(s,center)=>`${s.eyebrow?`<p class="eyebrow">${esc(s.eyebrow)}</p>`:''}${s.title?`<h2>${esc(s.title)}</h2>`:''}${s.intro?`<p class="lead">${br(s.intro)}</p>`:''}`;
const link=(href,label,cls='btn')=>label?`<a class="${cls}" href="${esc(href||'#')}"${/^https?:/i.test(href||'')?' target="_blank" rel="noopener"':''}>${esc(label)}</a>`:'';
const fmtDate=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString(lang,{year:'numeric',month:'long',day:'numeric'})}catch{return d}};
const money=(major,cur=PAY?.currency||MODEL.payments?.currency)=>{try{return new Intl.NumberFormat(lang==='ar'?'ar-u-nu-latn':lang,{style:'currency',currency:cur,maximumFractionDigits:2}).format(major)}catch{return major+' '+cur}};
const minorToMajor=(m,c)=>m/10**({BHD:3,IQD:3,JOD:3,KWD:3,LYD:3,OMR:3,TND:3,JPY:0,KRW:0}[c]??2);
const items=s=>{let list=coll(s.source);if(s.source==='posts')list=list.filter(p=>p.published!==false).sort((a,b)=>String(b.date).localeCompare(String(a.date)));if(s.featuredOnly)list=list.filter(x=>x.featured);return s.limit?list.slice(0,s.limit):list};
const slugOf=(k,item)=>item[modelColl(k)?.slugField]||item.id;
// Real addresses (/tours/sunset-cruise) that search engines and link previews can read. A collection's "path" in the
// config names its folder; old #/ links are turned into these on arrival.
const pathOf=k=>modelColl(k)?.path||k,keyOf=seg=>(MODEL.collections.find(c=>(c.path||c.key)===seg)||{}).key||seg;
const itemHref=(k,x)=>'/'+pathOf(k)+'/'+encodeURIComponent(slugOf(k,x));
function go(path,replace){history[replace?'replaceState':'pushState'](null,'',BASE+path+(preview&&!path.includes('?')?'?preview=1':''));route()}

const R={
 hero:s=>`<section class="hero" id="${s._key}">${img(s.image,s.imageAlt,'hero-bg',true)}<div class="hero-shade"></div><div class="wrap hero-copy reveal">${s.eyebrow?`<p class="eyebrow light">${esc(s.eyebrow)}</p>`:''}<h1>${esc(s.title)}</h1>${s.text?`<p class="lead">${br(s.text)}</p>`:''}<div class="actions">${link(s.primaryLink,s.primaryLabel,'btn btn-accent')}${link(s.secondaryLink,s.secondaryLabel,'btn btn-ghost')}</div></div></section>`,
 'text-image':s=>`<section class="block" id="${s._key}"><div class="wrap split ${s.imageSide==='left'?'img-left':''} ${s.image?'':'no-img'}"><div class="reveal">${head(s)}<div class="prose">${md(s.body)}</div>${(s.highlights||[]).length?`<dl class="figures">${s.highlights.map(h=>`<div><dt>${esc(h.value)}</dt><dd>${esc(h.label)}</dd></div>`).join('')}</dl>`:''}</div>${s.image?`<figure class="split-img reveal">${img(s.image,s.imageAlt)}</figure>`:''}</div></section>`,
 cards:s=>{const list=items(s),c=sellColl(s.source),ref=modelColl(s.source)?.fields.find(f=>f.type==='reference'),groups=ref?[...new Set(list.map(x=>x[ref.key]).filter(g=>g&&coll(ref.collection).some(y=>y.id===g)))]:[];
  return `<section class="block tint" id="${s._key}"><div class="wrap"><div class="section-head${groups.length>1?' row':''} reveal"><div>${head(s)}</div>${groups.length>1?filterChips(ref,groups):''}</div><div class="cards${c?' shop':''}">${list.map((x,i)=>cardHtml(s.source,x,i,ref)).join('')}</div></div></section>`},
 gallery:s=>{const list=items(s),c=modelColl(s.source),ref=c?.fields.find(f=>f.type==='reference');const groups=ref?[...new Set(list.map(x=>x[ref.key]).filter(g=>g&&coll(ref.collection).some(y=>y.id===g)))]:[];
  return `<section class="block" id="${s._key}"><div class="wrap"><div class="section-head row reveal"><div>${head(s)}</div>${groups.length>1?filterChips(ref,groups):''}</div><div class="gallery">${list.map((x,i)=>`<a class="tile reveal" style="--d:${i%3}" href="${esc(itemHref(s.source,x))}" data-group="${esc(ref?x[ref.key]:'')}">${img(x.image,x.imageAlt||title(s.source,x))}<span class="tile-cap"><strong>${esc(title(s.source,x))}</strong><small>${esc([x.location,x.year].filter(Boolean).join(' · '))}</small></span></a>`).join('')}</div></div></section>`},
 steps:s=>`<section class="block dark" id="${s._key}"><div class="wrap"><div class="section-head reveal">${head(s)}</div><ol class="steps">${(s.steps||[]).map((x,i)=>`<li class="reveal" style="--d:${i}"><span class="step-n">${String(i+1).padStart(2,'0')}</span><h3>${esc(x.title)}</h3><p>${br(x.text)}</p></li>`).join('')}</ol></div></section>`,
 people:s=>`<section class="block" id="${s._key}"><div class="wrap"><div class="section-head reveal">${head(s)}</div><div class="people">${items(s).map((x,i)=>`<article class="person reveal" style="--d:${i}">${img(x.photo,x.name)}<h3>${esc(x.name)}</h3><p class="muted">${esc(x.role)}</p>${x.bio?`<p>${br(x.bio)}</p>`:''}${x.email?`<a href="mailto:${esc(x.email)}">${esc(x.email)}</a>`:''}</article>`).join('')}</div></div></section>`,
 posts:s=>{const all=coll(s.source).filter(p=>p.published!==false).length;return `<section class="block tint" id="${s._key}"><div class="wrap"><div class="section-head row reveal"><div>${head(s)}</div>${all>items(s).length||all>0?`<a class="btn btn-line" href="${esc('/'+pathOf('posts'))}">${t('allPosts')} →</a>`:''}</div><div class="posts">${items(s).map((x,i)=>postCard(x,i)).join('')}</div></div></section>`},
 faq:s=>`<section class="block" id="${s._key}"><div class="wrap narrow"><div class="section-head center reveal">${head(s)}</div><div class="faq">${items(s).map(x=>`<details class="reveal"><summary>${esc(x.question)}</summary><div class="prose">${md(x.answer)}</div></details>`).join('')}</div></div></section>`,
 cta:s=>`<section class="cta" id="${s._key}"><div class="wrap cta-inner reveal"><div><h2>${esc(s.title)}</h2>${s.text?`<p>${br(s.text)}</p>`:''}</div>${link(s.buttonLink,s.buttonLabel,'btn btn-accent')}</div></section>`,
 contact:s=>{const set=C.settings,form=MODEL.forms.find(f=>f.key===s.form),wa=String(set.whatsapp||'').replace(/\D/g,'');
  return `<section class="block" id="${s._key}"><div class="wrap contact"><div class="reveal">${head(s)}<ul class="contact-list">${set.phone?`<li><span>${t('call')}</span><a href="tel:${esc(set.phone.replace(/\s/g,''))}" dir="ltr">${esc(set.phone)}</a></li>`:''}${set.email?`<li><span>${t('email')}</span><a href="mailto:${esc(set.email)}">${esc(set.email)}</a></li>`:''}${wa?`<li><span>${t('whatsapp')}</span><a href="https://wa.me/${wa}" target="_blank" rel="noopener" dir="ltr">+${esc(wa)}</a></li>`:''}${set.address?`<li><span>${t('contact')}</span><address>${br(set.address)}</address></li>`:''}</ul>${s.showMap&&set.mapLink?link(set.mapLink,t('map'),'btn btn-line'):''}</div>${form?formHtml(form):''}</div></section>`}
};
// The blog is on when its section is shown on the home page (hiding the section turns the blog pages off too).
const blogSection=()=>{const p=MODEL.pages[0],page=C.pages[p.key]||{};const sec=p.sections.find(x=>x.type==='posts'&&page[x.key]);return sec?{...page[sec.key],_key:sec.key}:null};
function blogPage(){const sec=blogSection();if(!sec)return notFound();const list=coll(sec.source||'posts').filter(p=>p.published!==false).sort((a,b)=>String(b.date).localeCompare(String(a.date)));document.title=(sec.eyebrow||t('blog'))+' | '+C.settings.siteName;
 return `<section class="article"><div class="wrap"><div class="section-head">${head({...sec,eyebrow:sec.eyebrow||t('blog'),title:sec.title}).replace('<h2','<h1').replace('</h2>','</h1>')}</div><div class="posts">${list.map((x,i)=>postCard(x,i)).join('')}</div></div></section>`}
// One card for an item (tours, products, holidays…): photo, name, summary, price and how to book.
function cardHtml(source,x,i,ref){const c=sellColl(source),href=c&&modelColl(source).slugField?itemHref(source,x):'',alt=x.imageAlt||title(source,x);
 return `<article class="card reveal" style="--d:${i}"${ref?` data-group="${esc(x[ref.key]||'')}"`:''}>${href?`<a href="${esc(href)}" class="card-link" tabindex="-1" aria-hidden="true">${img(x.image,alt,'card-img')}</a>`:img(x.image,alt,'card-img')}${c&&offer(c,x).off?`<span class="ribbon">−${offer(c,x).off}%</span>`:''}<div class="card-body"><h3>${href?`<a href="${esc(href)}">${esc(title(source,x))}</a>`:esc(title(source,x))}</h3>${x.duration?`<p class="muted small">${esc(x.duration)}</p>`:''}${x.summary?`<p>${br(x.summary)}</p>`:''}${c?priceHtml(c,x):x.price&&typeof x.price!=='number'?`<p class="price">${esc(x.price)}</p>`:''}${c?`<div class="buy">${buyButtons(source,c,x,href)}</div>`:''}</div></article>`}
const filterChips=(ref,groups)=>`<div class="filters" role="group">${[['',t('all')],...groups.map(g=>[g,title(ref.collection,coll(ref.collection).find(x=>x.id===g))||g])].map(([v,l],i)=>`<button type="button" class="chip ${i?'':'on'}" data-filter="${esc(v)}" aria-pressed="${!i}">${esc(l)}</button>`).join('')}</div>`;
function postCard(x,i){return `<a class="post reveal" style="--d:${i}" href="${esc(itemHref('posts',x))}">${img(x.cover,'','post-img')}<div class="post-body"><time datetime="${esc(x.date)}">${esc(fmtDate(x.date))}</time><h3>${esc(x.title)}</h3>${x.excerpt?`<p>${esc(x.excerpt)}</p>`:''}<span class="more">${t('more')} →</span></div></a>`}
function generic(s){return `<section class="block" id="${s._key}"><div class="wrap"><div class="section-head reveal">${head(s)}</div>${s.body?`<div class="prose">${md(s.body)}</div>`:''}</div></section>`}

function formHtml(form){const f=x=>{const id='f-'+x.key,req=x.required?' required aria-required="true"':'',star=x.required?` <span class="req" aria-label="${t('required')}">*</span>`:'';
 if(x.type==='boolean')return `<label class="check"><input type="checkbox" name="${x.key}" id="${id}"${req}> <span>${esc(x.label)}${star}</span></label>`;
 if(x.type==='textarea')return `<label for="${id}"><span>${esc(x.label)}${star}</span><textarea id="${id}" name="${x.key}" rows="5"${x.max?` maxlength="${x.max}"`:''}${req}></textarea></label>`;
 if(x.type==='select'||x.type==='reference'){const opts=x.type==='select'?x.options:coll(x.collection).map(it=>({value:it.id,label:title(x.collection,it)}));return `<label for="${id}"><span>${esc(x.label)}${star}</span><select id="${id}" name="${x.key}"${req}><option value="">${t('choose')}</option>${opts.map(o=>`<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}</select></label>`}
 const type={email:'email',phone:'tel',url:'url',number:'number',date:'date'}[x.type]||'text',auto={name:'name',email:'email',phone:'tel'}[x.key]||'off';
 return `<label for="${id}"><span>${esc(x.label)}${star}</span><input id="${id}" type="${type}" name="${x.key}" autocomplete="${auto}"${x.max?` maxlength="${x.max}"`:''}${type==='tel'?' dir="ltr"':''}${req}></label>`};
 const half=x=>['text','email','phone','select','reference','number','date','url'].includes(x.type);
 return `<form data-clarity-mask="true" class="form reveal" data-form="${form.key}" novalidate><div class="form-grid">${form.fields.map(x=>`<div class="${half(x)?'':'full'}">${f(x)}</div>`).join('')}</div><input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">${CFG.turnstileSiteKey&&!form.payment?`<div class="cf-turnstile" data-sitekey="${esc(CFG.turnstileSiteKey)}"></div>`:''}${form.payment?`<div class="pay-box"><div class="pay-sum"><span>${esc(form.payment.label)}</span><strong data-pay-amount>—</strong></div>${providersPick()}</div>`:''}<button class="btn btn-accent" type="submit" ${form.payment&&!PAY?.providers?.length?'disabled':''}>${form.payment?t('payNow'):t('send')}</button><p class="form-status" role="status" aria-live="polite"></p></form>`}

function formAmount(form,el){const p=form.payment;if(!p)return null;let major=0;const val=k=>el.elements[k]?.value;
 if(p.amount==='fixed')major=p.value;else if(p.amount==='field')major=Number(val(p.field))||0;else{const ref=form.fields.find(f=>f.key===p.reference),item=coll(ref.collection).find(x=>x.id===val(p.reference));major=item?Number(item[p.priceField])||0:0}
 if(p.multiplyBy)major*=Math.max(1,Math.floor(Number(val(p.multiplyBy))||1));return major*p.deposit/100}
function updateFormAmounts(){$$('[data-form]').forEach(el=>{const form=MODEL.forms.find(f=>f.key===el.dataset.form);const out=el.querySelector('[data-pay-amount]');if(form?.payment&&out){const a=formAmount(form,el);out.textContent=a>0?money(a):'—'}})}
// ---- Selling: prices, discounts and how each item is booked ----
// Tracking (site/tracking.js): what an item looks like to Google, Meta, TikTok and Snapchat.
const track=(name,data)=>{try{window.ocTrack?.(name,data)}catch{}};
const trackItem=(col,item,price,qty=1)=>{const c=modelColl(col),ref=c?.fields.find(f=>f.type==='reference'),cat=ref&&coll(ref.collection).find(x=>x.id===item[ref.key]);return {id:col+'/'+item.id,name:title(col,item),category:cat?title(ref.collection,cat):c?.label||'',price,quantity:qty}};
const trackLines=lines=>lines.map(l=>{const item=l.item||coll(l.collection).find(x=>x.id===l.id);return item?trackItem(l.collection,item,l.price,l.per==='person'?l.qty:(l.guests&&l.tiers)?1:l.qty):{id:l.collection+'/'+l.id,name:l.name,price:l.price,quantity:l.qty}});
const sellColl=k=>{const c=modelColl(k);return c?.sell&&MODEL.payments?c:null};
const payOnline=()=>Boolean(PAY?.providers?.length);
function offer(c,item){const s=c.sell,price=Number(item[s.priceField])||0,market=s.marketPriceField?Number(item[s.marketPriceField])||0:0,off=price>0&&market>price?Math.round((1-price/market)*100):0;
 return {price,market:off?market:0,off,sold:Boolean(s.soldOutField&&item[s.soldOutField]),mode:(s.modeField&&item[s.modeField]==='inquiry')||!(price>0)?'inquiry':'online'}}
const perLabel=c=>c.sell.unit==='person'?t('perPerson'):c.sell.unit==='booking'?t('perBooking'):'';
function priceHtml(c,item,big){const o=offer(c,item);if(!(o.price>0))return '';const per=item.poolBasis==='item'?ml('Per private trip','للرحلة الخاصة'):perLabel(c),from=tiersOf(c,item).length?`<small class="per">${t('from')}</small> `:'';
 return `<p class="price${big?' big':''}">${o.market?`<s class="was"><span class="sr">${t('was')}: </span>${money(o.market)}</s> `:''}${from}<span class="now">${money(o.price)}</span>${per?` <small class="per">${per}</small>`:''}${o.off?` <span class="off">−${o.off}%</span>`:''}</p>`}
const needsChoice=c=>c.sell.date||c.sell.unit!=='item'||c.sell.guests;
function buyButtons(col,c,x,href){const o=offer(c,x);
 if(o.sold)return `<span class="sold">${c.sell.date?t('fullyBooked'):t('soldOut')}</span>`;
 if(o.mode==='inquiry')return href?`<a class="btn btn-small btn-line" href="${esc(href)}#book">${t('checkAvail')}</a>`:'';
 if(needsChoice(c))return href?`<a class="btn btn-small" href="${esc(href)}#book">${t('bookNow')}</a>`:'';
 return c.sell.cart?`<button type="button" class="btn btn-small" data-add-cart="${esc(col)}" data-id="${esc(x.id)}">${t('addCart')}</button>`:`<a class="btn btn-small" href="/checkout/${esc(col)}/${encodeURIComponent(x.id)}">${t('buy')}</a>`}
const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
const today=()=>new Date(Date.now()+14400000).toISOString().slice(0,10);
// ---- Trips: prices by traveller type, group size, the days a trip runs and places per day ----
// The server checks all of this again at checkout; this only shapes what the customer can pick.
const tiersOf=(c,item)=>{
 const o=window.SFTripPools?.choice?.(item?.id);
 if(o?.pricing==='person'&&o.bands?.length)return o.bands.map(b=>({id:b.id,label:ml(b.en,b.ar||b.en),ageMin:b.lo,ageMax:b.hi===120?0:b.hi,price:b.price}));
 return c.sell.unit==='person'&&c.sell.tiersField&&Array.isArray(item?.[c.sell.tiersField])?item[c.sell.tiersField].filter(x=>x&&x.id&&String(x.label||'').trim()&&Number(x.price)>=0):[]};
function groupOf(c,item){const s=c.sell;if(s.unit!=='person')return {min:s.minQuantity,max:s.maxQuantity};const n=k=>Number(item[k])||0;
 const hi=s.maxGuestsField&&n(s.maxGuestsField)>=1?Math.floor(n(s.maxGuestsField)):s.maxQuantity,lo=s.minGuestsField&&n(s.minGuestsField)>=1?Math.floor(n(s.minGuestsField)):s.minQuantity;
 return {min:Math.max(1,Math.min(lo,hi)),max:Math.max(1,hi)}}
const runsOn=(c,item,d)=>{const s=c.sell,days=s.weekdaysField?item[s.weekdaysField]:null;if(Array.isArray(days)&&!days.includes(new Date(d+'T00:00:00Z').getUTCDay()))return false;return !(s.closedField&&Array.isArray(item[s.closedField])&&item[s.closedField].some(x=>x?.date===d))};
const dayOk=(c,item,d)=>/^\d{4}-\d{2}-\d{2}$/.test(d||'')&&d>=addDays(today(),c.sell.minDays)&&d<=addDays(today(),c.sell.maxDays)&&runsOn(c,item,d);
const endOf=(c,item,time)=>{const e=String((item?.[c.sell.timesField]||[]).find(x=>String(x?.time||'').trim()===time)?.end||'').trim();return /^([01]\d|2[0-3]):[0-5]\d$/.test(e)&&e!==time?e:''};
const timesOf=(c,item)=>c.sell.timesField&&Array.isArray(item?.[c.sell.timesField])?[...new Set(item[c.sell.timesField].map(x=>String(x?.time||'').trim()).filter(x=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x)))].sort():[];
const pickupOf=(c,item)=>Boolean(c.sell.pickupField&&item?.[c.sell.pickupField]);
const seatsOf=(c,item)=>c.sell.seatsField?Math.max(0,Math.floor(Number(item[c.sell.seatsField])||0)):0;
const ageText=x=>{const a=Math.floor(Number(x.ageMin)||0),b=Math.floor(Number(x.ageMax)||0);return b?t('ages',a,b):a?t('agesPlus',a):''};
function tierSum(tiers,pick){let n=0,sum=0;for(const x of tiers){const k=Math.max(0,Math.floor(Number(pick?.[x.id])||0));n+=k;sum+=k*Number(x.price)}return {n,sum}}
const tiersLabel=(tiers,pick)=>tiers.filter(x=>Number(pick?.[x.id])>0).map(x=>pick[x.id]+' × '+x.label).join(', ');
const pickText=pick=>Object.entries(pick||{}).filter(([,n])=>n>0).map(([k,n])=>k+':'+n).join(',');
const readPick=str=>Object.fromEntries(String(str||'').split(',').map(x=>x.split(':')).filter(([k,n])=>/^[\w-]{1,60}$/.test(k||'')&&/^\d{1,3}$/.test(n||'')).map(([k,n])=>[k,Number(n)]));
// Places left per date, for items with a daily limit (fetched once per page view).
const avail={};
async function loadAvail(col,id){const k=col+'/'+id;if(avail[k])return avail[k];avail[k]={left:{}};
 try{const r=await fetch(API+'/api/availability/'+encodeURIComponent(col)+'/'+encodeURIComponent(id),{cache:'no-store'});if(r.ok)avail[k]=await r.json()}catch{}return avail[k]}
const leftOn=(col,id,d)=>{if(col==='experiences'&&window.SFTripPools?.full(id,d))return 0;const a=avail[col+'/'+id];if(!a||!a.left)return null;
 // A day with departures: full when every departure is full; otherwise the most places left on one departure.
 if(!d.includes(' ')&&a.times?.length){const v=a.times.map(t=>Object.hasOwn(a.left,d+' '+t)?a.left[d+' '+t]:null);return v.some(x=>x===null)?null:Math.max(...v)}
 return Object.hasOwn(a.left,d)?a.left[d]:null};
// Departure times for the chosen day (places left come from the server when the trip has a daily limit).
function drawTimes(form){const box=form.querySelector('[data-times]');if(!box)return;const [col,id]=(form.dataset.book||form.dataset.request).split('/'),c=sellColl(col),item=coll(col).find(x=>x.id===id),d=form.elements.date.value,cur=form.elements.time.value;
 if(!d){box.hidden=true;return}box.hidden=false;
 const opt=window.SFTripPools?.choice(id),times=opt?opt.slots.map(a=>a.start).sort():timesOf(c,item),list=box.querySelector('.time-chips');
 const open=times.filter(tm=>(!opt||SFTripPools.left(id,d,tm)>0)&&leftOn(col,id,d+' '+tm)!==0);if(!open.includes(cur))form.elements.time.value=open[0]||'';
 const current=form.elements.time.value;
 if(cur&&current&&cur!==current)box.dataset.moved=current;
 if(box.dataset.moved!==current)delete box.dataset.moved;
 list.classList.add('slots');
 const periods=[[0,12,'sun',ml('Morning','صباحاً')],[12,17,'day',ml('Afternoon','بعد الظهر')],[17,24,'moon',ml('Evening','مساءً')]];
 list.innerHTML=(box.dataset.moved?`<p role="status" class="sf-change">${ml('Your previous time is unavailable. Check the new time','الموعد السابق غير متاح. راجع الموعد الجديد')} · ${esc(current)}</p>`:'')+periods.map(([lo,hi,k,label])=>{
 const group=times.filter(x=>+x.slice(0,2)>=lo&&+x.slice(0,2)<hi);if(!group.length)return '';
 return `<div class="daypart"><span>${mark(k,18)} ${label}</span><div>${group.map(tm=>{
 const full=!open.includes(tm),end=opt?.slots.find(a=>a.start===tm)?.end||endOf(c,item,tm);
 return `<button type="button" class="time-chip${tm===current?' on':''}" data-time="${tm}" aria-pressed="${tm===current}" ${full?'disabled aria-label="'+esc(tm+' · '+t('full'))+'"':''} dir="ltr"><b>${tm}${end?' – '+esc(end):''}</b></button>`
 }).join('')}</div></div>`}).join('')
}

document.addEventListener('click',e=>{const b=e.target.closest('[data-time]');if(!b||b.disabled)return;const form=b.closest('form');form.elements.time.value=b.dataset.time;form.querySelector('[data-times]')?.classList.remove('invalid');const fs=form.querySelector('.form-status');if(fs?.textContent===t('chooseTime'))fs.textContent='';drawTimes(form);form.querySelector('.time-chip.on')?.focus({preventScroll:true});if(form.dataset.book)updateBook(form)});
// Calendar: only days the trip runs can be picked; full days are greyed out.
const monthOf=d=>d.slice(0,7),shiftMonth=(m,n)=>{const [y,mo]=m.split('-').map(Number),x=new Date(Date.UTC(y,mo-1+n,1));return x.toISOString().slice(0,7)};
function firstOpen(c,item){const s=c.sell;for(let i=s.minDays;i<=s.maxDays;i++){const d=addDays(today(),i);if(runsOn(c,item,d))return d}return null}
function calHtml(col,id){const c=sellColl(col),item=c&&coll(col).find(x=>x.id===id);if(!item)return '';const first=firstOpen(c,item);
 if(!first)return `<p class="cal-none">${t('noDates')}</p>`;
 return `<div class="cal" data-cal="${esc(col+'/'+id)}" data-month="${monthOf(first)}" role="group" aria-label="${esc(t('date'))}"></div><p class="cal-picked muted small" aria-live="polite">${t('pickDate')}</p>`}
function drawCal(el){const [col,id]=el.dataset.cal.split('/'),c=sellColl(col),item=c&&coll(col).find(x=>x.id===id);if(!item)return;
 const form=el.closest('form'),value=form?.elements.date?.value||'',month=el.dataset.month,min=addDays(today(),c.sell.minDays),max=addDays(today(),c.sell.maxDays),rtl=document.documentElement.dir==='rtl';
 const start=lang==='ar'?6:1,[y,mo]=month.split('-').map(Number),firstDow=new Date(Date.UTC(y,mo-1,1)).getUTCDay(),days=new Date(Date.UTC(y,mo,0)).getUTCDate(),pad=(firstDow-start+7)%7;
 const loc=lang==='ar'?'ar-EG-u-nu-latn':lang,names=[...Array(7)].map((_,i)=>new Date(Date.UTC(2024,0,7+(start+i)%7)).toLocaleDateString(loc,{weekday:'narrow',timeZone:'UTC'}));
 const title=new Date(Date.UTC(y,mo-1,15)).toLocaleDateString(loc,{month:'long',year:'numeric',timeZone:'UTC'});
 const cells=[...Array(pad)].map(()=>'<span class="cal-pad"></span>');
 for(let n=1;n<=days;n++){const d=month+'-'+String(n).padStart(2,'0'),left=leftOn(col,id,d),open=dayOk(c,item,d),full=open&&left===0,label=new Date(d+'T12:00:00Z').toLocaleDateString(loc,{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
  cells.push(`<button type="button" class="cal-day${d===value?' on':''}${full?' full':''}" data-day="${d}" ${open&&!full?'':'disabled'} aria-pressed="${d===value}" aria-label="${esc(label+(full?' · '+t('full'):left>0&&left<5&&open?' · '+ml('Limited availability','أماكن محدودة'):''))}">${n}${full?`<small>${t('full')}</small>`:''}</button>`)}
 el.innerHTML=`<div class="cal-head"><button type="button" class="cal-nav" data-cal-nav="-1" aria-label="${esc(t('prevMonth'))}" ${month<=monthOf(min)?'disabled':''}>${rtl?'›':'‹'}</button><strong>${esc(title)}</strong><button type="button" class="cal-nav" data-cal-nav="1" aria-label="${esc(t('nextMonth'))}" ${month>=monthOf(max)?'disabled':''}>${rtl?'‹':'›'}</button></div><div class="cal-grid">${names.map(x=>`<span class="cal-dow" aria-hidden="true">${esc(x)}</span>`).join('')}${cells.join('')}</div>`}
// Phones: the bottom bar hides while the booking box is on screen.
let barIo;function initBookBar(){barIo?.disconnect();const bar=$('[data-book-bar]'),box=$('#book');if(!bar||!box)return;barIo=new IntersectionObserver(es=>bar.classList.toggle('away',es[0].isIntersecting),{rootMargin:'0px 0px -20% 0px'});barIo.observe(box)}
document.addEventListener('click',e=>{if(!e.target.closest('[data-to-book]'))return;const box=$('#book');box?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});setTimeout(()=>box?.querySelector('.cal-day:not([disabled]),input,button')?.focus({preventScroll:true}),500)});
async function initCals(){for(const el of $$('[data-cal]')){const [col,id]=el.dataset.cal.split('/'),c=sellColl(col),item=c&&coll(col).find(x=>x.id===id);drawCal(el);if(item&&seatsOf(c,item)>0){await loadAvail(col,id);if(el.isConnected)drawCal(el)}}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cal-nav],[data-day]');if(!b||b.disabled)return;const el=b.closest('[data-cal]');if(!el)return;
 if(b.dataset.calNav){el.dataset.month=shiftMonth(el.dataset.month,Number(b.dataset.calNav));drawCal(el);el.querySelector('[data-cal-nav="'+b.dataset.calNav+'"]:not(:disabled)')?.focus();return}
 const form=el.closest('form');form.elements.date.value=b.dataset.day;form.elements.date.closest('.cal-field')?.classList.remove('invalid');drawCal(el);el.querySelector('.cal-day.on')?.focus();
 const p=form.querySelector('.cal-picked');if(p)p.textContent='✓ '+fmtDate(b.dataset.day);if(form.elements.time){const tm=form.elements.time.value,left=tm?leftOn(...el.dataset.cal.split('/'),b.dataset.day+' '+tm):null;if(left===0)form.elements.time.value=''}drawTimes(form);const picker=el.closest('dialog');if(picker){form.querySelector('[data-cal-open]').textContent=fmtDate(b.dataset.day);picker.close()}if(form.dataset.book){expandBooking(form);updateBook(form)}});
// Photo gallery on an item's page: the main photo plus the extra photos, with a larger view.
function photosOf(c,item){const name=item[c.titleField]||'',out=item.image?[{src:item.image,alt:item.imageAlt||name}]:[];const g=c.sell?.galleryField&&item[c.sell.galleryField];
 if(Array.isArray(g))g.forEach((x,i)=>{if(x?.image)out.push({src:x.image,alt:x.alt||name+' · '+(i+2)})});return out}
function galleryHtml(photos){if(!photos.length)return '';if(photos.length===1)return `<figure class="item-img">${img(photos[0].src,photos[0].alt,'',true)}</figure>`;
 return `<div class="photos" data-gallery='${esc(JSON.stringify(photos))}' data-at="0"><div class="g-main"><button type="button" class="g-open" data-g-open aria-label="${esc(t('viewLarger'))}">${img(photos[0].src,photos[0].alt,'',true)}</button><button type="button" class="g-nav prev" data-g="-1" aria-label="${esc(t('photoN',photos.length,photos.length))}">‹</button><button type="button" class="g-nav next" data-g="1" aria-label="${esc(t('photoN',2,photos.length))}">›</button><span class="g-count" aria-live="polite">1 / ${photos.length}</span></div><div class="g-thumbs">${photos.map((p,i)=>`<button type="button" class="g-thumb${i?'':' on'}" data-g-to="${i}" aria-label="${esc(t('photoN',i+1,photos.length))}" aria-pressed="${!i}">${img(p.src,'','')}</button>`).join('')}</div></div>`}
function showPhoto(g,i){const list=JSON.parse(g.dataset.gallery),n=list.length,at=(i%n+n)%n,p=list[at],im=g.querySelector('.g-main img');g.dataset.at=at;im.src=p.src;im.alt=p.alt;g.querySelector('.g-count').textContent=(at+1)+' / '+n;
 g.querySelector('.prev').setAttribute('aria-label',t('photoN',(at-1+n)%n+1,n));g.querySelector('.next').setAttribute('aria-label',t('photoN',(at+1)%n+1,n));
 g.querySelectorAll('.g-thumb').forEach((b,k)=>{b.classList.toggle('on',k===at);b.setAttribute('aria-pressed',String(k===at))});const box=$('#g-box');if(box?.open){const bi=box.querySelector('img');bi.src=p.src;bi.alt=p.alt;box.querySelector('.g-count').textContent=(at+1)+' / '+n}}
function openBox(g){let box=$('#g-box');if(!box){box=document.createElement('dialog');box.id='g-box';box.className='g-box';document.body.append(box)}
 box.innerHTML=`<img alt=""><button type="button" class="g-nav prev" data-gb="-1" aria-label="${esc(t('prevPhoto'))}">‹</button><button type="button" class="g-nav next" data-gb="1" aria-label="${esc(t('nextPhoto'))}">›</button><span class="g-count"></span><button type="button" class="g-close" data-gb-close aria-label="${esc(t('close'))}">×</button>`;
 box.gallery=g;box.showModal();showPhoto(g,Number(g.dataset.at))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-g],[data-g-to],[data-g-open],[data-gb],[data-gb-close]');if(!b){if(e.target.id==='g-box')e.target.close();return}
 if(b.dataset.gbClose!==undefined){$('#g-box').close();return}if(b.dataset.gb){const box=$('#g-box');showPhoto(box.gallery,Number(box.gallery.dataset.at)+Number(b.dataset.gb));return}
 const g=b.closest('[data-gallery]');if(!g)return;if(b.dataset.gOpen!==undefined){openBox(g);return}showPhoto(g,b.dataset.gTo!==undefined?Number(b.dataset.gTo):Number(g.dataset.at)+Number(b.dataset.g))});
document.addEventListener('keydown',e=>{const box=$('#g-box');if(!box?.open||!['ArrowLeft','ArrowRight'].includes(e.key))return;const rtl=document.documentElement.dir==='rtl';showPhoto(box.gallery,Number(box.gallery.dataset.at)+((e.key==='ArrowRight')!==rtl?1:-1))});
let touchX=null;document.addEventListener('touchstart',e=>{touchX=e.target.closest('.g-main,#g-box')?e.touches[0].clientX:null},{passive:true});
document.addEventListener('touchend',e=>{if(touchX===null)return;const dx=e.changedTouches[0].clientX-touchX;touchX=null;if(Math.abs(dx)<40)return;const box=$('#g-box'),g=box?.open?box.gallery:e.target.closest('[data-gallery]');if(!g)return;const rtl=document.documentElement.dir==='rtl';showPhoto(g,Number(g.dataset.at)+((dx<0)!==rtl?1:-1))});
// Trip details under the photos: highlights, itinerary, what's included, know before you go…
function tripHtml(item){const list=(k,cls)=>Array.isArray(item[k])?item[k].filter(x=>String(x.text||'').trim()):[];const sec=(title,body)=>body?`<details class="trip-sec" ${[t('highlights'),t('itinerary')].includes(title)?'open':''}><summary>${esc(title)} ${chevron}</summary>${body}</details>`:'';
 const hl=list('highlights'),inc=list('included'),exc=list('excluded'),kb=list('knowBefore'),br2=list('bring'),it=Array.isArray(item.itinerary)?item.itinerary.filter(x=>String(x.title||'').trim()):[];
 return sec(t('highlights'),hl.length?`<ul class="ticks">${hl.map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul>`:'')
  +sec(t('itinerary'),it.length?`<ol class="timeline">${it.map(x=>`<li>${x.time?`<span class="tl-time">${esc(x.time)}</span>`:''}<div><h3>${esc(x.title)}</h3>${x.text?`<p>${br(x.text)}</p>`:''}</div></li>`).join('')}</ol>`:'')
  +(inc.length||exc.length?`<section class="trip-sec incl">${inc.length?`<div><h2>${t('included')}</h2><ul class="ticks">${inc.map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul></div>`:''}${exc.length?`<div><h2>${t('excluded')}</h2><ul class="crosses">${exc.map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul></div>`:''}</section>`:'')
  +sec(t('knowBefore'),kb.length?`<ul class="notes">${kb.map(x=>`<li>${br(x.text)}</li>`).join('')}</ul>`:'')
  +sec(t('bring'),br2.length?`<ul class="pills">${br2.map(x=>`<li>${esc(x.text)}</li>`).join('')}</ul>`:'')
  +sec(t('meeting'),item.meetingPoint?`<p class="meet">${esc(item.meetingPoint)}</p>${item.mapLink&&/^https:\/\//i.test(item.mapLink)?link(item.mapLink,t('openMap'),'btn btn-line btn-small'):''}`:'')
  +sec(t('cancellation'),item.cancellation?`<p>${br(item.cancellation)}</p>`:'')}
function tierRows(tiers,grp,pick,hidePrice=false){return `<div class="tiers" role="group" aria-label="${esc(t('travellers'))}"><span class="tiers-title">${t('travellers')}</span>${tiers.map(x=>{const n=Math.max(0,Math.floor(Number(pick[x.id])||0));
 return `<div class="tier-row"><div class="tier-name"><strong>${esc(x.label)}</strong><small>${[ageText(x),hidePrice?"":Number(x.price)>0?money(Number(x.price)):t('free')].filter(Boolean).map(esc).join(' · ')}</small></div>${stepper('tier_'+x.id,n,x.id==='adult'?1:0,grp.max,x.label)}</div>`}).join('')}<p class="group-note muted small">${t('groupSize',grp.min,grp.max)}</p></div>`}
const startPick=(tiers,grp)=>{const first=tiers.find(x=>Number(x.price)>0)||tiers[0];return first?{[first.id]:Math.max(1,Math.min(grp.min,grp.max))}:{}};
const qtyLabel=c=>c.sell.unit==='person'?t('guests'):t('quantity');
const lineEnd=l=>{if(l.end||!l.time)return l.end||'';const c=sellColl(l.collection),it=c&&coll(l.collection).find(x=>x.id===(l.id||l.itemId));return c&&it?endOf(c,it,l.time):''};
const lineMeta=l=>[l.date?fmtDate(l.date)+(l.time?' · '+l.time+(lineEnd(l)?'–'+lineEnd(l):''):''):'',l.pickup?t('pickupShort')+': '+l.pickup:'',l.tiersText||(l.tiers&&Array.isArray(l.tiers)?l.tiers.map(x=>x.count+' × '+x.label).join(', '):'')||(l.per==='person'?t('guestsN',l.qty):l.guests?t('guestsN',l.guests):'')].filter(Boolean).join(' · ');
function stepper(name,value,min,max,label){return `<div class="stepper" role="group" aria-label="${esc(label)}"><button type="button" data-step="-1" aria-label="−" ${value<=min?'disabled':''}>−</button><input name="${name}" type="number" inputmode="numeric" value="${value}" min="${min}" max="${max}" aria-label="${esc(label)}"><button type="button" data-step="1" aria-label="+" ${value>=max?'disabled':''}>+</button></div>`}
// The booking box on an item's page: date, guests and total, then Book now (or a request form when the item is booked on request).
function bookBox(col,c,item){const o=offer(c,item),s=c.sell,prev=store.get('customer',{}),tiers=tiersOf(c,item),grp=groupOf(c,item),pick=startPick(tiers,grp);
 const dateField=s.date?`<div class="cal-field"><span class="cal-label">${t('date')} <span class="req">*</span></span><input type="hidden" name="date" value=""><button class="btn btn-line" type="button" data-cal-open>${ml('Select date','اختيار التاريخ')}</button><dialog class="marine-calendar"><button type="button" data-cal-close class="dialog-close" aria-label="${t('close')}">×</button><h3>${ml('Select your date','اختر التاريخ')}</h3>${calHtml(col,item.id)}</dialog></div>${timesOf(c,item).length?`<div class="times" data-times hidden><span class="cal-label">${t('departure')} <span class="req">*</span></span><input type="hidden" name="time" value=""><div class="time-chips" role="group" aria-label="${esc(t('departure'))}"></div></div>`:''}`:'';
 const pickupField=pickupOf(c,item)?`<label class="pickup"><span>${t('pickupLabel')}</span><input name="pickup" maxlength="160" autocomplete="off"><small class="muted">${t('pickupHelp')}</small></label>`:'';
 const qty=tiers.length?tierRows(tiers,grp,pick,!o.price):s.unit==='person'||s.maxQuantity>1?`<label class="stepper-label"><span>${qtyLabel(c)}</span>${stepper('qty',grp.min,grp.min,grp.max,qtyLabel(c))}</label>`:'';
 const guests=s.guests?`<label class="stepper-label"><span>${t('guests')}</span>${stepper('guests',2>s.maxGuests?1:2,1,s.maxGuests,t('guests'))}</label>`:'';
 if(o.sold)return `<aside class="order-box book-box" id="book">${priceHtml(c,item,true)}<p class="state">${s.date?t('fullyBooked'):t('soldOut')}</p></aside>`;
 const request=o.mode==='inquiry';
 const start=tiers.length?tierSum(tiers,pick).sum:o.price*grp.min;


 const date=dateField.split('<div class="times"')[0],times=dateField.slice(date.length);
 return `<aside class="reserve" id="book">
 <form data-clarity-mask="true" class="sail-form" data-inquiry="${request?1:''}" data-book="${esc(col+'/'+item.id)}" novalidate>
 <div class="sail-head"><button class="back-sail" type="button" data-overview>${mark('next',17)} ${ml('Trip details','تفاصيل الرحلة')}</button>${progressBar(1,request)}</div>
 <div class="sail-name"><span class="sf-label">${ml('Your day on the water','يومك على البحر')}</span><h1 tabindex="-1">${esc(title(col,item))}</h1></div>
 <div class="sail-layout">
 <div class="choose">
 <div class="sail-date"><div class="base-fare">${o.price?`<span>${ml('From','ابتداءً من')}</span><strong>${fare(o.price)}</strong><small>${item.poolBasis==='item'?ml('Per private trip','للرحلة الخاصة'):t('perPerson')}</small>`:`<strong>${ml('Price on request','السعر عند الطلب')}</strong>`}</div>
 <div class="early">${s.date?quickDays(c,item):''}</div>
 <div class="day-name">${mark('date',23)}<h2>${ml('Departure date','تاريخ الرحلة')}</h2></div>
 ${date.replace(ml('Select date','اختيار التاريخ'),mark('date',18)+ml('Choose a date','اختر التاريخ'))}
 </div>
 <div class="early-help" ${request?"hidden":""}>${askButton(item.id,ml('Ask about this trip','استفسر عن الرحلة'))}</div>
 <div class="sail-choices">
 ${window.SFTripPools?.markup(item.id)||''}
 ${times?`<section><div class="option-title"><h2>${ml('Departure time','وقت الانطلاق')}</h2><small>${ml('Abu Dhabi time','بتوقيت أبوظبي')}</small></div>${times}</section>`:''}
 <section><div class="option-title"><h2>${ml('Who’s coming?','من سيرافقك؟')}</h2><small>${t('groupSize',grp.min,grp.max)}</small></div>
 <p class="sf-wait">${mark('time',18)}${ml('No departures available. Try another date or option.','لا توجد مواعيد متاحة. جرّب تاريخًا أو خيارًا آخر.')}</p>
 <div class="book-opts" data-party>${qty}${guests}${pickupField}<button type="button" class="review-total"><span>${ml('Review total','مراجعة الإجمالي')}</span><strong data-inline-total></strong>${mark('next',16)}</button></div></section></div>
 </div>
 <div class="ticket">
 <div class="ticket-cover">${img(item.image,'')}<span>${mark('time',16)}${esc(item.duration)}</span></div>
 <div class="ticket-body"><h2>${ml('Trip summary','ملخص الرحلة')}</h2><div data-recap aria-live="polite"></div>
 <div class="fare-total"><span>${t('total')}</span><strong data-book-total>${fare(start)}</strong></div>
 <div class="sail-buttons">${!request&&s.cart?`<button class="btn" type="button" data-book-cart>${t('addCart')}</button>`:''}<button class="btn" type="submit">${request?ml('Request booking','طلب حجز'):t('bookNow')} ${mark('next',18)}</button></div>
 <p class="form-status" role="status"></p></div></div></div></form></aside>`}
function expandBooking(form,restore=false){
 const box=form.closest('#book'),grid=$('.marine-detail-grid');
 if(!box||!grid)return;
 if(!restore&&!box.classList.contains('expanded')){
  history.pushState({...history.state,booking:true},'',location.href)
 }
 if(form.elements.time&&!restore)form.elements.time.value='';
 grid.before(box);box.classList.add('expanded');box.closest('.marine-product').classList.add('choosing');
 drawTimes(form);
 if(!restore){scrollTo({top:0,behavior:'instant'});form.querySelector('h1').focus({preventScroll:true})}
}
function resumeTrip(){
 const f=$('form[data-book]');if(!f)return;
 const [col,id]=f.dataset.book.split('/'),c=sellColl(col),x=coll(col).find(item=>item.id===id);
 const v=history.state?.tripPick;
 if(!v||v.id!==id||!dayOk(c,x,v.date))return;
 const cal=f.querySelector('[data-cal]');if(!cal)return;
 f.elements.date.value=v.date;cal.dataset.month=monthOf(v.date);drawCal(cal);
 f.querySelector('[data-cal-open]').textContent=fmtDate(v.date);
 if(v.pool)window.SFTripPools?.restore(f,v.pool);
 if(f.elements.time&&timesOf(c,x).includes(v.time))f.elements.time.value=v.time;
 if(v.tiers)for(const tier of tiersOf(c,x))f.elements['tier_'+tier.id].value=v.tiers[tier.id]||0;
 for(const key of ['pickup','guests','qty'])if(f.elements[key]&&v[key]!=null)f.elements[key].value=v[key];
 expandBooking(f,true);updateBook(f)
}
function guestLines(tiers,pick){
 return tiers.filter(x=>pick[x.id]).map(x=>`<div class="sf-amount"><span>${pick[x.id]} × ${esc(x.label)} <small>${esc(ageText(x))}</small></span><b>${x.price?fare(pick[x.id]*x.price):t('free')}</b></div>`).join('')
}
function recap(form,v,c,item){
 const el=form.querySelector('[data-recap]');if(!el)return;
 const waiting=!!form.elements.time&&!v.time,edit=history.state?.editCart;
 form.querySelector('.sf-wait').hidden=!waiting;form.querySelector('[data-party]').hidden=waiting;
 const submit=form.querySelector('[type=submit]'),add=form.querySelector('[data-book-cart]');
 submit.disabled=waiting;
 if(add){add.hidden=!!edit;add.disabled=waiting}
 if(edit)submit.textContent=ml('Update cart','تحديث السلة');
 const noPrice=!offer(c,item).price;form.querySelector('.fare-total').hidden=waiting||noPrice;
 el.innerHTML=`<p>${mark('date',17)} ${v.date?esc(fmtDate(v.date)):''} ${v.time?`<bdi dir="ltr">· ${esc(v.time)}${endOf(c,item,v.time)?' – '+endOf(c,item,v.time):''}</bdi>`:''}</p>${waiting?`<div class="sf-amount"><span>${ml('From','ابتداءً من')}</span><b>${noPrice?ml('On request','عند الطلب'):fare(offer(c,item).price)}</b></div>`:v.tiers&&!noPrice?guestLines(v.tierList,v.tiers):esc(v.tiers?tiersLabel(v.tierList,v.tiers):t('guestsN',v.guests||v.qty))}`;
 if(noPrice)form.querySelector('.review-total span').textContent=ml('Review request','مراجعة الطلب');form.querySelector('[data-inline-total]').textContent=noPrice?'':fare(v.tiers?v.tierTotal:offer(c,item).price*v.qty);
 if(form.closest('.expanded'))history.replaceState({...history.state,tripPick:{id:item.id,date:v.date,time:v.time,tiers:v.tiers,guests:v.guests,qty:v.qty,pickup:v.pickup}},'',location.href);
 const status=form.querySelector('.form-status');if(status)status.textContent=''
}
let carryDetails;
function rememberBuyer(f){
 carryDetails=Object.fromEntries(['firstName','lastName','name','email','phone','sameWa','whatsapp','noFollowUp'].map(k=>[k,f.elements[k].type==='checkbox'?f.elements[k].checked:f.elements[k].value]));
 carryDetails.resumeId=cartIdentity(f);carryDetails.promoCode=f.dataset.coupon||'';
}
function restoreBuyer(){
 const f=$('#sf-buy');if(!f||!carryDetails)return;
 if(f.dataset.single){f.dataset.recoveryId=carryDetails.resumeId;store.set('lastDirect',{id:f.dataset.recoveryId,lines:f.dataset.lines})}
 for(const [key,v] of Object.entries(carryDetails)){
  const input=f.elements[key];if(!input)continue;
  if(input.type==='checkbox')input.checked=v;else input.value=v
 }
 if(carryDetails.promoCode&&$('#deal')){$('#deal').value=carryDetails.promoCode;applyDeal()}
 f.querySelector('.wa-field').hidden=f.elements.sameWa.checked;
 carryDetails=null;
 if(f.elements.phone.value||f.elements.email.value||f.elements.whatsapp.value)syncCheckout(f)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-quick],[data-overview],[data-modify],.review-total');if(!b)return;
 if(b.matches('.review-total')){b.closest('form').querySelector('.ticket').scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return}
 if(b.dataset.quick){
  const f=b.closest('form'),cal=f.querySelector('[data-cal]');
  cal.dataset.month=monthOf(b.dataset.quick);drawCal(cal);cal.querySelector('[data-day="'+b.dataset.quick+'"]')?.click();return
 }
 if(b.hasAttribute('data-overview')){
  const pick=history.state?.tripPick;history.replaceState({plan:pick?{id:pick.id,date:pick.date,guests:pick.guests||pick.qty}:null},'',location.href);route();return
 }
 const f=$('#sf-buy'),l=JSON.parse(f.dataset.lines)[Number(b.dataset.modify)];
 if(!l)return;
 const x=coll(l.collection).find(x=>x.id===l.id);if(!x)return;
 rememberBuyer(f);
 const href=itemHref(l.collection,x);
 history.pushState({tripPick:l,editCart:f.dataset.single?null:lineKey(l)},'',typeof offlineFixtures!=='undefined'?'#'+href:BASE+href);route()
});

function relatedTrips(items){
 const c=sellColl('experiences'),exclude=new Set([...items,...cart].map(x=>x.id)),ranks=new Map();
 for(const ref of items){
  const base=availableTrips().find(x=>x.id===ref.id);
  if(!base||base.relatedMode==='off')continue;
  for(const x of availableTrips()){
   if(exclude.has(x.id)||offer(c,x).sold)continue;
   const manual=base.relatedMode==='manual',pos=(base.relatedProducts||[]).indexOf(x.id);
   if(manual&&pos<0)continue;
   const score=manual?100-pos:10*(x.category===base.category)+3*(x.duration===base.duration)+1/(1+Math.abs(x.price-base.price)/100);
   ranks.set(x,Math.max(ranks.get(x)||0,score))
  }
 }
 const list=[...ranks].sort((a,b)=>b[1]-a[1]).slice(0,3);if(!list.length)return '';
 return `<section class="related"><span class="sf-label">${ml('More from Star Fish','المزيد من ستار فيش')}</span><h2>${ml('You may also like','رحلات قد تعجبك')}</h2><div>${list.map(([x])=>`<a data-related href="${esc(itemHref('experiences',x))}">${img(x.image,'')}<div><small>${mark('time',14)} ${esc(x.duration)}</small><strong>${esc(x.title)}</strong><span>${x.price?ml('From ','من ')+fare(x.price):ml('Price on request','السعر عند الطلب')}</span></div><i>${mark('next',16)}</i></a>`).join('')}</div></section>`
}
let addingTrip=false;
document.addEventListener('click',e=>{
 const f=$('#sf-buy');if(!f||f.dataset.finished)return;
 if(e.target.closest('[data-related]')&&!e.ctrlKey&&!e.metaKey){
  const lines=JSON.parse(f.dataset.lines);
  if(f.dataset.single){
   if(!cart.some(l=>lineKey(l)===lineKey(lines[0]))){cart.push(lines[0]);saveCart()}
   if(cart.length===1){cartId=cartIdentity(f);store.set('cartId',cartId)}
   else{const old=f.elements.noFollowUp.checked;f.elements.noFollowUp.checked=true;syncCheckout(f);f.elements.noFollowUp.checked=old}
   store.set('lastDirect',null);
  }
  rememberBuyer(f);carryDetails.resumeId=cartId;addingTrip=true;
 }
},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-drop]');if(!b)return;
 const f=$('#sf-buy'),idx=+b.dataset.drop,lines=JSON.parse(f.dataset.lines),line=lines[idx],d=document.createElement('dialog');
 d.className='drop-dialog';d.setAttribute('aria-labelledby','drop-title');
 d.innerHTML=`<h2 id="drop-title">${ml('Remove this trip?','حذف الرحلة من السلة؟')}</h2><p>${esc(JSON.parse(f.dataset.summary)[idx].name)} · ${esc(fmtDate(line.date))} <bdi>${esc(line.time||'')}</bdi></p><div><button type="button" autofocus>${ml('Keep trip','الاحتفاظ بالرحلة')}</button><button type="button" data-confirm>${ml('Remove','حذف')}</button></div>`;
 document.body.append(d);d.onclose=()=>d.remove();d.querySelector('button').onclick=()=>d.close();
 d.querySelector('[data-confirm]').onclick=async ev=>{
  ev.target.disabled=true;d.close();
  if(lines.length===1){
   const opt=f.elements.noFollowUp,old=opt.checked;opt.checked=true;
   if(!await syncCheckout(f)){opt.checked=old;return}
   carryDetails=null;addingTrip=false;
  }else rememberBuyer(f);
  if(f.dataset.single){store.set('lastDirect',null);const i=cart.findIndex(l=>lineKey(l)===lineKey(line)&&l.qty===line.qty);if(i>=0){cart.splice(i,1);saveCart()}}
  else{const i=cart.findIndex(l=>lineKey(l)===lineKey(line));if(i>=0)cart.splice(i,1);saveCart()}
  if(f.isConnected){go('/checkout',true);const fresh=$('#sf-buy');if(fresh&&lines.length>1)syncCheckout(fresh)}
 };d.showModal()
});


function tripReceipt(l,idx){
 const c=sellColl(l.collection),x=coll(l.collection).find(x=>x.id===l.id);if(!x)return '';
 return `<article class="sf-receipt"><header>${img(x.image,l.name)}<div><h3>${esc(l.name)}</h3><span>${esc(x.duration)} · ${esc(t('guestsN',l.guests||l.qty))}</span></div><button class="edit-line" type="button" data-modify="${idx}">${ml('Edit','تعديل')}</button><button type="button" class="drop" data-drop="${idx}" aria-label="${ml('Remove','حذف')} ${esc(l.name)}">${closeIcon}</button></header>
 <p>${mark('date',18)}${esc(lineMeta({...l,tiers:null,tiersText:'',per:'booking',guests:0}))}</p>
 ${l.pool?`<p>${esc(l.tiersText)}</p><small>${esc(l.tiers?tiersLabel(tiersOf(c,x),l.tiers):t('guestsN',l.guests))}</small>`:l.tiers?guestLines(tiersOf(c,x),l.tiers):''}
 <div class="sf-amount"><strong>${t('total')}</strong><strong>${fare(l.price*l.qty)}</strong></div></article>`
}
document.addEventListener('input',e=>{
 const f=e.target.closest('.pay-form');if(!f?.elements.firstName)return;
 f.elements.name.value=[f.elements.firstName.value.trim(),f.elements.lastName.value.trim()].join(' ').trim()
},true);

function itemPage(col,item){const c=sellColl(col),name=title(col,item);document.title=name+' | '+C.settings.siteName;{const p=offer(c,item).price;setTimeout(()=>track('view_item',{currency:PAY?.currency||MODEL.payments?.currency,value:p,items:[trackItem(col,item,p)]}),0)}const sec=MODEL.pages[0].sections.find(x=>C.pages[MODEL.pages[0].key][x.key]?.source===col);
 const grp=groupOf(c,item),facts=[[t('duration'),item.duration],[t('languages'),item.languages],c.sell.unit==='person'&&(c.sell.minGuestsField||c.sell.maxGuestsField)?[t('travellers'),t('groupSize',grp.min,grp.max)]:null].filter(x=>x&&x[1]);
 const location=coll('productCategories').find(x=>x.id===item.category)?.title||ml('Trip','رحلة');
 const photos=photosOf(c,item);
 return `<section class="article marine-product"><div class="wrap"><div class="product-top"><a class="back" href="/trips">← ${ml('All trips','كل الرحلات')}</a>${!offer(c,item).sold?progressBar(0,offer(c,item).mode==='inquiry'):''}</div><p class="eyebrow">${esc(location)} · ${ml('Abu Dhabi, UAE','أبوظبي، الإمارات')}</p><h1>${esc(name)}</h1><div class="voyage-facts">${facts.map(([k,v])=>`<span>${mark(k===t('duration')?'time':k===t('languages')?'globe':'group')}${esc(v)}</span>`).join('')}${photos.length?`<button data-photo-index="0">${mark('photo')} ${photos.length} ${ml('photos','صور')}</button>`:''}</div><div class="marine-mosaic" data-count="${photos.length}">${photos.map((p,i)=>`<button type="button" data-photo-index="${i}" aria-label="${esc(p.alt)}">${img(p.src,p.alt,'',i===0)}${i===0?`<span class="all-photos">${mark('photo',17)}${ml('All photos','كل الصور')} · ${photos.length}</span>`:''}</button>`).join('')}</div><div class="marine-detail-grid"><div class="trip-content"><p class="lead">${br(item.summary)}</p><div class="prose">${item.details?`<h2>${ml("Overview","عن الرحلة")}</h2>`:""}${md(item.details||'')}</div>${tripHtml(item)}</div><div class="book-slot">${bookBox(col,c,item)}</div></div>${relatedTrips([item])}</div></section>` }
// Reviews: approved reviews and the average; the form sends a review that waits for approval in the dashboard.
// A personal link from the after-trip email (#review=…) marks it as a verified booking and opens the form.
const starsHtml=(n,cls='stars')=>`<span class="${cls}" role="img" aria-label="${esc(t('star',Math.round(n)))}">${[1,2,3,4,5].map(i=>`<span class="${i<=Math.round(n)?'on':''}" aria-hidden="true">★</span>`).join('')}</span>`;
let reviewToken='';
async function initReviews(){const box=$('[data-reviews]');if(!box)return;const [col,id]=box.dataset.reviews.split('/');
 const m=location.hash.match(/^#review=([0-9a-f-]{36}\.[\w-]{32})$/);if(m){reviewToken=m[1];history.replaceState(null,'',location.pathname+location.search)}
 let data={count:0,average:0,reviews:[]};try{const r=await fetch(API+'/api/reviews/'+encodeURIComponent(col)+'/'+encodeURIComponent(id));if(r.ok)data=await r.json()}catch{}
 if(!box.isConnected)return;
 box.innerHTML=`<h2>${t('reviews')}</h2>${data.count?`<p class="review-sum">${starsHtml(data.average)} <strong>${esc(t('reviewOf',data.average,data.count))}</strong></p><ul class="review-list">${data.reviews.map(v=>`<li><div class="review-head">${starsHtml(v.rating)}<strong>${esc(v.name)}</strong>${v.verified?`<span class="badge-ok">✓ ${t('reviewVerified')}</span>`:''}<time datetime="${esc(v.date)}">${esc(v.date)}</time></div>${v.text?`<p>${esc(v.text)}</p>`:''}</li>`).join('')}</ul>`:`<p class="muted">${t('noReviews')}</p>`}
 <details class="review-write"${reviewToken?' open':''}><summary class="btn btn-ghost">${t('writeReview')}</summary>${reviewToken?`<p class="muted">${t('reviewFrom')}</p>`:''}
 <form data-clarity-mask="true" class="form review-form" novalidate><fieldset class="rate"><legend>${t('yourRating')}</legend>${[5,4,3,2,1].map(n=>`<input type="radio" name="rating" value="${n}" id="rate-${n}"><label for="rate-${n}" title="${esc(t('star',n))}"><span class="sr">${esc(t('star',n))}</span>★</label>`).join('')}</fieldset>
 <label>${t('yourName')}<input name="name" required minlength="2" maxlength="60" autocomplete="given-name"></label><label>${t('yourReview')}<textarea name="text" rows="4" maxlength="1000"></textarea></label>
 <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><p class="form-note" role="status"></p><button class="btn btn-accent">${t('sendReview')}</button></form></details>`;
 if(reviewToken)box.scrollIntoView({block:'start'});
 const f=box.querySelector('form');f.addEventListener('submit',async e=>{e.preventDefault();const note=f.querySelector('.form-note'),rating=Number(f.elements.rating.value)||0;
  if(!rating){note.textContent=t('chooseRating');return}if(!f.elements.name.checkValidity()){f.elements.name.reportValidity();return}
  const btn=f.querySelector('button');btn.disabled=true;note.textContent='';
  try{const r=await fetch(API+'/api/reviews',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({item:col+'/'+id,rating,name:f.elements.name.value,text:f.elements.text.value,website:f.elements.website.value,lang,token:reviewToken})}),j=await r.json().catch(()=>({}));
   if(r.ok){f.outerHTML=`<p class="review-done">${t('reviewThanks')}</p>`;reviewToken=''}else{note.textContent=j.error||t('error');btn.disabled=false}}catch{note.textContent=t('error');btn.disabled=false}})}
function readBook(form,c){const s=c.sell,date=form.elements.date?.value||'',time=form.elements.time?.value||'',pickup=(form.elements.pickup?.value||'').trim().slice(0,160),qty=Math.floor(Number(form.elements.qty?.value)||s.minQuantity),guests=Math.floor(Number(form.elements.guests?.value)||0);
 const [col,id]=(form.dataset.book||form.dataset.request).split('/'),item=coll(col).find(x=>x.id===id),tiers=item?tiersOf(c,item):[];
 if(tiers.length){const pick={};for(const x of tiers){const n=Math.max(0,Math.floor(Number(form.elements['tier_'+x.id]?.value)||0));if(n)pick[x.id]=n}const sum=tierSum(tiers,pick);return {date,time,pickup,qty:1,guests:sum.n,tiers:pick,tierTotal:sum.sum,tierList:tiers}}
 return {date,time,pickup,qty,guests}}
function updateBook(form){const [col,id]=(form.dataset.book||form.dataset.request).split('/');const c=sellColl(col),item=coll(col).find(x=>x.id===id);if(!c||!item)return;const o=offer(c,item),v=readBook(form,c);const tot=form.querySelector('[data-book-total]'),sv=form.querySelector('[data-book-save]');recap(form,v,c,item);const optionTotal=window.SFTripPools?.sync(form,id,v,v.tiers?v.tierTotal:o.price*v.qty,fare);
 if(v.tiers){if(tot)tot.textContent=fare(optionTotal??v.tierTotal);const max=groupOf(c,item).max;form.querySelectorAll('.tiers .stepper').forEach(st=>{const inp=st.querySelector('input');st.querySelector('[data-step="1"]').disabled=v.guests>=max||Number(inp.value)>=Number(inp.max);st.querySelector('[data-step="-1"]').disabled=Number(inp.value)<=Number(inp.min)});return}
 if(tot)tot.textContent=money(optionTotal??o.price*v.qty);if(sv)sv.textContent=t('youSave')+' '+money((o.market-o.price)*v.qty)}
// Cart: kept in this browser and mirrored to the server; prices are always recalculated by the server at checkout.
const lineKey=l=>[l.pool?.poolOption||'',l.pool?.poolUnits||'',JSON.stringify(l.pool?.poolAmounts||{}),l.collection,l.id,l.date||'',l.time||'',l.pickup||'',l.tiers?'':l.guests||'',l.tiers?pickText(l.tiers):''].join('|');
function cartLines(source=cart){return source.map(l=>{const c=sellColl(l.collection),item=c&&coll(l.collection).find(x=>x.id===l.id);if(!item)return null;const o=offer(c,item);if(o.sold||o.mode!=='online')return null;
 if(c.sell.date&&!dayOk(c,item,l.date))return null;
 const tiers=tiersOf(c,item),grp=groupOf(c,item),times=timesOf(c,item);if(times.length&&!times.includes(l.time))return null;const tp={...(l.time&&times.length?{time:l.time,...(endOf(c,item,l.time)?{end:endOf(c,item,l.time)}:{})}:{}),...(l.pickup&&pickupOf(c,item)?{pickup:String(l.pickup).slice(0,160)}:{})};
 if(l.pool&&window.sfProductDemo){
  if(tiers.length&&tiers.some(t=>t.id==='adult')&&!l.tiers?.adult)return null;
  const calc=SFTripPools.order(l);
  if(!calc||calc.guests<grp.min||calc.guests>grp.max||!(calc.price>0))return null;
  return {...l,...tp,qty:1,guests:calc.guests,item,name:title(l.collection,item),price:calc.price,market:0,image:item.image,min:1,max:1,per:'booking',tiersText:calc.description,fixed:true}
 }
 if(tiers.length){if(!l.tiers||typeof l.tiers!=='object')return null;const pick=Object.fromEntries(tiers.filter(x=>Number(l.tiers[x.id])>0).map(x=>[x.id,Math.floor(Number(l.tiers[x.id]))])),sum=tierSum(tiers,pick);
  if(sum.n<grp.min||sum.n>grp.max||!(sum.sum>0)||(tiers.some(t=>t.id==='adult')&&!pick.adult))return null;
  return {collection:l.collection,id:l.id,qty:1,...(l.date?{date:l.date}:{}),...tp,tiers:pick,item,name:title(l.collection,item),price:sum.sum,market:0,image:item.image,min:1,max:1,per:'booking',guests:sum.n,tiersText:tiersLabel(tiers,pick),fixed:true}}
 if(l.tiers)return null;
 return {...l,...tp,item,name:title(l.collection,item),price:o.price,market:o.market,image:item.image,min:grp.min,max:grp.max,per:c.sell.unit}}).filter(Boolean)}
function saveCart(){const before=cart.length;cart=cartLines().map(({collection,id,qty,date,time,pickup,guests,tiers,pool})=>({collection,id,qty,...(pool?{pool}:{}),...(date?{date}:{}),...(time?{time}:{}),...(pickup?{pickup}:{}),...(tiers?{tiers}:guests?{guests}:{})}));store.set('cart',cart);const n=cart.length,b=$('#cart-btn');
 if(b){b.hidden=!MODEL.payments||!MODEL.collections.some(c=>c.sell?.cart);b.querySelector('b').textContent=n;b.classList.toggle('has',n>0)}return before-cart.length}
function drawCart(){const lines=cartLines(),total=lines.reduce((a,l)=>a+l.price*l.qty,0);
 $('#cart-panel').innerHTML=`<div class="cart-head"><h2>${t('cart')}</h2><button type="button" class="x" data-cart-close aria-label="Close">×</button></div>${lines.length?`<ul class="cart-list">${lines.map(l=>`<li>${img(l.image,'','')}<div><strong>${esc(l.name)}</strong>${lineMeta(l)?`<small class="meta">${esc(lineMeta(l))}</small>`:''}<span>${money(l.price)}${l.per==='person'?' <small>'+t('perPerson')+'</small>':''}</span><div class="qty">${l.fixed?'':`<button type="button" data-qty="-1" data-key="${esc(lineKey(l))}" ${l.qty<=l.min?'disabled':''} aria-label="−">−</button><b>${l.qty}</b><button type="button" data-qty="1" data-key="${esc(lineKey(l))}" ${l.qty>=l.max?'disabled':''} aria-label="+">+</button>`}<button type="button" class="rm" data-qty="-999" data-key="${esc(lineKey(l))}">${t('remove')}</button></div></div></li>`).join('')}</ul><div class="cart-total"><span>${t('total')}</span><strong>${fare(total)}</strong></div><a class="btn btn-accent wide" href="/checkout" data-cart-close>${t('checkout')}</a>`:`<p class="muted">${t('emptyCart')}</p><button type="button" class="btn btn-line" data-cart-close>${t('continue')}</button>`}`}
function openCart(open){document.body.classList.toggle('cart-open',open);$('#cart-panel').setAttribute('aria-hidden',String(!open));$('#cart-panel').inert=!open;if(open){drawCart();$('#cart-panel .x')?.focus()}}
function summaryHtml(lines){const total=lines.reduce((a,l)=>a+l.price*l.qty,0),saved=lines.reduce((a,l)=>a+(l.market?(l.market-l.price)*l.qty:0),0);
 return `<ul class="sum-list">${lines.map(l=>`<li><span>${l.qty>1&&l.per!=='person'?l.qty+' × ':''}${esc(l.name)}${lineMeta(l)?`<small>${esc(lineMeta(l))}</small>`:''}</span><span>${fare(l.price*l.qty)}</span></li>`).join('')}</ul>${saved>0?`<p class="save-line">${t('youSave')} ${money(saved)}</p>`:''}<div class="cart-total"><span>${t('total')}</span><strong>${fare(total)}</strong></div>`}
// Contact details: name, phone, WhatsApp (usually the same number) and email.
function contactHtml(c={},{emailOptional=false,phoneOptional=false,split=false}={}){const same=!c.whatsapp||c.whatsapp===c.phone;const req=` <span class="req">*</span>`;
 return `<fieldset class="who"><legend>${t('yourDetails')}</legend>${split?`<div class="sf-names"><label>${ml('First name','الاسم الأول')} *<input name="firstName" autocomplete="given-name" required maxlength="60" value="${esc((c.name||'').split(' ')[0])}"></label><label>${ml('Last name','اسم العائلة')} *<input name="lastName" autocomplete="family-name" required maxlength="60" value="${esc((c.name||'').split(' ').slice(1).join(' '))}"></label><input type="hidden" name="name" value="${esc(c.name||'')}"></div>`:`<label><span>${t('name')}${req}</span><input name="name" autocomplete="name" required maxlength="120" value="${esc(c.name||'')}"></label>`}<label><span>${phoneOptional?t('phone'):t('phoneReq')+req}</span><input name="phone" type="tel" autocomplete="tel" dir="ltr" maxlength="40" ${phoneOptional?'':'required'} placeholder="+971 5x xxx xxxx" value="${esc(c.phone||'')}"></label><label class="check"><input type="checkbox" name="sameWa" ${same?'checked':''}> <span>${t('sameWa')}</span></label><label class="wa-field" ${same?'hidden':''}><span>${t('whatsappNo')}</span><input name="whatsapp" type="tel" dir="ltr" maxlength="40" value="${esc(same?'':c.whatsapp||'')}"></label><label><span>${emailOptional?t('emailOpt'):t('email')+req}</span><input name="email" type="email" autocomplete="email" ${emailOptional?'':'required'} maxlength="254" value="${esc(c.email||'')}"></label></fieldset>`}
function readContact(form,{emailOptional=false,phoneOptional=false}={}){const v=k=>form.elements[k]?.value.trim()||'';const c={name:v('name'),phone:v('phone'),email:v('email')};c.whatsapp=form.elements.sameWa?.checked?c.phone:v('whatsapp');
 const bad=[];if(!c.name)bad.push('name');if(!phoneOptional&&c.phone.replace(/\D/g,'').length<6||c.phone&&!/^[+\d\s().-]{6,40}$/.test(c.phone))bad.push('phone');if((!emailOptional||c.email)&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))bad.push('email');if(c.whatsapp&&c.whatsapp.replace(/\D/g,'').length<6)bad.push('whatsapp');return {c,bad}}
// The customer never chooses a gateway: the business's main gateway is used and the customer picks card, Apple Pay, wallet… on its secure page.
function providersPick(total){const list=PAY?.providers||[];if(!list.length)return `<p class="form-status err">${t('noPay')}</p>`;const g=list[0],ch=PAY.charge;
 return (PAY.testMode?`<p class="test-note" role="note">${t('testNote')}</p>`:'')+`<input type="hidden" name="provider" value="${esc(g.key)}"><p class="secure-note">🔒 ${t('payOn',g.label)}${g.methods?` <span class="methods">${esc(g.methods)}</span>`:''}</p>${ch?`<p class="charge-note" data-charge>${t('chargeNote',ch.currency,ch.rate,PAY.currency)}${total?' '+t('chargeTotal',money(total*ch.rate,ch.currency)):''}</p>`:''}`}
function checkoutPage(single){document.title=t('checkout')+' | '+C.settings.siteName;let lines=cartLines(),isSingle=false;
 if(single?.[0]==='selection'&&window.sfProductDemo){
   isSingle=true;lines=history.state?.selection?cartLines([history.state.selection]):[]
 }else if(single){const [col,id,date,qty,guests,time0,pick0]=single,dec=v=>{try{return decodeURIComponent(v||'')}catch{return ''}},time=time0&&time0!=='-'?time0:'',pickup=pick0&&pick0!=='-'?dec(pick0).slice(0,160):'',tp={...(time?{time}:{}),...(pickup?{pickup}:{})};const c=sellColl(col),item=c&&coll(col).find(x=>x.id===id);isSingle=true;lines=[];
  if(item&&(!c.sell.date||dayOk(c,item,date))&&(!timesOf(c,item).length||timesOf(c,item).includes(time))){const o=offer(c,item),q=Math.floor(Number(qty)||c.sell.minQuantity),tiers=tiersOf(c,item);
   if(tiers.length){if(o.mode==='online'&&!o.sold){const pick=readPick(guests),sum=tierSum(tiers,pick);if(sum.n>=groupOf(c,item).min&&sum.n<=groupOf(c,item).max&&sum.sum>0&&(!tiers.some(t=>t.id==='adult')||pick.adult))lines=[{collection:col,id,qty:1,...(date&&date!=='-'?{date}:{}),...tp,tiers:pick,name:title(col,item),price:sum.sum,market:0,per:'booking',guests:sum.n,tiersText:tiersLabel(tiers,pick)}]}}
   else if(o.mode==='online'&&!o.sold)lines=[{collection:col,id,qty:q,...(date&&date!=='-'?{date}:{}),...tp,...(Number(guests)>0?{guests:Number(guests)}:{}),name:title(col,item),price:o.price,market:o.market,per:c.sell.unit}]}}
 if(!lines.length)return `<section class="article"><div class="wrap narrow article-head"><h1>${t('checkout')}</h1><p class="lead">${t('emptyCart')}</p><a class="btn" href="/">${t('home')}</a></div></section>`;
 const booking=lines.some(l=>l.date||l.per!=='item'),total=lines.reduce((a,l)=>a+l.price*l.qty,0);setTimeout(()=>track('begin_checkout',{currency:PAY?.currency||MODEL.payments?.currency,value:total,items:trackLines(lines)}),0);
 return `<section class="article checkout-page"><div class="wrap"><div class="sail-head"><a href="/trips" class="back-sail">${mark('next',17)}${ml('All trips','كل الرحلات')}</a>${progressBar(2)}</div><h1>${t('checkout')}</h1><div class="checkout"><div><div class="sf-receipts">${lines.map(tripReceipt).join('')}</div><form data-clarity-mask="true" class="form pay-form" id="sf-buy" data-checkout="cart" data-summary="${esc(JSON.stringify(lines.map(l=>({name:l.name,per:l.per,unit:Math.round(l.price*100),guests:l.guests,tiersText:l.tiersText}))))}" data-total="${total}" data-single="${isSingle?1:''}" data-lines="${esc(JSON.stringify(lines.map(({collection,id,qty,date,time,pickup,guests,tiers,pool})=>({collection,id,qty,...(pool?{pool}:{}),date,...(time?{time}:{}),...(pickup?{pickup}:{}),...(tiers?{tiers}:{guests})}))))}" novalidate>${contactHtml(store.get('customer',{}),{split:true}).replace('</legend>',`</legend><p class="cart-help">${ml('We save your cart and contact details as you type so our team can help you resume this booking.','نحفظ سلتك وبيانات التواصل أثناء الكتابة لمساعدتك في استكمال هذا الحجز.')}</p>`)}<label class="check sf-opt"><input name="noFollowUp" type="checkbox">${ml('Don’t contact me about this cart','لا تتواصلوا معي بخصوص هذه السلة')}</label><p class="cart-sync" role="status"></p><input name="website" type="hidden"><label class="check sf-opt"><input name="agree" type="checkbox" required><span>${ml('I agree to the','أوافق على')} <a target="_blank" href="/terms">${t('terms')}</a> ${ml('and','و')} <a target="_blank" href="/privacy">${t('privacy')}</a>.</span></label></form></div><aside class="order-box"><h2>${t('order')}</h2><div class="check-lines">${orderTotals(lines)}</div><p class="sf-preview">${window.sfProductDemo?ml('Demo checkout · Seats are held for 10 minutes when you continue to payment. No charge.','دفع تجريبي · نحتفظ بالمقاعد لمدة ١٠ دقائق عند الانتقال للدفع. لا يتم خصم أي مبلغ.'):ml('Preview only. No payment will be taken and no trip will be reserved.','للمعاينة فقط. لن يتم تحصيل أي مبلغ أو تأكيد الحجز.')}</p><button form="sf-buy" class="btn wide" type="submit">${window.sfProductDemo?ml('Continue to test payment','متابعة للدفع التجريبي'):ml('Confirm details','تأكيد البيانات')}</button><p class="form-status" role="status"></p></aside></div>${relatedTrips(lines)}</div></section>`}
function orderTotals(lines){
 const subtotal=lines.reduce((n,l)=>n+Math.round(l.price*l.qty*100),0);
 return `<div class="promo"><label for="deal">${ml('Promo code','كود الخصم')}</label><div><input id="deal" dir="ltr" maxlength="40" autocomplete="off" placeholder="${ml('Enter code','أدخل الكود')}"><button type="button" data-promo>${ml('Apply','تطبيق')}</button></div><small role="status"></small></div><div class="charges" aria-live="polite">${charges(subtotal,0)}</div><div class="pay-logos"><span>${ml('Payment options','وسائل الدفع')}</span><b dir="ltr">VISA</b><b aria-label="Mastercard" title="Mastercard"><i></i><i></i></b></div>`
}
function charges(subtotal,off){
 const rate=Math.min(100,Math.max(0,Number(C.settings.checkoutTax)||0)),tax=Math.round((subtotal-off)*rate/100);
 const row=(label,x)=>`<div><span>${label}</span><bdi>${x<0?'− ':''}${money(Math.abs(x)/100)}</bdi></div>`;
 return row(ml('Subtotal','المجموع الفرعي'),subtotal)+row(ml('Discount','الخصم'),-off)+row(ml('Tax','الضريبة')+` (${rate}%)`,tax)+row(t('total'),subtotal-off+tax)
}
function applyDeal(){
 const f=$('#sf-buy'),box=$('.promo'),input=box.querySelector('input'),btn=box.querySelector('button'),status=box.querySelector('small');
 const total=Math.round(Number(f.dataset.total)*100),code=input.value.trim().toUpperCase(),todayUAE=today();
 let off=0;status.textContent='';
 if(f.dataset.coupon){input.value='';delete f.dataset.coupon}
 else{
  const promo=window.sfPromotion?.(code);
  const lines=JSON.parse(f.dataset.lines),amounts=JSON.parse(f.dataset.summary);
  if(code&&promo&&promo.active!==false&&(!promo.starts||promo.starts<=todayUAE)&&(!promo.ends||todayUAE<=promo.ends)&&total>=Math.round((promo.minimum||0)*100)){
   const eligible=lines.reduce((sum,l,i)=>sum+(!promo.tours?.length||promo.tours.includes(l.id)?amounts[i].unit*l.qty:0),0);
   off=Math.min(eligible,Math.max(0,Math.round(promo.discountType==='fixed'?promo.value*100:eligible*promo.value/100)))||0;
  }
  if(off){f.dataset.coupon=code;input.value=code;status.textContent=ml('Code applied','تم تطبيق الخصم')}
  else{status.textContent=ml('This code isn’t valid for this order.','هذا الكود غير صالح لهذا الطلب.');input.focus()}
 }
 input.readOnly=!!off;btn.textContent=off?ml('Remove','إزالة'):ml('Apply','تطبيق');box.classList.toggle('applied',!!off);$('.charges').innerHTML=charges(total,off)
}
document.addEventListener('click',e=>{if(e.target.closest('[data-promo]'))applyDeal()});
document.addEventListener('keydown',e=>{if(e.target.id==='deal'&&e.key==='Enter'){e.preventDefault();applyDeal()}});

let linkData=null, pendingCheckout,cartTimer;
function cartIdentity(form){
 if(!form.dataset.recoveryId){
  if(form.dataset.single==='1'){
   const last=store.get('lastDirect',null);
   form.dataset.recoveryId=last?.lines===form.dataset.lines?last.id:uuid();
   store.set('lastDirect',{lines:form.dataset.lines,id:form.dataset.recoveryId});
  }else form.dataset.recoveryId=cartId;
 }
 return form.dataset.recoveryId
}
async function syncCheckout(form,completed=false){
 clearTimeout(cartTimer);pendingCheckout=null;
 const v=new FormData(form),field=k=>String(v.get(k)||'').trim(),note=form.querySelector('.cart-sync'),id=cartIdentity(form);
 const phone=field('phone'),whatsapp=v.has('sameWa')?phone:field('whatsapp');
 const customer={name:field('name'),phone,whatsapp:sfPhone(whatsapp)?'+'+sfPhone(whatsapp):'',email:form.elements.email.validity.valid?field('email'):'',separate:!v.has('sameWa')};
 const discard=v.has('noFollowUp')||(!sfPhone(whatsapp)&&!customer.email&&!sfPhone(phone));
 const summary=JSON.parse(form.dataset.summary);
 const lines=JSON.parse(form.dataset.lines).map((l,i)=>({...l,...summary[i]}));
 const body={id,lang,lines,customer,version:Date.now(),discard,completed};
 try{
  const r=await fetch(API+'/api/carts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true});
  if(!r.ok)throw Error();
  if(note)note.textContent='';
  if(completed){if(form.dataset.single==='1')store.set('lastDirect',null);else{cart=[];saveCart();cartId=uuid();store.set('cartId',cartId)}}
  return true
 }catch{if(note)note.textContent=ml('Could not sync your cart. Please try again.','تعذّر حفظ السلة. حاول مرة أخرى.');return false}
}
window.sfFinishCart=form=>syncCheckout(form,true);
function queueCheckout(e){
 const form=e.target.closest('form[data-checkout="cart"]');if(!form||form.dataset.finished||!['name','firstName','lastName','phone','email','whatsapp','sameWa','noFollowUp'].includes(e.target.name))return;
 pendingCheckout=form;clearTimeout(cartTimer);cartTimer=setTimeout(()=>syncCheckout(form),380)
}
document.addEventListener('input',queueCheckout);
document.addEventListener('change',queueCheckout);
function flushCheckout(){if(pendingCheckout)syncCheckout(pendingCheckout)}
addEventListener('pagehide',flushCheckout);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushCheckout()});
async function restoreCart(id){
 const fail=()=>{$('#main').innerHTML=`<section class="article"><div class="wrap narrow article-head"><h1>${ml('Cart unavailable','السلة غير متاحة')}</h1><p>${ml('The link has expired or a selected trip is no longer available. Your current cart is unchanged.','انتهت صلاحية الرابط أو لم تعد الرحلة متاحة. سلتك الحالية لم تتغير.')}</p><a class="btn" href="/#experiences">${ml('Explore trips','استكشف الرحلات')}</a></div></section>`};
 try{
  let response;
  if(id.startsWith('s-')&&id.length<4000){
    const items=JSON.parse(atob(id.slice(2).replaceAll('-','+').replaceAll('_','/')));
    if(!Array.isArray(items)||!items.every(x=>typeof x.id==='string'&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<1000&&(!x.date||/^\d{4}-\d{2}-\d{2}$/.test(x.date))&&(!x.time||/^\d{2}:\d{2}$/.test(x.time))))throw Error();
    response=Response.json({lines:items.map(({id,qty,date,time,guests,tiers,pool})=>({collection:'experiences',id,qty,date,time,guests:Number(guests)||undefined,tiers,pool}))});id=uuid()
  }else response=await fetch(API+'/api/carts/'+encodeURIComponent(id));
  if(!response.ok)throw Error();
  const {lines}=await response.json();
  if(!Array.isArray(lines)||!lines.length)throw Error();
  const before=cart;cart=lines;
  try{if(cartLines().length!==lines.length)throw Error()}catch(err){cart=before;throw err}
  cartId=id;store.set('cartId',id);saveCart();go('/checkout',true)
 }catch{fail()}
}


async function payLinkPage(id,token){document.title=t('linkTitle')+' | '+C.settings.siteName;let d;try{const r=await fetch(API+'/api/pay/'+encodeURIComponent(id)+'?t='+encodeURIComponent(token));if(!r.ok)return notFound();d=await r.json()}catch{return notFound()}linkData={id,token};
 const done=['paid','refunded','review'].includes(d.status),gone=d.status==='void',amount=money(minorToMajor(d.amount,d.currency),d.currency);
 return `<section class="article"><div class="wrap checkout"><div><p class="eyebrow">${t('linkTitle')}</p><h1>${esc(d.title)}</h1>${d.description?`<div class="prose">${md(d.description)}</div>`:''}${done?`<p class="state ok">✓ ${t('linkPaid')}</p>`:gone?`<p class="state">${t('linkVoid')}</p>`:`<form data-clarity-mask="true" class="form pay-form" data-checkout="link" novalidate>${contactHtml(d.customer,{phoneOptional:true})}${providersPick()}<button class="btn btn-accent" type="submit" ${PAY?.providers?.length?'':'disabled'}>${t('pay')} ${amount}</button><p class="form-status" role="status" aria-live="polite"></p></form>`}</div><aside class="order-box"><h2>${t('total')}</h2><p class="big-amount">${amount}</p></aside></div></section>`}
let pollTimer;
function resultPage(id){document.title=t('pending')+' | '+C.settings.siteName;const token=store.get('pay:'+id,null);clearTimeout(pollTimer);
 if(!token)return `<section class="article"><div class="wrap narrow article-head result"><h1>${t('pending')}</h1><p class="lead">${t('unknownPay')}</p><a class="btn" href="/">${t('home')}</a></div></section>`;
 let tries=0;const poll=async()=>{tries++;let d;try{const r=await fetch(API+'/api/orders/'+encodeURIComponent(id)+'?t='+encodeURIComponent(token)+(tries===1||tries%4===0?'&check=1':''));if(r.ok)d=await r.json()}catch{}const el=$('#pay-result');if(!el)return;
  if(d?.status==='paid'||d?.status==='review'){if(d.kind==='cart'){cart=[];store.set('cart',[]);cartId=uuid();store.set('cartId',cartId);saveCart()}
   // A paid booking is reported once per order (the server reports it too; the shared order ID removes duplicates).
   const done=store.get('oc-purchases',[]);if(d.status==='paid'&&!done.includes(d.id)){store.set('oc-purchases',[...done.slice(-30),d.id]);track('purchase',{id:d.id,number:d.number,currency:d.currency,value:minorToMajor(d.amount,d.currency),items:d.lines.map(l=>({id:l.item||l.name,name:l.name,price:minorToMajor(l.unit,d.currency),quantity:l.qty}))})}const booking=d.lines.some(l=>l.date||l.per==='person'||l.guests);el.innerHTML=`<div class="tick" aria-hidden="true">✓</div><h1>${booking?t('confirmed'):t('paid')}</h1>${d.number?`<p class="muted">${t('orderNo')} <span dir="ltr">#${esc(d.number)}</span></p>`:''}<p class="lead">${esc(d.message||t('paidText'))}</p><ul class="sum-list">${d.lines.map(l=>`<li><span>${l.qty>1&&l.per!=='person'?l.qty+' × ':''}${esc(l.name)}${lineMeta(l)?`<small>${esc(lineMeta(l))}</small>`:''}</span><span>${money(minorToMajor(l.unit*l.qty,d.currency),d.currency)}</span></li>`).join('')}</ul><div class="cart-total"><span>${t('total')}</span><strong>${money(minorToMajor(d.amount,d.currency),d.currency)}</strong></div><div class="actions center">${d.invoice?`<a class="btn btn-accent" href="${esc(d.invoice)}" target="_blank" rel="noopener">${t('invoice')}</a>`:''}<a class="btn btn-line" href="/">${t('home')}</a></div>`;return}
  if(d&&['failed','cancelled','awaiting'].includes(d.status)){el.innerHTML=`<h1>${t('failed')}</h1><p class="lead">${t('failedText')}</p><a class="btn btn-accent" href="${d.kind==='cart'?'/checkout':'/'}">${t('tryAgain')}</a>`;return}
  if(tries>16){el.querySelector('.lead').textContent=t('slow');el.querySelector('.spinner')?.remove();return}
  pollTimer=setTimeout(poll,2500)};setTimeout(poll,300);
 return `<section class="article"><div class="wrap narrow article-head result" id="pay-result" aria-live="polite"><div class="spinner" aria-hidden="true"></div><h1>${t('pending')}</h1><p class="lead">${t('pendingText')}</p></div></section>`}
async function startCheckout(form,payload){const status=form.querySelector('.form-status'),btn=form.querySelector('[type=submit]'),label=btn.textContent;
 form.querySelectorAll('.invalid').forEach(x=>x.classList.remove('invalid'));
 const provider=form.querySelector('input[type=hidden][name=provider]')?.value;form.requestId??=crypto.randomUUID();
 btn.disabled=true;btn.textContent=t('redirecting');status.className='form-status';status.textContent='';
 try{const r=await fetch(API+'/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:form.requestId,provider,lang,...payload,...(window.ocTrackInfo?.()?{track:window.ocTrackInfo()}:{})})});const out=await r.json().catch(()=>({}));
  if(!r.ok){(out.fields||[]).forEach(k=>form.elements[k]?.closest('label')?.classList.add('invalid'));throw Error(out.fields?.length&&lang!=='en'?t('check'):out.error||t('error'))}
  if(out.token)store.set('pay:'+out.id,out.token);if(payload.link)store.set('pay:'+out.id,payload.link.token);location.href=out.url}
 catch(err){status.className='form-status err';status.textContent=err.message||t('error');btn.disabled=false;btn.textContent=label;form.requestId=null}}

function navLinks(){return [['/trips',ml('Trips','الرحلات')],['/about',ml('About us','من نحن')],['/contact',ml('Contact us','تواصل معنا')],...(C.pages.home.faq?[['/#faq',ml('FAQs','الأسئلة الشائعة')]]:[])]}
const icon=(d,size=24)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const pin='M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0';
const waGlyph=`<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><path d="M8.9 26.8 3 28.5l1.6-6A12.9 12.9 0 1 1 8.9 26.8Z" fill="none" stroke="white" stroke-width="2.4"/><path fill="white" d="M10 9c-.8.7-1.5 1.9-1.4 3.4.2 4.5 7.1 11.8 12.2 10.2 1.7-.5 2.5-1.9 2.4-3.5 0-.5-3.8-2.3-4.3-2-.5.2-1.6 2.1-2 1.9-2.1-.8-4.1-2.7-4.9-4.5-.2-.4 1.5-1.5 1.4-2.1L12 9.1c-.2-.5-1.5-.6-2-.1"/></svg>`;
const chevron=icon('M9 5l7 7-7 7',20),closeIcon=icon('M6 6l12 12M6 18L18 6');
const featureIcons=['M2 19Q9 13 22 19M2 22q3-2 6 0 3-2 6 0 3-2 7 0M11 16q3-5-1-10M10 6Q4 3 2 9q4-2 8-3Q7 1 4 3M10 6q6-7 10 1-5-2-10-1 6 1 6 6-3-4-6-6-4 2-4 6','M3 12l9-3 9 3-3 6-6-2-6 2-3-6M6 11V6h12v5M10 6V3h4v3M12 10v6M2 21q2-2 5 0 2 1 5-1 3 2 5 1 3-2 5 0','M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20v-1a6 5 0 0 1 6-5h2q2 0 3 1M14 18l2.5 2.5 5-6','M6 17l-3 4V7q0-4 4-4h10q4 0 4 4v7q0 3-4 3H6M8 10h.1M12 10h.1M16 10h.1'];
function footer(){
 const a=C.settings,wa=(a.whatsapp||'').replace(/\D/g,''),chat=wa?'https://wa.me/'+wa:'';
 const external=(url,text,cls='')=>/^https?:\/\//i.test(url)?`<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${text}</a>`:'';
 const social=(a.social||[]).map(x=>external(x.url,(x.network==='instagram'?icon('M7 3h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 7h.1',20):'')+esc(x.network),'network')).join('');
 const payment=(a.paymentMethods||'').split(/[,،]/).map(x=>x.trim()).filter(Boolean);
 const enquiry=`<button type="button" data-trip-enquiry>${ml('Trip enquiries','استفسارات الرحلات')}</button>`;
 return `<div class="wrap sf-columns">
 <div class="sf-brand"><a href="/"><img src="${esc(MODEL.brand.logoLight)}" alt="Star Fish Cruises"></a><p>${esc(a.tagline)}</p></div>
 <div><h3>${ml('Explore','استكشف')}</h3><nav><a href="/">${ml('Home','الرئيسية')}</a><a href="/#experiences">${ml('Plan your trip','خطط لرحلتك')}</a>${navLinks().map(([href,l])=>`<a href="${href}">${l}</a>`).join('')}${enquiry}</nav></div>
 <div><h3>${ml('Contact us','تواصل معنا')}</h3>
 ${a.email?`<small>${t('email')}</small><a href="mailto:${esc(a.email)}" dir="ltr">${esc(a.email)}</a>`:''}
 ${a.phone?`<small>${ml('Phone','الهاتف')}</small><a href="tel:${esc(a.phone.replace(/[^+0-9]/g,''))}" dir="ltr">${esc(a.phone)}</a>`:''}
 ${wa?`<small>${ml('WhatsApp','واتساب')}</small>${external(chat,'<span dir="ltr">'+esc(wa==='971504480980'?'+971 50 448 0980':'+'+wa)+' ↗</span>')}`:''}
 ${a.email?`<a class="sf-ext" href="mailto:${esc(a.email)}">${ml('Email the team','راسل الفريق')} <b>↗</b></a>`:''}</div>
 <div><h3>${ml('Location','الموقع')}</h3>${icon(pin,30)}<address>${br(a.address)}</address>${external(a.mapLink,ml('Get directions','الاتجاهات')+' <b>↗</b>','sf-ext')}</div>
 </div><div class="wrap sf-strip">${social?`<div><small>${ml('Available on','تابعنا على')}</small>${social}</div>`:''}</div>
 <div class="wrap sf-base">© ${new Date().getFullYear()} Star Fish Cruises ${esc(a.footerNote)} ${['privacy','terms'].filter(k=>a[k]).map(k=>`<a href="/${k}">${t(k)}</a>`).join('')}</div>
 ${wa?`<a class="sf-wa" href="${esc(chat)}" aria-label="${ml('Chat on WhatsApp','تحدث معنا عبر واتساب')}" target="_blank" rel="noopener noreferrer">${waGlyph}</a>`:''}`
}

const symbols={
 time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
 group:'M14 20v-1a6 5 0 0 0-12 0v1M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4a4 4 0 0 1 0 7.6M17 14c3 .5 5 2 5 6',
 date:'M4 5h16a1 1 0 0 1 1 1v14H3V6a1 1 0 0 1 1-1M3 10h18M8 3v4M16 3v4M7 14h2M13 14h2M7 17h2',
 next:'M5 12h14M12 5l7 7-7 7',out:'M5 19 19 5M6 5h13v13',check:'M4 12l5 5L20 6',
 sun:'M2 17h20M5 20h14M6 17a6 6 0 1 1 12 0M12 4v3M4 8l2 2M20 8l-2 2',
 day:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M5 19l1-1M19 5l-1 1M19 19l-1-1',
 moon:'M21 13a9 9 0 1 1-10-10 8 8 0 0 0 10 10Z',
 pin:'M20 10q0 4-8 12-8-8-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 photo:'M3 4h18v16H3zM3 17l5-5 3 3 4-5 6 7M10 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0',
 call:'M5 3h3l2 5-2 2q2 4 6 6l2-2 5 2v3q0 3-4 2Q5 18 3 7q-1-4 2-4Z',
 mail:'M3 5h18v14H3zM3 6l9 7 9-7',
 chat:'M3 21l1.5-5A9.5 9.5 0 1 1 8 20Z M8 7c-3 1 3 10 8 9l1-2-3-1-1 1-3-3 1-1-1-3Z',
 instagram:'M7 3h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 7h.1',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2a15 15 0 0 0 0 20 15 15 0 0 0 0-20'
};
const mark=(k,n=19)=>icon(symbols[k]||symbols.out,n);
const fare=n=>money(n).replace(/\.00(?=\D|$)/,'');
// Saved trip IDs stay on this device. Search criteria belong to the history entry.
const savedTrips=new Set([store.get('sf-shortlist',[])].flat().filter(x=>typeof x==='string'));
const heart=`<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 21 3.8 13C-2 6.5 6 0 12 6.6 18 0 26 6.5 20.2 13Z"/></svg>`;
function saveButton(x){
 return `<button type="button" class="sf-heart" data-heart="${esc(x.id)}" aria-pressed="${savedTrips.has(x.id)}" aria-label="${ml('Save trip','حفظ الرحلة')} · ${esc(x.title)}">${heart}</button>`
}
function syncSaved(){
 const n=availableTrips().filter(x=>savedTrips.has(x.id)).length,btn=$('#saved-trips');
 btn.innerHTML=heart+(n?' <b>'+n+'</b>':'');btn.setAttribute('aria-label',ml('Saved trips','الرحلات المحفوظة')+' ('+n+')');btn.title=ml('Saved trips','الرحلات المحفوظة');
 $$('[data-heart]').forEach(b=>b.setAttribute('aria-pressed',String(savedTrips.has(b.dataset.heart))))
}
function compareTrips(){
 let d=$('#saved-list');
 if(!d){d=document.createElement('dialog');d.id='saved-list';d.setAttribute('aria-labelledby','saved-title');document.body.append(d);d.addEventListener('click',e=>{if(e.target===d||e.target.closest('a,[data-close-saved]'))d.close()})}
 const trips=availableTrips().filter(x=>savedTrips.has(x.id)),c=sellColl('experiences');
 const tr=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
 d.innerHTML=`<div class="saved-content"><header><div><span class="sf-label">${ml('Your shortlist','قائمتك')}</span><h2 id="saved-title">${ml('Saved trips','الرحلات المحفوظة')} (${trips.length})</h2></div><button type="button" data-close-saved aria-label="${t('close')}">${closeIcon}</button></header>${trips.length?`<div class="saved-grid">${trips.map(x=>{
 const o=offer(c,x),g=groupOf(c,x),times=timesOf(c,x);
 return `<article><div>${img(x.image,'')}${saveButton(x)}</div><h3>${esc(x.title)}</h3><dl>${tr(ml('From','ابتداءً من'),o.price?fare(o.price):ml('On request','عند الطلب'))}${tr(t('duration'),esc(x.duration||'—'))}${tr(t('guests'),g.min+'–'+g.max)}${tr(t('departure'),times.length?'<bdi>'+times.map(esc).join(' · ')+'</bdi>':ml('By arrangement','بالاتفاق'))}</dl><a class="btn" data-tour="${esc(x.id)}" href="${esc(itemHref('experiences',x))}">${o.sold?t('soldOut'):ml('View trip','عرض الرحلة')} ${mark('next',16)}</a></article>`
 }).join('')}</div>`:`<p>${ml('Tap the heart on a trip to compare prices, departure times and group sizes here.','اضغط على القلب بجانب الرحلة لمقارنة الأسعار والمواعيد وعدد الضيوف هنا.')}</p><a href="/trips" class="btn">${ml('Browse trips','تصفح الرحلات')}</a>`}</div>`;
 if(!d.open)d.showModal();else d.querySelector('[data-close-saved]').focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 if(e.target.closest('#saved-trips')){compareTrips();return}
 const b=e.target.closest('[data-heart]');
 if(b){
 const id=b.dataset.heart;
 if(savedTrips.has(id))savedTrips.delete(id);else savedTrips.add(id);
 store.set('sf-shortlist',[...savedTrips]);syncSaved();
 if(b.closest('#saved-list'))compareTrips();
 if($('#filters')?.elements.saved.checked)filterTrips();return
 }
 const toggle=e.target.closest('[data-toggle-filters]');
 if(toggle){const f=$('#filters');f.classList.toggle('filter-open');toggle.setAttribute('aria-expanded',String(f.classList.contains('filter-open')))}
 if(e.target.closest('[data-show-matches]')){$('#filters').classList.remove('filter-open');$('[data-toggle-filters]').setAttribute('aria-expanded','false');$('.sf-trips-list').scrollIntoView({block:'start'})}
 if(e.target.closest('[data-clear-trips]'))$('#filters').reset();
 if(e.target.closest('[data-choose-plan]')){
 const f=$('.sail-form');if(!f)return;
 f.querySelector('[data-cal-open]').textContent=fmtDate(f.elements.date.value);expandBooking(f);updateBook(f)
 }
 if(e.target.closest('[data-book-jump]')){$('#book')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});$('#book [data-cal-open]')?.focus({preventScroll:true})}
});
function restoreFilterUI(){
 const f=$('#filters'),v=history.state?.tripFilters;
 if(!f||!v)return;
 for(const input of f.elements){
 if(!input.name)continue;
 if(input.type==='checkbox')input.checked=input.name==='category'?v.categories?.includes(input.value):!!v[input.name];
 else if(v[input.name]!=null)input.value=v[input.name]
 }
}
function setPlan(){
 const f=$('.sail-form'),p=history.state?.plan;
 if(!f||!p||history.state?.tripPick)return;
 const [col,id]=f.dataset.book.split('/'),c=sellColl(col),x=coll(col).find(y=>y.id===id);if(!x||p.id!==id)return;
 const range=groupOf(c,x),n=Number(p.guests),tiers=tiersOf(c,x);
 const field=tiers.length?f.elements['tier_'+(tiers.find(t=>t.id==='adult')||tiers[0]).id]:f.elements.qty;
 if(field&&Number.isInteger(n)&&n>=range.min&&n<=range.max){
 field.value=n;field.dispatchEvent(new Event('input',{bubbles:true}));
 if(n>1)tiers.length&&f.querySelector('[data-party]')?.insertAdjacentHTML('afterbegin',`<p class="plan-hint">${ml('Your search was for '+n+' guests. Adjust the age groups below.','بحثت عن رحلة لعدد '+n+' ضيوف. عدّل الفئات العمرية أدناه.')}</p>`)
 }
 if(!p.date||!dayOk(c,x,p.date))return;
 const cal=f.querySelector('[data-cal]');f.elements.date.value=p.date;cal.dataset.month=monthOf(p.date);drawCal(cal);
 f.querySelector('.early').innerHTML=`<p>${ml('Your selected date','التاريخ المختار')}</p><button type="button" data-choose-plan>${mark('date',17)} ${esc(fmtDate(p.date))} ${mark('next',17)}</button>`;
 f.querySelector('[data-cal-open]').textContent=ml('Change date','تغيير التاريخ')
}
function initDiscovery(){
 restoreFilterUI();syncSaved();setPlan();
 const f=$('.sail-form');if(!f)return;
 const id=f.dataset.book.split('/')[1],x=availableTrips().find(t=>t.id===id);
 if(x){
 $('.voyage-facts')?.insertAdjacentHTML('beforeend',saveButton(x));
 $('#book')?.insertAdjacentHTML('afterend',`<button type="button" class="book-jump" data-book-jump>${mark('date',18)} ${ml('Choose date','اختر التاريخ')} ${x.price?' · '+fare(x.price):''}</button>`);
 const jump=$('.book-jump');if(jump){
 const observer=new IntersectionObserver(entries=>{if(!jump.isConnected)return observer.disconnect();jump.classList.toggle('in-view',!entries[0].isIntersecting&&entries[0].boundingClientRect.top>0)});observer.observe($('#book'))
 }
 }
}


function tripCard(x){
 const c=sellColl('experiences'),o=offer(c,x),category=coll('productCategories').find(cat=>cat.id===x.category)?.title;
 const price=o.sold?t('soldOut'):o.price?`<small>${t('from')}</small> ${esc(fare(o.price))}${x.poolBasis?'<small> / '+(x.poolBasis==='item'?ml('private trip','رحلة خاصة'):ml('adult','بالغ'))+'</small>':''}`:ml('Enquire','استفسر');
 return `<div class="trip-tile">${saveButton(x)}<a class="sf-card voyage" data-tour="${esc(x.id)}" href="${esc(itemHref('experiences',x))}">
 ${img(x.image||'/assets/marine/hero.webp',x.imageAlt||x.title)}
 <span class="duration">${mark('time',16)} ${esc(x.duration||ml('By request','حسب الطلب'))}</span>
 <div class="voyage-copy"><span class="voyage-kicker">${esc(category||ml('Abu Dhabi','أبوظبي'))}${window.sfProductDemo?' · '+(o.mode==='online'?ml('Book online','حجز أونلاين'):ml('On request','حسب الطلب')):''}</span>
 <h3>${esc(x.title)}</h3><div class="voyage-desc"><div>${esc(x.summary)}</div></div>
 <div class="voyage-bottom"><strong>${price}</strong><i>${mark('out',21)}</i></div></div></a></div>`
}
function contactDeck(d){
 const a=C.settings,phone=(a.phone||'').replace(/[^\d+]/g,''),wa=sfPhone(a.whatsapp);
 const row=(id,name,text,href)=>`<a href="${esc(href)}" ${href.startsWith('https:')?'target="_blank" rel="noopener"':''}><i>${mark(id,21)}</i><span><small>${name}</small><strong dir="auto">${esc(text)}</strong></span>${mark('out',18)}</a>`;
 const social=(a.social||[]).filter(x=>/^https?:\/\//i.test(x.url)).map(x=>`<a target="_blank" rel="noopener" href="${esc(x.url)}">${mark(x.network==='instagram'?'instagram':'globe',18)}${esc(x.network)}</a>`).join('');
 return `<section id="contact" class="wrap reach"><div class="reach-lead"><span class="sf-label">${esc(d.eyebrow||ml('Star Fish Cruises','ستار فيش كروز'))}</span><h2>${esc(d.title)}</h2><p>${esc(d.intro)}</p>${askButton()}${social?`<nav><span>${ml('Follow us','تابعنا')}</span>${social}</nav>`:''}
 <svg class="currents" viewBox="0 0 550 180" fill="none" stroke="currentColor" aria-hidden="true">${Array.from({length:13},(_,i)=>`<path d="M0 ${125+i*6} Q170 ${40+i*8} 315 ${95+i*5} T570 ${-10+i*11}"/>`).join('')}</svg></div>
 <div class="reach-list">
 ${phone?row('call',ml('Call our team','اتصل بالفريق'),a.phone,'tel:'+phone):''}
 ${wa?row('chat',ml('WhatsApp','واتساب'),ml('Chat with us','ابدأ المحادثة'),'https://wa.me/'+wa):''}
 ${a.email?row('mail',t('email'),a.email,'mailto:'+a.email):''}
 ${a.mapLink&&/^https:\/\//i.test(a.mapLink)?row('pin',ml('Get directions','الاتجاهات'),String(a.address||'Abu Dhabi').replace(/\n/g,', '),a.mapLink):''}</div></section>`
}
function progressBar(step,request=false){
 return `<ol class="sail-progress" aria-label="${ml('Booking progress','خطوات الحجز')}">${[ml('Trip','الرحلة'),ml('Date & guests','التاريخ والضيوف'),request?ml('Request','الطلب'):t('checkout')].map((s,i)=>`<li ${step===i?'aria-current="step"':''} class="${step>i?'complete':''}"><b>${step>i?mark('check',15):i+1}</b>${s}</li>`).join('')}</ol>`
}
function quickDays(c,item){
 let options=[];
 for(let i=c.sell.minDays;i<=c.sell.maxDays&&options.length<3;i++){
  const d=addDays(today(),i);if(!dayOk(c,item,d)||leftOn(c.key,item.id,d)===0)continue;
  const dt=new Date(d+'T12:00:00Z'),part=k=>dt.toLocaleDateString(lang==='ar'?'ar-EG-u-nu-latn':'en-GB',{[k]:k==='day'?'numeric':'short',timeZone:'UTC'});
  options.push(`<button type="button" data-quick="${d}" aria-label="${esc(fmtDate(d))}"><span>${part('weekday')}</span><b>${part('day')} ${part('month')}</b></button>`)
 }
 return options.length?`<p>${ml('Upcoming dates','التواريخ القادمة')}</p><div class="quick-days">${options.join('')}</div>`:''
}
function timeCard(tm,c,item){
 const hour=Number(tm.slice(0,2)),isAM=hour<12,pm=hour>=17,end=endOf(c,item,tm);
 return `${mark(isAM?'sun':pm?'moon':'day',21)}<b>${tm}${end?'–'+end:''}</b><span dir="auto">${isAM?ml('Morning','صباحاً'):pm?ml('Evening','مساءً'):ml('Afternoon','بعد الظهر')}</span>`
}

function rowHtml(r,products,id){
 const slider=products.length>4&&(products.length<8||r.layout!=='grid');
 return `<section class="sf-section sf-row" id="${esc(id)}"><div class="wrap">
 <div class="sf-heading"><div>${heading(r)}</div>${slider?`<div class="sf-arrows"><button type="button" data-scroll="-1" aria-label="${ml('Previous trips','الرحلات السابقة')}" disabled>${chevron}</button><button type="button" data-scroll="1" aria-label="${ml('Next trips','الرحلات التالية')}">${chevron}</button></div>`:''}</div>
 <div class="sf-cards${slider?' slides':''}" ${slider?'tabindex="0"':''}>${products.map(tripCard).join('')}</div></div></section>`
}
function heading(d){return `${d.eyebrow?`<span class="sf-label">${esc(d.eyebrow)}</span>`:''}<h2>${esc(d.title)}</h2>${d.intro?`<p>${esc(d.intro)}</p>`:''}`}
function renderSections(sections,page){
 const rows=page.experiences?coll('recommendationRows').filter(r=>r.published!==false):[];
 let first=true;
 const output=sections.map(s=>{
  let html=s.key==='experiences'?'':marineSection(s,page[s.key]);
  if(s.key==='faq'&&page.experiences)html='<div id="guest-reviews"></div>'+html;
  if(s.key==='hero')html+='<div id="trip-results" hidden></div>';
  for(const r of rows){
   if((sections.some(x=>x.key===r.position)?r.position:'experiences')!==s.key)continue;
   const trips=sfRowProducts(r,availableTrips());
   if(!trips.length)continue;
   html+=rowHtml(r,trips,first?'experiences':'row-'+r.id);first=false
  }
  return html
 }).join('');
 return first?output.replace('id="trip-results" hidden></div>','id="trip-results" hidden></div><div id="experiences"></div>'):output
}
function syncArrows(track){
 const buttons=track.closest('.sf-row').querySelectorAll('[data-scroll]');
 if(!buttons.length)return;
 buttons[0].disabled=Math.abs(track.scrollLeft)<2;
 buttons[1].disabled=Math.abs(track.scrollLeft)+track.clientWidth>=track.scrollWidth-2;
}
document.addEventListener('scroll',e=>{if(e.target.matches?.('.sf-cards.slides'))syncArrows(e.target)},true);
addEventListener('resize',()=>$$('.sf-cards.slides').forEach(syncArrows));
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-scroll]');
 if(btn){
  const track=btn.closest('section').querySelector('.sf-cards'),step=track.children[1].getBoundingClientRect().left-track.children[0].getBoundingClientRect().left;
  if(!step)return;
  track.scrollBy({left:step*Number(btn.dataset.scroll)*Math.max(1,Math.round(track.clientWidth/Math.abs(step))),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 }
 if(e.target.closest('[data-reset-trips]')){
  $('[data-trip-search]').reset();$('#trip-results').hidden=true;$('#trip-results').innerHTML='';$$('.sf-row').forEach(x=>x.hidden=false);$('#experiences')?.scrollIntoView()
 }
});

function aboutPage(){
 const d=C.pages.about?.story||C.pages.home.intro||{},team=C.pages.about?.team,people=team?coll('team'):[];
 document.title=ml('About us','من نحن')+' | Star Fish Cruises';
 return `<article class="sf-about-page"><header>${img(d.image,d.title,'',true)}<div class="wrap">${heading(d)}</div></header>
 <div class="wrap"><section class="sf-narrative">${md(d.body||'')}</section>
 <div class="company-photos">${(d.photos||[]).filter(x=>x.image).map((x,i)=>`<button data-photo-index="${i}" aria-label="${ml('Company photo','صورة من رحلاتنا')} ${i+1}">${img(x.image,'Star Fish Cruises')}</button>`).join('')}</div>
 ${people.length?`<section class="sf-section">${heading(team)}<div class="sf-people">${people.map(v=>`<article>${img(v.photo,v.name)}<h3>${esc(v.name)}</h3><b>${esc(v.role)}</b><p>${esc(v.bio)}</p></article>`).join('')}</div></section>`:''}
 </div><div class="sf-plan"><div class="wrap"><h2>${ml('Plan your day at sea','خطط ليومك في البحر')}</h2><a class="btn" href="/trips">${ml('Explore trips','تصفّح الرحلات')}</a></div></div></article>`
}
const cDate=()=>sellColl('experiences').sell;
function tripsPage(){
 document.title=ml('Trips','الرحلات')+' | Star Fish Cruises';
 const categories=coll('productCategories'),max=Math.max(1,...availableTrips().map(x=>Number(x.price)||0));
 return `<section class="sf-trips sf-section"><div class="wrap"><span class="sf-label">${ml('Abu Dhabi','أبوظبي')}</span><h2>${ml('All trips','كل الرحلات')}</h2>
 <div class="sf-browser"><button type="button" aria-controls="filters" aria-expanded="false" data-toggle-filters>${icon('M4 8h4m4 0h8M4 16h9m4 0h3M8 6h4v4H8zM13 14h4v4h-4z',19)}${ml('Filter trips','تصفية الرحلات')} <span></span></button><form data-clarity-mask="true" id="filters"><div class="sf-filter-head"><strong>${ml('Filters','الفلاتر')}</strong><button type="reset">${ml('Clear all','مسح الكل')}</button></div>
 <input type="search" name="query" placeholder="${ml('Search trips','ابحث عن رحلة')}" aria-label="${ml('Search trips','ابحث عن رحلة')}">
 <fieldset><legend>${ml('Category','الفئة')}</legend>${categories.map(x=>`<label><input type="checkbox" name="category" value="${esc(x.id)}">${esc(x.title)}</label>`).join('')}</fieldset>
 <fieldset><legend>${ml('Starting price','السعر المبدئي')} · AED</legend><div class="sf-range"><input type="number" name="min" min="0" placeholder="${ml('Min','من')}" aria-label="Minimum price"><span>–</span><input type="number" min="0" name="max" placeholder="${max}" aria-label="Maximum price"></div><input name="range" aria-label="${ml('Maximum price','أقصى سعر')}" type="range" value="${max}" min="0" max="${max}"></fieldset>
 <fieldset><legend>${ml('Plan your trip','خطّط لرحلتك')}</legend><label class="sf-date">${t('date')}<input type="date" name="date" min="${addDays(today(),cDate().minDays)}" max="${addDays(today(),cDate().maxDays)}"></label><label>${t('guests')} <input type="number" name="guests" placeholder="—" min="1" max="99"></label></fieldset>
 <fieldset><label><input type="checkbox" name="instant">${ml('Online booking only','الحجز الإلكتروني فقط')}</label><label><input type="checkbox" name="saved">${ml('Saved trips only','المحفوظة فقط')}</label></fieldset><button type="button" data-show-matches></button>
 </form><div class="sf-trips-list"><div class="sf-filter-head"><strong role="status" id="count"></strong><select form="filters" name="sort" aria-label="${ml('Sort trips','ترتيب الرحلات')}"><option value="">${ml('Recommended','الترتيب المقترح')}</option><option value="asc">${ml('Price · low to high','السعر من الأقل')}</option><option value="desc">${ml('Price · high to low','السعر من الأعلى')}</option><option value="title">${ml('Name','الاسم')}</option></select></div><div class="sf-cards" id="results"></div></div></div></div></section>`
}
function filterTrips(){
 const f=$('#filters');if(!f)return;
 const data=new FormData(f),v=Object.fromEntries(data),cats=data.getAll('category'),c=sellColl('experiences');
 const values={...v,categories:cats};
 history.replaceState({...history.state,tripFilters:values},'',location.href);
 const num=cats.length+['query','min','max','instant','date','guests','saved'].filter(k=>!!v[k]).length;
 $('[data-toggle-filters] span').textContent=num?'('+num+')':'';
 let all=availableTrips().filter(x=>{
  const g=groupOf(c,x),q=(v.query||'').trim().toLowerCase();
  return (!v.saved||savedTrips.has(x.id))&&(!cats.length||cats.includes(x.category))&&(!q||(x.title+' '+x.summary).toLowerCase().includes(q))&&(!v.min||x.price>=+v.min)&&(!v.max||x.price<=+v.max)&&(!v.instant||(!x.soldOut&&offer(c,x).mode==='online'))&&(!v.date||(!x.soldOut&&dayOk(c,x,v.date)))&&(!v.guests||(+v.guests>=g.min&&+v.guests<=g.max))
 });
 if(v.sort)all.sort((a,b)=>v.sort==='title'?a.title.localeCompare(b.title,lang):(a.price-b.price)*(v.sort==='asc'?1:-1));
 $('#count').textContent=ml(all.length+' '+(all.length===1?'trip':'trips'),all.length+' رحلات');
 $('[data-show-matches]').textContent=ml('Show trips','عرض الرحلات')+' ('+all.length+')';
 $('#results').innerHTML=all.map(tripCard).join('')||`<div class="sf-empty">${ml('No trips match. Try another date or widen your price range.','لا توجد نتائج. جرّب تاريخاً آخر أو نطاق سعر أكبر.')} <button type="button" data-clear-trips>${ml('Clear filters','مسح الفلاتر')}</button></div>`
}
document.addEventListener('input',e=>{
 const a=e.target;if(a.form?.id!=='filters')return;
 if(a.name==='range')a.form.elements.max.value=a.value;
 if(a.name==='max')a.form.elements.range.value=a.value||a.form.elements.range.max;
 filterTrips()
});
document.addEventListener('reset',e=>{if(e.target.id==='filters')requestAnimationFrame(filterTrips)});
document.addEventListener('submit',e=>{if(e.target.id==='filters'){e.preventDefault();filterTrips()}});
document.addEventListener('click',e=>{
 const input=e.target.closest('label')?.querySelector('input[type=date]');
 if(input&&(!input.value||e.target!==input)){try{input.showPicker()}catch{input.focus()}}
});
function coast(d){
 const all=coll('projects').filter(x=>x.published!==false&&x.image),tiles=[];
 for(let i=0;i<5;i++){const x=all.find(x=>x.id===d['tile'+i]);if(x&&!tiles.includes(x))tiles.push(x)}
 for(const x of all)if(!tiles.includes(x))tiles.push(x);
 if(!tiles.length)return '';
 return `<section class="sf-section" id="projects"><div class="wrap"><div class="sf-heading"><div>${heading(d)}</div><button class="sf-gallery-open" data-photo-index="0">${icon('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',18)}${ml('Open gallery','عرض الصور')} · ${tiles.length}</button></div>
 <div class="sf-coast album n${Math.min(5,tiles.length)}">${tiles.map((x,i)=>`<button type="button" data-photo-index="${i}" ${i>=5?'hidden':''} data-movie="${esc(x.video||'')}" aria-label="${esc(x.title)}">${img(x.image,x.title)}${x.video?'<b class="movie-mark">▶ '+ml('Video','فيديو')+'</b>':''}<strong>${esc(x.title)}</strong><span>${icon('M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7',18)}</span></button>`).join('')}</div></div></section>`
}
function heroMedia(v,i){
 if(v.mediaType==='video'&&v.video){
  return `<video class="slide-photo" playsinline muted disablepictureinpicture disableremoteplayback preload="metadata" poster="${esc(v.image)}" src="${esc(v.video)}"></video>`
 }
 return img(v.image,v.imageAlt||v.title,'slide-photo',i===0)
}
// Sections in the order the client chose in the dashboard (the hero stays first).
const secs=p=>{const o=(C.order||{})[p.key]||[];return [...p.sections].sort((a,b)=>{const i=o.indexOf(a.key),j=o.indexOf(b.key);return (i<0?1e3+p.sections.indexOf(a):i)-(j<0?1e3+p.sections.indexOf(b):j)})};
function chrome(){const set=C.settings;document.documentElement.lang=lang;document.documentElement.dir=C.dir||'ltr';
 $('#menu').innerHTML=navLinks().map(([h,l])=>`<a href="${h}">${esc(l)}</a>`).join('');
 $('#langs').innerHTML=MODEL.locales.length>1?MODEL.locales.filter(l=>l.code!==lang).map(l=>`<button type="button" data-lang="${l.code}" lang="${l.code}">${esc(l.label)}</button>`).join(''):'';
 const contact=MODEL.pages[0].sections.find(s=>s.type==='contact'&&C.pages[MODEL.pages[0].key][s.key]);const cta=$('#top-cta');if(contact){cta.hidden=false;cta.href='/#'+contact.key;cta.textContent=C.pages[MODEL.pages[0].key][contact.key].navLabel||t('contact')}
 $$('.logo img').forEach(i=>i.alt=set.siteName);$('#top-cta').href='/trips';$('#top-cta').textContent=ml('Book now','احجز الآن');$('.logo-light').src=MODEL.brand.logo;$('.logo-dark').src=MODEL.brand.logo;
 saveCart();
 $('meta[name=description]').content=set.seoDescription||set.tagline||'';$('#foot').innerHTML=footer()}

// A section with nothing to show is left out (and so is its menu link), so the page never has empty blocks.
function hasContent(sec,d){if(!d)return false;switch(sec.type){case 'cards':case 'gallery':case 'people':case 'posts':case 'faq':return items(d).length>0;case 'steps':return (d.steps||[]).length>0;case 'text-image':return Boolean(d.title||d.body||d.intro);case 'cta':return Boolean(d.title);case 'form':return Boolean(MODEL.forms.find(f=>f.key===d.form));default:return true}}
// Layout rhythm: plain and tinted sections alternate whatever is shown or hidden; grids get a column count that suits the number of items.
function tidy(){let tinted=true;$$('#main > section').forEach(sec=>{if(sec.classList.contains('block')&&!sec.classList.contains('dark')){tinted=!tinted;sec.classList.toggle('tint',tinted)}else tinted=true});
 $$('.cards,.posts,.people').forEach(g=>{const n=g.children.length;g.dataset.cols=n<=4?n:n%3===0?3:n%4===0?4:3});
 $$('.gallery').forEach(g=>{const tiles=[...g.querySelectorAll('.tile')].filter(x=>!x.hidden);tiles.forEach(x=>x.classList.remove('big','wide2','wide3'));let cells=0;
  tiles.forEach((x,i)=>{if(i%6===0&&tiles.length-i>=3){x.classList.add('big');cells+=4}else cells+=1});const left=cells%3,last=tiles.at(-1);if(last&&!last.classList.contains('big')){if(left===1)last.classList.add('wide3');if(left===2)last.classList.add('wide2')}});
 $$('.figures').forEach(f=>f.style.setProperty('--n',f.children.length))}
function home(p=MODEL.pages[0]){const page=C.pages[p.key]||{};document.title=p===MODEL.pages[0]?[C.settings.siteName,C.settings.tagline].filter(Boolean).join(' | '):p.label+' | '+C.settings.siteName;
 return '<div class="marine-home">'+renderSections(secs(p).filter(s=>page[s.key]&&hasContent(s,page[s.key])),page)+'</div>'}
function detail(kind,slug){const list=coll(kind),item=list.find(x=>String(slugOf(kind,x))===slug);if(!item||(kind==='posts'&&item.published===false))return notFound();
 const c=modelColl(kind),name=title(kind,item);document.title=name+' | '+C.settings.siteName;
 if(kind==='posts'){if(!blogSection())return notFound();const others=list.filter(x=>x!==item&&x.published!==false).slice(0,3);return `<article class="article post">${item.cover?`<header class="post-hero">${img(item.cover,name,'post-hero-img',true)}<div class="post-hero-shade"></div><div class="wrap narrow post-hero-copy"><a class="back" href="${esc('/'+pathOf('posts'))}">← ${t('blog')}</a><time datetime="${esc(item.date)}">${esc(fmtDate(item.date))}</time><h1>${esc(name)}</h1>${item.excerpt?`<p class="lead">${esc(item.excerpt)}</p>`:''}</div></header>`:`<header class="article-head wrap narrow"><a class="back" href="${esc('/'+pathOf('posts'))}">← ${t('blog')}</a><time datetime="${esc(item.date)}">${esc(fmtDate(item.date))}</time><h1>${esc(name)}</h1>${item.excerpt?`<p class="lead">${esc(item.excerpt)}</p>`:''}</header>`}<div class="wrap narrow prose article-body">${md(item.body)}</div></article>${others.length?`<section class="block tint"><div class="wrap"><div class="section-head"><h2>${t('latest')}</h2></div><div class="posts">${others.map(postCard).join('')}</div></div></section>`:''}`}
 const ref=c.fields.find(f=>f.type==='reference'),refItem=ref&&coll(ref.collection).find(x=>x.id===item[ref.key]),imgKey=c.fields.find(f=>f.type==='image')?.key,altKey=c.fields.find(f=>/alt$/i.test(f.key))?.key,bodyKey=c.fields.find(f=>['richtext','textarea'].includes(f.type))?.key;
 const facts=[[c.fields.find(f=>f.key==='location')?.label,item.location],[c.fields.find(f=>f.key==='year')?.label,item.year],[ref?.label,refItem&&title(ref.collection,refItem)]].filter(x=>x[0]&&x[1]);
 const gallery=(c.fields.find(f=>f.type==='list'&&f.fields.some(x=>x.type==='image')));
 return `<article class="article"><header class="article-head wrap narrow"><a class="back" href="/#${MODEL.pages[0].sections.find(s=>C.pages[MODEL.pages[0].key][s.key]?.source===kind)?.key||''}">← ${t('back')}</a><h1>${esc(name)}</h1>${facts.length?`<dl class="facts">${facts.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`:''}</header>${imgKey&&item[imgKey]?`<figure class="wrap article-cover">${img(item[imgKey],altKey?item[altKey]:'','',true)}</figure>`:''}${bodyKey?`<div class="wrap narrow prose article-body">${md(item[bodyKey])}</div>`:''}${gallery&&(item[gallery.key]||[]).length?`<div class="wrap gallery">${item[gallery.key].map(g=>`<figure class="tile">${img(g[gallery.fields.find(x=>x.type==='image').key],g.alt||name)}</figure>`).join('')}</div>`:''}${linkedHtml(kind,item)}</article>`}
// On a destination's page: the tours and products linked to it (from their “Destinations” field).
function linkedHtml(kind,item){const parts=MODEL.collections.flatMap(c=>c.fields.filter(f=>f.type==='references'&&f.collection===kind).map(f=>({c,list:coll(c.key).filter(x=>Array.isArray(x[f.key])&&x[f.key].includes(item.id))}))).filter(p=>p.list.length);
 if(!parts.length)return '';
 const secTitle=k=>{const home=C.pages[MODEL.pages[0].key]||{};const sk=Object.keys(home).find(x=>home[x]?.source===k);return sk&&home[sk].title||modelColl(k).label};
 return `<section class="block tint linked-items"><div class="wrap"><p class="eyebrow">${esc(t('inPlace',title(kind,item)))}</p>${parts.map(({c,list})=>`<div class="section-head"><h2>${esc(secTitle(c.key))}</h2></div><div class="cards${sellColl(c.key)?' shop':''}">${list.map((x,i)=>cardHtml(c.key,x,i)).join('')}</div>`).join('')}</div></section>`}
function legal(key){const text=C.settings[key];if(!text)return notFound();document.title=t(key)+' | '+C.settings.siteName;return `<article class="article"><header class="article-head wrap narrow"><a class="back" href="/">← ${t('home')}</a><h1>${t(key)}</h1></header><div class="wrap narrow prose article-body">${md(text)}</div></article>`}
function notFound(){document.title=t('notFound');return `<section class="article"><div class="wrap narrow article-head"><h1>${t('notFound')}</h1><p><a class="btn" href="/">${t('home')}</a></p></div></section>`}

function route(){flushCheckout();
 // Old links (/#/tours/x, sent in emails or by payment gateways) become real addresses.
 // Payment links, payment results and saved carts stay after # (their tokens never reach servers, logs or other sites).
 if(location.hash.startsWith('#/')&&!/^#\/(pay|payment|cart)\//.test(location.hash)){const old=location.hash.slice(1),book=old.endsWith('#book');history.replaceState(null,'',BASE+old.replace(/#book$/,'')+location.search+(book?'#book':''))}
 const h0=PATH(),dec=v=>{try{return decodeURIComponent(v)}catch{return ''}},path=dec(PATH()).replace(/\/+$/,'')||'/';
 const h=path==='/'?dec(location.hash||''):'#'+path+(location.hash==='#book'?'#book':'');const wantBook=/#book$/.test(h);const m=h.replace(/#book$/,'').match(/^#\/([\w-]+)(?:\/(.+))?$/);if(m&&m[2])m[1]=keyOf(m[1]);let html,isHome=false;
 if(!h||h==='#/'||!m){html=home();isHome=true}
 else if(m[1]==='trips')html=tripsPage();else if(m[1]==='contact'){
  const title=ml('Contact us','تواصل معنا');document.title=title+' | Star Fish Cruises';
  html=`<article class="article sf-contact-page"><header class="wrap"><a href="/">${ml('Home','الرئيسية')}</a><h1>${title}</h1></header>${contactDeck(C.pages.home.contact||{title,intro:''})}</article>`
 }else if(m[1]==='about')html=aboutPage();else if(m[1]==='privacy'||m[1]==='terms')html=legal(m[1]);
 else if(m[1]==='blog'&&!m[2])html=blogPage();
 else if(m[1]==='checkout')html=checkoutPage(m[2]?m[2].split('/'):null);
 else if(m[1]==='cart'&&m[2]){html=`<section class="article"><div class="wrap narrow article-head"><div class="spinner"></div><p>${t('restoring')}</p></div></section>`;restoreCart(m[2])}
 else if(m[1]==='payment'&&m[2])html=resultPage(m[2]);
 else if(m[1]==='pay'&&m[2]){const [id,...tk]=m[2].split('/');html='<section class="article"><div class="wrap narrow article-head"><div class="spinner"></div></div></section>';payLinkPage(id,tk.join('/')).then(h=>{if(PATH()===h0){$('#main').innerHTML=h;bind()}})}
 else if(!m[2]&&MODEL.pages.slice(1).some(p=>p.key===m[1]))html=home(MODEL.pages.find(p=>p.key===m[1]));
 else if(m[2]&&C.collections[m[1]]&&sellColl(m[1])){const item=coll(m[1]).find(x=>String(slugOf(m[1],x))===m[2]);html=item?itemPage(m[1],item):notFound()}
 else if(m[2]&&C.collections[m[1]])html=detail(m[1],m[2]);
 else html=notFound();
 const main=$('#main');const wasHome=main.dataset.view==='home';main.dataset.view=isHome?'home':'page';document.body.classList.toggle('on-page',!isHome);
 if(!(isHome&&wasHome))main.innerHTML=html;
 const hiddenRoute=preview||['checkout','pay','payment','cart'].includes(m?.[1]);
 if(!hiddenRoute&&typeof offlineFixtures==='undefined'&&document.querySelector('meta[name=sf-public]')?.content==='1'){
  const address=new URL(location.href);
  if(lang==='ar')address.searchParams.set('lang','ar');else address.searchParams.delete('lang');
  if(address.href!==location.href)history.replaceState(history.state,'',address)
 }
 window.SFSearch?.render(C,path,lang,hiddenRoute);
 loadGuestReviews();startSlides();$$('.sf-cards.slides').forEach(syncArrows);bind();initDiscovery();filterTrips();updateFormAmounts();tidy();initCals();initBookBar();initReviews();resumeTrip();restoreBuyer();
 const cta=$('#top-cta');
 cta.href='/trips';cta.onclick=null;
 if($('#book form')){
  cta.href='#book';cta.onclick=e=>{e.preventDefault();$('#book')?.scrollIntoView({block:'start'});};
  cta.textContent=$('#book form')?.dataset.inquiry?ml('Request booking','طلب حجز'):t('bookNow')
 }else cta.textContent=t('bookNow');
 if($('#sf-buy'))addingTrip=false;else if(!addingTrip&&!$('.choosing'))carryDetails=null;
 track('page_view',{path:isHome?'/':path==='/'&&m?'/'+m[1]:path,title:document.title});window.ocCookieRefresh?.();
 if(isHome&&h&&!h.startsWith('#/')){const el=document.getElementById(h.slice(1));if(el)el.scrollIntoView()}else if(!isHome||!wasHome)scrollTo(0,0);
 if(!isHome)main.focus({preventScroll:true});
 if(wantBook&&!history.state?.tripPick)setTimeout(()=>$('#book')?.scrollIntoView({behavior:'smooth',block:'start'}),60)}

let io;function bind(){io?.disconnect();io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});$$('.reveal:not(.in)').forEach(el=>io.observe(el));
 if(CFG.turnstileSiteKey&&$('.cf-turnstile')&&!window.turnstile){const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js';s.async=true;document.head.append(s)}}

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.lang){lang=b.dataset.lang;try{localStorage.setItem('lang',lang)}catch{}const u=new URL(location.href);u.searchParams.delete('lang');params.delete('lang');if(preview||lang==='ar'||typeof offlineFixtures!=='undefined'){u.searchParams.set('lang',lang);params.set('lang',lang)}if($('#sf-buy'))rememberBuyer($('#sf-buy'));history.replaceState(history.state,'',u);start();return}
 if(b.dataset.filter!==undefined){const g=b.dataset.filter,sec=b.closest('section');sec.querySelectorAll('.chip').forEach(c=>{c.classList.toggle('on',c===b);c.setAttribute('aria-pressed',String(c===b))});sec.querySelectorAll('.tile,.card[data-group]').forEach(x=>x.hidden=!!g&&x.dataset.group!==g);tidy();return}
 if(b.id==='burger'){const open=document.body.classList.toggle('menu-open');b.setAttribute('aria-expanded',String(open))}});
document.addEventListener('click',e=>{if(e.target.closest('#menu a'))document.body.classList.remove('menu-open')});
document.addEventListener('submit',async e=>{const form=e.target.closest('[data-form]');if(!form)return;e.preventDefault();const status=form.querySelector('.form-status'),btn=form.querySelector('[type=submit]');
 form.querySelectorAll('.invalid').forEach(x=>x.classList.remove('invalid'));
 const def=MODEL.forms.find(f=>f.key===form.dataset.form),data={};for(const f of def.fields){const el=form.elements[f.key];data[f.key]=f.type==='boolean'?el.checked:f.type==='number'?(el.value===''?undefined:Number(el.value)):el.value.trim()}
 const missing=def.fields.filter(f=>f.required&&(f.type==='boolean'?!data[f.key]:!data[f.key]));
 const badEmail=def.fields.filter(f=>f.type==='email'&&data[f.key]&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data[f.key]));
 const bad=[...missing,...badEmail];if(bad.length){bad.forEach(f=>form.elements[f.key].closest('label').classList.add('invalid'));status.className='form-status err';status.textContent=t('check');form.elements[bad[0].key].focus();return}
 if(def.payment){startCheckout(form,{form:{key:def.key,fields:data},website:form.elements.website.value});return}
 form.requestId??=crypto.randomUUID();btn.disabled=true;btn.textContent=t('sending');status.className='form-status';status.textContent='';
 try{const r=await fetch(API+'/api/forms/'+def.key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:form.requestId,website:form.elements.website.value,token:form.querySelector('[name="cf-turnstile-response"]')?.value||'',fields:data})});const out=await r.json().catch(()=>({}));
  if(!r.ok){(out.fields||[]).forEach(k=>form.elements[k]?.closest('label')?.classList.add('invalid'));throw Error(out.fields?.length&&lang!=='en'?t('check'):out.error||t('error'))}
  track('lead',{form:def.key});form.reset();form.requestId=null;status.className='form-status ok';status.textContent=(typeof out.message==='object'?out.message[lang]:out.message)||'✓'}
 catch(err){status.className='form-status err';status.textContent=err.message||t('error');window.turnstile?.reset?.()}
 finally{btn.disabled=false;btn.textContent=t('send')}});

const flagBad=(form,bad)=>{form.querySelectorAll('.invalid').forEach(x=>x.classList.remove('invalid'));if(!bad.length)return false;bad.forEach(k=>form.elements[k]?.closest('label')?.classList.add('invalid'));const st=form.querySelector('.form-status');st.className='form-status err';st.textContent=t('check');form.elements[bad[0]]?.focus();return true};
document.addEventListener('submit',e=>{const form=e.target.closest('[data-checkout]');if(!form)return;e.preventDefault();
 const link=form.dataset.checkout==='link',{c:customer,bad}=readContact(form,{phoneOptional:link});if(flagBad(form,bad))return;
 store.set('customer',customer);
 if(link)startCheckout(form,{customer,link:linkData});
 else{form.cartId??=form.dataset.single?uuid():cartId;startCheckout(form,{customer,cart:JSON.parse(form.dataset.lines),cartId:form.cartId,website:form.elements.website?.value||'',...(form.dataset.coupon?{coupon:form.dataset.coupon}:{})})}});
// Book now / Add to cart from an item's page.
document.addEventListener('change',e=>{
 if(!e.target.matches('[data-pool-pick],[data-pool-extra],[data-pool-units]'))return;
 const f=e.target.closest('[data-book]');if(!f)return;
 if(e.target.matches('[data-pool-pick]')){
  const [col,id]=f.dataset.book.split('/'),c=sellColl(col),item=coll(col).find(x=>x.id===id),old=readBook(f,c);
  SFTripPools.pick(id,e.target.value);
  const tiers=tiersOf(c,item),grp=groupOf(c,item),box=f.querySelector('.tiers');
  if(box&&tiers.length)box.outerHTML=tierRows(tiers,grp,old.tiers?.adult?old.tiers:startPick(tiers,grp));
 }
 drawTimes(f);updateBook(f)
});
document.addEventListener('input',e=>{
 if(e.target.matches('[data-pool-extra],[data-pool-units]'))updateBook(e.target.closest('[data-book]'))
});
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-opt-card],[data-ask-alt]');if(!btn)return;
 const form=btn.closest('[data-book]');if(!form)return;
 if(btn.hasAttribute('data-opt-card')){
  const select=form.querySelector('[data-pool-pick]');
  select.value=btn.dataset.optCard;select.dispatchEvent(new Event('change',{bubbles:true}));return
 }
 if(form.dataset.inquiry&&!btn.hidden){
  const b=bookChoice(form,true);if(b&&b.pool){b.alternative=true;openTripEnquiry(b.id,b)}
 }
});
if(window.sfProductDemo&&typeof window.addEventListener==='function'){
 const refreshAvailable=async()=>{
  if(!window.SFTripPools||!await SFTripPools.refresh())return;
  const form=document.querySelector('form[data-book]');
  if(!form)return;
  const cal=form.querySelector('[data-cal]');if(cal)drawCal(cal);
  drawTimes(form);updateBook(form)
 };
 window.addEventListener('focus',refreshAvailable);
 window.addEventListener('storage',e=>{if(e.key?.includes('inventory-2'))refreshAvailable()});
 window.addEventListener('sf-capacity',refreshAvailable);
}
function bookChoice(form,alternative=false){const [col,id]=(form.dataset.book||form.dataset.request).split('/');const c=sellColl(col),item=coll(col).find(x=>x.id===id),v=readBook(form,c),bad=[];
 if(c.sell.date&&(!v.date||!dayOk(c,item,v.date)))bad.push('date');
 const st=()=>form.querySelector('.form-status'),grp=groupOf(c,item),slot=v.time?v.date+' '+v.time:v.date;
 if(flagBad(form,bad)){form.querySelector('.cal-field')?.classList.add('invalid');st().textContent=t('chooseDate');form.querySelector('.cal')?.scrollIntoView({block:'nearest'});return null}
 if(timesOf(c,item).length&&!timesOf(c,item).includes(v.time)){form.querySelector('[data-times]')?.classList.add('invalid');st().className='form-status err';st().textContent=t('chooseTime');return null}
 if(c.sell.date&&leftOn(col,id,slot)!==null&&leftOn(col,id,slot)<(v.tiers?v.guests:v.qty)){st().className='form-status err';st().textContent=t('dateFull');return null}
 if(v.tiers){if(v.guests<grp.min||v.guests>grp.max){st().className='form-status err';st().textContent=t('travellersCheck',grp.min,grp.max);return null}
  if(v.tierList.some(x=>x.id==='adult')&&!v.tiers.adult){st().className='form-status err';st().textContent=ml('Include at least one adult.','أضف شخصاً بالغاً على الأقل.');return null}if(form.dataset.book&&!form.dataset.inquiry&&!(v.tierTotal>0)){st().className='form-status err';st().textContent=t('payingTraveller');return null}}
 const pool=window.SFTripPools?.details(id,v.date,v.time,v.guests||v.qty);
 if(pool&&!alternative&&(!pool.left||form.querySelector('[type=submit]').disabled)){st().textContent=t('dateFull');return null}
 return {col,id,c,item,...v,pool:pool?.info}}
document.addEventListener('submit',e=>{const form=e.target.closest('[data-book]');if(!form)return;e.preventDefault();const b=bookChoice(form);if(!b)return;
 if(form.dataset.inquiry){openTripEnquiry(b.id,b);return}
 if(addingTrip&&cart.length&&!history.state?.editCart){
 const line={collection:b.col,id:b.id,qty:b.qty,...(b.pool?{pool:b.pool}:{}),date:b.date,time:b.time,pickup:b.pickup,...(b.tiers?{tiers:b.tiers}:{guests:b.guests})};
 if(!cart.some(l=>lineKey(l)===lineKey(line)))cart.push(line);saveCart();go('/checkout');return}
 const edit=history.state?.editCart;
 if(edit){
  const at=cart.findIndex(l=>lineKey(l)===edit);
  if(at>=0){
   const line={collection:b.col,id:b.id,qty:b.qty,...(b.pool?{pool:b.pool}:{}),date:b.date,time:b.time,pickup:b.pickup,...(b.tiers?{tiers:b.tiers}:{guests:b.guests})};
   cart[at]=line;saveCart();go('/checkout',true);return
  }
 }
 if(b.pool&&window.sfProductDemo){
  const selection={collection:b.col,id:b.id,qty:b.qty,date:b.date,time:b.time,pickup:b.pickup,pool:b.pool,...(b.tiers?{tiers:b.tiers}:{guests:b.guests||b.qty})};
  history.pushState({selection},'','#/checkout/selection');route();return
 }
 go('/checkout/'+b.col+'/'+encodeURIComponent(b.id)+'/'+(b.date||'-')+'/'+b.qty+'/'+(b.tiers?pickText(b.tiers):b.c.sell.guests?b.guests:0)+'/'+(b.time||'-')+'/'+encodeURIComponent(b.pickup||'-'))});
document.addEventListener('click',e=>{const btn=e.target.closest('[data-book-cart]');if(!btn)return;const form=btn.closest('[data-book]'),b=bookChoice(form);if(!b)return;
 const line={collection:b.col,id:b.id,qty:b.qty,...(b.pool?{pool:b.pool}:{}),...(b.date?{date:b.date}:{}),...(b.time?{time:b.time}:{}),...(b.pickup?{pickup:b.pickup}:{}),...(b.tiers?{tiers:b.tiers}:b.c.sell.guests?{guests:b.guests}:{})},same=cart.find(l=>lineKey(l)===lineKey(line));if(same&&!b.tiers&&!b.pool)same.qty=Math.min(groupOf(b.c,b.item).max,same.qty+line.qty);else if(!same)cart.push(line);saveCart();{const l=cartLines().find(x=>x.collection===line.collection&&x.id===line.id&&(x.date||'')===(line.date||'')&&(x.time||'')===(line.time||'')&&pickText(x.tiers||{})===pickText(line.tiers||{}));if(l)track('add_to_cart',{currency:PAY?.currency||MODEL.payments?.currency,value:l.price*l.qty,items:trackLines([l])})}btn.textContent='✓ '+t('addedShort');setTimeout(()=>btn.textContent=t('addCart'),1400);openCart(true)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-step]');if(!b)return;const input=b.parentElement.querySelector('input');const v=Math.min(Number(input.max),Math.max(Number(input.min),(Math.floor(Number(input.value))||0)+Number(b.dataset.step)));input.value=v;b.parentElement.querySelectorAll('[data-step]').forEach(x=>x.disabled=x.dataset.step<0?v<=Number(input.min):v>=Number(input.max));const f=b.closest('[data-book],[data-request]');if(f)updateBook(f)});
document.addEventListener('input',e=>{const f=e.target.closest('[data-book],[data-request]');if(f){const inp=e.target;if(inp.name?.startsWith('tier_')&&inp.value!==''){const others=[...f.querySelectorAll('.tiers input')].filter(x=>x!==inp).reduce((s,v)=>s+Number(v.value),0);const max=Math.max(+inp.min,Number(inp.max)-others);inp.value=Math.max(+inp.min,Math.min(max,Math.floor(Number(inp.value))))}updateBook(f)}});
document.addEventListener('change',e=>{if(e.target.name?.startsWith('tier_')&&e.target.value===''){e.target.value=e.target.min;updateBook(e.target.form)}if(e.target.name==='sameWa'){const w=e.target.closest('form').querySelector('.wa-field');w.hidden=e.target.checked;if(!e.target.checked)w.querySelector('input').focus()}});
// Booking requests: saved in the Inbox; optionally continued on WhatsApp.
document.addEventListener('submit',async e=>{const form=e.target.closest('[data-request]');if(!form)return;e.preventDefault();const [col,id]=form.dataset.request.split('/'),c=sellColl(col),item=coll(col).find(x=>x.id===id);
 const {c:who,bad}=readContact(form),v=readBook(form,c),date=v.date,tiers=v.tiers?v.tierList:null,qty=tiers?v.guests:Number(form.elements.qty?.value)||0,travellers=tiers?tiersLabel(tiers,v.tiers):'';
 const noDate=c.sell.date&&(!date||!dayOk(c,item,date));if(noDate)bad.unshift('date');if(flagBad(form,bad)){if(noDate){form.querySelector('.cal-field')?.classList.add('invalid');form.querySelector('.form-status').textContent=t('chooseDate')}return}
 if(tiers){const grp=groupOf(c,item);if(qty<grp.min||qty>grp.max){const st=form.querySelector('.form-status');st.className='form-status err';st.textContent=t('travellersCheck',grp.min,grp.max);return}}
 const st=form.querySelector('.form-status'),btn=form.querySelector('[type=submit]');form.requestId??=uuid();btn.disabled=true;btn.textContent=t('sending');st.className='form-status';st.textContent='';store.set('customer',who);
 try{const r=await fetch(API+'/api/forms/'+MODEL.payments.requestForm,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:form.requestId,lang,website:form.elements.website.value,token:form.querySelector('[name="cf-turnstile-response"]')?.value||'',fields:{item:col+'/'+id,...(date?{date}:{}),guests:qty,...(form.elements.budget.value.trim()?{budget:Number(form.elements.budget.value)}:{}),...(travellers?{travellers}:{}),name:who.name,phone:who.phone,whatsapp:who.whatsapp,email:who.email,message:[v.time?t('departure')+': '+v.time:'',v.pickup?t('pickupLabel')+': '+v.pickup:'',form.elements.message.value.trim()].filter(Boolean).join('\n').slice(0,2000)}})});const out=await r.json().catch(()=>({}));
  if(!r.ok){(out.fields||[]).forEach(k=>form.elements[k==='guests'?'qty':k]?.closest('label')?.classList.add('invalid'));throw Error(out.fields?.length&&lang!=='en'?t('check'):out.error||t('error'))}
  track('lead',{form:'booking request',items:[trackItem(col,item,offer(c,item).price,qty||1)],currency:PAY?.currency||MODEL.payments?.currency,value:0});
  const name=title(col,item),text=[t('requestTitle')+': '+name,date&&t('date')+': '+fmtDate(date),travellers?t('travellers')+': '+travellers:qty&&t('guests')+': '+qty,who.name,who.phone,form.elements.message.value.trim()].filter(Boolean).join('\n');
  form.outerHTML=`<div class="request-done" role="status"><div class="tick" aria-hidden="true">✓</div><h2>${t('requestSent')}</h2><p>${esc(t('requestText',C.settings.siteName))}</p>${out.whatsapp?`<a class="btn btn-accent wide wa" href="https://wa.me/${esc(out.whatsapp)}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">${t('sendWa')}</a>`:''}</div>`}
 catch(err){st.className='form-status err';st.textContent=err.message||t('error');btn.disabled=false;btn.textContent=t('sendRequest')}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-add-cart],[data-qty],[data-cart-close],#cart-btn');if(!b)return;
 if(b.id==='cart-btn'){openCart(true);return}
 if(b.dataset.cartClose!==undefined){openCart(false);return}
 if(b.dataset.addCart){const c=sellColl(b.dataset.addCart),line=cart.find(l=>l.collection===b.dataset.addCart&&l.id===b.dataset.id&&!l.date);if(line)line.qty=Math.min(c.sell.maxQuantity,line.qty+1);else cart.push({collection:b.dataset.addCart,id:b.dataset.id,qty:c.sell.minQuantity});saveCart();{const it=coll(b.dataset.addCart).find(x=>x.id===b.dataset.id);if(it){const p=offer(c,it).price;track('add_to_cart',{currency:PAY?.currency||MODEL.payments?.currency,value:p,items:[trackItem(b.dataset.addCart,it,p)]})}}const old=b.textContent;b.textContent='✓ '+t('added');setTimeout(()=>b.textContent=old,1400);openCart(true);return}
 if(b.dataset.qty){const line=cart.find(l=>lineKey(l)===b.dataset.key);if(line){const c=sellColl(line.collection);line.qty+=Number(b.dataset.qty);if(line.qty<c.sell.minQuantity)cart=cart.filter(l=>l!==line);else line.qty=Math.min(line.qty,c.sell.maxQuantity)}saveCart();drawCart()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('cart-open'))openCart(false)});
document.addEventListener('change',e=>{if(e.target.closest('[data-form]'))updateFormAmounts()});
const onScroll=()=>document.body.classList.toggle('scrolled',scrollY>40);addEventListener('scroll',onScroll,{passive:true});
addEventListener('popstate',route);
// On the home page, #section links just scroll; elsewhere they open the home page at that section.
addEventListener('hashchange',()=>{if(PATH()==='/'||location.hash.startsWith('#/'))route()});
// Links inside the website open without reloading the page (only the website's own addresses).
const appPath=p=>p==='/'||/^\/(trips|about|contact|checkout|payment|pay|cart|privacy|terms)(\/|$)/.test(p)||MODEL.pages.slice(1).some(x=>p==='/'+x.key)||MODEL.collections.some(c=>p===(('/'+(c.path||c.key)))||p.startsWith('/'+(c.path||c.key)+'/'));
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||(a.target&&a.target!=='_self')||a.hasAttribute('download'))return;
 let u;try{u=new URL(a.getAttribute('href'),location.href)}catch{return}if(u.protocol!==location.protocol||u.host!==location.host||!appPath(u.pathname.replace(/\/+$/,'')||'/'))return;
 if(a.dataset.tour&&$('#filters')){
  e.preventDefault();const {date,guests}=history.state?.tripFilters||{};
  history.pushState({plan:{date,guests,id:a.dataset.tour}},'',typeof offlineFixtures!=='undefined'?'#'+u.pathname:BASE+u.pathname+(preview?'?preview=1':''));
  route();return
 }
 if(u.pathname===PATH()&&u.hash&&u.hash!=='#'){if(u.pathname==='/'){e.preventDefault();history.pushState(null,'',BASE+u.pathname+location.search+u.hash);if(u.hash==='#experiences'&&$('#trip-results')&&!$('#trip-results').hidden){$('#trip-results').hidden=true;$('#trip-results').innerHTML='';$$('.sf-row').forEach(r=>r.hidden=false)}const el=document.getElementById(u.hash.slice(1));el?.scrollIntoView({behavior:'smooth'})}return}
 e.preventDefault();history.pushState(null,'',BASE+u.pathname+(preview?'?preview=1':u.search)+u.hash);route()});

async function start(){try{await load()}catch{document.body.classList.add('on-page');$('#main').innerHTML=`<section class="article"><div class="wrap narrow article-head"><h1>${(UI[lang]||UI.en).down}</h1><p>${(UI[lang]||UI.en).downText}</p></div></section>`;return}
 $('#main').dataset.view='';chrome();route();onScroll()}
const ml=(en,ar)=>lang==='ar'?ar:en;
const availableTrips=()=>coll('experiences').filter(x=>x.published!==false);
const options=(list,selected)=>list.map(x=>`<option value="${esc(x.id)}" ${x.id===selected?'selected':''}>${esc(x.title)}</option>`).join('');
const askButton=(id='',label)=>`<button type="button" class="btn btn-accent" data-trip-enquiry="${esc(id)}">${label||ml('Enquire about a trip','استفسر عن رحلة')}</button>`;
function marineSection(s,d){
 const head=(v)=>`<div class="section-head"><div><div class="kicker">${esc(v.eyebrow)}</div><h2>${esc(v.title)}</h2></div><p>${esc(v.intro)}</p></div>`;
 if(s.key==='hero'){
  const slides=[d,...(d.slides||[])];
  return `<section class="hero marine-hero" id="hero" data-delay="${Math.max(3,Math.min(30,Number(d.interval)||7))}" aria-label="${ml('Featured trips','رحلات مختارة')}">${slides.map((v,i)=>`<article class="marine-slide" ${i?'hidden':''}>${heroMedia(v,i)}<div class="wrap hero-content"><div class="kicker">${esc(v.eyebrow||d.eyebrow)}</div><h1>${esc(v.title)}</h1><p>${esc(v.text)}</p>${link(v.primaryLink,v.primaryLabel,'btn')} ${v.secondaryLabel?link(v.secondaryLink,v.secondaryLabel,'btn ghost'):''}</div></article>`).join('')}${slides.length>1?`<div class="slide-controls" role="group" aria-label="${ml('Featured trips','رحلات مختارة')}"><button type="button" data-shift="-1" aria-label="${ml('Previous banner','البانر السابق')}">${chevron}</button>${slides.map((v,i)=>`<button type="button" data-slide="${i}" aria-pressed="${!i}" aria-label="${esc(ml('Banner','البانر')+' '+(i+1)+' · '+v.title)}"></button>`).join('')}<button type="button" data-shift="1" aria-label="${ml('Next banner','البانر التالي')}">${chevron}</button></div>`:''}
  <form data-clarity-mask="true" class="searchbar" data-trip-search><label class="searchcell">${ml('Trip type','نوع الرحلة')}<select name="category"><option value="">${ml('All trips','كل الرحلات')}</option>${options(coll('productCategories'))}</select></label><label class="searchcell">${t('date')}<input type="date" name="date" min="${addDays(today(),cDate().minDays)}" max="${addDays(today(),cDate().maxDays)}"></label><label class="searchcell">${t('guests')}<input type="number" name="guests" value="2" min="1" max="99" required></label><button class="btn blue">${ml('Find trips','ابحث عن رحلة')} →</button></form></section>`;
 }
 if(s.key==='intro')return `<section id="intro" class="sf-story">${img(d.image,d.imageAlt||d.title)}<div class="wrap"><div><span class="sf-label">${esc(d.eyebrow)}</span><h2>${esc(d.title)}</h2>${md(d.body||d.intro)}${link(/^(?:https?:\/\/|\/(?!\/)|#)/i.test(d.target)?d.target:'/about',d.cta||ml('About us','من نحن'))}</div></div></section>`;
 if(s.key==='process')return `<section id="process" class="sf-benefits"><div class="wrap">${(d.steps||[]).map((step,i)=>`<div>${icon(featureIcons[i%4],34)}<div><h3>${esc(step.title)}</h3><p>${esc(step.text)}</p></div></div>`).join('')}</div></section>`;
 if(s.key==='projects')return coast(d);
 if(s.key==='contact')return contactDeck(d);
 if(s.key==='faq')return `<section id="faq" class="sf-section"><div class="wrap">${heading(d)}${items(d).map(x=>`<details><summary>${esc(x.question)}${chevron}</summary><p>${esc(x.answer)}</p></details>`).join('')}</div></section>`;
 return (R[s.type]||generic)({...d,_key:s.key});
}
let slideTimer,slideVersion=0;
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('dialog[open]')&&document.body.classList.contains('menu-open')){document.body.classList.remove('menu-open');$('#burger').setAttribute('aria-expanded','false');$('#burger').focus()}
});
function startSlides(){
 clearTimeout(slideTimer);
 const version=++slideVersion, hero=$('.marine-hero');
 if(!hero)return;
 const slides=[...hero.querySelectorAll('.marine-slide')];
 const dots=hero.querySelectorAll('[data-slide]');
 let active=-1,sequence=0;
 const controls=hero.querySelector('.slide-controls');
 const move=delta=>show((active+delta+slides.length)%slides.length);
 if(controls){
  controls.onclick=e=>{
   const btn=e.target.closest('[data-slide],[data-shift]');if(!btn)return;
   if(btn.dataset.shift)move(Number(btn.dataset.shift));
   else show(Number(btn.dataset.slide));
  };
  controls.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
   e.preventDefault();move((e.key==='ArrowRight'?1:-1)*ml(1,-1));dots[active].focus({preventScroll:true})
  }
 }
 const delay=1000*Number(hero.dataset.delay);
 function show(index){
  if(version!==slideVersion||!hero.isConnected)return;
  active=index;const generation=++sequence;
  clearTimeout(slideTimer);
  slides.forEach((slide,i)=>{
   slide.hidden=slide.inert=i!==index;
   dots[i]?.setAttribute('aria-pressed',String(i===index));
   const video=slide.querySelector('video');
   if(video){video.onended=video.onerror=video.onplaying=video.onwaiting=null;video.pause()}
  });
  const video=slides[index].querySelector('video');
  const current=()=>generation===sequence&&version===slideVersion&&hero.isConnected&&!slides[index].hidden;
  const next=()=>{
   if(!current())return;
   if(document.hidden||slides[index].contains(document.activeElement)){
    slideTimer=setTimeout(next,500);return
   }
   show((index+1)%slides.length)
  };
  const schedule=ms=>{if(current()){clearTimeout(slideTimer);slideTimer=setTimeout(next,ms)}};
  if(!video){if(slides.length>1)schedule(delay);return}
  video.muted=true;
  video.currentTime=0;
  video.onended=next;
  video.onplaying=()=>{if(current())clearTimeout(slideTimer)};
  video.onwaiting=()=>schedule(15000);
  video.onerror=()=>schedule(delay);
  schedule(15000);
  video.play().catch(()=>{if(current())schedule(delay)});
 }
 if(slides.length)show(0)
}
function openTripEnquiry(selected,selection){
 const productForm=document.querySelector('#book form');
 if(!selected&&productForm)selected=(productForm.dataset.book||productForm.dataset.request||'').split('/')[1]||'';
 let dialog=document.querySelector('#trip-enquiry');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='trip-enquiry';document.body.append(dialog)}
 const trips=availableTrips().filter(x=>!x.soldOut),source=document.querySelector('#book form'),date=source?.elements.date?.value||'',guests=source&&selected?(readBook(source,sellColl('experiences')).guests||Number(source.elements.qty?.value)||1):1;
 const input=(key,label,type='text',required=true,extra='')=>`<label>${esc(label)}${required?' *':''}<input name="${key}" type="${type}" ${required?'required':''} ${extra}></label>`;
 dialog.innerHTML=`<form data-clarity-mask="true" class="marine-enquiry"><button class="dialog-close" type="button" data-dialog-close aria-label="${t('close')}">${closeIcon}</button><img class="modal-brand" src="${esc(MODEL.brand.logo)}" alt="${esc(MODEL.brand.name)}"><h2>${ml('Enquire about a trip','استفسر عن رحلة')}</h2><div class="request-fields"><label class="span-two">${ml('Your trip','الرحلة')} *<select name="item" required><option value="">${ml('Choose a trip','اختر الرحلة')}</option>${options(trips,selected)}</select></label>${input('name',t('name'),'text',true,'autocomplete="name" maxlength="120"')}${input('guests',t('guests'),'number',true,'min="1" max="99" value="'+guests+'"')}
 <fieldset class="span-two contact-choice"><legend>${ml('How should we contact you?','كيف تفضّل التواصل معك؟')} *</legend>
 <div>${[['whatsapp',ml('WhatsApp','واتساب'),`<span class="contact-wa">${waGlyph}</span>`],['email',ml('Email','البريد الإلكتروني'),icon('M3 5h18v14H3zM3 6l9 7 9-7',21)]].map(([value,label,glyph])=>`<label><input type="radio" name="preferredContact" value="${value}" required>${glyph}${label}</label>`).join('')}</div></fieldset>
 <label class="span-two" data-channel="whatsapp" hidden>${ml('WhatsApp number with country code','رقم واتساب مع رمز الدولة')} *<input type="tel" dir="ltr" autocomplete="tel" name="whatsapp" placeholder="+971 5X XXX XXXX" maxlength="25" disabled></label>
 <label class="span-two" data-channel="email" hidden>${t('email')} *<input type="email" autocomplete="email" dir="ltr" maxlength="254" name="email" disabled></label>
 ${input('date',ml('Preferred date','التاريخ المفضل'),'date',false,'min="'+today()+'" value="'+esc(date)+'"')}${input('budget',ml('Budget in AED (optional)','الميزانية بالدرهم (اختياري)'),'number',false,'min="0" step="0.01"')}<label class="span-two">${ml('Anything else?','ملاحظات إضافية')}<textarea name="message" rows="3" maxlength="2000"></textarea></label></div><input class="hp" name="website" tabindex="-1" autocomplete="off">${CFG.turnstileSiteKey?'<div data-enquiry-challenge></div>':''}<button class="btn btn-accent wide" type="submit">${ml('Submit now','إرسال الآن')}</button><p role="status" class="form-status"></p></form>`;
 if(selection){
 const f=dialog.querySelector('form'),b=selection;
 f.selection=b;f.classList.add('trip-request');
 f.querySelector('h2').textContent=b.alternative?ml('Ask about alternatives','اسأل عن موعد بديل'):ml('Request booking','طلب حجز');
 f.elements.guests.value=b.guests||b.qty;
 for(const k of ['guests','item','date'])f.querySelector('[name="'+k+'"]').closest('label').hidden=true;
 for(const label of f.querySelectorAll('[data-channel]')){
  delete label.dataset.channel;label.hidden=false;label.classList.remove('span-two');
  const input=label.querySelector('input');input.required=true;input.disabled=false;
 }
 f.elements.whatsapp.previousSibling.textContent=ml('Mobile / WhatsApp','الموبايل أو واتساب')+' *';
 f.elements.name.previousSibling.textContent=ml('Full name','الاسم بالكامل')+' *';
 f.elements.name.closest('label').classList.add('span-two');
 f.elements.budget.closest('label').classList.add('span-two');
 f.querySelector('.request-fields').prepend(f.querySelector('.contact-choice'));
 f.querySelector('.request-fields').insertAdjacentHTML('afterbegin',`<div class="span-two selected-trip">${img(b.item.image,'')}<div><b>${esc(b.item.title)}</b>${b.pool?`<span>${esc(b.pool.poolLabel)}</span>`:''}<span>${esc(fmtDate(b.date))} <bdi>${esc(b.time)}</bdi></span><span>${esc(b.tiers?tiersLabel(b.tierList,b.tiers):t('guestsN',b.guests||b.qty))}</span></div></div>`);
 f.querySelector('[type=submit]').textContent=ml('Submit request','إرسال الطلب')
}

dialog.showModal();
 if(CFG.turnstileSiteKey){
 const render=()=>{const el=dialog.querySelector('[data-enquiry-challenge]');if(el&&dialog.open&&window.turnstile)window.turnstile.render(el,{sitekey:CFG.turnstileSiteKey})};
 if(window.turnstile)render();else{const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=render;document.head.append(script)}
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-trip-enquiry],[data-dialog-close],[data-cal-open],[data-cal-close]');if(!b)return;
 if(b.hasAttribute('data-trip-enquiry')){e.preventDefault();openTripEnquiry(b.dataset.tripEnquiry)}
 if(b.hasAttribute('data-dialog-close')||b.hasAttribute('data-cal-close'))b.closest('dialog').close();
 if(b.hasAttribute('data-cal-open'))b.parentElement.querySelector('dialog').showModal();
});
document.addEventListener('change',e=>{
 if(e.target.name!=='preferredContact')return;
 for(const label of e.target.form.querySelectorAll('[data-channel]')){
  const active=label.dataset.channel===e.target.value,input=label.querySelector('input');
  label.hidden=!active;input.disabled=!active;input.required=active;
 }
});
document.addEventListener('submit',async e=>{
 const f=e.target;
 if(f.matches('[data-trip-search]')){
  e.preventDefault();const v=Object.fromEntries(new FormData(f));
  history.pushState({tripFilters:{date:v.date,guests:v.guests,categories:v.category?[v.category]:[]}},'',typeof offlineFixtures!=='undefined'?'#/trips':BASE+'/trips'+(preview?'?preview=1':''));
  route();return
 }
 if(!f.matches('.marine-enquiry'))return;
 e.preventDefault();const v=Object.fromEntries(new FormData(f)),button=f.querySelector('[type=submit]'),status=f.querySelector('[role=status]');
 if((f.selection||v.preferredContact==='whatsapp')&&!sfPhone(v.whatsapp)){status.textContent=ml('Enter a valid WhatsApp number with country code.','أدخل رقم واتساب صحيحاً مع رمز الدولة.');f.elements.whatsapp.focus();return}
 if(!v.name.trim()){f.elements.name.focus();status.textContent=t('name');return}
 const fields={name:v.name.trim(),preferredContact:v.preferredContact,...(v.preferredContact==='whatsapp'?{phone:'+'+sfPhone(v.whatsapp),whatsapp:'+'+sfPhone(v.whatsapp)}:{email:v.email.trim()}),guests:Number(v.guests),item:'experiences/'+v.item,tripTitle:availableTrips().find(x=>x.id===v.item)?.title,message:v.message.trim(),...(v.date?{date:v.date}:{}),...(v.budget?{budget:Number(v.budget)}:{})};
 if(f.selection){
 const b=f.selection;
 Object.assign(fields,{...b.pool,bookingType:b.alternative?'Alternative requested':'Booking request',email:v.email.trim(),phone:'+'+sfPhone(v.whatsapp),whatsapp:'+'+sfPhone(v.whatsapp),time:b.time,guests:b.guests||b.qty,date:b.date,travellers:b.tiers?tiersLabel(b.tierList,b.tiers):t('guestsN',b.guests||b.qty),pickup:b.pickup})
 }
 if(button.disabled)return;f.dataset.requestId||=crypto.randomUUID();button.disabled=true;
 try{const response=await fetch(API+'/api/forms/'+MODEL.payments.requestForm,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:f.dataset.requestId,tracking:window.sfLeadInfo?.(),fields,website:v.website,token:v['cf-turnstile-response']||'',lang})});const result=await response.json();if(!response.ok)throw Error(result.error||t('error'));if(!result.duplicate)track('lead',{eventId:f.dataset.requestId,gaRecorded:result.gaRecorded});status.textContent=ml('Thank you. Your enquiry is saved. Our team can reply by ','شكراً، تم استلام طلبك. وسيلة الرد المختارة هي ')+(v.preferredContact==='whatsapp'?'WhatsApp':ml('email','البريد الإلكتروني'))+'.';button.hidden=true;f.querySelector('.request-fields').hidden=true;if(f.selection){status.textContent=ml('Request received. Your trip is pending confirmation. Reference ','تم استلام الطلب وهو بانتظار التأكيد. رقم الطلب ')+f.dataset.requestId.slice(0,8).toUpperCase();f.querySelector('h2').textContent=ml('Thank you','شكراً لك');status.setAttribute('tabindex','-1');status.focus()}}
 catch(err){status.textContent=err.message;button.disabled=false}
});

document.addEventListener('click',e=>{
 const selected=e.target.closest('[data-photo-index]');if(!selected)return;
 const photos=$$(selected.closest('#projects')?'.sf-coast img':selected.closest('.company-photos')?'.company-photos img':'.marine-mosaic img');let index=Number(selected.dataset.photoIndex),startX;
 const box=document.createElement('dialog');box.className='marine-lightbox';box.dir='ltr';
 box.innerHTML=`<button type="button" class="dialog-close" data-dialog-close aria-label="${t('close')}">${closeIcon}</button><img class="viewer-main"><nav class="photo-reel" ${photos.length<2?'hidden':''}>${photos.map((p,i)=>`<button data-preview-index="${i}" aria-label="${esc(p.alt)}">${p.closest("button")?.dataset.movie?"▶ ":""}<img src="${esc(p.src)}" alt=""></button>`).join('')}</nav><div ${photos.length<2?'hidden':''}><button data-prev aria-label="${ml('Previous photo','الصورة السابقة')}">${chevron}</button><span aria-live="polite"></span><button data-next aria-label="${ml('Next photo','الصورة التالية')}">${chevron}</button></div>`;
 const show=delta=>{index=(index+delta+photos.length)%photos.length;const el=box.querySelector('img.viewer-main'),clip=photos[index].closest('button')?.dataset.movie;
 box.querySelector('video')?.remove();el.hidden=false;
 if(clip&&/^\/api\/media\/[a-f0-9-]{36}$/.test(clip)){
  const video=document.createElement('video');video.className='viewer-main';video.controls=true;video.playsInline=true;video.poster=photos[index].src;video.src=clip;video.setAttribute('aria-label',photos[index].alt);
  el.hidden=true;el.after(video);video.onerror=()=>{video.remove();el.hidden=false}
 }
 box.querySelectorAll('[data-preview-index]').forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===index));if(i===index&&box.open)b.scrollIntoView({block:'nearest',inline:'nearest'})});el.src=photos[index].src;el.alt=photos[index].alt;box.querySelector('span').textContent=(index+1)+' / '+photos.length};
 box.querySelector('[data-prev]').onclick=()=>show(-1);box.querySelector('[data-next]').onclick=()=>show(1);
 box.onkeydown=e=>{if(e.key==='ArrowRight')show(1);if(e.key==='ArrowLeft')show(-1)};
 box.ontouchstart=e=>startX=e.touches[0].clientX;box.ontouchend=e=>{let diff=startX-e.changedTouches[0].clientX;if(Math.abs(diff)>48)show(Math.sign(diff))};
 box.onclick=e=>{const b=e.target.closest('[data-preview-index]');if(b)show(Number(b.dataset.previewIndex)-index);if(e.target===box)box.close()};
 box.addEventListener('close',()=>box.remove(),{once:true});document.body.append(box);box.showModal();show(0);
});
async function loadGuestReviews(){
 const root=document.getElementById('guest-reviews');if(!root||root.dataset.locale===lang)return;const locale=lang;
 root.dataset.locale=locale;
 root.replaceChildren();
 const sample=window.sfDashboard&&new URLSearchParams(location.search).has('sampleReviews');
 if(sample){
  const reviews=['Island cruise','Fishing charter','Sunset at sea','A family outing','Island hopping'].map((s,i)=>({authorAttribution:{displayName:ml('Sample guest','ضيف تجريبي')+' '+(i+1)},rating:i===4?4:5,text:{text:ml(s+' · Example review for layout preview only.','هذا نص تجريبي لمعاينة تصميم بطاقات التقييمات فقط.')},publishTime:'2026-10-0'+(i+1)}));
  showGuestReviews(root,{reviews,rating:4.8,userRatingCount:5},true);
  root.scrollIntoView({block:'center'});return
 }
 if(location.protocol==='file:')return;
 try{
  const url=(window.sfDashboard?'':'https://starfish-cms-review.onrender.com')+'/guest-reviews?lang='+ml('en','ar');
  const response=await fetch(url,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9500)});
  if(!response.ok)throw Error('Reviews unavailable');
  const place=await response.json();
  if(root.isConnected&&root.dataset.locale===locale&&lang===locale&&place?.displayName?.text)showGuestReviews(root,place,false)
 }catch{
  // A later visit can retry without disturbing the rest of the homepage.
  if(root.dataset.locale===locale)delete root.dataset.locale
 }
}
function showGuestReviews(root,p,sample){
 const safe=u=>{
  if(typeof u!=='string'||!/^https:\/\//i.test(u))return '';
  try{const target=new URL(u);return target.username||target.password?'':esc(target.href)}catch{return ''}
 };
 const link=(url,label)=>safe(url)?`<a href="${safe(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`:label;
 const stars=n=>`<span class="gr-stars" dir="ltr" aria-label="${Number(n)} / 5" style="--fill:${Math.min(100,Math.max(0,Number(n)*20))}%">★★★★★</span>`;
 const reviews=Array.isArray(p.reviews)?p.reviews.filter(r=>r&&typeof r==='object').slice(0,5):[],links=p.googleMapsLinks||{};
 const action=(u,s)=>sample?`<span aria-disabled="true">${s}</span>`:safe(u)?link(u,s):'';
 root.innerHTML=`<section class="sf-section gr-area" aria-labelledby="gr-title"><div class="wrap">
 ${sample?`<strong class="gr-demo">${ml('Layout preview only · Sample reviews','معاينة التصميم فقط · تقييمات تجريبية')}</strong>`:''}
 <div class="gr-top"><div><div class="gr-brand"><img width="19" height="19" src="https://www.gstatic.com/images/branding/product/1x/googleg_48dp.png" alt=""> Google Maps</div>
 <h2 id="gr-title">${ml('What Our Guests Say','آراء ضيوفنا')}</h2>
 <div class="gr-rating">${p.rating?`<b>${Number(p.rating)}</b> ${stars(p.rating)} · `:''}${Number(p.userRatingCount||0).toLocaleString()} ${ml('reviews','تقييم')}</div></div>
 <div class="gr-controls"><button type="button" aria-label="${ml('Previous reviews','التقييمات السابقة')}">←</button><button type="button" aria-label="${ml('Next reviews','التقييمات التالية')}">→</button></div></div>
 <div class="gr-list">${reviews.map(r=>{
  const a=r.authorAttribution||{},name=String(a.displayName||ml('Google user','مستخدم جوجل'));
  return `<article><header>${safe(a.photoUri)?`<img loading="lazy" referrerpolicy="no-referrer" src="${safe(a.photoUri)}" alt="">`:`<b>${esc(name.slice(0,1))}</b>`}<div>${link(a.uri,esc(name))}<small>${r.publishTime?new Date(r.publishTime).toLocaleDateString(ml('en-GB','ar-AE'),{dateStyle:'medium'}):''}</small></div></header>${stars(r.rating)}<p dir="auto">${esc(r.text?.text||r.originalText?.text||'')}</p></article>`
 }).join('')}</div>
 <div class="gr-actions">${action(links.reviewsUri||p.googleMapsUri,ml('Read All Reviews','كل التقييمات'))}${action(links.writeAReviewUri,ml('Leave a Google Review','اكتب تقييمًا على جوجل'))}</div>
 ${(Array.isArray(p.attributions)?p.attributions:[]).filter(Boolean).map(a=>link(a.providerUri,esc(a.provider))).join(' · ')}</div></section>`;
 const track=root.querySelector('.gr-list'),controls=root.querySelector('.gr-controls'),[back,next]=controls.children;
 const sync=()=>{const max=track.scrollWidth-track.clientWidth,x=Math.abs(track.scrollLeft);controls.hidden=max<2;back.disabled=x<2;next.disabled=x>=max-2};
 [back,next].forEach((b,i)=>b.onclick=()=>track.scrollBy({left:(track.firstElementChild.offsetWidth+18)*(i?1:-1)*ml(1,-1),behavior:'smooth'}));
 track.addEventListener('scroll',sync,{passive:true});if(window.ResizeObserver)new ResizeObserver(sync).observe(track);sync()
}

start();
})();
