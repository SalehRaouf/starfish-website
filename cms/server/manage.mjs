import {db,findUser} from './runtime.mjs';
import {invitation} from './auth.mjs';
const [command,emailInput]=process.argv.slice(2),email=String(emailInput||'').trim().toLowerCase();
try{
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Usage: node server/manage.mjs init-owner|reset-password person@example.com');
 if(!['init-owner','reset-password'].includes(command))throw Error('Unknown command');
 const origin=process.env.PUBLIC_ORIGIN||'http://localhost:8080';
 const setup=await db.transaction(async()=>{
  if(db.dialect==='postgres')await db.prepare('SELECT pg_advisory_xact_lock(73429011)').get();
  if(command==='init-owner'){
   const existing=await db.prepare('SELECT email FROM cms_admins LIMIT 1').get();
   if(existing){
    if(existing.email!==email)throw Error('A different owner exists; refusing to modify it');
    if(await db.prepare('SELECT email FROM credentials WHERE email=?').get(email))return null;
    if(await db.prepare('SELECT token FROM invitations WHERE email=? AND expires>?').get(email,Date.now()))return null;
   }else await db.prepare('INSERT INTO cms_admins(id,email) VALUES(?,?)').run(email,email);
  }
  if(!await findUser(email))throw Error('No enabled user with that email');
  return invitation(email);
 });
 if(setup)console.log('Private one-use password setup link (expires in 24 hours):\n'+origin+'/set-password#'+setup);
 else console.log('Owner already initialized; existing credentials preserved.');
}finally{await db.close();}
