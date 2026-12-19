// Single source of truth for the product editor and publish API. Drafts can be incomplete.
function inspectTrip(x,items){
 const issues=[],check=(valid,step,key,en,ar)=>{if(!valid)issues.push({step,key,en,ar})};
 const positive=v=>Number.isSafeInteger(+v)&&+v>0,price=v=>v!==''&&v!=null&&Number.isFinite(+v)&&+v>=0;
 check(String(x.title?.en||'').trim(),0,'title','Enter the English trip name','أدخل اسم الرحلة بالإنجليزية');
 check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(x.slug||'')&&!items.some(y=>y!==x&&y.published!==false&&y.slug===x.slug),0,'slug','Use a unique URL with lowercase letters, numbers and hyphens','استخدم رابطًا فريدًا بحروف إنجليزية صغيرة وأرقام وشرطات');
 check(positive(x.minGuests)&&positive(x.maxGuests)&&+x.minGuests<=+x.maxGuests,1,'maxGuests','Check the minimum and maximum group size','راجع الحد الأدنى والأقصى للضيوف');
 check(x.booking!=='online'||(price(x.price)&&+x.price>0),1,'price','Set a price or switch to enquiries','حدد السعر أو اختر طلب الحجز');
 const ages=[];
 for(const [i,t] of (x.pricing||[]).entries()){
  const a=+t.ageMin,b=+t.ageMax||Infinity;
  check(price(t.price),1,'pricing|'+i+'|price','Check the traveller price','راجع سعر فئة المسافر');
  check(Number.isInteger(a)&&a>=0&&Number.isInteger(+t.ageMax)&&a<=b&&!ages.some(([l,r])=>l<=b&&r>=a),1,'pricing|'+i+'|ageMin','Check overlapping or invalid age ranges','راجع تداخل أو خطأ الفئات العمرية');
  ages.push([a,b]);
 }
 check(x.image,2,'image','Choose a cover photo','اختر صورة الغلاف');
 check(x.soldOut||x.days?.length,4,'days','Select operating days','اختر أيام الرحلة');
 const times=new Set(),validTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
 for(const [i,t] of (x.departures||[]).entries()){
  check(validTime(t.time)&&!times.has(t.time),4,'departures|'+i+'|time','Use a different time for each departure (HH:MM)','اختر موعد مغادرة صحيحًا وغير مكرر');
  check(!t.end||validTime(t.end)&&t.end!==t.time,4,'departures|'+i+'|end','Check the return time','راجع وقت العودة');
  times.add(t.time);
 }
 return issues
}
