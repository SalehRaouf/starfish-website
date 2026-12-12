import {createClient} from '@supabase/supabase-js';
const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY,bucket=process.env.SUPABASE_STORAGE_BUCKET||'starfish-media';
if(!url||!key)throw Error('Set SUPABASE_URL and SUPABASE_SECRET_KEY in the server environment');
if(new URL(url).protocol!=='https:'||!/^[a-z0-9-]{1,63}$/.test(bucket))throw Error('Invalid storage configuration');
const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const existing=await client.storage.getBucket(bucket);
if(existing.data){if(existing.data.public)throw Error('Existing bucket is public. Use a private bucket; do not expose unpublished CMS uploads.');console.log('Private CMS bucket already exists.');}
else{
 const result=await client.storage.createBucket(bucket,{public:false,fileSizeLimit:10*1024*1024,allowedMimeTypes:['image/jpeg','image/png','image/webp','application/pdf']});
 if(result.error)throw Error('Cannot create private storage bucket. Check the server API key and project permissions.');
 console.log('Private CMS bucket created.');
}
