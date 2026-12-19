import {readFileSync,writeFileSync,renameSync} from 'node:fs';
const valid=id=>typeof id==='string'&&/^[\w-]{10,255}$/.test(id);
export function reviewsService(env=process.env,request=fetch){
 const key=env.GOOGLE_PLACES_API_KEY,file=env.GOOGLE_REVIEWS_FILE;
 let config={enabled:valid(env.GOOGLE_PLACE_ID),id:env.GOOGLE_PLACE_ID||''};
 if(file)try{config=JSON.parse(readFileSync(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 let period=0,count=0;
 async function place(id,lang){
  if(!key||!valid(id))throw Error('Configuration required');
  if(Date.now()>period){period=Date.now()+60000;count=0}
  if(++count>30)throw Error('Busy');
  const r=await request('https://places.googleapis.com/v1/places/'+id+'?languageCode='+lang,{
   headers:{'X-Goog-Api-Key':key,'X-Goog-FieldMask':'displayName,rating,userRatingCount,reviews,googleMapsLinks,googleMapsUri,attributions'},signal:AbortSignal.timeout(6000)});
  if(!r.ok)throw Error('Check Places API access and Place ID');
  const p=await r.json();
  if(!p.displayName?.text)throw Error('Unknown place');
  return p
 }
 return async(req,res,admin)=>{
  const url=new URL(req.url,'http://localhost'),lang=url.searchParams.get('lang')==='ar'?'ar':'en';
  const send=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
  const status=()=>({enabled:config.enabled===true,id:config.id,ready:!!key,persistent:!!file});
  try{
   if(!admin){
    res.setHeader('Access-Control-Allow-Origin','https://starfish-cruises-preview.onrender.com');
    if(req.method!=='GET')return send(405,{});
    if(config.enabled!==true||!key)return send(200,{});
    return send(200,await place(config.id,lang))
   }
   if(req.method==='GET')return send(200,status());
   if(req.method!=='POST'||req.headers['x-sf-settings']!=='reviews')return send(403,{});
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type']||''))return send(415,{});
   let size=0;const chunks=[];
   for await(const chunk of req){
    size+=Buffer.byteLength(chunk);if(size>1024)return send(413,{});
    chunks.push(Buffer.from(chunk))
   }
   let body;
   try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{return send(400,{})}
   if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!['action','id'].includes(k)))return send(400,{});
   const {id,action}=body;
   if(!['test','enable','disable'].includes(action)||!valid(id)&&action!=='disable')return send(400,{});
   const data=action==='disable'?null:await place(id,lang);
   if(action!=='test'){
    const next={id:action==='disable'?config.id:id,enabled:action==='enable'};
    if(file){writeFileSync(file+'.tmp',JSON.stringify(next));renameSync(file+'.tmp',file)}
    config=next
   }
   send(200,{...status(),place:data})
  }catch{send(503,{error:'Google reviews unavailable'})}
 }
}
