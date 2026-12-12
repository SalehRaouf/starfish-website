import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
const root=path.resolve(import.meta.dirname,'..');
test('startup refuses public data storage, including a symlink',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'sb-storage-'));
 try{fs.symlinkSync(path.join(root,'site'),path.join(temp,'link'));
 for(const dir of [path.join(root,'site'),path.join(temp,'link')]){
 const r=spawnSync(process.execPath,['server/server.mjs'],{cwd:root,env:{...process.env,DATA_DIR:dir,LOCAL_DEVELOPMENT:'1'}});
 assert.notEqual(r.status,0);assert.match(r.stderr.toString(),/DATA_DIR/);
 }}finally{fs.rmSync(temp,{recursive:true,force:true})}
});
test('complete backup can restore content and uploaded bytes into a separate data directory',()=>{
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'sb-backup-'));const data=path.join(temp,'data'),backup=path.join(temp,'backup');
 try{
 let r=spawnSync(process.execPath,['--input-type=module','-e',"import {db,env} from './server/runtime.mjs';await env.BUCKET.put('00000000-0000-4000-8000-000000000000',Buffer.from('backup-test'));await db.prepare(\"UPDATE cms_state SET revision=42 WHERE id='published'\").run();db.close();"],{cwd:root,env:{...process.env,DATA_DIR:data}});assert.equal(r.status,0,r.stderr.toString());
 r=spawnSync(process.execPath,['server/backup.mjs',backup],{cwd:root,env:{...process.env,DATA_DIR:data}});assert.equal(r.status,0,r.stderr.toString());
 const restored=path.join(temp,'restored');fs.cpSync(backup,restored,{recursive:true});const db=new DatabaseSync(path.join(restored,'cms.sqlite'));assert.equal(db.prepare("SELECT revision FROM cms_state WHERE id='published'").get().revision,42);db.close();assert.equal(fs.readFileSync(path.join(restored,'media','00000000-0000-4000-8000-000000000000'),'utf8'),'backup-test');
 }finally{fs.rmSync(temp,{recursive:true,force:true})}
});
