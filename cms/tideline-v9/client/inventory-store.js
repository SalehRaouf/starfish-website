// Private CMS and its own website preview only. Never fall back to a local copy after a server error.
globalThis.SFInventory=(()=>{
 const key=globalThis.sfProductDemo?(globalThis.sfDashboard?'sf-product-inventory-2':'sf-visitor-inventory-2'):'sf-resources-v1',local=location.protocol==='file:';
 async function request(action,saveDraft){
  if(local){
   const read=()=>SFPool.expire(JSON.parse(localStorage.getItem(key)||'null')||initial());
   function initial(){
    if(!globalThis.sfProductDemo)return SFPool.empty();
    const s=SFPool.demo();localStorage.setItem(key,JSON.stringify(s));return s
   }
   if(!action)return read();
   if(!navigator.locks)throw Error('Use a browser with Web Locks');
   return navigator.locks.request(key,async()=>{
    let next=read();
    if(globalThis.sfProductDemo&&['hold','release','decline','approve'].includes(action.type))next=SFPool.simulate(next,action);
    else if(action.type==='example'&&next.version===0){
     for(const kind of ['resources','services','options'])for(const value of action[kind]){
      next=SFPool.apply(next,{type:'save',version:next.version,kind,value,id:value.id})
     }
    }else next=SFPool.apply(next,action);
    const prior=localStorage.getItem(key);
    localStorage.setItem(key,JSON.stringify(next));
    // Keep the lock until both local stores have accepted the duplicated draft.
    if(saveDraft)try{await saveDraft()}catch(e){
     if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior);
     throw e
    }
    return next
   })
  }
  const response=await fetch('/shared-inventory',{cache:'no-store',...(action?{method:'POST',headers:{'Content-Type':'application/json','X-SF-Inventory':'1'},body:JSON.stringify(action)}:{})});
  const body=await response.json();
  if(!response.ok)throw Error(body.error||'Inventory unavailable');
  return body
 }
 return {request,local}
})();
