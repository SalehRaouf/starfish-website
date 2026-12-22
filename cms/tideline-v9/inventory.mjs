import './client/capacity.js';
import {DatabaseSync} from 'node:sqlite';
// One database per installation. Hold the write lock across the recheck and the allocation.
export function openInventory(path=':memory:'){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS shared_inventory (id INTEGER PRIMARY KEY, data TEXT NOT NULL)');
 const read=db.prepare('SELECT data FROM shared_inventory WHERE id=1');
 const write=db.prepare('INSERT OR REPLACE INTO shared_inventory(id,data) VALUES (1,?)');
 function load(){const row=read.get();return row?JSON.parse(row.data):SFPool.empty()}
 function commit(action){
  db.exec('BEGIN IMMEDIATE');
  try{
   const next=SFPool.apply(load(),action);
   write.run(JSON.stringify(next));db.exec('COMMIT');return next
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 return {load,commit,close:()=>db.close()}
}
export function inventoryHandler(path){
 const db=openInventory(path);
 return async(req,res)=>{
  const send=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body))};
  try{
   if(req.method==='GET')return send(200,db.load());
   if(req.method!=='POST')return send(405,{});
   if(req.headers['x-sf-inventory']!=='1'||!/^application\/json(;|$)/i.test(req.headers['content-type']||''))return send(403,{});
   let n=0,chunks=[];
   for await(const chunk of req){n+=chunk.length;if(n>65536)return send(413,{});chunks.push(chunk)}
   let action;
   try{action=JSON.parse(Buffer.concat(chunks).toString())}catch{return send(400,{})}
   const state=db.commit(action);
   send(200,state)
  }catch(e){
   const problem=e.constructor===Error&&!e.code;
   send(problem?409:400,{error:problem?e.message:'Check booking details'})
  }
 }
}
