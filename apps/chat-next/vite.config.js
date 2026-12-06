import {defineConfig} from 'vite';
import {cpSync,existsSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
// Copy the pinned package's licensed resources; no CDN or uploaded PDF data.
const pdfRoot=resolve(require.resolve('pdfjs-dist/package.json'),'..');
export default defineConfig({base:'/chat-next/',build:{outDir:'dist',emptyOutDir:true},plugins:[{name:'local-pdf-resources',apply:'build',closeBundle(){
 const target=resolve('dist/pdf-resources');mkdirSync(target,{recursive:true});
 for(const name of ['standard_fonts','cmaps','wasm','LICENSE']){const source=resolve(pdfRoot,name);if(existsSync(source))cpSync(source,resolve(target,name),{recursive:true});}
}}]});
