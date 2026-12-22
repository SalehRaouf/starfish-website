// No customer contact fields go to advertising providers. Use only opted-in browser IDs.
function leadStatus(env){
 return {ga4:Boolean(env.GA4_MP_SECRET),meta:Boolean(env.META_CAPI_TOKEN&&/^v\d{1,2}\.\d$/.test(env.META_GRAPH_VERSION||''))}
}
async function sendLead(env,source,info,id,settings,test=false,post=fetch){
 if(settings.events?.lead===false)return {};
 const ok=leadStatus(env),results={},jobs=[];
 const send=(key,url,body)=>jobs.push((async()=>{
  try{
   const r=await post(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(3500),redirect:'error'});
   let accepted=r.ok;
   if(test&&key==='ga4')accepted=accepted&&(await r.json()).validationMessages?.length===0;
   if(key==='meta')accepted=accepted&&(await r.json()).events_received>0;
   results[key]=accepted?'accepted':'rejected'
  }catch{results[key]='unavailable'}
 })());
 if(ok.ga4&&settings.ga4On&&settings.serverGa4&&info.ga4===settings.ga4&&/^\d{1,16}\.\d{1,16}$/.test(info.ga||'')){
  const q=new URLSearchParams({measurement_id:settings.ga4,api_secret:env.GA4_MP_SECRET});
  send('ga4','https://www.google-analytics.com/'+(test?'debug/':'')+'mp/collect?'+q,
   {client_id:info.ga,events:[{name:'generate_lead',params:{method:'website'}}]})
 }
 if(ok.meta&&settings.metaOn&&settings.serverMeta&&info.meta===settings.meta&&/^fb\.\d\.\d{10,13}\.\d{5,22}$/.test(info.fbp||'')){
  if(test&&!/^TEST[A-Z0-9_]{2,30}$/i.test(env.META_TEST_CODE||''))results.meta='test_code_required';
  else send('meta','https://graph.facebook.com/'+env.META_GRAPH_VERSION+'/'+settings.meta+'/events',
   {access_token:env.META_CAPI_TOKEN,...(test?{test_event_code:env.META_TEST_CODE}:{}),data:[{event_name:'Lead',event_time:Math.floor(Date.now()/1000),event_id:id,event_source_url:source,action_source:'website',user_data:{fbp:info.fbp}}]})
 }
 await Promise.all(jobs);return results
}
