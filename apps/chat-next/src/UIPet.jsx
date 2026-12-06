import React,{useEffect,useRef,useState} from 'react';
import {Bot,Move,Pin,EyeOff,Eye,RotateCcw} from 'lucide-react';
const KEY='evera-ui-pet-v1';
const initial={enabled:true,floating:false,x:null,y:null};
function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'null');if(!v||typeof v!=='object')return initial;return {enabled:v.enabled!==false,floating:v.floating===true,x:Number.isFinite(v.x)?v.x:null,y:Number.isFinite(v.y)?v.y:null}}catch{return initial}}
function clamp(x,y){return {x:Math.max(8,Math.min(window.innerWidth-64,x??window.innerWidth-80)),y:Math.max(64,Math.min(window.innerHeight-64,y??88))}}
function stateOf(running,messages){
 const last=messages.at(-1),parts=last?.role==='assistant'?last.content||[]:[];
 const usage=parts.find(p=>p.type==='data'&&p.name==='evera-request-usage')?.data;
 const steps=parts.find(p=>p.type==='data'&&p.name==='evera-agent-steps')?.data;
 if(running){if(Array.isArray(steps)&&steps.some(s=>s.status==='running'))return {state:'working',label:'工具执行中',usage};if(parts.some(p=>p.type==='text'&&p.text))return {state:'writing',label:'正在回复',usage};if(parts.some(p=>p.type==='reasoning'&&p.text))return {state:'thinking',label:'正在思考',usage};return {state:'waiting',label:'等待回复',usage}}
 if(last?.role==='assistant'&&last.status?.type==='incomplete')return {state:'error',label:last.status.reason==='error'?'请求失败':'生成已停止',usage};
 if(last?.role==='assistant'&&last.status?.type==='complete')return {state:'done',label:'本轮已完成',usage};
 return {state:'idle',label:'准备就绪',usage};
}
function Face({state}){
 const busy=['waiting','thinking','working','writing'].includes(state);
 return <svg viewBox="0 0 64 64" className="pet-face" aria-hidden="true"><circle cx="32" cy="32" r="27" fill="var(--pet-body)" stroke="var(--pet-edge)" strokeWidth="1.5"/><path d="M18 19 Q32 9 46 19" stroke="white" strokeOpacity=".28" strokeWidth="2.5" fill="none" strokeLinecap="round"/><g className="pet-eyes" stroke="var(--pet-ink)" strokeWidth="3.4" strokeLinecap="round" fill="none">{state==='done'?<><path d="M19 29 Q23 23 27 29"/><path d="M37 29 Q41 23 45 29"/></>:state==='error'?<><path d="M19 24 L26 31 M26 24 L19 31"/><path d="M38 24 L45 31 M45 24 L38 31"/></>:<><ellipse cx="23" cy="27" rx="2.1" ry="4.4" fill="var(--pet-ink)" stroke="none"/><ellipse cx="41" cy="27" rx="2.1" ry="4.4" fill="var(--pet-ink)" stroke="none"/></>}</g>{busy?<g className="pet-dots" fill="var(--pet-ink)"><circle cx="25" cy="40" r="1.6"/><circle cx="32" cy="40" r="1.6"/><circle cx="39" cy="40" r="1.6"/></g>:<path d={state==='error'?'M26 43 Q32 37 38 43':'M25 38 Q32 46 39 38'} stroke="var(--pet-ink)" strokeWidth="2.5" strokeLinecap="round" fill="none"/>}</svg>
}
export default function UIPet({running,messages}){
 const [settings,setSettings]=useState(read),[open,setOpen]=useState(false),[wide,setWide]=useState(()=>window.innerWidth>=1100);
 const root=useRef(null),drag=useRef(null),suppress=useRef(false);
 const {state,label,usage}=stateOf(running,messages),floating=settings.enabled&&settings.floating&&wide;
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(settings))}catch{}},[settings]);
 useEffect(()=>{const m=window.matchMedia('(min-width: 1100px)');const resize=()=>{setWide(m.matches);setSettings(s=>({...s,...clamp(s.x,s.y)}))};resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[]);
 useEffect(()=>{if(!open)return;const key=e=>{if(e.key==='Escape')setOpen(false)};const outside=e=>{if(root.current&&!root.current.contains(e.target))setOpen(false)};window.addEventListener('keydown',key);window.addEventListener('pointerdown',outside);return()=>{window.removeEventListener('keydown',key);window.removeEventListener('pointerdown',outside)}},[open]);
 function pointerDown(e){if(!floating||e.button!==0)return;drag.current={x:e.clientX,y:e.clientY,sx:settings.x,sy:settings.y,moved:false};suppress.current=false;e.currentTarget.setPointerCapture(e.pointerId)}
 function pointerMove(e){const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>5)d.moved=true;if(d.moved){setOpen(false);setSettings(s=>({...s,...clamp(d.sx+dx,d.sy+dy)}))}}
 function pointerUp(){if(drag.current?.moved)suppress.current=true;drag.current=null}
 function toggle(){if(suppress.current){suppress.current=false;return}setOpen(v=>!v)}
 const total=usage?.usage?.total;
 return <div className="pet-dock" aria-label="Evera 宠物">
 {(!settings.enabled||floating)&&<button type="button" className="pet-restore" onClick={()=>{setSettings(s=>({...s,enabled:true,floating:false}));setOpen(false)}}><Bot size={15}/>{floating?'停靠宠物':'显示宠物'}</button>}
 {settings.enabled&&<div ref={root} className={'pet-shell'+(floating?' pet-floating':'')} style={floating?{left:settings.x??undefined,top:settings.y??undefined}:undefined} data-pet-state={state}>
 <button type="button" className="pet-trigger" aria-label="打开宠物面板" aria-expanded={open} onClick={toggle} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp}><Face state={state}/>{!floating&&<span className="pet-label">{label}</span>}</button>
 {open&&<section className="pet-panel" aria-label="宠物状态面板" style={floating?{left:settings.x>window.innerWidth-240?'auto':0,right:settings.x>window.innerWidth-240?0:'auto',top:settings.y>window.innerHeight-240?'auto':'100%',bottom:settings.y>window.innerHeight-240?'100%':'auto'}:undefined}><strong>Evera Pet</strong><span className="pet-current" role="status">{label}</span><small>{Number.isFinite(total)?'本轮模型用量：'+total.toLocaleString('zh-CN')+' Tokens':'当前没有服务商返回的 Token 用量'}</small>{wide&&<button type="button" onClick={()=>{setSettings(s=>({...s,floating:!s.floating,...clamp(s.x,s.y)}));setOpen(false)}}>{floating?<Pin size={15}/>:<Move size={15}/>} {floating?'停靠到聊天界面':'悬浮并拖动'}</button>}{floating&&<button type="button" onClick={()=>setSettings(s=>({...s,...clamp(null,null)}))}><RotateCcw size={15}/> 重置位置</button>}<button type="button" onClick={()=>{setSettings(s=>({...s,enabled:false}));setOpen(false)}}><EyeOff size={15}/> 隐藏宠物</button></section>}</div>}
 </div>
}
