const mermaid=globalThis.mermaid;
import {diagramSource} from './diagram-rules.js';
const root=document.getElementById('diagram');
let used=false;
function report(status,height){parent.postMessage({kind:'evera-diagram-result',status,height},'*')}
window.addEventListener('message',async e=>{
 if(e.source!==parent||used||e.data?.kind!=='evera-diagram-source')return;
 used=true;
 const source=diagramSource(e.data.source);
 if(!source){root.textContent='图表格式不支持或超过安全限制。';report('error',90);return}
 try{
  mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'default',layout:'dagre',maxTextSize:12000,maxEdges:100,suppressErrorRendering:true,flowchart:{htmlLabels:false,useMaxWidth:true},gantt:{useMaxWidth:true},logLevel:'fatal'});
  const result=await mermaid.render('evera_mermaid',source);
  root.innerHTML=result.svg;
  const svg=root.querySelector('svg');if(!svg)throw Error('no svg');
  svg.style.maxWidth='100%';svg.style.height='auto';
  for(const node of root.querySelectorAll('a')){node.removeAttribute('href');node.removeAttribute('xlink:href')}
  requestAnimationFrame(()=>report('ok',Math.ceil(root.getBoundingClientRect().height)+24));
 }catch{root.textContent='图表语法解析失败，请检查源码。';report('error',100)}
});
parent.postMessage({kind:'evera-diagram-ready'},'*');
