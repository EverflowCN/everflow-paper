import React,{useRef,useEffect,useState,useLayoutEffect} from 'react';
import {Copy,Check,LoaderCircle,AlertCircle,BookOpen,Calculator,Network,ArrowUpRight} from 'lucide-react';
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
 const [status,setStatus]=useState('idle'),timer=useRef(null),live=useRef(true);
 useEffect(()=>{live.current=true;return()=>{live.current=false;clearTimeout(timer.current)}},[]);
 async function copy(){if(!text)return;clearTimeout(timer.current);setStatus('pending');try{await navigator.clipboard.writeText(text);if(live.current)setStatus('done')}catch{if(live.current)setStatus('error')}finally{if(live.current)timer.current=setTimeout(()=>setStatus('idle'),1800)}}
 return <><button type="button" className={className+' motion-copy'} data-copy-state={status} title={status==='done'?'已复制':status==='error'?'复制失败，请手动选择文本':label} aria-label={label} disabled={!text||status==='pending'} onClick={copy}>{status==='done'?<Check size={16}/>:status==='error'?<AlertCircle size={16}/>:<Copy size={16}/>}{showLabel&&(status==='done'?'已复制':label)}</button><span className="motion-sr" role="status">{status==='done'?'复制成功':status==='error'?'复制失败':''}</span></>
}

const PROMPTS=[{Icon:Network,title:'408 原理精讲',text:'逐步讲解 TCP 三次握手的原理、状态变化和常见易错点。'},{Icon:Calculator,title:'数学二公式推导',text:'从定义推导二重积分的极坐标换元，并给出一道原创练习。'},{Icon:BookOpen,title:'复习学习资料',text:'帮我梳理今天要复习的知识点，并给出一份自测清单。'}];
export function PromptSuggestions({visible,onChoose}){if(!visible)return null;return <section className="motion-prompts" aria-label="提问建议">{PROMPTS.map(({Icon,title,text})=><button type="button" key={title} onClick={()=>onChoose(text)} title={text}><Icon size={17} aria-hidden="true"/><span>{title}</span><ArrowUpRight size={14} aria-hidden="true"/></button>)}</section>}
