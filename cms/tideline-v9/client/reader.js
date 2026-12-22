'use strict';
globalThis.SFReader=(()=>{
 const L=(a,b)=>I18N.lang==='ar'?b:a,E=v=>esc(String(v??''));
 const names={
  title:['Product name','اسم الرحلة','tour name','trip name','name','title','product title','activity name','اسم المنتج','عنوان الرحلة','العنوان'],
  category:['Category','التصنيف','product category','الفئة','نوع الرحلة'],
  slug:['Slug','مسار الرابط','url slug'],
  summary:['Short description','وصف مختصر','brief description','summary','intro','نبذة','الوصف المختصر','ملخص','نبذة مختصرة'],
  details:['Full description','الوصف الكامل','description','overview','about the trip','about this activity','trip details','التفاصيل','الوصف','تفاصيل الرحلة','وصف الرحلة','نظرة عامة'],
  duration:['Duration','المدة','tour duration','trip duration','مدة الرحلة','المدة الزمنية'],
  languages:['Languages','اللغات','language','spoken languages','اللغة','لغات الرحلة'],
  highlights:['Highlights','أبرز المعالم','trip highlights','tour highlights','أهم ما يميز الرحلة','أبرز الأنشطة','مميزات الرحلة','أهم المميزات','أبرز ما في الرحلة'],
  itinerary:['Itinerary','برنامج الرحلة','schedule','tour itinerary','خط سير الرحلة','البرنامج','مسار الرحلة'],
  included:['Included','يشمل','inclusions',"what's included",'what is included','includes','السعر يشمل','يشمل السعر','ما يشمله السعر','المشمول','تشمل الرحلة'],
  excluded:['Not included','غير مشمول','excluded','exclusions',"what's not included",'what is not included','لا يشمل','لا يشمل السعر','غير شامل','ما لا يشمله السعر','السعر لا يشمل'],
  knowBefore:['Know before you go','قبل الذهاب','before you go','important information','good to know','معلومات مهمة','قبل الرحلة','معلومات قبل الرحلة','قبل الانطلاق'],
  bring:['What to bring','ماذا تحضر','bring','things to bring','ما يجب إحضاره','ماذا تحضر معك','المطلوب إحضاره'],
  meetingPoint:['Meeting point','نقطة الالتقاء','meeting location','نقطة التجمع','مكان التجمع','مكان الالتقاء'],
  mapLink:['Map link','رابط الخريطة','google maps','maps link','google maps link','رابط الموقع']
 };
 const clean=s=>s.normalize('NFKC').replace(/[’‘]/g,"'").replace(/[ـً-ْ]/g,'').replace(/[إآأ]/g,'ا').replace(/\s+/g,' ').trim().toLowerCase();
 const index=new Map(Object.entries(names).flatMap(([k,a])=>a.map(n=>[clean(n),k])));
 const lists=['itinerary','highlights','bring','included','excluded','knowBefore'];
 const plain=s=>s.replace(/^\s*(?:[•●▪◦*–—#-]+|\d+[.)])\s*/,'').replace(/\*\*/g,'').trim();
 function parse(text){
  const out={},unmatched=[];let key='',first=true;
  for(const raw of text.split(/\r?\n/)){
   const line=plain(raw);if(!line)continue;
   const part=line.match(/^(.{1,50}?)(?:\s*[:：]\s*|\s+[–—-]\s+)(.*)$/);
   const k=index.get(clean(line.replace(/[:：?؟]+$/,'')))||part&&index.get(clean(part[1]));
   if(k){key=k;first=false;if(!part?.[2])continue}
   else if(first&&line.length<=100&&!part){key='title';first=false}
   else if(!key||/^[^:：]{2,32}[:：]/.test(line)&&!/^(\d{1,2}:|https?:)/i.test(line)){key='';unmatched.push(line);first=false;continue}
   const v=k?part[2]:line;
   (out[key]??=[]).push(v);
   if(['title','slug','duration','category','languages','mapLink'].includes(key))key='';
  }
  return {fields:Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v.join('\n')])),unmatched}
 }
 async function pdf(file){
  if(file.size>12000000)throw Error(L('Use a PDF under 12 MB.','اختر ملفًا أصغر من ١٢ ميجابايت.'));
  const lib=await sfLoadPDF();
  const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useWorkerFetch:false,useWasm:false,disableFontFace:true});
  try{
   const doc=await task.promise;if(doc.numPages>40)throw Error(L('Upload up to 40 pages.','الحد الأقصى ٤٠ صفحة.'));
   let text='';
   for(let i=1;i<=doc.numPages;i++){
    const page=await doc.getPage(i),content=await page.getTextContent();
    let y=null;for(const t of content.items){
     if(typeof t.str!=='string')continue;
     if(y!=null&&Math.abs(y-t.transform[5])>Math.max(3,t.height*.5))text+='\n';
     text+=t.str+(t.hasEOL?'\n':' ');y=t.transform[5];
    }
    text+='\n';if(text.length>120000)throw Error(L('Use a shorter document.','استخدم مستندًا أقصر.'));
   }
   if(!text.trim())throw Error(L('No selectable text. Paste the trip details instead.','لم أجد نصًا قابلًا للقراءة. الصق التفاصيل يدويًا.'));
   return text.trim()
  }finally{await task.destroy()}
 }
 function collect(x,k,value,locale){
  const field=MODEL.collections.find(c=>c.key==='experiences').fields.find(f=>f.key===k)||{max:k==='seoTitle'?100:200};
  if(!value.trim())throw Error(L('Enter a value or deselect the field.','أدخل قيمة أو ألغِ تحديد الحقل.'));
  if(field.max&&value.length>field.max)throw Error(L(labels[k][0],labels[k][1])+' · '+L('Maximum ','الحد الأقصى ')+field.max);
  if(k==='category'){
   const c=doc.collections.productCategories.find(c=>[c.id,c.title.en,c.title.ar].some(v=>v&&clean(v)===clean(value)));
   if(!c)throw Error(L('Choose an existing category.','اختر تصنيفًا موجودًا.'));return c.id
  }
  if(k==='slug'){
   if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)||doc.collections.experiences.some(t=>t!==x&&t.slug===value))throw Error(L('Check URL slug and uniqueness.','راجع مسار الرابط وتأكد من عدم تكراره.'));
   return value
  }
  if(k==='mapLink'){if(!/^https:\/\/\S+$/i.test(value))throw Error(L('Use an HTTPS map link.','أدخل رابط خريطة آمنًا.'));return value}
  const translated=(obj,s)=>({en:'',ar:'',...obj,[locale]:s});
  if(!lists.includes(k))return translated(x[k],value);
  const lines=value.split('\n').map(plain).filter(Boolean);
  if(!lines.length||lines.length>field.maxItems)throw Error(L('Check list length','راجع عدد العناصر')+' · '+field.maxItems);
  const out=lines.map((line,i)=>{
   const old=x[k]?.[i]||{id:crypto.randomUUID()};
   if(k!=='itinerary'){
    if(line.length>field.fields[0].max)throw Error(L('Shorten this line','اختصر السطر')+' · '+line.slice(0,32));
    return {...old,text:translated(old.text,line)}
   }
   const time=line.match(/^(\d{1,2}:\d\d(?:\s*[AP]M)?)\s*[–—|-]?\s*/i);
   const [title,...description]=line.slice(time?.[0].length||0).split(/\s+[–—|-]\s+/);
   if(!title||title.length>120||description.join(' ').length>600)throw Error(L('Check itinerary title or description.','راجع اسم محطة البرنامج أو وصفها.'));
   return {...old,time:time?.[1]||old.time||'',title:translated(old.title,title),text:translated(old.text,description.join(' '))}
  });
  const other=locale==='ar'?'en':'ar';
  for(const old of (x[k]||[]).slice(out.length))if(old.text?.[other]||old.title?.[other])out.push({...old,text:translated(old.text,''),...(old.title?{title:translated(old.title,'')}:{})});
  return out
 }

 // Shared data is independent of the language of the source. Preserve evidence for conflicts.
 const labels={...names,booking:['Booking mode','نوع الحجز'],minutes:['Duration · minutes','المدة بالدقائق'],adult:['Adult / base price · AED','سعر البالغ أو السعر الأساسي · درهم'],child:['Child · AED','الطفل · درهم'],infant:['Infant · AED','الرضيع · درهم'],boat:['Private boat · AED','القارب الخاص · درهم'],marketPrice:['Market price · AED','سعر السوق · درهم'],days:['Operating days','أيام التشغيل'],seats:['Capacity per departure','السعة لكل موعد'],minGuests:['Minimum guests','الحد الأدنى للضيوف'],departures:['Departures · 24h','مواعيد الانطلاق · ٢٤ ساعة'],policy:['Refund policy','سياسة الإلغاء'],buffer:['Turnaround · minutes','وقت التجهيز بالدقائق'],seoTitle:['Search title','عنوان البحث'],seoDescription:['Search description','وصف البحث'],imageAlt:['Cover photo description','وصف صورة الغلاف']};
 const numeric=['adult','child','infant','boat','marketPrice','seats','minGuests','buffer'];
 const ops=[...numeric,'days','departures'];
 const arabic=/[\u0621-\u064a]/,langOf=(s,fallback='en')=>(s.match(/[\u0621-\u064a]/g)||[]).length>=(s.match(/[a-z]/gi)||[]).length*.45&&arabic.test(s)?'ar':/[a-z]/i.test(s)?'en':fallback;
 const digits=s=>s.normalize('NFKC').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g,'').replace(/[٠-٩۰-۹]/g,v=>String(v.charCodeAt(0)&15)).replace(/٫/g,'.').replace(/(\d)[,٬](?=\d{3}(?:\D|$))/g,'$1');
 const week=[/\bsun(?:day)?s?\b|الاحد/,/\bmon(?:day)?s?\b|الاثنين|الاتنين/,/\btue(?:sday)?s?\b|الثلاثاء|التلات/,/\bwed(?:nesday)?s?\b|الاربعاء|الاربع/,/\bthu(?:rsday)?s?\b|الخميس/,/\bfri(?:day)?s?\b|الجمعه|الجمعة/,/\bsat(?:urday)?s?\b|السبت/];
 const dayNames=()=>L(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت']);
 const times=s=>Array.from(s.matchAll(/(?<![\d:])(\d{1,2})(?::([0-5]\d))?\s*(am|pm|صباحا?|مساء|ص|م)?(?![\da-z\u0621-\u064a:])/gi),m=>{
   let h=+m[1],half=m[3]?.toLowerCase();if(h>23||(!m[2]&&!half)||half&&(!h||h>12))return '';
   if(half)h=h%12+(/^(pm|م)/.test(half)?12:0);return String(h).padStart(2,'0')+':'+(m[2]||'00')
 }).filter(Boolean);
 function minutes(s){
  const v=clean(digits(s)).replace(/ساعتين|ساعتان/,'2 ساعة').replace(/ساعة ونصف|ساعة ونص/,'1.5 ساعة')
   .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g,k=>'zero one two three four five six seven eight nine ten'.split(' ').indexOf(k))
   .replace(/(ثلاث|اربع|خمس|ست|سبع|ثمان|تسع|عشر)(?= ساعات)/g,k=>3+'ثلاث اربع خمس ست سبع ثمان تسع عشر'.split(' ').indexOf(k));
  const h=v.match(/(\d+(?:\.\d+)?)\s*[- ]?(?:hours?\b|hrs?\b|h\b|ساعات|ساع[ةه])/),m=v.match(/(\d+)\s*(?:minutes?\b|mins?\b|دقائق|دقيقة|دقايق)/);
  const n=+(h?.[1]||0)*60+ +(m?.[1]||0)+(/ساعات ونص|ساعات ونصف/.test(v)?30:0);
  return n>0&&n<1440&&Number.isInteger(n)?n:0
 }
 const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
 const stamp=t=>+t.slice(0,2)*60+ +t.slice(3);
 const duration=(n,ar)=>n%60===0?(ar?n===60?'ساعة':n===120?'ساعتان':n/60+(n<=600?' ساعات':' ساعة'):n/60+(n===60?' hour':' hours')):n+(ar?' دقيقة':' minutes');
 const sample=`Island Escape | رحلة الجزر
Enjoy a swim and a picnic on a quiet island off Abu Dhabi.
استمتع بالسباحة والغداء على جزيرة هادئة قبالة أبوظبي.
Runs every day. Departs at 09:00 and 14:00. Duration 4 hours. Up to 10 guests.
Adults AED 350, children AED 175, infants free. Non-refundable.
السعر يشمل الغداء والمياه. لا يشمل التوصيل. نقطة التجمع مرسى البطين.
Includes lunch and water. Transfers not included. Meet at Al Bateen Marina.`;
 const isNew=x=>!x.published&&(!x.slug||x.slug==='new-'+x.id)&&(!x.title?.en||x.title.en==='New product');
 const cleanLine=s=>plain(s).replace(/[.!؟。،,;؛]+$/,'').trim();
 function analyse(raw,categories=doc.collections.productCategories){
  if(raw.length>120000)throw Error(L('Use a shorter document.','استخدم مستندًا أقصر.'));
  const common={},body={en:{},ar:{}},other=[],notes=[],evidence={},paragraphs={en:[],ar:[]},seen={};
  const add=(k,v,line)=>{
   if(v==null||v==='')return;
   const set=common[k]??=[]; v=String(v);if(!set.includes(v))set.push(v);
   (evidence[k]??=[]).push(line)
  };
  const put=(k,v,lc,source=v)=>{
   v=plain(v);if(!v)return;
   if(['category','slug','mapLink'].includes(k)){
    if(k==='category'){
     const cat=categories.find(c=>[c.id,c.title.en,c.title.ar].some(a=>a&&clean(a)===clean(cleanLine(v))));
     if(!cat){other.push(source);return}v=cat.id
    }
    add(k,v,source);return
   }
   const z=body[lc];if(z[k]===v)return;
   if(z[k]&&['title','duration','languages','meetingPoint','seoTitle','seoDescription','imageAlt'].includes(k)){other.push(source);notes.push(L('Check repeated fields','راجع الحقول المكررة')+' · '+source);return}
   z[k]=z[k]?z[k]+'\n'+v:v
  };
  const tags=new Map(index);
  for(const [k,words] of Object.entries({seoTitle:['seo title','meta title','عنوان البحث'],seoDescription:['seo description','meta description','وصف البحث'],imageAlt:['image alt','alt text','وصف الصورة'],category:['نوع النشاط','الفئه'],title:['اسم النشاط','الاسم','product'],included:['included services','inclusion','يشمل العرض'],excluded:['غير شامل السعر','لا تشمل الرحلة','exclusion'],bring:['please bring','احضر'],meetingPoint:['meet at','التجمع']}))for(const w of words)tags.set(clean(w),k);
  let section='',last='en',moneyContext=false;
  const chunks=digits(raw)
    .replace(/[,،]\s*(?=(?:non[- ]?refundable|fully refundable|free cancellation|cancellation|available |runs |daily\b|every day|departure|departs |duration|capacity|up to |minimum |maximum |buffer|متاح|يوميا|كل يوم|السعة|المدة|غير قابل|غير قابلة|سياسة الإلغاء|الانطلاق|وقت التجهيز|الحد الأدنى|تبدأ|مدة الرحلة))/gi,'\n')
    .replace(/^([^\n]{1,100})\s+(?=اسم الرحلة[:：]|Trip name[:：]|Product name[:：])/gim,'$1\n')
    .replace(/(Adults?|Children|Child|Infants?|الكبار|الأطفال|الرضع)\s*\n\s*(?=(?:AED\s*)?\d+(?:\s*(?:درهم|AED))?\s*(?:\n|$))/gi,'$1 ')
    .replace(/(?<=[.?!])\s+(?=\d)/g,'\n')
    .replace(/([a-z])(?:\s+[–—-]\s+|\s*\/\s*)(?=[\u0621-\u064a])/gi,'$1\n')
    .replace(/([\u0621-\u064a])(?:\s+[–—-]\s+|\s*\/\s*)(?=[a-z])/gi,'$1\n')
    .replace(/[,،]\s*(?=excludes?\b|includes?\b|not included|meet at|bring\b|لا يشمل|ولا يشمل|يشمل|التجمع |يرجى )/gi,'\n')
    .replace(/،?\s+ولا يشمل/g,'\nلا يشمل')
    .replace(/\r/g,'\n').replace(/[ \t]+/g,' ').replace(/([a-z])-\n([a-z])/g,'$1$2')
    .split(/\n|\s*[|•▪]\s*|\s+\/\s+(?=[\u0621-\u064a])|(?<=[\u0621-\u064a])\s+\/\s+(?=[a-z])|(?<=[.!?؟])\s+(?=[^\d])|[;؛]+/i);
  for(const piece of chunks){
   const line=plain(piece).replace(/^ولا يشمل/,'لا يشمل');if(!line)continue;
   if(line.length>2000){other.push(line);continue}
   if(/^(?:english|arabic|العربية|انجليزي|الإنجليزية|عربي|en|ar|page \d+(?: of \d+)?|\d+)[: ]*$/i.test(line)){section='';continue}
   const m=line.match(/^(.{1,45}?)(?:\s*[:：]\s*|\s+[–—-]\s+)(.*)$/);
   const key=tags.get(clean(line.replace(/[?:：؟]+$/,'')))||m&&tags.get(clean(m[1]));
   const value=key?m?.[2]||'':line;
   if(key){section=key;last=langOf(m?.[1]||line);moneyContext=false;if(!value)continue}
   const lc=langOf(value,last);
   if(!key&&lc!==last&&section&&body[last]?.[section]&&!body[lc].title&&!/^\d/.test(line))section='';
   last=lc;
   if(key&&key!=='duration'){
    put(key,value,lc,line);if(!lists.includes(key)&&key!=='details')section='';continue
   }
   const t=clean(cleanLine(line));let used=false;
   if(!key&&((section==='languages'&&/english|arabic|عربي|انجليزي/.test(t))||['mapLink','slug','category'].includes(section))){
    put(section,line,lc);section='';continue
   }
   if(!key&&/^((available|open|operates?|runs?)\s+)?(?:on\s+)?weekdays?(?: only)?$/.test(t)){add('days','1,2,3,4,5',line);section='';continue}
   if(/^(available|open|operates?|runs?|المواعيد|متاح|متاحة)?\s*(?:on )?(?:weekends?(?: only)?|نهاية الاسبوع|عطلة نهاية الاسبوع)$/.test(t)){other.push(line);section='';continue}
   function field(k,v){add(k,v,line);used=true}
   if(/^(?:arabic|english)(?:\s*(?:and|&|,|\/)\s*(?:arabic|english))?$|^(?:العربية|الانجليزية|العربي|الانجليزي)(?:\s*(?:و|،|\/)\s*(?:العربية|الانجليزية|العربي|الانجليزي))?$/.test(t)){
    put('languages',cleanLine(line),lc);section='';continue
   }
   if(/^(?:book(?:ing)? on request|request only|on request|الدفع عند الطلب|الحجز عند الطلب|الحجز بالطلب)$/.test(t)){field('booking','inquiry');continue}
   if(/^(?:prices?|pricing|rates?|الاسعار|التسعير)(?:\s*\(?aed\)?)?[: ]*$/.test(t)){section='';moneyContext=true;continue}
   if(/^(?:availability|cancellation policy|policy|سياسة الالغاء|الاتاحة)[: ]*$/.test(t)){section='';moneyContext=false;continue}
   if(!/^\d{1,2}:\d\d\s*(am|pm|ص|م)?\s*(departure|departure time|انطلاق|مغادرة)$/i.test(t)&&/^\d{1,2}:\d\d\s*[-–—]?\s*[a-z\u0621-\u064a]/i.test(line)&&!/^(\d{1,2}:\d\d)\s*(am|pm)\s*$/i.test(line)){put('itinerary',line,lc);section='itinerary';continue}
   const map=line.match(/https:\/\/(?:maps\.app\.goo\.gl|maps\.google\.[a-z.]+|(?:www\.)?google\.[a-z.]+\/maps|goo\.gl\/maps)\/[^\s]+/i);
   if(map)field('mapLink',cleanLine(map[0]));
   const conditional=/\b(?:if|when|within|before|after|until|unless|except|up to|only|hours?|hrs?|days?)\b|عند|في حال|ساعة|ساعات|ايام|\b(?:if|within|before|after|until|unless|except|up to)\b.{0,15}\d+\s*(?:hour|day|hr)|%|٪|قبل|خلال|بعد|باستثناء/.test(t);
   if(/non[- ]?refundable|no refunds?|غير قابل[ةه]? (?:للاسترداد|للرد|للاسترجاع)|لا (?:يمكن استرداد|يوجد استرداد)|لا يسترد|مفيش استرجاع/.test(t)){if(conditional)other.push(line);else field('policy','none');used=true}
   else if(/fully refundable|full refund|free cancellation|استرداد كامل|الغاء مجاني|قابل[ةه]? للاسترداد بالكامل/.test(t)){if(conditional)other.push(line);else field('policy','full');used=true}
   if(used&&/غاء|refund|استرداد|استرجاع|cancell|لا يسترد/.test(t)){section='';continue}
   if(/refund|cancell|الالغاء|استرداد|غرامة/.test(t)){other.push(line);section='';continue}
   const noDuration=/cancel|refund|before|prior|الغاء|استرداد|قبل|arrive|الحضور/.test(t);
   const mins=!noDuration&&minutes(t);
   if(mins){
    if(/buffer|turnaround|تجهيز|استراحة بين/.test(t))field('buffer',mins);
    else {field('minutes',mins);if(key==='duration'||section==='duration'){section=''}}
   }else if(key==='duration'){put('duration',value,lc);section='';continue}
   const cap=t.match(/(?:up to|capacity|maximum|max\.?(?=\s)|بحد اقصي|اقصي عدد|السعة|سعة|تسع|لحد|حد اقصي)\s*(?:of |is |[:=]|لـ?)?\s*(\d{1,3})\b/)||t.match(/(\d{1,3})\s*(?:seats?|places|مقعد|مقاعد|اشخاص كحد اقصي|افراد بحد اقصي)/);
   if(cap&&!/^\s*(?:hours?|days?|minutes?|ساعات|ساعة|دقيقة)/.test(t.slice(cap.index+cap[0].length)))field('seats',cap[1]);
   const min=t.match(/(?:minimum(?: of)?|min\.?|بحد ادني|الحد الادني|حد ادني)\s*[:=]?\s*(\d{1,3})\s*(guests?|people|passengers?|persons?|افراد|اشخاص|ضيوف|ركاب|$)/);
   if(min)field('minGuests',min[1]);
   const isOperating=/daily|every ?day|every day of the week|all (?:week|days|7 days)|7 days a week|يوميا|كل يوم|كل ايام الاسبوع|طوال الاسبوع|كل الاسبوع|طول الاسبوع|جميع ايام الاسبوع/.test(t);
   const ds=week.map((r,i)=>r.test(t)?i:-1).filter(i=>i>=0);
   if(isOperating||ds.length){
    const except=/except|ما عدا|عدا|باستثناء|الا /.test(t);
    if(ds.length===2&&/[-–]| to | through | الي | حتي /.test(t)){
     const start=t.search(week[ds[0]])<t.search(week[ds[1]])?ds[0]:ds[1],end=ds.find(d=>d!==start);
     for(let d=(start+1)%7;d!==end;d=(d+1)%7)ds.push(d)
    }
    if(except&&!ds.length||/closed|مغلق|not available|غير متاح/.test(t))other.push(line);
    else field('days',(except||isOperating?[0,1,2,3,4,5,6].filter(n=>!except||!ds.includes(n)):ds.sort()).join(','));
    used=true
   }
   if(/departure|depart[s ]|sail[s ]|start(?:s| time)|leaves? at|الانطلاق|انطلاق|تتحرك|بتطلع|تبدا|تبدأ|التحرك|المغادرة|المواعيد|الساعة|مواعيد/.test(t)&&!noDuration){
    const ts=times(t);if(ts.length){
     const range=ts.length===2&&/\d(?:\s*(?:am|pm|ص|م))?\s*(?:–|-|to|الي|حتي)\s*\d/.test(t);
     field('departures',range?ts.join('–'):[...new Set(ts)].sort().join(', '))
    }
   }
   const foreign=/\b(?:usd|eur|egp|gbp|sar|qar)\b|[$£€]|ريال|جنيه|دولار/.test(t);
   const wordsInRate=v=>/adult|child|infant|بالغ|طفل|اطفال|رضيع/.test(v);
   const money=/aed|درهم|د\.?\s?ا\.?م|price|rates?|السعر|سعر|اسعار|بسعر/.test(t);
   const role=/(?:per |ل(?:ل)?)?(?:adult[s]?|child(?:ren)?|kids?|infants?|bab(?:y|ies)|person|guest|private (?:boat|cruise|charter)|boat|market price|بالغين|بالغ|كبار|اطفال|طفل|الرضع|رضيع|شخص|فرد|المركب الخاص|القارب الخاص|القارب بالكامل|سعر السوق)/gi;
   
   if(foreign){other.push(line);used=true}
   else for(const rawBit of t.split(/[,،]|\s+(?:and|و)\s+|\s+و(?=ال|لل)|\s*\/\s*(?=(?:aed|\d+ (?:aed|درهم)|child|infant|adult))/)){
    const bit=rawBit.replace(/\(\s*(?:ages?\s*)?(\d{1,2})\s*(?:[–-]\s*(\d{1,2})|\+)\s*\)/g,(m,lo,hi)=>{
     const ok=/adult|بالغ|كبار/.test(rawBit)&&+lo===12&&!hi||/child|kids?|طفل|اطفال/.test(rawBit)&&+lo===2&&+hi===11||/infant|رضيع/.test(rawBit)&&+lo===0&&+hi===1;
     return ok?' ':m
    });
    if(rawBit.includes('(')&&bit.includes('(')&&/\d/.test(bit)&&(money||wordsInRate(bit))){other.push(line);continue}
    const words=Array.from(bit.matchAll(role));const cur=moneyContext||money||/free|مجان/.test(bit);
    if(!(words.length||cur)||/:\d\d|\d\s*(?:hrs?|hour|ساع|دقائق|minutes?)|%|٪/.test(bit))continue;
    const kind=v=>/child|kid|طفل|اطفال/.test(v)?'child':/infant|bab|رضيع|رضع/.test(v)?'infant':/boat|private|القارب|المركب/.test(v)?'boat':/market|السوق/.test(v)?'marketPrice':'adult';
    const tokens=[...bit.matchAll(/\bfree\b|مجانا?|(?<![\d.])\d{1,6}(?:\.\d{1,2})?(?![\d.])/g)];
    if(!tokens.length||!cur&&!/adult|child|infant|بالغ|طفل|اطفال|كبار|رضيع/.test(bit))continue;
    if(!words.length&&(!/aed|درهم|price|سعر|اسعار/.test(bit)||tokens.length!==1))continue;
    if(!cur&&/guests|seats|people|اشخاص|مقاعد|سعة/.test(bit))continue;
    if(!words.length&&!/aed|درهم|سعر|price|اسعار/.test(bit))continue;
    if(tokens.length!==Math.max(1,words.length)){if(cur&&words.length)other.push(line);continue}
    if(!words.length&&/capacity|up to|خصم|deposit|minimum|سعة|تجهيز/.test(bit))continue;
    for(const [i,token] of tokens.entries()){
     const k=kind(words[i]?.[0]||''),num=Number(token[0])||0;
     if(!num&&!['child','infant'].includes(k))continue;
     if(!words.length&&/meal|extra|transfer|deposit|discount|per group|group rate|دفعة|عربون|نقل|وجبة|توصيل|اضافي/.test(bit)){other.push(line);continue}
     if(/(?:مقعد|مقاعد|capacity|up to|minimum|max|سعة|الحد الادني|المدة)/.test(bit))continue;
     field(k,num);
    }
   }
   if(used){
    if(mins&&!section&&!body[lc].title&&/\b(?:cruise|tour|charter)\b|رحلة .*(?:غروب|جزيرة|جزر|عشاء|صيد)/.test(t)&&line.split(' ').length<=10&&!/[.!؟]$/.test(line)){put('title',line,lc);section='';continue}
    if(mins&&!key&&!/buffer|تجهيز|استراحة|تحرك|departure|depart|تبدأ|تبدا/.test(t)&&line.split(' ').length>5)paragraphs[lc].push(line);
    section='';continue
   }
   if(/^(?:pricing|prices?|rates?|الاسعار|التسعير)/.test(t)||/\b(?:aed|nonrefundable|usd)\b|درهم|%(?:\s|$)/.test(t)){other.push(line);section='';continue}
   const special=[
    ['excluded',/^(?:not included|excludes?|does not include|price excludes|لا تشمل الرحلة|لا تشمل|لا يشمل السعر|لا يشمل|غير شامل|غير مشمول|السعر لا يشمل)\s*[:\-]?\s+(.+)/i],
    ['included',/^(?:includes?|price includes|the price includes|we provide|يشمل السعر|يشمل|السعر يشمل|تشمل الرحلة|شامل|تشمل)\s*[:\-]?\s+(.+)/i],
    ['excluded',/^(.+?)\s+(?:(?:are|is) )?(?:not included|excluded|غير مشمول(?:ة)?)\.?$/i],
    ['included',/^(.+?)\s+(?:(?:are|is) )?(?:included|مشمول(?:ة)?)\.?$/i],
    ['meetingPoint',/^(?:meet (?:us )?at|meeting point(?: is)?|depart(?:s)? from|التجمع (?:في|عند)|مكان التجمع|نقطة التجمع|نقطة الالتقاء|نتقابل في)\s+(.+)/i],
    ['bring',/^(?:please bring|bring|remember to bring|احضر|أحضر|يرجى إحضار|هات معاك)\s+(.+)/i],
    ['knowBefore',/^((?:please arrive|arrive|check in|guests must|يرجى الحضور|الحضور|لا تنس|يجب|يرجى الوصول).+)/i],
    ['highlights',/^(?:highlights? include|activities include|enjoy activities like|الأنشطة تشمل|من أبرز الأنشطة)\s+(.+)/i],
    ['title',/^(?:the trip is called|our trip is called|اسم الرحلة|اسم المنتج|الرحلة اسمها|اسم الرحلة هو|اسمها)\s+(.+)/i]
   ];
   const found=special.find(([,r])=>r.test(line));
   if(found){put(found[0],cleanLine(line.match(found[1])[1]),lc);section='';continue}
   if(key||section){put(section,value,lc);if(!lists.includes(section)&&section!=='details')section='';continue}
   if(m&&!/https?:/i.test(line)||foreign||/\d|اسعار|الالغاء|cancellation|^https?:/.test(t)){other.push(line);continue}
   if(!body[lc].title&&!seen[lc]&&line.length<=100&&!/[.?!]$/.test(line)&&line.split(/\s+/).length<=11){put('title',line,lc)}
   else paragraphs[lc].push(line);
   seen[lc]=true
  }
  for(const lc of ['en','ar']){
   const obj=body[lc],parts=paragraphs[lc];
   if(parts.length){obj.details=[obj.details,...parts].filter(Boolean).join('\n');if(!obj.summary&&parts[0].length<=300)obj.summary=parts[0]}
  }
  if(!common.category){
   const h=clean([body.en.title,body.ar.title].filter(Boolean).join(' '));
   const guess=[[/fishing|صيد/,'fishing'],[/safari|سفاري/,'safari'],[/sunset|dinner|غروب|عشاء/,'dining'],[/island|جزير|الجزر/,'cruises']].filter(([p,k])=>p.test(h)&&categories.some(c=>c.id===k));
   if(guess.length===1)add('category',guess[0][1],L('Suggested from title','اقتراح من الاسم'))
  }
  return {body,common,evidence,notes,other:[...new Set(other)]}
 }


 function prepare(x,fields,hasOptions=false){
  // Assemble the entire draft before touching the editor.
  const y=structuredClone(x),pending={},schedule={...(y.importSchedule||{})};
  for(const [path,raw] of Object.entries(fields)){
   const [k,lc]=path.split('.'),v=String(raw).trim();
   if(!v||!Object.hasOwn(labels,k))throw Error(L('Check the selected fields.','راجع الحقول المحددة.'));
   if(hasOptions&&ops.includes(k))throw Error(L('Edit existing rates and schedules from Options.','عدّل أسعار ومواعيد الخيارات الحالية من الخيارات.'));
   if(lc){if(!['ar','en'].includes(lc))throw Error('Language');y[k]=collect(y,k,v,lc);continue}
   if(numeric.includes(k)||k==='minutes'){
    const a=digits(v),integer=['seats','minGuests','minutes','buffer'].includes(k);
    if(!/^\d+(?:\.\d{1,2})?$/.test(a)||integer&&!Number.isInteger(+a)||+a>(integer?['minutes','buffer'].includes(k)?1439:999:100000)||+a<(!['buffer','infant','child'].includes(k)?1:0))throw Error(L('Check ','راجع ')+L(...labels[k]));
    pending[k]=+a
   }else if(k==='booking'){
    if(v!=='inquiry')throw Error('Request booking only');y.booking=v
   }else if(k==='policy'){
    if(!['full','none'].includes(v))throw Error(L('Review cancellation terms.','راجع سياسة الإلغاء.'));
    y.refundPolicy={type:v,rules:[{hours:48,fee:0},{hours:24,fee:50},{hours:12,fee:75}],late:100};
    y.cancellation={en:SFPlan.policyText(y.refundPolicy),ar:SFPlan.policyText(y.refundPolicy,true)}
   }else if(k==='days'){
    const ds=v.split(',');if(ds.some(n=>!/^[0-6]$/.test(n)))throw Error(L('Check operating days.','راجع أيام التشغيل.'));y.days=[...new Set(ds.map(Number))].sort()
   }else if(k==='slug'){y.slug=collect(x,k,v,'en')}
   else if(k!=='departures')y[k]=collect(y,k,v,'en')
  }
  if(!('slug' in fields)&&(!x.slug||x.slug==='new-'+x.id)&&y.title?.en&&y.title.en!=='New product'){
   const root=y.title.en.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,72).replace(/^-|-$/g,'');
   if(root){let next=root,i=2;while(doc.collections.experiences.some(it=>it.id!==x.id&&it.slug===next))next=root+'-'+i++;y.slug=next}
  }
  if(pending.seats)y.seats=y.maxGuests=pending.seats;
  if(pending.minGuests)y.minGuests=pending.minGuests;
  if(y.minGuests>y.maxGuests)throw Error(L('Minimum group size exceeds capacity.','الحد الأدنى أكبر من السعة.'));
  if(pending.minutes){
   schedule.minutes=pending.minutes;
   for(const lc of ['en','ar'])if(!fields['duration.'+lc])y.duration={...y.duration,[lc]:duration(pending.minutes,lc==='ar')}
  }
  if(pending.buffer!=null)schedule.buffer=pending.buffer;
  if(pending.boat)schedule.boat=pending.boat;
  if(fields.departures){
   const bad=()=>{throw Error(L('Use unique departures in 24-hour time, e.g. 09:00, 14:00.','استخدم مواعيد مختلفة بنظام ٢٤ ساعة مثل 09:00, 14:00.'))};
   const list=digits(fields.departures).split(/[,،\n]+/).map(a=>{
    const row=a.trim().split(/\s*[-–]\s*/);if(row.length>2||row.some(t=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)))bad();
    const [time,end='']=row;
    if(end&&end<=time)bad();
    const n=stamp(time)+(schedule.minutes||0);
    if(schedule.minutes&&(n>=1440||end&&n!==stamp(end)))throw Error(L('Check departure duration and return time.','راجع مدة الرحلة وموعد العودة.'));
    return {id:crypto.randomUUID(),time,end:end||((schedule.minutes&&n<1440)?clock(n):'')}
   }).sort((a,b)=>a.time.localeCompare(b.time));
   if(list.length>48||new Set(list.map(t=>t.time)).size!==list.length)bad();
   if(list.some((row,i)=>i&&list[i-1].end&&stamp(row.time)<stamp(list[i-1].end)+(schedule.buffer||0)))throw Error(L('Departures overlap. Check duration and turnaround.','المواعيد متداخلة. راجع المدة والتجهيز.'));
   y.departures=list;schedule.generated=true
  }
  if(Object.keys(schedule).length)y.importSchedule=schedule;
  if(pending.marketPrice)y.marketPrice=pending.marketPrice;
  if(pending.adult)y.price=pending.adult;
  const preset=MODEL.collections.find(c=>c.key==='experiences').fields.find(f=>f.key==='pricing').presets;
  const tiers=['adult','child','infant'];
  if(tiers.some(k=>pending[k]!=null)){
   if(!pending.adult&&!y.price&&!y.pricing?.some(a=>a.id==='adult'))throw Error(L('Include the adult price before adding child rates.','اختَر سعر البالغ قبل إضافة أسعار الأطفال.'));
   const rows=y.pricing||[];
   if(rows.length||pending.child!=null||pending.infant!=null){
    if(!pending.adult&&!rows.length)pending.adult=y.price;
    tiers.forEach((k,i)=>{
     if(pending[k]==null)return;
     const existing=rows.find(a=>a.id===k||a.label?.en?.toLowerCase()===k);
     if(existing)existing.price=pending[k];else rows.push({...structuredClone(preset[i].values),id:k,price:pending[k]})
    });
    if(rows.length>6||rows.some((r,i)=>rows.slice(i+1).some(b=>r.ageMin<=(b.ageMax||120)&&b.ageMin<=(r.ageMax||120))))throw Error(L('Check guest ages and existing rates.','راجع تداخل الأعمار والأسعار الحالية.'));
    y.pricing=rows
   }
  }
  return y
 }
 const bilingual=['title','summary','details','highlights','itinerary','included','excluded','knowBefore','bring','meetingPoint','languages','duration','seoTitle','seoDescription','imageAlt'];
 function previous(x,k,lc){
  if(lc)return Array.isArray(x[k])?x[k].map(i=>i.title?.[lc]||i.text?.[lc]).filter(Boolean).join(' · '):x[k]?.[lc]||'';
  if(k==='departures')return x.departures?.map(v=>v.time).join(', ');
  if(k==='days')return x.days?.map(d=>dayNames()[d]).join(' · ');
  if(k==='policy')return x.refundPolicy?.type||x.cancellation?.[I18N.lang]||x.cancellation?.en||'';
  if(k==='minutes')return x.duration?.en||x.duration?.ar||'';
  if(k==='boat'||k==='buffer')return x.importSchedule?.[k];
  if(k==='seats')return x.seats||x.maxGuests;
  if(['adult','child','infant'].includes(k))return x.pricing?.find(v=>v.id===k||v.label?.en?.toLowerCase()===k)?.price??(k==='adult'?x.price:'');
  return x[k]
 }
 function open(x){
  const f=SFStudio.dialog(L('Import a trip','استيراد رحلة'),`<div class="im-source">
   <p class="im-intro">${L('One trip per import. Paste your brief in English, Arabic or both. No template needed.','رحلة واحدة في كل مرة. الصق وصفها بالعربي أو الإنجليزي أو باللغتين بأي ترتيب من غير نموذج محدد.')}</p>
   <label class="im-file">${L('Choose a searchable PDF','اختَر ملف PDF نصيًا')}<input type="file" accept=".pdf,application/pdf" name="pdf"><small>${L('Up to 12 MB and 40 pages. Read on this device.','حتى ١٢ ميجابايت و٤٠ صفحة. تتم القراءة على هذا الجهاز.')}</small></label>
   <div class="sx-line"><b>${L('Trip brief','وصف الرحلة')}</b><button type="button" data-sample-text>${L('Try an example','جرّب مثالًا')}</button></div>
   <textarea name="source" dir="auto" rows="8" maxlength="120000" aria-label="${L('Trip brief','وصف الرحلة')}" placeholder="${E(sample.split('\n').slice(0,4).join('\n'))}"></textarea>
   <button type="button" class="primary" data-read>${L('Review draft','مراجعة المسودة')} →</button></div>
   <div class="im-review" hidden></div>`,async(form,z)=>{
    if(busy||review.hidden)throw Error(L('Review first.','راجع المحتوى أولًا.'));
    const fields={};for(const id of z.getAll('accept')){
     const v=z.get('v_'+id);
     if(!v?.trim()){const box=f.elements.namedItem('v_'+id);show(box.closest('[data-locale]')?.dataset.locale||active);box.focus();throw Error(L('Choose a value or uncheck the field.','اختَر قيمة أو ألغِ تحديد الحقل.'))}
     fields[id]=v
    }
    if(!Object.keys(fields).length)throw Error(L('Select a field first.','اختر حقلًا أولًا.'));
    const next=prepare(x,fields,SFStudio.hasOptions(x.id));
    Object.assign(x,next);lang=active;mark();panel();toast(L('Draft updated. Review before publishing.','تم تحديث المسودة. راجعها قبل النشر.'))
   },L('Apply to draft','اعتماد في المسودة'));
  f.closest('dialog').classList.add('im-dialog');
  const q=s=>f.querySelector(s),source=q('.im-source'),review=q('.im-review'),apply=q('[type=submit]'),go=q('[data-read]'),err=q('[role=alert]'),area=f.elements.source,reset=q('[data-sample-text]');
  let busy=false,active=lang||'en',lastSource='';
  apply.hidden=true;
  reset.onclick=()=>{if(!area.value.trim()||confirm(L('Replace this brief with the example?','استبدال النص الحالي بالمثال؟')))area.value=sample};
  f.elements.pdf.onchange=async()=>{
   const file=f.elements.pdf.files[0];if(!file)return;
   err.textContent=L('Reading…','جارٍ القراءة…');busy=go.disabled=reset.disabled=area.readOnly=f.elements.pdf.disabled=true;
   try{area.value=await pdf(file);err.textContent=''}catch(error){err.textContent=error.message+' · '+L('You can paste text instead.','يمكنك لصق النص يدويًا.')}finally{busy=go.disabled=reset.disabled=area.readOnly=f.elements.pdf.disabled=false;f.elements.pdf.value=''}
  };
  function show(lc){
   active=lc;
   for(const b of f.querySelectorAll('[data-switch]'))b.setAttribute('aria-pressed',String(b.dataset.switch===lc));
   for(const b of f.querySelectorAll('[data-locale]'))b.hidden=b.dataset.locale!==lc;
   for(const el of f.querySelectorAll('.im-evidence'))el.hidden=!el.querySelector('p:not([hidden])');
   q('.sx-main').scrollTop=0
  }
  function field(k,value,lc='',evidence=[]){
   const vals=Array.isArray(value)?value:[value],v=vals[0],id=k+(lc?'.'+lc:''),old=previous(x,k,lc),conflict=vals.length>1;
   const overwrite=old!==undefined&&old!==null&&old!==''&&!(isNew(x)&&(['days','seats','minGuests','title','slug'].includes(k)||old===0));
   const checked=!overwrite&&!conflict;
   const n='v_'+id,caption=L(...labels[k]);
   const select=(entries,chosen)=>`<select name="${n}" aria-label="${E(caption)}"><option value="">${L('Choose…','اختر…')}</option>${entries.map(([a,b])=>`<option value="${E(a)}" ${String(a)===chosen?'selected':''}>${E(b)}</option>`).join('')}</select>`;
   const print=value=>k==='policy'?value==='none'?L('Non-refundable','غير قابل للاسترداد'):L('Fully refundable','استرداد كامل'):k==='days'?value.split(',').map(i=>dayNames()[i]).join(' · '):value;
   const widget=k==='booking'?select([['inquiry',L('Request booking','طلب حجز')]],v):conflict?select(vals.map(v=>[v,print(v)]),''):k==='category'?select(doc.collections.productCategories.map(c=>[c.id,c.title[I18N.lang]||c.title.en]),v):k==='policy'?select(['full','none'].map(v=>[v,print(v)]),v):
   k==='days'?`<input type="hidden" name="${n}" value="${E(v)}"><div class="im-days">${dayNames().map((d,i)=>`<button type="button" aria-pressed="${v.split(',').includes(String(i))}" data-week="${i}">${d}</button>`).join('')}</div>`:
   `<textarea dir="${lc==='ar'?'rtl':lc?'ltr':'auto'}" name="${n}" aria-label="${E(caption)}" rows="${Math.max(1,Math.min(6,v.split('\n').length+Math.floor(v.length/72)))}">${E(v)}</textarea>`;
   return `<div class="im-row ${conflict?'ambiguous':''}"><label><input type="checkbox" name="accept" value="${id}" ${checked?'checked':''}> ${E(caption)}</label>${conflict?`<small>${L('Different values found. Choose one to include it.','لقينا قيم مختلفة. اختَر واحدة لاعتمادها.')}</small>`:''}
   ${overwrite?`<small dir="auto">${L('Current','الحالي')} · ${E(String(old).slice(0,120))}</small>`:''}${widget}
   ${evidence.length?`<details class="im-evidence"><summary>${L('Source','المصدر')}</summary>${[...new Set(evidence)].map(s=>`<p dir="auto" data-locale="${langOf(s)}">${E(s)}</p>`).join('')}</details>`:''}</div>`
  }
  go.onclick=()=>{
   err.textContent='';
   try{
    if(!area.value.trim())throw Error(L('Paste a brief or choose a PDF.','الصق وصفًا أو اختر ملفًا.'));
    if(lastSource!==area.value){
     const {body,common,evidence,notes,other}=analyse(area.value),locked=SFStudio.hasOptions(x.id);
     const shared=Object.keys(labels).filter(k=>common[k]&&!(locked&&ops.includes(k)));
     const conflicts=shared.filter(k=>common[k].length>1).length;
     for(const lc of ['en','ar']){
      const fields=body[lc];if(fields.title&&fields.title.length>100)notes.push(fields.title);
     }
     if(!shared.length&&!Object.keys(body.en).length&&!Object.keys(body.ar).length)throw Error(L('No clear fields found. Add the trip name and a short description.','لم نجد حقولًا واضحة. أضف اسم الرحلة ونبذة مختصرة.'));
     const langs=['en','ar'];active=Object.keys(body[active]).length?active:Object.keys(body.en).length?'en':'ar';
     const problems=[...new Set([...notes,...other,...(locked?ops.flatMap(k=>evidence[k]||[]):[])])];
     review.innerHTML=`<div class="im-top"><button type="button" data-back-source>← ${L('Edit source','تعديل المصدر')}</button><div class="im-switch">${langs.map(l=>`<button type="button" data-switch="${l}">${l==='en'?'English':'العربية'}</button>`).join('')}</div></div>
     <p class="im-intro">${L('Switch to check each language. One action saves checked fields in both.','بدّل اللغة للمراجعة. الاعتماد يحفظ الحقول المحددة في اللغتين معًا.')}</p>
     ${conflicts?`<p class="im-warning">${conflicts} · ${L('Conflicting fields left unchecked','حقول متعارضة لم يتم تحديدها')}</p>`:''}
     ${langs.map(l=>`<div data-locale="${l}"><h3>${L('Trip content','بيانات الرحلة')} · ${l==='ar'?'العربية':'English'}</h3>${bilingual.filter(k=>body[l][k]).map(k=>field(k,body[l][k],l)).join('')||`<p>${L('No content found in this language.','لا يوجد محتوى بهذه اللغة في المصدر.')}</p>`}</div>`).join('')}
     ${shared.length?`<h3>${L('Shared settings','الإعدادات المشتركة')}</h3>`:''}
     ${locked?`<p class="im-warning">${L('This trip has options. Edit their rates and departures in Pricing & availability.','الرحلة لها خيارات محفوظة. عدّل أسعارها ومواعيدها من الأسعار والإتاحة.')}</p>`:''}
     ${shared.some(k=>['child','infant'].includes(k))?`<small>${L('Default ages unless already set · Adult 12+ · Child 2–11 · Infant 0–1','الأعمار الافتراضية ما لم تُحدَّد سابقًا · بالغ ١٢+ · طفل ٢–١١ · رضيع ٠–١')}</small>`:''}
     ${shared.includes('boat')?`<p class="im-warning">${L('Private rates prefill a new boat option. Open Options to review and save it.','سعر القارب الخاص يجهّز خيارًا جديدًا. راجعه واحفظه من الخيارات.')}</p>`:''}
     ${shared.map(k=>field(k,common[k],'',evidence[k])).join('')}
     ${langs.map(l=>{const lines=problems.filter(a=>langOf(a)===l);return lines.length?`<details class="im-warning" data-locale="${l}"><summary>${L('Check source lines','سطور تحتاج مراجعة')} · ${lines.length}</summary>${lines.map(a=>`<p dir="auto">${E(a)}</p>`).join('')}</details>`:''}).join('')}`;
     lastSource=area.value
    }
    source.hidden=true;apply.hidden=review.hidden=false;show(active)
   }catch(e){err.textContent=e.message}
  };
  review.onclick=e=>{
   const d=e.target.dataset;
   if(d.switch)show(d.switch);
   if(d.backSource!=null){review.hidden=apply.hidden=true;source.hidden=false;err.textContent=''}
   if(d.week!=null){
    const row=e.target.closest('.im-row');e.target.setAttribute('aria-pressed',String(e.target.getAttribute('aria-pressed')!=='true'));
    row.querySelector('input[type=hidden]').value=[...row.querySelectorAll('[data-week][aria-pressed=true]')].map(b=>b.dataset.week).join(',');
    row.querySelector('[name=accept]').checked=true
   }
  };
  review.oninput=e=>{if(e.target.name?.startsWith('v_'))e.target.closest('.im-row').querySelector('[name=accept]').checked=!!e.target.value.trim()}
 }
 return {parse,collect,open,pdf,analyse,prepare,sample}
})();

