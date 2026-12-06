import {build} from 'esbuild';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
// Official Tiny IIFE is local and excludes ELK. Keep all existing publication scans.
await mkdir('src/generated',{recursive:true});
const tiny=await readFile('node_modules/@mermaid-js/tiny/dist/mermaid.tiny.js','utf8');
const bridge=await build({entryPoints:['src/diagram-frame.js'],bundle:true,format:'iife',platform:'browser',target:'es2022',minify:true,legalComments:'inline',write:false});
await writeFile('src/generated/diagram-frame.js',tiny+'\n;\n'+bridge.outputFiles[0].text);
