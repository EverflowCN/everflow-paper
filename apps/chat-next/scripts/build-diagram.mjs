import {build} from 'esbuild';
import {mkdir,readFile} from 'node:fs/promises';
await mkdir('src/generated',{recursive:true});
await build({entryPoints:['src/diagram-frame.js'],bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'inline',outfile:'src/generated/diagram-frame.js',define:{'process.env.NODE_ENV':'"production"'}});

// Diagnose collisions in this public third-party renderer only; never dump app data.
const generated=await readFile('src/generated/diagram-frame.js','utf8');
const collisions=[...generated.matchAll(/(^|[^0-9])1576([^0-9]|$)/g)];
for(const m of collisions.slice(0,20)){const i=m.index+m[1].length;console.log('Renderer numeric collision:',JSON.stringify(generated.slice(Math.max(0,i-85),i+89)))}
console.log('Renderer numeric collision count:',collisions.length);
