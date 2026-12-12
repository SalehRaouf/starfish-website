const required=['DATABASE_URL','SUPABASE_URL','SUPABASE_SECRET_KEY','RESEND_API_KEY','MAIL_FROM'];
const missing=required.filter(k=>!process.env[k]?.trim());
if(missing.length){console.error('Missing configuration: '+missing.join(', '));process.exitCode=1;}
else{
 const {openPostgres}=await import('./database.mjs');const {openSupabaseStorage}=await import('./storage.mjs');
 let db;
 try{
  db=await openPostgres(process.env.DATABASE_URL);
  await db.prepare('SELECT id FROM cms_state LIMIT 1').get();
  await openSupabaseStorage({url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY,bucket:process.env.SUPABASE_STORAGE_BUCKET||'starfish-media'});
  console.log('Database connection and private storage verified. Email configuration present; actual email delivery still needs testing.');
 }catch{console.error('Preflight failed. Verify the database endpoint, TLS trust, role permissions and private storage credentials.');process.exitCode=1;}
 finally{await db?.close();}
}
