// Versioned, bounded, declarative component protocol. No eval, arbitrary JS,
// URL, HTML, CSS, event handler, network or storage access from model output.
const str=(v,max=200)=>typeof v==='string'&&v.trim()&&v.length<=max?v:null;
const num=(v,min=-10000,max=10000)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const array=(v,min,max)=>Array.isArray(v)&&v.length>=min&&v.length<=max;
const textList=(v,min,max,len=200)=>array(v,min,max)&&v.every(x=>str(x,len));
export function parseWidget(raw){
 if(typeof raw!=='string'||raw.length>18000)return null;
 let p;try{p=JSON.parse(raw)}catch{return null}
 if(!p||typeof p!=='object'||Array.isArray(p)||p.version!==1||!str(p.title,100))return null;
 const head={version:1,title:p.title,type:p.type};
 switch(p.type){
 case 'function':{
  if(!array(p.coefficients,1,5)||!p.coefficients.every(x=>num(x,-20,20))||!array(p.domain,2,2)||!p.domain.every(x=>num(x,-10,10))||p.domain[0]>=p.domain[1])return null;
  return {...head,coefficients:p.coefficients,domain:p.domain};
 }
 case 'algorithm':{
  if(['bfs','dfs'].includes(p.algorithm))return {...head,algorithm:p.algorithm,start:['A','B','C','D','E','F'].includes(p.start)?p.start:'A'};
  if(!array(p.values,2,p.algorithm==='quicksort'?12:20)||!p.values.every(x=>Number.isInteger(x)&&num(x,p.algorithm==='quicksort'?-99:0,99)))return null;
  if(p.algorithm==='quicksort')return {...head,algorithm:p.algorithm,values:p.values};
  if(['FIFO','LRU'].includes(p.algorithm)&&Number.isInteger(p.capacity)&&num(p.capacity,2,5))return {...head,algorithm:p.algorithm,values:p.values,capacity:p.capacity};
  return null;
 }
 case 'calculator':
  if(!['subnet','cache','binary'].includes(p.calculator))return null;
  return {...head,calculator:p.calculator};
 case 'quiz':
  if(!str(p.stem,1600)||!textList(p.options,2,6,500)||!Number.isInteger(p.answer)||p.answer<0||p.answer>=p.options.length)return null;
  return {...head,stem:p.stem,options:p.options,answer:p.answer,explanation:str(p.explanation,1600)||''};
 case 'chart':
  if(!array(p.items,1,12)||!p.items.every(x=>x&&str(x.label,60)&&num(x.value,0,1e9)))return null;
  return {...head,items:p.items.map(x=>({label:x.label,value:x.value})),unit:str(p.unit,20)||''};
 case 'gantt':{
  if(!array(p.tasks,1,24)||!p.tasks.every(t=>t&&str(t.label,80)&&Number.isInteger(t.start)&&num(t.start,0,365)&&Number.isInteger(t.duration)&&num(t.duration,1,366)&&t.start+t.duration<=366&&num(t.progress??0,0,100)))return null;
  return {...head,tasks:p.tasks.map(t=>({label:t.label,start:t.start,duration:t.duration,progress:t.progress??0})),unit:str(p.unit,12)||'天'};
 }
 case 'mindmap':
 case 'graph':{
  if(!array(p.nodes,2,24)||!p.nodes.every(n=>n&&str(n.id,24)&&/^[a-zA-Z0-9_-]+$/.test(n.id)&&str(n.label,80)&&Number.isInteger(n.layer)&&num(n.layer,0,9)))return null;
  const ids=new Set(p.nodes.map(n=>n.id));if(ids.size!==p.nodes.length||!array(p.edges,1,40)||!p.edges.every(e=>e&&ids.has(e.from)&&ids.has(e.to)&&e.from!==e.to))return null;
  if(p.type==='mindmap'){
   const roots=p.nodes.filter(n=>n.layer===0),byId=new Map(p.nodes.map(n=>[n.id,n])),incoming=new Map(p.nodes.map(n=>[n.id,0]));
   if(roots.length!==1||p.edges.length!==p.nodes.length-1)return null;
   for(const e of p.edges){if(byId.get(e.to).layer!==byId.get(e.from).layer+1)return null;incoming.set(e.to,incoming.get(e.to)+1)}
   if(p.nodes.some(n=>incoming.get(n.id)!==(n.layer===0?0:1)))return null;
  }
  return {...head,nodes:p.nodes.map(n=>({id:n.id,label:n.label,layer:n.layer,kind:['decision','terminal'].includes(n.kind)?n.kind:'process'})),edges:p.edges.map(e=>({from:e.from,to:e.to,label:str(e.label,30)||''}))};
 }
 case 'flow':
  if(!textList(p.steps,2,12,220))return null;return {...head,steps:p.steps};
 case 'checklist':
  if(!textList(p.tasks,1,20,200))return null;return {...head,tasks:p.tasks};
 case 'lab':
  if(!array(p.inputs,1,5)||!p.inputs.every(x=>x&&str(x.label,60)&&num(x.min,-1000,1000)&&num(x.max,-1000,1000)&&x.min<x.max&&num(x.value,x.min,x.max)))return null;
  if(!array(p.outputs,1,6)||!p.outputs.every(x=>x&&str(x.label,60)&&array(x.coefficients,p.inputs.length,p.inputs.length)&&x.coefficients.every(c=>num(c,-1000,1000))&&num(x.constant??0)))return null;
  return {...head,inputs:p.inputs.map(x=>({label:x.label,min:x.min,max:x.max,value:x.value})),outputs:p.outputs.map(x=>({label:x.label,coefficients:x.coefficients,constant:x.constant??0}))};
 default:return null;
 }
}
export function polynomial(c,x){return c.reduceRight((a,v)=>a*x+v,0)}
export function derivative(c,x){return polynomial(c.slice(1).map((v,i)=>v*(i+1)),x)}
export function subnet(ip,prefix){
 if(typeof ip!=='string'||!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)||!Number.isInteger(prefix)||!num(prefix,0,32))return null;
 const parts=ip.split('.').map(Number);if(parts.some(x=>x>255))return null;
 const address=parts.reduce((a,b)=>a*256+b,0),size=2**(32-prefix),network=Math.floor(address/size)*size,format=n=>[24,16,8,0].map(s=>Math.floor(n/2**s)%256).join('.');
 return {network:format(network),broadcast:format(network+size-1),mask:format(2**32-size),addresses:size,traditionalHosts:Math.max(0,size-2)};
}
export function cacheMapping(address,blockBytes,sets){
 if(![address,blockBytes,sets].every(Number.isSafeInteger)||address<0||address>=2**32||blockBytes<1||sets<1||blockBytes>65536||sets>65536||!Number.isInteger(Math.log2(blockBytes))||!Number.isInteger(Math.log2(sets)))return null;
 const block=Math.floor(address/blockBytes);return {offset:address%blockBytes,set:block%sets,tag:Math.floor(block/sets),offsetBits:Math.log2(blockBytes),indexBits:Math.log2(sets)};
}
export const WIDGET_PROMPT='当用户明确需要交互演示、可视化、答题或计算工具时，可以在解释正文后输出独立的 fenced code block（语言 evera-ui），内容为一个合法 JSON 对象，version:1,title:string,type:组件类型。每条回答最多3个组件；不要宣称访问额外数据。若用户要求HTML网页或更自由的静态图表，可输出完整的html代码围栏（包含内联CSS和SVG，不使用外部资源、脚本或表单）；前端提供隔离式静态网页预览。类型及字段：function {coefficients:[常数项,一次项,二次项...最多5项],domain:[min,max]}；algorithm {algorithm:"quicksort"|"bfs"|"dfs"|"FIFO"|"LRU",values:[整数],capacity:2至5,start:"A"}（BFS/DFS使用固定示例图）；calculator {calculator:"subnet"|"cache"|"binary"}；quiz {stem,options:[字符串],answer:从0开始的正确选项索引,explanation}（AI生成题，非真题）；chart {items:[{label,value:非负数}],unit}；flow {steps:[字符串]}；graph {nodes:[{id:英文唯一标识,label,layer:0至9的层级,kind:"process"|"decision"|"terminal"}],edges:[{from:节点id,to:节点id,label:分支文字}]}，分支流程图使用graph；mindmap 使用与graph相同的nodes和edges字段，但必须只有一个layer=0的根节点，每个非根节点只能有一个父节点，边从上一层指向下一层；思维导图优先使用mindmap。gantt {tasks:[{label,start:从0开始的整数偏移,duration:正整数工期,progress:0至100}],unit:"天"}，排期与甘特图优先使用gantt；checklist {tasks:[字符串]}；lab {inputs:[{label,min,max,value}],outputs:[{label,coefficients:[每个输入的线性系数],constant}]}。不要在 JSON 内嵌脚本或链接；使用真实来源或注明示例。不能支持的交互用普通解释，不伪造功能。';
