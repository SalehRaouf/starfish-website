import {build} from 'esbuild';await build({entryPoints:['server/cms-source.ts'],outfile:'server/cms.mjs',bundle:true,platform:'node',format:'esm',external:['./runtime.mjs'],legalComments:'eof'});
