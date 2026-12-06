import React,{useState,useMemo,useRef,useEffect} from 'react';
import {History,Search,X} from 'lucide-react';
import {sessionMatches,referenceDraft} from './session-reference.js';
export default function SessionReference({threads,currentId,disabled,onInsert}){
 const dialog=useRef(null),[query,setQuery]=useState(''),[picked,setPicked]=useState(null),[open,setOpen]=useState(false);
 const rows=useMemo(()=>open?sessionMatches(threads,currentId,query):[],[threads,currentId,query,open]);
 useEffect(()=>{if(disabled&&dialog.current?.open)dialog.current.close()},[disabled]);
 return <><button type="button" className="attach-button" title="引用历史会话" aria-label="引用历史会话" disabled={disabled} onClick={()=>{setQuery('');setPicked(null);setOpen(true);dialog.current?.showModal()}}><History size={17}/></button>
 <dialog ref={dialog} className="service-picker session-reference" onClose={()=>{setOpen(false);setPicked(null)}} aria-label="历史会话引用">
 <header><h2>引用其他会话</h2><button type="button" className="icon" aria-label="关闭历史引用" onClick={()=>dialog.current?.close()}><X size={19}/></button></header>
 <p className="notice">只在本机检索其他未归档会话的可见文字。选中后预览并插入草稿，不自动发送。模型不会自动读取完整历史、图片或思考内容。</p>
 <label className="picker-search"><Search size={17}/><input aria-label="搜索历史会话内容" value={query} onChange={e=>{setQuery(e.target.value);setPicked(null)}} placeholder="搜索标题或原始消息"/></label>
 <div className="session-reference-results">{rows.map(row=><button type="button" key={row.id} aria-pressed={picked?.id===row.id} onClick={()=>setPicked(row)}><strong>{row.title}</strong><small>{row.excerpt.slice(0,120)}</small></button>)}{!rows.length&&<p className="notice">没有找到可引用的其他会话。</p>}</div>
 {picked&&<div className="session-reference-preview"><strong>即将插入草稿的原文摘录</strong><pre>{referenceDraft(picked)}</pre><button type="button" className="save" disabled={disabled} onClick={()=>{if(disabled)return;if(onInsert(referenceDraft(picked))!==false)dialog.current?.close()}}>插入引用</button></div>}
 </dialog></>
}
