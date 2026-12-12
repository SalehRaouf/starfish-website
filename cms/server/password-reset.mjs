import {db,findUser} from './runtime.mjs';
import {token,digest} from './auth.mjs';
export const resetNotice='If this email belongs to an active account, you will receive a password reset link. Check your inbox and spam folder. If no message arrives, contact your website administrator.';
export async function sendReset(email,{origin,apiKey,from,fetchImpl=fetch}={}){
 if(!apiKey||!from||!await findUser(email))return false;
 const value=token(),key=digest(value);
 // Requesting recovery does not sign out the user or change their password.
 // Keep existing valid links until a password is successfully changed.
 // A mail-provider failure must not revoke a previously delivered link.
 (await db.prepare('INSERT INTO invitations VALUES(?,?,?)').run(key,email,Date.now()+30*60*1000));
 try{
  const r=await fetchImpl('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':'reset/'+key},body:JSON.stringify({from,to:[email],subject:'Reset your Sea Bird CMS password',text:'A password reset was requested for your Sea Bird website management account.\n\nUse this private link within 30 minutes:\n'+origin+'/set-password#'+value+'\n\nThe link works once. If you did not request this, you can ignore this email. Your existing password has not changed.'}),signal:AbortSignal.timeout(10000),redirect:'error'});
  const result=await r.json();if(!r.ok||typeof result.id!=='string'||!result.id)throw Error('Delivery unavailable');return true;
 }catch{(await db.prepare('DELETE FROM invitations WHERE token=?').run(key));console.warn('Password recovery email could not be accepted. Check mail-provider configuration.');return false}
}
