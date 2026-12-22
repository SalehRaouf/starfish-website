// Pure inventory rules shared by the CMS, its visitor preview, and the booking server.
// All times are local Abu Dhabi times, [start,end), within one calendar day.
globalThis.SFPool=(()=>{
 const empty=()=>({version:0,configVersion:0,resources:[],services:[],options:[],bookings:[]});
 const check=(condition,message='Invalid details')=>{if(!condition)throw new Error(message)};
 const id=s=>typeof s==='string'&&!Object.hasOwn(Object.prototype,s)&&/^[a-zA-Z0-9_-]{1,90}$/.test(s);
 const date=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const time=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);
 const positive=n=>Number.isSafeInteger(n)&&n>0&&n<=100000;
 const amount=n=>Number.isFinite(n)&&n>=0&&n<10000000;
 const name=s=>typeof s==='string'&&s.trim().length>0&&s.length<=100;
 const list=a=>Array.isArray(a)&&a.length<=160;
 const unique=a=>new Set(a).size===a.length;
 const get=(rows,key)=>{const x=rows.find(r=>r.id===key);check(x,'Unknown record');return x};
 const covers=(r,d,start,end)=>r.windows.find(w=>w.from<=d&&d<=w.to&&w.start<=start&&w.end>=end);
 const overlap=(a,b)=>a.start<b.end&&b.start<a.end;

 const minute=t=>+t.slice(0,2)*60+(+t.slice(3));
 const clock=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 function schedule(from,to,duration,buffer,qty){
  check(time(from)&&time(to)&&from<to&&positive(duration)&&Number.isInteger(buffer)&&buffer>=0&&buffer<1440&&positive(qty),'Check working hours, duration and capacity');
  const slots=[];let t=minute(from);
  for(;t+duration<=minute(to);t+=duration+buffer){
   check(slots.length<160,'Too many departures');
   slots.push({start:clock(t),end:clock(t+duration),qty})
  }
  return {slots,skipped:t<minute(to)?clock(t):''}
 }
 const until=b=>clock(Math.min(1440,minute(b.end)+(b.buffer||0)));
 function validate(s){
  for(const k of ['resources','options','services']){
   check(list(s[k])&&unique(s[k].map(x=>x.id)),'Duplicate ID or too many records');
   for(const x of s[k]){
    check(id(x.id)&&name(x.name),'Enter a name');
    const slots=k==='resources'?x.windows:k==='options'?x.slots:null;
    if(k!=='services'){
     check(list(slots)&&slots.length,'Add at least one time slot');
     for(const [i,a] of slots.entries()){
      check(time(a.start)&&time(a.end)&&a.start<a.end&&positive(a.qty),'Check times and quantity');
      if(k==='resources'){
       check(date(a.from)&&date(a.to)&&a.from<=a.to,'Check the date range');
       check(!slots.slice(0,i).some(b=>b.from<=a.to&&a.from<=b.to&&overlap(a,b)),'Calendar windows overlap');
      }else check(!slots.slice(0,i).some(b=>a.start===b.start),'Duplicate departure');
     }
    }
    if(k==='resources')continue;
    check(list(x.needs)&&unique(x.needs.map(t=>t.resource)),'Choose each resource once');
    for(const t of x.needs){
     get(s.resources,t.resource);
     check(['booking','guest','unit'].includes(t.per)&&positive(t.units),'Check consumption');
    }
    if(k==='options'){
     check(Number.isInteger(x.buffer??0)&&(x.buffer??0)>=0&&(x.buffer??0)<1440,'Check buffer');
     if(x.bands){
      check(list(x.bands)&&x.bands[0]?.id==='adult'&&unique(x.bands.map(b=>b.id)),'Check guest categories');
      for(const [i,b] of x.bands.entries()){
       check(id(b.id)&&name(b.en)&&amount(b.price)&&Number.isInteger(b.lo)&&Number.isInteger(b.hi)&&b.lo>=0&&b.hi<=120&&b.lo<=b.hi,'Check ages and prices');
       check(!x.bands.slice(0,i).some(a=>a.lo<=b.hi&&b.lo<=a.hi),'Age ranges overlap')
      }
     }
     check(id(x.product)&&list(x.services)&&unique(x.services)&&['guest','booking'].includes(x.per),'Check option');
     check(x.days==null||Array.isArray(x.days)&&x.days.length&&unique(x.days)&&x.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6),'Select operating days');
     check(!x.from&&!x.to||date(x.from)&&date(x.to)&&x.from<=x.to,'Check sellable dates');
     check(amount(x.marketPrice??0)&&(!x.unitName||name(x.unitName)),'Check market price and unit name');
     check(!x.pricing||['person','item'].includes(x.pricing),'Check pricing model');
     if(x.pricing)check(x.per===(x.pricing==='item'?'booking':'guest'),'Capacity basis must match pricing');
     if(x.pricing==='item')check(positive(x.capacity)&&amount(x.price),'Check unit price and guest capacity');
     if(x.pricing==='person')check(amount(x.adult)&&amount(x.child)&&amount(x.infant),'Check passenger prices');
     x.services.forEach(key=>get(s.services,key));
    }else{
     check(amount(x.price??0)&&positive(x.max??1)&&Number.isInteger(x.min??0)&&(x.min??0)>=0&&(x.min??0)<=(x.max??1),'Check extra price or quantity')
    }
   }
  }
  for(const b of s.bookings.filter(b=>!b.cancelled)){
   const o=get(s.options,b.option);
   const slot=o.slots.find(a=>a.start===b.start);
   check(o.product===b.product&&slot?.end===b.end&&o.per===b.per,'Existing bookings use this departure');
   check(peak(s,b,null)<=slot.qty,'Option capacity already in use');
   for(const key of b.services)get(s.services,key);
   for(const use of b.uses){
    const w=covers(get(s.resources,use.resource),b.date,b.start,b.end);
    check(w&&peak(s,b,use.resource)<=w.qty,'Resource capacity already in use');
   }
  }
 }
 // A booking spanning two consecutive reservations only competes with the peak load.
 function peak(s,q,resource){
  const changes=new Map();
  const delta=(t,n)=>changes.set(t,(changes.get(t)||0)+n);
  for(const b of s.bookings){
   if(b.cancelled||b.date!==q.date||!(b.start<until(q)&&q.start<until(b)))continue;
   const n=resource?b.uses.find(x=>x.resource===resource)?.units:
    b.option===q.option&&b.start===q.start?b.qty:0;
   if(n){delta(b.start<q.start?q.start:b.start,n);delta(until(b)>until(q)?until(q):until(b),-n)}
  }
  let n=0,max=0;
  for(const t of [...changes.keys()].sort()){n+=changes.get(t);max=Math.max(n,max)}
  return max
 }
 function quote(s,q){
  const o=get(s.options,q.option),slot=o.slots.find(a=>a.start===q.start);
  check(date(q.date)&&slot&&positive(q.guests),'Choose date, time and guests');
  check(list(q.services)&&unique(q.services)&&q.services.every(k=>o.services.includes(k)),'Service not available');
  const units=q.units??1;
  check(positive(units)&&(o.pricing==='item'||units===1),'Check booked units');
  const amounts={};
  for(const k of o.services){
   const service=get(s.services,k),n=q.services.includes(k)?q.amounts?.[k]??1:0;
   check(Number.isInteger(n)&&n>=(service.min??0)&&n<=(service.max??1)&&(!q.services.includes(k)||n>0),'Check service quantity');
   if(n)amounts[k]=n
  }
  const eligible=(!o.days||o.days.includes(new Date(q.date+'T00:00Z').getUTCDay()))&&(!o.from||q.date>=o.from&&q.date<=o.to)&&(o.pricing!=='item'||units*o.capacity>=q.guests);
  const items=[o,...q.services.map(k=>get(s.services,k))],counts=new Map();
  for(const item of items)for(const need of item.needs){
   const multiplier=need.per==='guest'?q.guests:need.per==='unit'?(item===o?units:amounts[item.id]):1;
   const n=need.units*multiplier;
   counts.set(need.resource,(counts.get(need.resource)||0)+n)
  }
  const uses=Array.from(counts,([resource,units])=>({resource,units}));
  const line={buffer:o.buffer||0,option:o.id,product:o.product,title:o.name,date:q.date,start:q.start,end:slot.end,guests:q.guests,
   per:o.per,qty:o.per==='guest'?q.guests:units,units,amounts,services:[...q.services],extras:items.slice(1).map(x=>amounts[x.id]+' × '+x.name),uses};
  const limit=(label,qty,used,units)=>({label,qty,used,units,left:Math.max(0,Math.floor((qty-used)/units))});
  const limits=[limit(o.name,slot.qty,peak(s,line,null),line.qty)];
  for(const use of uses){
   const r=get(s.resources,use.resource),w=covers(r,line.date,line.start,line.end);
   limits.push(limit(r.name,w?.qty||0,peak(s,line,r.id),use.units))
  }
  return {line,limits,left:eligible?Math.min(...limits.map(x=>x.left)):0}
 }
 // The number of identical parties that fit is not the largest single party.
 // For example, a guide may be required once, regardless of the guest count.
 function remaining(s,q){
  const o=get(s.options,q.option);
  const base={...q,guests:1,units:1};
  const first=quote(s,base);
  if(!first.left)return 0;
  const key=o.pricing==='item'?'units':'guests';
  let low=1,high=first.limits[0].left;
  while(low<high){
   const n=Math.ceil((low+high)/2);
   if(quote(s,{...base,[key]:n}).left)low=n;else high=n-1
  }
  return low
 }
 function apply(current,a){
  const s=structuredClone(current);
  check(a&&typeof a==='object');
  if(a.type==='confirm'){
   check(id(a.id)&&name(a.ref),'Enter a booking reference');
   const ref=a.ref.trim(),prior=s.bookings.find(b=>b.id===a.id);
   if(prior){
    check(!prior.cancelled&&prior.ref===ref&&['date','start','option','guests'].every(k=>prior[k]===a[k])&&JSON.stringify(prior.services)===JSON.stringify(a.services)&&prior.units===(a.units??1)&&prior.services.every(k=>prior.amounts[k]===(a.amounts?.[k]??1)),'Reference already used');
    return s
   }
   check(!s.bookings.some(b=>!b.cancelled&&b.ref.toLowerCase()===ref.toLowerCase()),'Reference already used');
   const result=quote(s,a);
   check(result.left>0,'Not enough capacity');
   check(Number.isSafeInteger(a.version)&&a.version>=s.configVersion&&a.version<=s.version,'Inventory changed. Refresh and retry');
   s.bookings.push({...result.line,ref,id:a.id,created:new Date().toISOString()});
  }else if(a.type==='duplicateProduct'){
   check(a.version===s.version,'Refresh and retry. The inventory has changed.');
   check(id(a.source)&&id(a.product)&&a.product!==a.source,'Check product IDs');
   check(!s.options.some(o=>o.product===a.product)&&!s.services.some(v=>v.products?.includes(a.product)),'Product already linked');
   const originals=s.options.filter(o=>o.product===a.source);
   for(const [index,o] of originals.entries()){
    // Booking history stays with the original IDs. Resource IDs still refer to the same physical assets.
    s.options.push({...structuredClone(o),id:'opt-'+a.product+'-'+index,product:a.product});
   }
   for(const v of s.services)if(v.products?.includes(a.source))v.products.push(a.product);
   s.configVersion=s.version+1;
   validate(s);
  }else if(a.type==='linkServices'){
   check(a.version===s.version&&id(a.product)&&list(a.services)&&unique(a.services),'Refresh before linking services');
   a.services.forEach(k=>get(s.services,k));
   for(const v of s.services){
    const products=v.products||[...new Set(s.options.filter(o=>o.services.includes(v.id)).map(o=>o.product))];
    v.products=products.filter(k=>k!==a.product);
    if(a.services.includes(v.id))v.products.push(a.product)
   }
   for(const o of s.options)if(o.product===a.product)o.services=[...a.services];
   validate(s);s.configVersion=s.version+1
  }else if(a.type==='cancel'){
   const b=get(s.bookings,a.id);
   if(b.cancelled)return s;
   b.cancelled=new Date().toISOString()
  }else{
   check(a.version===s.version,'Inventory changed. Refresh and retry');
   check(['resources','options','services'].includes(a.kind)&&id(a.id));
   const rows=s[a.kind],i=rows.findIndex(x=>x.id===a.id);
   if(a.type==='remove'){check(i>=0);rows.splice(i,1)}
   else{
    check(a.type==='save'&&a.value?.id===a.id);
    if(i!==-1&&a.kind==='options')check(rows[i].pricing===a.value.pricing,'Create a new option to change pricing model');
    if(i!==-1)rows[i]=a.value;else rows.push(a.value)
   }
   if(a.kind==='services'&&a.type==='remove')for(const o of s.options)o.services=o.services.filter(k=>k!==a.id);
   for(const v of s.services)if(Array.isArray(v.products)){
    check(v.products.every(id),'Check linked products');
    for(const o of s.options){
     o.services=o.services.filter(k=>k!==v.id);
     if(v.products.includes(o.product))o.services.push(v.id)
    }
   }
   s.configVersion=s.version+1;
   validate(s)
  }
  s.version++;
  return s
 }
 function sample(ids,from){
  const to=new Date(Date.parse(from)+179*86400000).toISOString().slice(0,10);
  const asset=(id,name,kind,qty)=>({id,name,kind,windows:[{from,to,start:'08:00',end:'20:00',qty}]});
  const resources=[asset('boat-seats','Boat seats','boat',10),asset('van-seats','Transfer seats','vehicle',4)];
  const services=[{id:'ride',name:'Hotel transfer',price:40,min:0,max:4,needs:[{resource:'van-seats',units:1,per:'unit'}]}];
  const options=ids.slice(0,2).map((product,i)=>({id:'example-'+i,product,from,to,name:'Shared cruise',pricing:'person',adult:i?350:275,child:i?175:150,infant:0,per:'guest',services:['ride'],needs:[{resource:'boat-seats',units:1,per:'guest'}],slots:(i?['16']:['09','13','16']).map(t=>({start:t+':00',end:(+t+2)+':00',qty:10}))}));
  options.push({id:'private',product:ids[0],from,to,name:'Private boat',per:'booking',pricing:'item',capacity:10,price:1750,services:['ride'],slots:options[0].slots,needs:[{resource:'boat-seats',units:10,per:'unit'}]});
  return {type:'example',resources,services,options}
 }
 function price(state,o,pick,guests,units,amounts,base){
  const passenger=o.pricing==='person'?(pick?Object.entries(pick).reduce((sum,[k,n])=>sum+n*(o.bands?.find(b=>b.id===k)?.price??o[k]??o.adult),0):guests*o.adult):base;
  const fare=o.pricing==='item'?units*o.price:passenger;
  const extras=o.services.reduce((sum,k)=>sum+(amounts[k]||0)*(get(state.services,k).price||0),0);
  return {fare,extras,total:Math.round((fare+extras)*100)/100}
 }
 function demo(){
  const today=new Date(Date.now()+14400000).toISOString().slice(0,10);
  const date=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
  const data=sample(['coastal-cruise','sunset-bbq'],today);
  data.resources[0].name='Star Fish 01 · Seats';
  data.services=[];
  for(const option of data.options)option.services=[];
  data.resources=data.resources.filter(r=>r.id!=='van-seats');
  data.options[2].unitName='Boat';
  data.options.push({...structuredClone(data.options[0]),product:'sea-safari',id:'safari',name:'Shared safari',adult:225,child:125});
  data.options.push({...structuredClone(data.options[0]),product:'fishing-trip',id:'fish',name:'Fishing trip',adult:425,child:425,needs:[]});
  let s=empty();
  for(const kind of ['resources','services','options'])for(const value of data[kind])
   s=apply(s,{type:'save',kind,id:value.id,value,version:s.version});
  for(const [i,guests] of [6,3].entries())
   s=apply(s,{type:'confirm',id:'demo-'+i,ref:'DEMO-00'+(i+1),date,option:'example-'+i,start:'16:00',guests,units:1,services:[],version:s.version});
  return s
 }
 // Local showcase only. A real payment flow must authorize from a trusted payment server.
 function expire(s,now=Date.now()){
  for(const b of s.bookings)if(b.holdUntil&&b.holdUntil<=now&&!b.cancelled){
   b.cancelled=new Date(now).toISOString();b.reason='expired';s.version++
  }
  return s
 }
 function simulate(current,a,now=Date.now()){
  let s=expire(structuredClone(current),now);
  check(id(a.batch),'Missing checkout reference');
  const rows=s.bookings.filter(b=>b.batch===a.batch);
  if(a.type==='hold'){
   check(!rows.length&&list(a.lines)&&a.lines.length,'Invalid checkout');
   check(a.version===s.configVersion,'Prices or calendar changed. Refresh and retry');
   for(const [i,l] of a.lines.entries()){
    check(l.date>=new Date(now+14400000).toISOString().slice(0,10),'Invalid departure');
    const o=get(s.options,l.option);
    check(l.product===o.product,'Option mismatch');
    const count=l.tiers?Object.values(l.tiers).reduce((n,v)=>n+v,0):l.guests;
    check(count===l.guests&&(!l.tiers||Object.values(l.tiers).every(positive)),'Check guests');
    const cost=price(s,o,l.tiers,l.guests,l.units,l.amounts||{},0);
    check(cost.total>0&&Math.round(cost.total*100)===l.cents,'Price changed. Refresh and retry');
    s=apply(s,{...l,id:a.batch+'-'+i,type:'confirm',version:s.version,ref:'WEB-'+a.batch.slice(0,8).toUpperCase()+'-'+(i+1)});
    const b=s.bookings.at(-1);
    Object.assign(b,{batch:a.batch,source:'online',holdUntil:now+600000,customer:String(a.customer||'').slice(0,90),subtotal:cost.total})
   }
  }else{
   check(rows.length&&rows.every(b=>!b.cancelled&&b.holdUntil>now),'Hold expired or cancelled');
   for(const b of rows){
    if(a.type==='approve'){delete b.holdUntil;b.confirmedAt=new Date(now).toISOString()}
    else{check(['decline','release'].includes(a.type));b.cancelled=new Date(now).toISOString();b.reason=a.type}
   }
   s.version++
  }
  return s
 }
 return {until,schedule,empty,apply,quote,peak,validate,date,time,price,sample,demo,remaining,simulate,expire}
})();
