import {AsyncLocalStorage} from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openPostgres,openSQLite} from './database.mjs';
import {openSupabaseStorage,validateMediaId} from './storage.mjs';
export const here=path.dirname(fileURLToPath(import.meta.url));
export const dataDir=path.resolve(process.env.DATA_DIR||path.join(here,'../data'));
const publicDir=fs.realpathSync(path.resolve(here,'../site'));
if(dataDir===publicDir||dataDir.startsWith(publicDir+path.sep))throw Error('DATA_DIR must be outside the public site directory');
fs.mkdirSync(dataDir,{recursive:true,mode:0o700});
if(fs.realpathSync(dataDir)===publicDir||fs.realpathSync(dataDir).startsWith(publicDir+path.sep))throw Error('DATA_DIR resolves inside the public site directory');
export function assetType(url){if(!/^\/assets\/[\w.-]+$/.test(url))return null;const p=path.join(publicDir,url);if(!fs.existsSync(p)||!fs.statSync(p).isFile())return null;return ({'.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.pdf':'application/pdf'})[path.extname(p)]||null;}
const authSchema=`CREATE TABLE IF NOT EXISTS credentials(email TEXT PRIMARY KEY,hash TEXT NOT NULL);CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT NOT NULL,csrf TEXT NOT NULL,expires INTEGER NOT NULL);CREATE TABLE IF NOT EXISTS invitations(token TEXT PRIMARY KEY,email TEXT NOT NULL,expires INTEGER NOT NULL);CREATE TABLE IF NOT EXISTS auth_limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_email ON sessions(email);CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires);CREATE INDEX IF NOT EXISTS invitations_email ON invitations(email);CREATE INDEX IF NOT EXISTS auth_limits_expires ON auth_limits(expires);`;
const remote=Boolean(process.env.DATABASE_URL);
if(process.env.REQUIRE_REMOTE_STORAGE==='1'&&!remote)throw Error('DATABASE_URL is required; refusing temporary database fallback');
export const db=remote?await openPostgres(process.env.DATABASE_URL):await openSQLite(path.join(dataDir,'cms.sqlite'),fs.readFileSync(path.join(here,'schema.sql'),'utf8')+authSchema);
const seed=fs.readFileSync(path.join(here,'seed.json'),'utf8');
for(const id of ['draft','published'])await db.prepare('INSERT OR IGNORE INTO cms_state(id,payload,revision,updated) VALUES(?,?,0,?)').run(id,seed,new Date().toISOString());
export const context=new AsyncLocalStorage();export const currentUser=()=>context.getStore()?.user;
function prepare(sql){let params=[];return {bind(...p){params=p;return this},async first(){return await db.prepare(sql).get(...params)||null},async all(){return {results:await db.prepare(sql).all(...params)}},async run(){const r=await db.prepare(sql).run(...params);return {meta:{changes:Number(r.changes)}}}};}
let bucket;
if(remote){bucket=await openSupabaseStorage({url:process.env.SUPABASE_URL,key:process.env.SUPABASE_SECRET_KEY,bucket:process.env.SUPABASE_STORAGE_BUCKET||'starfish-media'});}
else{
 fs.mkdirSync(path.join(dataDir,'media'),{recursive:true,mode:0o700});
 const mediaPath=id=>path.join(dataDir,'media',validateMediaId(id));
 bucket={async get(id){try{return {body:await fs.promises.readFile(mediaPath(id))}}catch(e){if(e.code==='ENOENT')return null;throw e}},async put(id,bytes){const p=mediaPath(id);await fs.promises.writeFile(p+'.tmp',bytes,{mode:0o600});await fs.promises.rename(p+'.tmp',p)},async delete(id){await fs.promises.rm(mediaPath(id),{force:true})}};
}
export const env={DB:{prepare,batch:items=>db.transaction(async()=>{const results=[];for(const item of items)results.push(await item.run());return results;})},BUCKET:bucket};
export async function findUser(email){if(await db.prepare('SELECT id FROM cms_admins WHERE email=?').get(email))return {email,userId:email,role:'owner'};const member=await db.prepare('SELECT role FROM cms_members WHERE email=? AND active=1').get(email);return member?{email,userId:email,role:member.role}:null;}
export async function limited(key,max,seconds){const now=Date.now();await db.prepare('DELETE FROM auth_limits WHERE expires<?').run(now);const r=await db.prepare('INSERT INTO auth_limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').get(key,now+seconds*1000);return r.count>max;}
