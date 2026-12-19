'use strict';
// Original CMS dashboard: Backup card in Settings (owner only). Loaded after admin.js and uses its helpers.
var bk=null;
async function loadBackup(){try{bk=await api('backup/status')}catch{bk={error:true}}const el=$('#backup-card');if(el&&tab==='Settings')el.outerHTML=backupCard()}
function backupCard(){const last=bk?.last,when=last?new Date(last.at).toLocaleString(uiLocale()):'';
 return `<div class="card" id="backup-card"><h2>Backup</h2>
 <p class="help-text">A complete copy of your content, orders, customers, quotations, reviews and settings. Passwords are not included; after a restore, each person uses “Forgot password” once. Photos are kept separately in your storage.</p>
 <div class="actions"><a class="button primary" href="/api/admin/backup" download>Download a backup</a>${bk?.daily?'<button type="button" class="button" data-backup-send>Email a backup now</button>':''}</div>
 ${!bk?'<p class="muted small">Loading…</p>':bk.error?'':bk.daily?`<p class="small ok-text">✓ Daily encrypted backup is on, emailed to <span dir="ltr">${esc(bk.email)}</span>.</p>`:`<p class="notice">Daily backups by email are off. To turn them on, add <code>BACKUP_EMAIL</code> and <code>BACKUP_KEY</code> (at least 16 characters, keep it safe: it opens the backups) in your server settings${bk.mail?'':', and set up email sending'}.</p>`}
 ${last?`<p class="small ${last.ok?'muted':'warn'}">${last.ok?'Last daily backup':'Last daily backup failed'}: ${esc(when)}${last.ok?'':' · '+esc(last.error||'')}</p>`:''}</div>`}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-backup-send]');if(!b||busy)return;busy=true;b.disabled=true;
 try{await api('backup/send','POST',{});toast('Backup sent.');await loadBackup()}catch(err){toast(err.message,'error')}finally{busy=false;b.disabled=false}});
