import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {validateMediaId} from './storage.mjs';
const tables=['cms_admins','cms_members','credentials','sessions','invitations','auth_limits','cms_state','cms_media','cms_history','cms_audit','cms_enquiries','cms_limits'];
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export async function importSQLiteBackup({db,storage,filename,mediaDir}){
 if(!filename||!mediaDir)throw Error('Provide a private SQLite backup and its media directory');
 const source=new DatabaseSync(path.resolve(filename),{readOnly:true});
 let records;
 try{source.exec('BEGIN');records=Object.fromEntries(tables.map(t=>[t,source.prepare('SELECT * FROM '+t).all()]));source.exec('COMMIT');}finally{source.close();}
 // Check before uploading. Recheck inside the transaction to avoid overwrites.
 for(const t of tables)if(Number((await db.prepare('SELECT count(*) AS n FROM '+t).get()).n)!==0)throw Error('Target CMS database must be empty; existing data was not changed');
 const mediaRoot=fs.realpathSync(mediaDir);
 for(const record of records.cms_media){
  const file=fs.realpathSync(path.join(mediaRoot,validateMediaId(record.id)));
  if(!file.startsWith(mediaRoot+path.sep))throw Error('Backup media escapes its directory');
  const bytes=await fs.promises.readFile(file);
  if(bytes.length!==record.size)throw Error('Backup media size does not match metadata');
  await storage.put(record.id,bytes,{httpMetadata:{contentType:record.mime}});
  const stored=await storage.get(record.id);
  if(!stored||digest(stored.body)!==digest(bytes))throw Error('Uploaded backup media verification failed');
 }
 await db.transaction(async()=>{
  if(db.dialect==='postgres')await db.prepare('SELECT pg_advisory_xact_lock(73429011)').get();
  for(const t of tables)if(Number((await db.prepare('SELECT count(*) AS n FROM '+t).get()).n)!==0)throw Error('Target changed during import; no database rows imported');
  for(const t of tables)for(const row of records[t]){
   const columns=Object.keys(row);if(columns.some(c=>!/^[a-z_]+$/.test(c)))throw Error('Unsupported backup column');
   await db.prepare('INSERT INTO '+t+' ('+columns.map(c=>'"'+c+'"').join(',')+') VALUES ('+columns.map(()=>'?').join(',')+')').run(...columns.map(c=>row[c]));
  }
 });
 return {tables:tables.length,rows:Object.values(records).reduce((n,r)=>n+r.length,0),media:records.cms_media.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const {openPostgres}=await import('./database.mjs');const {openSupabaseStorage}=await import('./storage.mjs');
 if(!process.env.DATABASE_URL)throw Error('DATABASE_URL required');
 const db=await openPostgres(process.env.DATABASE_URL);
 try{const storage=await openSupabaseStorage({url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY,bucket:process.env.SUPABASE_STORAGE_BUCKET||'starfish-media'});const result=await importSQLiteBackup({db,storage,filename:process.argv[2],mediaDir:process.argv[3]});console.log('Verified migration complete: '+result.rows+' records and '+result.media+' media files. Source backup unchanged.');}
 finally{await db.close();}
}
