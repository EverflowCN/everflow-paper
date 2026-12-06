import React,{useRef,useEffect,useState,useLayoutEffect,useContext,useCallback,createContext} from 'react';
import {Copy,Check,LoaderCircle,AlertCircle,BookOpen,Calculator,Network,ArrowUpRight,CornerDownLeft,MoreHorizontal,Download,X,Info} from 'lucide-react';
// Original implementation inspired by state-driven UI motion, not copied component source.
export function MotionGroup({className='',label,children}){
 const ref=useRef(null),[rect,setRect]=useState(null);
 useLayoutEffect(()=>{
  const root=ref.current;if(!root)return;
  const measure=()=>{const b=root.querySelector('button[aria-pressed="true"]');if(!b){setRect(null);return}const r=root.getBoundingClientRect(),q=b.getBoundingClientRect();setRect(old=>{const next={x:q.left-r.left-root.clientLeft,y:q.top-r.top-root.clientTop,w:q.width,h:q.height};return old&&Object.keys(next).every(k=>Math.abs(next[k]-old[k])<.1)?old:next})};
  measure();const observer=new ResizeObserver(measure);observer.observe(root);for(const b of root.querySelectorAll('button'))observer.observe(b);
  const mutations=new MutationObserver(measure);mutations.observe(root,{subtree:true,attributes:true,attributeFilter:['aria-pressed'],childList:true});
  return()=>{observer.disconnect();mutations.disconnect()};
 },[label]);
 return <div ref={ref} className={className+' motion-group'} role="group" aria-label={label}>{rect&&<span aria-hidden="true" className="motion-selection" style={{width:rect.w,height:rect.h,transform:'translate('+rect.x+'px,'+rect.y+'px)'}}/>}{children}</div>
}
export function ReplyStatus({active}){return active?<div className="reply-status" role="status"><LoaderCircle size={15} className="motion-spin" aria-hidden="true"/><span>等待模型回复…</span></div>:null}
export function CopyFeedback({text,label='复制',className='icon',showLabel=false}){
 const notify=useMotionNotice();const [status,setStatus]=useState('idle'),timer=useRef(null),live=useRef(true);
 useEffect(()=>{live.current=true;return()=>{live.current=false;clearTimeout(timer.current)}},[]);
 async function copy(){if(!text)return;clearTimeout(timer.current);setStatus('pending');try{await navigator.clipboard.writeText(text);if(live.current){setStatus('done');notify('文本已写入剪贴板','success')}}catch{if(live.current){setStatus('error');notify('无法写入剪贴板，请手动复制','error')}}finally{if(live.current)timer.current=setTimeout(()=>setStatus('idle'),1800)}}
 return <><button type="button" className={className+' motion-copy'} data-copy-state={status} title={status==='done'?'已复制':status==='error'?'复制失败，请手动选择文本':label} aria-label={label} disabled={!text||status==='pending'} onClick={copy}>{status==='done'?<Check size={16}/>:status==='error'?<AlertCircle size={16}/>:<Copy size={16}/>}{showLabel&&(status==='done'?'已复制':label)}</button><span className="motion-sr" role="status">{status==='done'?'复制成功':status==='error'?'复制失败':''}</span></>
}

const PROMPTS=[{Icon:Network,title:'408 原理精讲',text:'逐步讲解 TCP 三次握手的原理、状态变化和常见易错点。'},{Icon:Calculator,title:'数学二公式推导',text:'从定义推导二重积分的极坐标换元，并给出一道原创练习。'},{Icon:BookOpen,title:'复习学习资料',text:'帮我梳理今天要复习的知识点，并给出一份自测清单。'}];
export function PromptSuggestions({visible,onChoose}){if(!visible)return null;return <section className="motion-prompts" aria-label="提问建议">{PROMPTS.map(({Icon,title,text})=><button type="button" key={title} onClick={()=>onChoose(text)} title={text}><Icon size={17} aria-hidden="true"/><span>{title}</span><ArrowUpRight size={14} aria-hidden="true"/></button>)}</section>}

const COMPLETIONS=[
 ['tcp','TCP 三次握手的状态变化与易错点'],['cache','Cache 地址映射与命中率计算'],['dijkstra','Dijkstra 算法的执行过程与复杂度'],
 ['二重积分','二重积分的积分区域、换元与计算'],['线性代数','线性代数的秩、相似与特征值'],['极限','极限计算的常用方法与易错点'],
 ['408','408 四科高频考点与专项训练'],['错题','错题的错误原因与针对性复习']
];
export function completionFor(value){
 const text=String(value||'');
 if(!text||text.length>30||text.trim()!==text||text.includes('\n'))return '';
 return COMPLETIONS.find(([key,full])=>full.toLowerCase().startsWith(text.toLowerCase())&&key.toLowerCase().startsWith(text.toLowerCase())&&text.length>=2)?.[1]||'';
}
export function GhostSuggestion({draft,disabled,onChoose}){
 const suggestion=disabled?'':completionFor(draft);
 if(!suggestion)return null;
 return <div className="ghost-suggestion"><button type="button" onClick={()=>onChoose(suggestion)} aria-label={'补全为 '+suggestion}><span><strong>{draft}</strong>{suggestion.slice(draft.length)}</span><CornerDownLeft size={14} aria-hidden="true"/><small>补全</small></button></div>;
}
export function MessageMenu({text,disabled}){
 const notify=useMotionNotice();const [open,setOpen]=useState(false),root=useRef(null),trigger=useRef(null);
 useEffect(()=>{if(!open)return;const close=e=>{if(!root.current?.contains(e.target))setOpen(false)};const key=e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}};document.addEventListener('pointerdown',close);document.addEventListener('keydown',key);return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key)}},[open]);
 function download(){if(!text)return;const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Evera-message.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('已发起文本下载','info');setOpen(false);trigger.current?.focus()}
 return <div ref={root} className="motion-message-menu"><button ref={trigger} type="button" className="icon" aria-label="更多消息操作" aria-expanded={open} disabled={disabled||!text} onClick={()=>setOpen(v=>!v)}><MoreHorizontal size={16}/></button>{open&&<div className="motion-menu-popover" role="group" aria-label="消息操作"><button type="button" onClick={download}><Download size={16}/> 保存文本</button></div>}</div>;
}

const MotionNoticeContext=createContext(()=>{});
export function useMotionNotice(){return useContext(MotionNoticeContext)}
function NoticeItem({item,onDismiss}){
 const Icon=item.kind==='success'?Check:item.kind==='error'?AlertCircle:Info;
 return <article className="motion-toast" data-kind={item.kind}><Icon size={18} aria-hidden="true"/><span>{item.text}</span><button type="button" className="icon" aria-label="关闭此通知" onClick={()=>onDismiss(item.id)}><X size={16}/></button></article>
}
export function MotionNoticeProvider({children}){
 const [items,setItems]=useState([]),sequence=useRef(0);
 const dismiss=useCallback(id=>setItems(old=>old.filter(x=>x.id!==id)),[]);
 const notify=useCallback((text,kind='info')=>{const id=++sequence.current;setItems(old=>[...old.slice(-3),{id,text:String(text).slice(0,180),kind:['success','error','info'].includes(kind)?kind:'info'}])},[]);
 return <MotionNoticeContext.Provider value={notify}>{children}<section className="motion-toast-stack" aria-label="操作通知" hidden={!items.length}><div className="motion-toast-live" role="status" aria-live="polite">{items.at(-1)?.text||''}</div>{items.length>1&&<button className="motion-toast-clear" type="button" onClick={()=>setItems([])}>清除通知</button>}{items.map(item=><NoticeItem key={item.id} item={item} onDismiss={dismiss}/>)}</section></MotionNoticeContext.Provider>
}
