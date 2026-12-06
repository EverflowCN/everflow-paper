import React,{useRef,useState,useEffect,lazy,Suspense} from 'react';
import {FileText,X,BookOpen} from 'lucide-react';
import {DOCUMENT_ACCEPT,DOCUMENT_LIMIT,readDocument,documentDraft} from './document-reader.js';
const PDFPagePreview=lazy(()=>import('./PDFPagePreview.jsx'));
export default function DocumentControls({disabled,onInsert}){
 const input=useRef(null),controller=useRef(null),[state,setState]=useState(null),[text,setText]=useState(''),[error,setError]=useState(''),[pdfFile,setPdfFile]=useState(null),[view,setView]=useState('text');
 useEffect(()=>()=>controller.current?.abort(),[]);
 function close(){controller.current?.abort();controller.current=null;setState(null);setText('');setError('');setPdfFile(null);setView('text')}
 async function select(file){
  if(!file)return;
  controller.current?.abort();const ac=new AbortController();controller.current=ac;
  setState({name:file.name,loading:true});setText('');setError('');setView('text');setPdfFile(/\.pdf$/i.test(file.name)?file:null);
  try{const value=await readDocument(file,ac.signal);if(!ac.signal.aborted){setState(value);setText(value.text)}}
  catch(e){if(!ac.signal.aborted){setState({name:file.name,failed:true});setError(String(e?.message||'无法读取文档').slice(0,240))}}
 }
 function insert(){if(!text.trim()||!state||state.loading||state.failed)return;try{onInsert(documentDraft(state.name,text));close()}catch(e){setError(String(e.message||e))}}
 return <><input ref={input} type="file" accept={DOCUMENT_ACCEPT} className="file-input" aria-label="选择文档文件" onChange={e=>{void select(e.target.files?.[0]);e.target.value=''}}/><button type="button" className="attach-button" aria-label="添加文档" title="本地读取文档" disabled={disabled} onClick={()=>input.current?.click()}><FileText size={18}/></button>{state&&<div className="modal-backdrop" onClick={close}><section className="modal document-preview" role="dialog" aria-modal="true" aria-label="文档文字预览" onClick={e=>e.stopPropagation()}><header><h2>文档文字预览</h2><button type="button" className="icon" aria-label="关闭文档预览" onClick={close}><X size={18}/></button></header><strong className="document-name">{state.name}</strong>{pdfFile&&!state.loading&&<div className="pdf-preview-tabs" role="group" aria-label="PDF 预览模式"><button type="button" aria-pressed={view==='text'} onClick={()=>setView('text')}><FileText size={16}/>文字预览</button><button type="button" aria-pressed={view==='page'} onClick={()=>setView('page')}><BookOpen size={16}/>页面预览</button></div>}{view==='page'&&pdfFile?<Suspense fallback={<p role="status">正在加载 PDF 预览…</p>}><PDFPagePreview file={pdfFile}/></Suspense>:state.loading?<p role="status">正在本地读取文档…</p>:!state.failed?<><p className="notice">{state.pages!==null?'已读取 '+state.pages+' / '+state.totalPages+' 页 · ':''}{state.truncated?'超出本次提取上限，仅显示前部文字。':'已提取文字。'} PDF 文字不代表完整版式、图片或公式。</p><textarea aria-label="待发送的文档文字" maxLength={DOCUMENT_LIMIT} value={text} onChange={e=>setText(e.target.value)}/><p className="notice">{text.length.toLocaleString('zh-CN')} / {DOCUMENT_LIMIT.toLocaleString('zh-CN')} 字符 · 可删除不需要的内容。插入后仍需手动发送；文字将作为聊天正文保存在本地历史，并在后续相关对话中可能发给所选模型。</p></>:null}{error&&view==='text'&&<p role="alert">{error}</p>}<div className="settings-tools"><button type="button" onClick={close}>取消</button><button type="button" disabled={disabled||state.loading||state.failed||!text.trim()} onClick={insert}>插入到输入框</button></div></section></div>}</>
}
