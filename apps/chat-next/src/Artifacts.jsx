import React,{useState,useEffect,useRef,useMemo} from 'react';
import {PanelRight,X,FileCode,Search} from 'lucide-react';
import {extractArtifacts} from './artifacts.js';
import CodeWorkspace from './CodeWorkspace.jsx';
export default function Artifacts({messages}){
 const items=useMemo(()=>extractArtifacts(messages),[messages]),[open,setOpen]=useState(false),[id,setId]=useState(null),[query,setQuery]=useState(''),trigger=useRef(null);
 const filtered=useMemo(()=>items.filter(a=>!query.trim()||(a.title+' '+a.language+' '+a.extension).toLowerCase().includes(query.trim().toLowerCase())),[items,query]);
 const selected=filtered.find(a=>a.id===id)||filtered[0];
 function close(){setOpen(false);requestAnimationFrame(()=>trigger.current?.focus())}
 useEffect(()=>{if(!open)return;const key=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))close()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[open]);
 return <><button ref={trigger} className="icon artifacts-toggle" type="button" title="成果工作台" aria-label="成果工作台" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><PanelRight size={19}/>{items.length>0&&<span>{items.length}</span>}</button>{open&&<aside className="artifacts-pane" aria-label="成果工作台面板"><header><div><strong>成果工作台</strong><small>当前会话 · {items.length} 项</small></div><button className="icon" aria-label="关闭成果工作台" onClick={close}><X size={18}/></button></header>{items.length===0?<div className="artifacts-empty"><FileCode size={28}/><p>AI 回复中的完整代码块会自动收录在这里。</p><small>支持代码、LaTeX、Markdown、HTML 等源码。</small></div>:<><label className="artifacts-search"><Search size={15}/><input aria-label="筛选成果" placeholder="筛选成果类型…" value={query} onChange={e=>setQuery(e.target.value)}/></label><nav aria-label="成果列表">{filtered.map(a=><button key={a.id} type="button" aria-pressed={selected?.id===a.id} onClick={()=>setId(a.id)}>{a.title}<small>.{a.extension}</small></button>)}</nav>{selected?<section className="artifacts-source"><div><strong>{selected.title}</strong><span>原始 {selected.code.length.toLocaleString()} 字符</span></div><CodeWorkspace key={selected.id+':'+selected.code} artifact={selected}/></section>:<p className="notice">没有匹配的成果。</p>}</>}<p className="notice">修改仅保存于当前浏览器，不更改原始消息。HTML 预览禁止脚本、网络和表单。</p></aside>}</>
}
