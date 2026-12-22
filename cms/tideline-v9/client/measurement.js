// Only public identifiers are accepted. The server uses this same parser.
const sfTrackingFormats={
 ga4:/^G-[A-Z0-9]{4,20}$/,
 gtm:/^GTM-[A-Z0-9]{4,18}$/,
 clarity:/^[a-z0-9]{6,22}$/,
 meta:/^[0-9]{6,22}$/,
 tiktok:/^[A-Z0-9]{10,30}$/,
 snap:/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
};
// Existing projects sent all four events. Preserve that behavior until the owner opts out.
function sfEventSettings(raw){
 const keys=['page_view','view_item','whatsapp','lead'];
 if(raw!==undefined&&(!raw||typeof raw!=='object'||Array.isArray(raw)||
  Object.keys(raw).some(k=>!keys.includes(k)||typeof raw[k]!=='boolean')))throw Error('events');
 return Object.fromEntries(keys.map(k=>[k,raw?.[k]!==false]))
}
function sfIdentifiers(input){
 const out={events:sfEventSettings(input.events)};
 for(const [name,pattern] of Object.entries(sfTrackingFormats)){
  const raw=String(input[name]??'').trim();
  const id=['snap','clarity'].includes(name)?raw.toLowerCase():name==='meta'?raw.replace(/\s/g,''):raw.toUpperCase();
  if(id&&!pattern.test(id))throw Error(name);
  out[name]=id;
  out[name+'On']=input[name+'On']===true;
  if(!id&&out[name+'On'])throw Error(name)
 }
 return out
}
