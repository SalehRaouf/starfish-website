import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {db,findUser} from './runtime.mjs';
const derive=promisify(scrypt);
export const digest=v=>createHash('sha256').update(v).digest('hex');
export const token=()=>randomBytes(32).toString('hex');
async function deriveHash(password,salt){const hash=await derive(password,salt,64,{N:131072,r:8,p:1,maxmem:160*1024*1024});return salt+':'+hash.toString('hex');}
export async function passwordHash(password,salt=randomBytes(16).toString('hex')){if(typeof password!=='string'||password.length<8||password.length>128||!/[\p{L}]/u.test(password)||!/[0-9]/.test(password)||!/[\p{P}\p{S}]/u.test(password))throw Error('Use 8–128 characters, including a letter, a number and a symbol.');return deriveHash(password,salt);}
export async function verify(password,saved){try{if(typeof password!=='string'||password.length>128)return false;const value=await deriveHash(password,saved.split(':')[0]);return timingSafeEqual(Buffer.from(value),Buffer.from(saved));}catch{return false}}
export async function session(req){const cookie=String(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('sb_session='))?.slice(11);if(!cookie)return null;const row=(await db.prepare('SELECT * FROM sessions WHERE token=? AND expires>?').get(digest(cookie),Date.now()));if(!row)return null;const user=await findUser(row.email);return user?{...row,user}:null;}
export async function invalidate(email){(await db.prepare('DELETE FROM sessions WHERE email=?').run(email));(await db.prepare('DELETE FROM invitations WHERE email=?').run(email));}
export async function invitation(email){await invalidate(email);const value=token();(await db.prepare('INSERT INTO invitations(token,email,expires) VALUES(?,?,?)').run(digest(value),email,Date.now()+86400000));return value;}
