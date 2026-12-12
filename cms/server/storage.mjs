export function validateMediaId(id){if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Invalid media ID');return id;}
export async function openSupabaseStorage({url,key,bucket='starfish-media'}){
  if(!url||!key)throw Error('SUPABASE_URL and SUPABASE_SECRET_KEY are required for remote media');
  const target=new URL(url);
  if(target.protocol!=='https:'||target.username||target.password||target.pathname!=='/')throw Error('SUPABASE_URL must be an HTTPS origin');
  if(!/^[a-z0-9-]{1,63}$/.test(bucket))throw Error('Invalid storage bucket');
  const {createClient}=await import('@supabase/supabase-js');
  const client=createClient(target.origin,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(20000),redirect:'error'})}});
  const {data,error}=await client.storage.getBucket(bucket);
  if(error||!data)throw Error('Private media bucket unavailable. Run setup-storage.mjs first.');
  if(data.public)throw Error('CMS media bucket must be private to protect unpublished files');
  const storage=client.storage.from(bucket);
  return {
    async get(id){const {data,error}=await storage.download(validateMediaId(id));if(error){if(Number(error.statusCode)===404)return null;throw Error('Media download unavailable');}return {body:new Uint8Array(await data.arrayBuffer())};},
    async put(id,bytes,options={}){const {error}=await storage.upload(validateMediaId(id),bytes,{contentType:options.httpMetadata?.contentType||'application/octet-stream',upsert:false});if(error)throw Error('Media upload unavailable');},
    async delete(id){const {error}=await storage.remove([validateMediaId(id)]);if(error)throw Error('Media deletion unavailable');}
  };
}
