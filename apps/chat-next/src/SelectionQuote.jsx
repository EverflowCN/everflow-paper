import React,{useEffect,useState} from 'react';
import {Quote} from 'lucide-react';
import {messageText,quotedDraft} from './context-window.js';
export function QuoteAction({message,onQuote,disabled}){
 return <button type="button" className="icon" title="引用消息" aria-label="引用消息" disabled={disabled||!messageText(message).trim()} onClick={()=>onQuote(quotedDraft(messageText(message),message.role))}><Quote size={16}/></button>
}
export default function SelectionQuote({viewportRef,onQuote,disabled}){
 const [selection,setSelection]=useState(null);
 useEffect(()=>{
  let frame=0;
  const refresh=()=>{
   frame=0;const s=window.getSelection(),viewport=viewportRef.current;
   if(disabled||!viewport||!s||s.isCollapsed||s.rangeCount!==1){setSelection(null);return}
   const el=n=>n?.nodeType===1?n:n?.parentElement;
   const start=el(s.anchorNode)?.closest('.message.assistant .markdown'),end=el(s.focusNode)?.closest('.message.assistant .markdown');
   if(!start||start!==end||!viewport.contains(start)){setSelection(null);return}
   const range=s.getRangeAt(0),rect=range.getBoundingClientRect(),v=viewport.getBoundingClientRect();const fragment=range.cloneContents();for(const node of fragment.querySelectorAll('.katex')){const annotation=node.querySelector('annotation[encoding="application/x-tex"]');if(annotation)node.replaceWith(document.createTextNode('$'+annotation.textContent+'$'))}const text=(fragment.textContent||s.toString()).trim();
   if(!text||rect.bottom<v.top||rect.top>v.bottom){setSelection(null);return}
   setSelection({text,left:Math.min(innerWidth-75,Math.max(75,rect.left+rect.width/2)),top:Math.max(v.top+5,rect.top-40)});
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(refresh)};
  const viewport=viewportRef.current;document.addEventListener('selectionchange',schedule);viewport?.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);schedule();
  return()=>{cancelAnimationFrame(frame);document.removeEventListener('selectionchange',schedule);viewport?.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule)};
 },[disabled,viewportRef]);
 if(!selection)return null;
 return <button type="button" className="selection-quote" style={{left:selection.left,top:selection.top}} onPointerDown={e=>e.preventDefault()} onClick={()=>{if(disabled)return;onQuote(quotedDraft(selection.text,'assistant'));window.getSelection()?.removeAllRanges();setSelection(null)}}><Quote size={14}/> 追问选中文字</button>
}
