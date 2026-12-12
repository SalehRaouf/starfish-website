// Node entrypoint for Render and other hosts. Secrets come only from the environment.
import {spawn} from 'node:child_process';
if(!process.env.PUBLIC_ORIGIN&&process.env.RENDER_EXTERNAL_URL)process.env.PUBLIC_ORIGIN=process.env.RENDER_EXTERNAL_URL;
if(process.env.DATABASE_URL){
 const result=await new Promise(resolve=>{const child=spawn(process.execPath,['server/setup-storage.mjs'],{stdio:'inherit',env:process.env});child.on('exit',resolve);child.on('error',()=>resolve(1));});
 if(result!==0)throw Error('Storage setup failed; startup stopped');
}
if(process.env.CMS_OWNER_EMAIL){
 const result=await new Promise(resolve=>{const child=spawn(process.execPath,['server/manage.mjs','init-owner',process.env.CMS_OWNER_EMAIL],{stdio:'inherit',env:process.env});child.on('exit',resolve);child.on('error',()=>resolve(1));});
 if(result!==0)throw Error('Owner initialization failed; startup stopped');
}
await import('./server.mjs');
