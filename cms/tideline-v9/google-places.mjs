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
  const status=()=>({...config,ready:!!key,persistent:!!file});
  try{
   if(!admin){
    res.setHeader('Access-Control-Allow-Origin','https://starfish-cruises-preview.onrender.com');
    if(req.method!=='GET')return send(405,{});
    if(!config.enabled||!key)return send(200,{});
    return send(200,await place(config.id,lang))
   }
   if(req.method==='GET')return send(200,status());
   if(req.method!=='POST'||req.headers['x-sf-settings']!=='reviews')return send(403,{});
   let body='';for await(const chunk of req){body+=chunk;if(body.length>1024)return send(413,{})}
   const {id,action}=JSON.parse(body);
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
