import fs from 'node:fs/promises';
import path from 'node:path';
import {brotliCompressSync,gzipSync,constants} from 'node:zlib';
const root=path.resolve(import.meta.dirname,'../site');
async function visit(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);if(entry.isDirectory()){await visit(p);continue}if(!/\.(js|css|svg|ttf|json)$/.test(p)||/(^|\/)(admin|app)\.js$/.test(p))continue;const data=await fs.readFile(p);for(const [suffix,bytes]of [['.br',brotliCompressSync(data,{params:{[constants.BROTLI_PARAM_QUALITY]:8}})],['.gz',gzipSync(data,{level:9})]]){if(bytes.length<data.length)await fs.writeFile(p+suffix,bytes)}}}
await visit(root);
