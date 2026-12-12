import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';import {openSQLite} from '../server/database.mjs';import {importSQLiteBackup} from '../server/migrate-sqlite.mjs';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'sb-migrate-'));
const auth=`CREATE TABLE credentials(email TEXT PRIMARY KEY,hash TEXT);CREATE TABLE sessions(token TEXT,email TEXT,csrf TEXT,expires INTEGER);CREATE TABLE invitations(token TEXT,email TEXT,expires INTEGER);CREATE TABLE auth_limits(key TEXT,count INTEGER,expires INTEGER);`;
const schema=fs.readFileSync(new URL('../server/schema.sql',import.meta.url),'utf8')+auth;
const sourceFile=path.join(temp,'source.sqlite'),mediaDir=path.join(temp,'media');fs.mkdirSync(mediaDir);
const source=new DatabaseSync(sourceFile);source.exec(schema);source.prepare('INSERT INTO credentials VALUES(?,?)').run('owner@example.test','preserve-hash');source.prepare('INSERT INTO cms_state VALUES(?,?,?,?)').run('published','{"title":"Current content"}',7,'now');
const id='00000000-0000-4000-8000-000000000000',bytes=Buffer.from('backup-fixture');source.prepare('INSERT INTO cms_media VALUES(?,?,?,?,?)').run(id,'file.pdf','application/pdf',bytes.length,'now');source.close();fs.writeFileSync(path.join(mediaDir,id),bytes);
const target=await openSQLite(path.join(temp,'target.sqlite'),schema),objects=new Map(),storage={async put(id,b){objects.set(id,b)},async get(id){return {body:objects.get(id)}}};
try{
 await test('backup migration preserves credentials, content revisions and verified file bytes',async()=>{
  const result=await importSQLiteBackup({db:target,storage,filename:sourceFile,mediaDir});assert.equal(result.rows,3);assert.equal(result.media,1);
  assert.equal((await target.prepare('SELECT hash FROM credentials').get()).hash,'preserve-hash');assert.equal((await target.prepare('SELECT revision FROM cms_state').get()).revision,7);assert.deepEqual(objects.get(id),bytes);
 });
 await test('backup migration refuses a populated target without overwriting it',async()=>{
  await assert.rejects(importSQLiteBackup({db:target,storage,filename:sourceFile,mediaDir}),/must be empty/);assert.equal((await target.prepare('SELECT revision FROM cms_state').get()).revision,7);
 });
}finally{await target.close();fs.rmSync(temp,{recursive:true,force:true});}
