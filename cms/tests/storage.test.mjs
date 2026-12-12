import test from 'node:test';
import assert from 'node:assert/strict';
import {openSupabaseStorage} from '../server/storage.mjs';
const original=globalThis.fetch;
const calls=[];
let publicBucket=false,failUpload=false;
globalThis.fetch=async(input,init={})=>{
 const url=String(input);calls.push({url,method:init.method||'GET'});
 if(url.endsWith('/bucket/seabird-media'))return Response.json({id:'seabird-media',name:'seabird-media',public:publicBucket});
 if(init.method==='POST')return failUpload?Response.json({statusCode:'503',error:'unavailable',message:'failed'},{status:503}):Response.json({Key:'seabird-media/test'});
 if(init.method==='DELETE')return Response.json([]);
 return new Response(new Uint8Array([1,2,3]),{headers:{'Content-Type':'image/png'}});
};
try{
 await test('remote storage requires secrets and rejects public bucket',async()=>{
  await assert.rejects(openSupabaseStorage({url:'https://example.supabase.co'}),/required/);
  publicBucket=true;await assert.rejects(openSupabaseStorage({url:'https://example.supabase.co',key:'sb_secret_test-only'}),/private/);publicBucket=false;
 });
 await test('remote uploads, reads and deletes use Storage API; failed uploads do not fall back to disk',async()=>{
  const store=await openSupabaseStorage({url:'https://example.supabase.co',key:'sb_secret_test-only'});
  const id='00000000-0000-4000-8000-000000000000';
  await store.put(id,new Uint8Array([1,2,3]),{httpMetadata:{contentType:'image/png'}});
  assert.deepEqual((await store.get(id)).body,new Uint8Array([1,2,3]));
  await store.delete(id);assert.ok(calls.some(x=>x.method==='DELETE'));
  failUpload=true;await assert.rejects(store.put(id,new Uint8Array([1])),/unavailable/);
  await assert.rejects(store.get('../private'),/Invalid media ID/);
 });
}finally{globalThis.fetch=original;}
