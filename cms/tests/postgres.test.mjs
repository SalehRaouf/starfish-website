import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {PGlite} from '@electric-sql/pglite';
import {createDatabase,postgresSQL} from '../server/database.mjs';
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'sb-postgres-'));
let pg,db;
async function open(){
 pg=new PGlite(directory);await pg.waitReady;
 await pg.exec('SET search_path TO seabird_private,pg_catalog');
 db=createDatabase({dialect:'postgres',query:async(s,p)=>{const r=await pg.query(s,p);return {rows:r.rows,rowCount:r.affectedRows}},close:()=>pg.close(),transaction:fn=>pg.transaction(tx=>fn(async(s,p)=>{const r=await tx.query(s,p);return {rows:r.rows,rowCount:r.affectedRows}}))});
}
try{
 await open();
 await pg.exec('CREATE SCHEMA seabird_private;SET search_path TO seabird_private,pg_catalog;'+fs.readFileSync(new URL('../server/schema.sql',import.meta.url),'utf8').replaceAll('`','"')+`CREATE TABLE credentials(email text primary key,hash text not null);CREATE TABLE invitations(token text primary key,email text,expires bigint);CREATE TABLE auth_limits(key text primary key,count integer,expires bigint);`);
 await test('PostgreSQL bind parameters preserve literals and reject injection as data',async()=>{
  assert.equal(postgresSQL("SELECT '?' AS literal, ? AS value"),"SELECT '?' AS literal, $1 AS value");
  const hostile="x'); DROP TABLE cms_state; --";
  await db.prepare('INSERT INTO cms_state VALUES(?,?,?,?)').run('published',hostile,3,'now');
  assert.equal((await db.prepare('SELECT payload FROM cms_state WHERE id=?').get('published')).payload,hostile);
 });
 await test('PostgreSQL upsert, conflict detection and media-reference SQL match CMS semantics',async()=>{
  assert.equal((await db.prepare('INSERT OR IGNORE INTO cms_state VALUES(?,?,?,?)').run('published','ignored',0,'now')).changes,0);
  assert.equal((await db.prepare("UPDATE cms_state SET revision=revision+1 WHERE id=? AND revision=?").run('published',2)).changes,0);
  assert.equal((await db.prepare("UPDATE cms_state SET revision=revision+1 WHERE id=? AND revision=?").run('published',3)).changes,1);
  assert.equal((await db.prepare('SELECT id FROM cms_state WHERE instr(payload,?)>0').all('DROP')).length,1);
  const sql='INSERT INTO auth_limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count';
  assert.equal((await db.prepare(sql).get('limit',1900000000000)).count,1);
  assert.equal((await db.prepare(sql).get('limit',1900000000000)).count,2);
 });
 await test('PostgreSQL transaction rolls back password and token consumption together',async()=>{
  await db.prepare('INSERT INTO invitations VALUES(?,?,?)').run('token','test@example.test',1900000000000);
  await assert.rejects(db.transaction(async()=>{
   await db.prepare('DELETE FROM invitations WHERE token=?').run('token');
   await db.prepare('INSERT INTO credentials VALUES(?,?)').run('test@example.test','test-hash');
   throw Error('simulated failure');
  }),/simulated failure/);
  assert.ok(await db.prepare('SELECT token FROM invitations WHERE token=?').get('token'));
  assert.equal(await db.prepare('SELECT email FROM credentials WHERE email=?').get('test@example.test'),undefined);
 });
 await test('PostgreSQL committed credentials and published content survive connection restart',async()=>{
  await db.transaction(async()=>{await db.prepare('INSERT INTO credentials VALUES(?,?)').run('test@example.test','test-hash');await db.prepare('DELETE FROM invitations WHERE token=?').run('token');});
  await db.close();await open();
  assert.equal((await db.prepare('SELECT hash FROM credentials WHERE email=?').get('test@example.test')).hash,'test-hash');
  assert.equal((await db.prepare('SELECT revision FROM cms_state WHERE id=?').get('published')).revision,4);
  assert.equal(await db.prepare('SELECT token FROM invitations WHERE token=?').get('token'),undefined);
 });
}finally{await db?.close();fs.rmSync(directory,{recursive:true,force:true});}
