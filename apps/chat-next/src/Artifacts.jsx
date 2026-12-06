import React,{useState,useEffect,useRef,useMemo} from 'react';
import {PanelRight, X,Copy,Download,FileCode} from 'lucide-react';
import {extractArtifacts,artifactFilename} from './artifacts.js';
import HtmlPreview from './HtmlPreview.jsx';
import MermaidPreview from './MermaidPreview.jsx';
export default function Artifacts({messages}){
 const items=useMemo(()=>extractArtifacts(messages),[messages]),[open,setOpen]=useState(false),[id,setId]=useState(null),[copied,setCopied]=useState(''),dialogRef=useRef(null);
 const selected=items.find(a=>a.id===id)||items[0];
 useEffect(()=>{setCopied('')},[selected?.id]);
 function download(){if(!selected)return;const url=URL.createObjectURL(new Blob([selected.code],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=artifactFilename(selected);a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 async function copy(){if(!selected)return;try{await navigator.clipboard.writeText(selected.code);setCopied('已复制')}catch{setCopied('复制失败，请手动选择源码')}}
 return <><button className="icon artifacts-toggle" type="button" title="成果工作台" aria-label="成果工作台" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><PanelRight size={19}/>{items.length>0&&<span>{items.length}</span>}</button>{open&&<aside className="artifacts-pane" aria-label="成果工作台面板" ref={dialogRef}><header><div><strong>成果工作台</strong><small>当前会话 · {items.length} 项</small></div><button className="icon" aria-label="关闭成果工作台" onClick={()=>setOpen(false)}><X size={18}/></button></header>{items.length===0?<div className="artifacts-empty"><FileCode size={28}/><p>AI 回复中的完整代码块会自动收录在这里。</p><small>支持代码、LaTeX、Markdown、HTML 等源码。</small></div>:<><nav aria-label="成果列表">{items.map(a=><button key={a.id} type="button" aria-pressed={selected?.id===a.id} onClick={()=>setId(a.id)}>{a.title}<small>.{a.extension}</small></button>)}</nav><section className="artifacts-source"><div><strong>{selected.title}</strong><span>{selected.code.length.toLocaleString()} 字符</span></div>{selected.extension==='mmd'?<MermaidPreview key={selected.id} code={selected.code}/>:selected.extension==='html'?<HtmlPreview key={selected.id} code={selected.code}/>:<pre tabIndex={0}><code>{selected.code}</code></pre>}<footer><button onClick={copy}><Copy size={15}/> 复制</button><button onClick={download}><Download size={15}/> 下载源码</button><small role="status">{copied}</small></footer></section></>}<p className="notice">支持源码及静态 HTML 预览；不执行脚本，不载入外部资源。</p></aside>}</>
}
