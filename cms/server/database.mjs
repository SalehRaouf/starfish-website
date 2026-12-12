import {AsyncLocalStorage} from 'node:async_hooks';

// Only application-owned SQL reaches this adapter. Values remain bound parameters.
export function postgresSQL(sql) {
  let i=0;
  sql=sql.replace(/'(?:''|[^'])*'|"(?:""|[^"])*"|\?/g, token => token==='?'?'$'+(++i):token);
  sql=sql.replace(/instr\(payload,\s*(\$\d+)\)/gi,'strpos(payload,$1)');
  sql=sql.replace(/SET count=count\+1/gi,'SET count=auth_limits.count+1');
  if(/^INSERT OR IGNORE /i.test(sql))sql=sql.replace(/^INSERT OR IGNORE /i,'INSERT ')+' ON CONFLICT DO NOTHING';
  return sql;
}
function normalize(row) {
  if(!row)return row;
  return Object.fromEntries(Object.entries(row).map(([k,v])=>[k,typeof v==='bigint'?Number(v):v]));
}
export function createDatabase({query,transaction,close,dialect,raw}) {
  const ctx=new AsyncLocalStorage();
  const execute=async(sql,params=[])=>{
    const active=ctx.getStore();
    return (active||query)(dialect==='postgres'?postgresSQL(sql):sql,params);
  };
  return {
    dialect,raw,
    prepare(sql){return {
      async get(...params){return normalize((await execute(sql,params)).rows[0]);},
      async all(...params){return (await execute(sql,params)).rows.map(normalize);},
      async run(...params){return {changes:Number((await execute(sql,params)).rowCount)};}
    };},
    async exec(sql){return execute(sql);},
    async transaction(fn){
      if(ctx.getStore())return fn();
      return transaction(tx=>ctx.run(tx,fn));
    },
    close
  };
}
export async function openPostgres(connectionString) {
  const {Pool,types}=await import('pg');
  types.setTypeParser(20,value=>{
    const n=Number(value);if(!Number.isSafeInteger(n))throw Error('Database integer exceeds safe range');return n;
  });
  const uri=new URL(connectionString);
  if(!['postgres:','postgresql:'].includes(uri.protocol))throw Error('DATABASE_URL must be a PostgreSQL URL');
  for(const k of ['sslmode','sslcert','sslkey','sslrootcert','sslnegotiation','options'])uri.searchParams.delete(k);
  const pool=new Pool({connectionString:uri.toString(),max:3,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,
    ssl:{rejectUnauthorized:true,...(process.env.DATABASE_CA_CERT?{ca:process.env.DATABASE_CA_CERT}:{})},
    options:'-c search_path=seabird_private,pg_catalog',statement_timeout:15000,application_name:'seabird-cms'});
  pool.on('error',()=>console.error('Database connection interrupted'));
  const query=(sql,params)=>pool.query(sql,params);
  const db=createDatabase({dialect:'postgres',query,close:()=>pool.end(),transaction:async fn=>{
    const client=await pool.connect();
    try{await client.query('BEGIN');const value=await fn((sql,params)=>client.query(sql,params));await client.query('COMMIT');return value;}
    catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}
    finally{client.release();}
  }});
  try{await db.prepare('SELECT id FROM cms_state LIMIT 1').get();}catch(error){await pool.end();const code=/^[A-Z0-9_]{2,80}$/.test(error?.code||'')?error.code:'UNKNOWN';throw Error('Cannot connect to prepared CMS database ('+code+'). Check DATABASE_URL, TLS certificate and schema permissions.');}
  return db;
}
export async function openSQLite(filename,schema) {
  const {DatabaseSync}=await import('node:sqlite');
  const raw=new DatabaseSync(filename);
  raw.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
  raw.exec(schema);
  let queue=Promise.resolve();
  const lock=fn=>{const next=queue.then(fn,fn);queue=next.catch(()=>{});return next;};
  const query=async(sql,params=[])=>{
    const stmt=raw.prepare(sql);
    if(stmt.columns().length){const rows=stmt.all(...params);return {rows,rowCount:rows.length};}
    const result=stmt.run(...params);return {rows:[],rowCount:Number(result.changes)};
  };
  return createDatabase({dialect:'sqlite',raw,query:(...args)=>lock(()=>query(...args)),close:()=>lock(()=>raw.close()),transaction:fn=>lock(async()=>{
    raw.exec('BEGIN IMMEDIATE');try{const value=await fn(query);raw.exec('COMMIT');return value;}catch(e){raw.exec('ROLLBACK');throw e;}
  })});
}
