/* Evera safe Markdown renderer. No raw HTML insertion, no external image loading.
 * Keep TeX spans intact for MathJax, including multiline display formulas.
 */
export function tokenizeInline(text){
 const pattern=/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|(?<!\\)\$(?!\$)[^\n$]+?(?<!\\)\$|\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|\[[^\]\n]+\]\([^\s)]+\))/g;
 let last=0,out=[];for(const m of String(text).matchAll(pattern)){if(m.index>last)out.push({type:'text',value:text.slice(last,m.index)});const v=m[0];if(v.startsWith('$')||v.startsWith('\\'))out.push({type:'math',value:v});else if(v.startsWith('\x60'))out.push({type:'code',value:v.slice(1,-1)});else if(v.startsWith('**')||v.startsWith('__'))out.push({type:'strong',value:v.slice(2,-2)});else if(v.startsWith('~~'))out.push({type:'del',value:v.slice(2,-2)});else{const p=v.match(/^\[([^\]]+)\]\(([^)]+)\)$/);out.push({type:'link',value:p[1],href:p[2]})}last=m.index+v.length}if(last<text.length)out.push({type:'text',value:text.slice(last)});return out;
}
function el(tag,text){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node}
function inline(parent,text){for(const t of tokenizeInline(text)){if(t.type==='text'||t.type==='math')parent.append(document.createTextNode(t.value));else if(t.type==='link'){let url;try{url=new URL(t.href);if(!['https:','http:'].includes(url.protocol))throw Error()}catch{parent.append(document.createTextNode(t.value+' ('+t.href+')'));continue}const a=el('a',t.value);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';parent.append(a)}else parent.append(el(t.type,t.value))}}
export function parseBlocks(value){
 const lines=String(value||'').replace(/\r\n?/g,'\n').split('\n');let i=0,out=[];
 const cell=s=>s.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(v=>v.trim().replace(/\\\|/g,'|'));
 const tableDivider=s=>/^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(s||'');
 const list=s=>s.match(/^\s{0,3}(?:(\d+)[.)]|([-+*]))\s+(.+)$/);
 const special=s=>/^\s{0,3}(?:\x60{3,}|~{3,}|#{1,6}\s|>\s?|(?:[-*_]\s*){3,}$|\$\$|\\\[)/.test(s)||Boolean(list(s));
 while(i<lines.length){const line=lines[i];if(!line.trim()){i++;continue}let m;
  if(m=line.match(/^\s{0,3}(\x60{3,}|~{3,})\s*([^\s]*)\s*$/)){let body=[];const fence=m[1];i++;while(i<lines.length&&!new RegExp('^\\s{0,3}'+fence[0]+'{'+fence.length+',}\\s*$').test(lines[i]))body.push(lines[i++]);if(i<lines.length)i++;out.push({type:'code',lang:m[2],value:body.join('\n')});continue}
  if(/^\s*(\$\$|\\\[)/.test(line)){const open=line.trimStart().startsWith('$$')?'$$':'\\[',close=open==='$$'?'$$':'\\]';let body=[line];i++;if(!line.trimStart().slice(2).includes(close)){while(i<lines.length){const x=lines[i++];body.push(x);if(x.includes(close))break}}out.push({type:'math',value:body.join('\n')});continue}
  if(m=line.match(/^\s{0,3}(#{1,6})\s+(.+)$/)){out.push({type:'heading',level:m[1].length,value:m[2].replace(/\s+#+$/,'')});i++;continue}
  if(/^\s{0,3}(?:-\s*){3,}$|^\s{0,3}(?:\*\s*){3,}$|^\s{0,3}(?:_\s*){3,}$/.test(line)){out.push({type:'hr'});i++;continue}
  if(line.includes('|')&&tableDivider(lines[i+1])){const header=cell(line),alignment=cell(lines[i+1]).map(c=>c.startsWith(':')&&c.endsWith(':')?'center':c.endsWith(':')?'right':'left');let rows=[];i+=2;while(i<lines.length&&lines[i].trim()&&lines[i].includes('|')&&!special(lines[i]))rows.push(cell(lines[i++]));out.push({type:'table',header,alignment,rows});continue}
  if(m=list(line)){const ordered=Boolean(m[1]),start=Number(m[1])||1,items=[];while(i<lines.length){const a=list(lines[i]);if(!a||Boolean(a[1])!==ordered)break;items.push(a[3]);i++}out.push({type:'list',ordered,start,items});continue}
  if(/^\s{0,3}>/.test(line)){let body=[];while(i<lines.length&&/^\s{0,3}>/.test(lines[i]))body.push(lines[i++].replace(/^\s{0,3}>\s?/,''));out.push({type:'quote',value:body.join('\n')});continue}
  let body=[line];i++;while(i<lines.length&&lines[i].trim()&&!special(lines[i])&&!(lines[i].includes('|')&&tableDivider(lines[i+1])))body.push(lines[i++]);out.push({type:'paragraph',value:body.join('\n')});
 }return out;
}
export function renderMarkdown(root,value,copyText){
 root.replaceChildren();for(const b of parseBlocks(value)){let n;
 switch(b.type){case 'heading':n=el('h'+Math.min(6,b.level));inline(n,b.value);break;
 case 'hr':n=el('hr');break;
 case 'math':n=el('div',b.value);n.className='math-block';break;
 case 'code':n=el('div');n.className='code-block';const bar=el('div');bar.className='code-toolbar';bar.append(el('span',b.lang||'代码'));const button=el('button','复制代码');button.type='button';button.onclick=async()=>{button.textContent=await copyText(b.value)?'已复制':'复制失败'};bar.append(button);const pre=el('pre');pre.append(el('code',b.value));n.append(bar,pre);break;
 case 'table':n=el('div');n.className='markdown-table-wrap';const table=el('table'),head=el('thead'),hr=el('tr');b.header.forEach((v,i)=>{const th=el('th');th.style.textAlign=b.alignment[i]||'left';inline(th,v);hr.append(th)});head.append(hr);const tbody=el('tbody');for(const row of b.rows){const tr=el('tr');b.header.forEach((_,i)=>{const td=el('td');td.style.textAlign=b.alignment[i]||'left';inline(td,row[i]||'');tr.append(td)});tbody.append(tr)}table.append(head,tbody);n.append(table);break;
 case 'list':n=el(b.ordered?'ol':'ul');if(b.ordered)n.start=b.start;for(const item of b.items){const li=el('li');inline(li,item);n.append(li)}break;
 case 'quote':n=el('blockquote');inline(n,b.value);break;
 default:n=el('p');inline(n,b.value);
 }root.append(n)}
}
