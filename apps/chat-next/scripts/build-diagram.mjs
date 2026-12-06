import {build} from 'esbuild';
import {mkdir} from 'node:fs/promises';
await mkdir('src/generated',{recursive:true});
await build({entryPoints:['src/diagram-frame.js'],bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'inline',outfile:'src/generated/diagram-frame.js',define:{'process.env.NODE_ENV':'"production"'}});
