// Only complete fenced blocks in visible assistant messages are artifacts.
const TYPES={mermaid:['Mermaid 图表','mmd'],html:['HTML','html'],htm:['HTML','html'],javascript:['JavaScript','js'],js:['JavaScript','js'],typescript:['TypeScript','ts'],ts:['TypeScript','ts'],jsx:['React JSX','jsx'],tsx:['React TSX','tsx'],python:['Python','py'],py:['Python','py'],c:['C','c'],cpp:['C++','cpp'],'c++':['C++','cpp'],java:['Java','java'],css:['CSS','css'],sql:['SQL','sql'],json:['JSON','json'],csv:['CSV','csv'],markdown:['Markdown','md'],md:['Markdown','md'],latex:['LaTeX','tex'],tex:['LaTeX','tex'],typst:['Typst','typ'],svg:['SVG','svg'],text:['文本','txt'],txt:['文本','txt'],bash:['Shell','sh'],sh:['Shell','sh']};
export function extractArtifacts(messages){
 const rows=[];
 for(const m of (messages||[]).slice(-100)){
  if(m?.role!=='assistant'||m.status?.type==='running')continue;
  for(const [part,p] of (m.content||[]).entries()){
   if(p.type!=='text'||typeof p.text!=='string')continue;
   let active=null,index=0;
   for(const line of p.text.slice(0,240000).split(/\r?\n/)){
    if(!active){const a=line.match(/^ {0,3}(\x60{3,}|~{3,})[ \t]*([a-zA-Z0-9_+.-]+)[ \t]*$/);if(a)active={mark:a[1],lang:a[2].toLowerCase(),lines:[]};else{const b=line.match(/^ {0,3}(\x60{3,}|~{3,})[^ \t]*.*$/);if(b)active={mark:b[1],lang:'',lines:[]}}continue}
    const close=line.trim();if(close.length>=active.mark.length&&[...close].every(c=>c===active.mark[0])){
     const t=TYPES[active.lang],code=active.lines.join('\n');if(t&&code.trim()&&code.length<=120000)rows.push({id:String(m.id)+':'+part+':'+index,title:t[0]+' · '+(index+1),language:active.lang,extension:t[1],code});index++;active=null;
    }else active.lines.push(line)
   }
  }
 }
 return rows.slice(-40).reverse()
}
export function artifactFilename(a){return 'evera-artifact-'+a.id.replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,64)+'.'+a.extension}
