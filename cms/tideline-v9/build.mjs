import {readdirSync,readFileSync,mkdirSync,writeFileSync} from 'node:fs'
const files={}
for(const name of readdirSync('client',{recursive:true})){
 if(!/\.(html|json|css|js|png|webp)$/.test(name))continue
 files['/'+name]=readFileSync('client/'+name,'base64')
}
mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true})
writeFileSync('dist/.openai/hosting.json',JSON.stringify({d1:'DB',r2:'BUCKET'}))
writeFileSync('dist/server/index.js',readFileSync('worker/leads.js','utf8')+'\n'+readFileSync('client/measurement.js','utf8')+'\n'+readFileSync('client/quality.js','utf8')+'\n'+readFileSync('client/seo.js','utf8')+'\n'+readFileSync('worker/search.mjs','utf8')+'\n'+readFileSync('worker/index.js','utf8')+'\nconst files='+JSON.stringify(files)+';\n')
