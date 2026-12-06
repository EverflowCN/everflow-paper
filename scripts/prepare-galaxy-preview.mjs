import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync,readdirSync,statSync} from 'node:fs';
import {resolve,join} from 'node:path';
const [source,destination]=process.argv.slice(2).map(p=>resolve(p));
if(!source||!destination||!destination.endsWith('/site/galaxy'))throw Error('Unexpected preview path');
const target=join(destination,'runtime'),stage=target+'-staging';
rmSync(stage,{recursive:true,force:true});
mkdirSync(stage,{recursive:true});
try{
 mkdirSync(join(stage,'journey'),{recursive:true});
 for(const f of ['model.js','vector.js','vector.css'])cpSync(join(source,'journey',f),join(stage,'journey',f));
 for(const f of ['LICENSE','THIRD-PARTY-NOTICES.md'])cpSync(join(source,f),join(stage,f));
 const html=readFileSync(join(source,'vector.html'),'utf8');
 if(!html.includes('src="journey/vector.js"')||!/<head>/i.test(html))throw Error('Unexpected Galaxy entry');
 // This document is served as text and loaded only into an opaque-origin iframe.
 writeFileSync(join(stage,'scene.txt'),html);
 const journey=join(stage,'journey','vector.js');
 const original=readFileSync(journey,'utf8');
 // Preview storage is deliberately in-memory. The standalone app still uses localStorage.
 writeFileSync(journey,"const journeyPreviewStorage=(()=>{const values=new Map();return {getItem:k=>values.has(k)?values.get(k):null,setItem:(k,v)=>values.set(k,String(v))}})();\n"+original.replace(/\blocalStorage\b/g,'journeyPreviewStorage').replace('探索记录保存在本浏览器；','隔离预览：记录仅在本次页面有效；'));
 writeFileSync(join(stage,'version.json'),JSON.stringify({commit:'f0a725d69fcc15012a431847a777c62a5c40eea4',mode:'isolated-preview'}));
 // Apply existing publication markers to all runtime text, including the .txt scene.
 function check(dir){for(const n of readdirSync(dir)){const p=join(dir,n),st=statSync(p);if(st.isDirectory())check(p);else if(/\.(?:html|js|css|json|txt)$/i.test(p)){const s=readFileSync(p,'utf8');if(/EverflowCN|408-exercise-paper-generator|raw\.githubusercontent\.com\/EverflowCN|TommyTay0712|408-exam-paper|CSYanKu|ForeverLink|Hermes 408/i.test(s)||/(^|[^0-9])1576([^0-9]|$)/m.test(s))throw Error('Preview publication policy marker: '+n)}}}
 check(stage);
 rmSync(target,{recursive:true,force:true});
 cpSync(stage,target,{recursive:true});rmSync(stage,{recursive:true,force:true});
}catch(e){rmSync(stage,{recursive:true,force:true});rmSync(target,{recursive:true,force:true});throw e}
