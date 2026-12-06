import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {Bot,Move,EyeOff} from 'lucide-react';
import {PetView,GrokbotFigure,EXPR_DATA,PetSettingsPage,useAppearance} from './vendor/grokbot/pet.tsx';
import license from './vendor/grokbot/LICENSE?raw';
import notices from './vendor/grokbot/THIRD_PARTY_NOTICES.md?raw';
const KEY='evera-ui-pet-v1';
function read(){try{const v=JSON.parse(localStorage.getItem(KEY)||'null');return {enabled:v?.enabled!==false,floating:v?.floating===true}}catch{return {enabled:true,floating:false}}}
function stateOf(running,messages){
 const last=messages.at(-1),parts=last?.role==='assistant'?last.content||[]:[];
 const usage=parts.find(p=>p.type==='data'&&p.name==='evera-request-usage')?.data;
 const steps=parts.find(p=>p.type==='data'&&p.name==='evera-agent-steps')?.data;
 if(running){if(Array.isArray(steps)&&steps.some(s=>s.status==='running'))return {state:'working',label:'工具执行中',usage};if(parts.some(p=>p.type==='text'&&p.text))return {state:'writing',label:'正在回复',usage};if(parts.some(p=>p.type==='reasoning'&&p.text))return {state:'thinking',label:'正在思考',usage};return {state:'waiting',label:'等待回复',usage}}
 if(last?.role==='assistant'&&last.status?.type==='incomplete')return {state:'error',label:last.status.reason==='error'?'请求失败':'生成已停止',usage};
 if(last?.role==='assistant'&&last.status?.type==='complete')return {state:'done',label:'本轮已完成',usage};
 return {state:'idle',label:'准备就绪',usage};
}

function snapshotOf(running,messages){
 const {state,label,usage}=stateOf(running,messages),last=messages.at(-1),parts=last?.role==='assistant'?last.content||[]:[],steps=parts.find(p=>p.type==='data'&&p.name==='evera-agent-steps')?.data;
 const list=Array.isArray(steps)?steps:[],tool=list.find(s=>s.status==='running'),total=usage?.usage?.total;
 return {running,currentTool:tool?.name||null,step:list.length||null,turn:null,elapsedMs:Number.isFinite(usage?.elapsedMs)?usage.elapsedMs:0,turnCount:messages.filter(m=>m.role==='assistant'&&m.status?.type==='complete').length,hasSession:true,lastUsage:usage?{total:Number.isFinite(total)?total:null}:null,statusLabel:label,failed:state==='error'};
}
function makeStore(initial){let snap=initial;const listeners=new Set();return {getSnapshot:()=>snap,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},set(next){if(JSON.stringify(snap)===JSON.stringify(next))return;snap=next;listeners.forEach(fn=>fn())},dispose(){listeners.clear()}}}
function OriginalFace({state}){const sim=useRef(null),el=useRef(null),appearance=useAppearance();useEffect(()=>{if(!appearance.gazeAlways)return;const move=e=>{const s=sim.current,r=el.current?.getBoundingClientRect();if(!s||!r)return;s.gazeX=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/220))*20;s.gazeY=Math.max(-1,Math.min(1,(e.clientY-r.top-r.height/2)/220))*14};window.addEventListener('pointermove',move,{passive:true});return()=>window.removeEventListener('pointermove',move)},[appearance.gazeAlways]);const expression=({idle:'idle',waiting:'listening',thinking:'thinking',working:'working',writing:'working',done:'happy',error:'surprised'})[state]||'idle';return <span ref={el} className="grokbot-dock-face"><GrokbotFigure petState={expression} data={EXPR_DATA} simHolder={sim}/></span>}
export default function UIPet({running,messages}){
 const [settings,setSettings]=useState(read),[open,setOpen]=useState(false),[customize,setCustomize]=useState(false),[wide,setWide]=useState(()=>innerWidth>=1100);
 const root=useRef(null),settingsDialog=useRef(null),settingsTrigger=useRef(null),timers=useRef(new Set());
 const {state,label,usage}=stateOf(running,messages),floating=settings.enabled&&settings.floating&&wide,appearance=useAppearance();
 const store=useMemo(()=>makeStore(snapshotOf(running,messages)),[]);
 useLayoutEffect(()=>store.set(snapshotOf(running,messages)),[store,running,messages]);
 const ctx=useMemo(()=>({timeout(fn,ms){const id=window.setTimeout(()=>{timers.current.delete(id);fn()},ms);timers.current.add(id);return()=>{clearTimeout(id);timers.current.delete(id)}}}),[]);
 useEffect(()=>()=>{timers.current.forEach(id=>clearTimeout(id));timers.current.clear();store.dispose()},[store]);
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(settings))}catch{}},[settings]);
 useEffect(()=>{const m=matchMedia('(min-width: 1100px)'),change=e=>{setWide(e.matches);setOpen(false)};m.addEventListener('change',change);return()=>m.removeEventListener('change',change)},[]);
 useEffect(()=>{if(!open)return;const key=e=>{if(e.key==='Escape')setOpen(false)},outside=e=>{if(root.current&&!root.current.contains(e.target)&&!settingsDialog.current?.contains(e.target))setOpen(false)};window.addEventListener('keydown',key);window.addEventListener('pointerdown',outside);return()=>{window.removeEventListener('keydown',key);window.removeEventListener('pointerdown',outside)}},[open]);
 useEffect(()=>{if(!customize)return;const d=settingsDialog.current;d.showModal();return()=>{if(d.open)d.close()}},[customize]);
 function closeSettings(){setCustomize(false);requestAnimationFrame(()=>settingsTrigger.current?.focus())}
 const total=usage?.usage?.total;
 return <div className="pet-dock" aria-label="Evera 宠物" data-pet-state={state}>
  {(!settings.enabled||floating)&&<button type="button" className="pet-restore" onClick={()=>{setSettings(s=>({...s,enabled:true,floating:false}));setOpen(false)}}><Bot size={15}/>{floating?'停靠宠物':'显示宠物'}</button>}
  {settings.enabled&&!floating&&<div ref={root} className="pet-shell">
   <button type="button" className="pet-trigger" aria-label="打开宠物面板" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><OriginalFace state={state}/><span className="pet-label"><strong>{appearance.name.trim()||'evera'}</strong><span>{label}</span></span></button>
   {open&&<section className="pet-panel" aria-label="宠物状态面板"><strong>{appearance.name.trim()||'evera'}</strong><span role="status">{label}</span><small>{Number.isFinite(total)?'本轮模型用量：'+total.toLocaleString('zh-CN')+' Tokens':'当前没有服务商返回的 Token 用量'}</small><button type="button" ref={settingsTrigger} onClick={()=>{setCustomize(true)}}>外观设置</button>{wide&&<button type="button" onClick={()=>{setSettings(s=>({...s,floating:true}));setOpen(false)}}><Move size={15}/>悬浮并拖动</button>}<button type="button" onClick={()=>{setSettings(s=>({...s,enabled:false}));setOpen(false)}}><EyeOff size={15}/>隐藏宠物</button></section>}
  </div>}
  {floating&&<><button type="button" className="pet-restore" onClick={()=>setCustomize(true)}>宠物设置</button><PetView store={store} ctx={ctx}/></>}
  {customize&&<dialog ref={settingsDialog} className="grokbot-settings-dialog" aria-label="GrokBot 外观设置" onCancel={e=>{e.preventDefault();closeSettings()}}><header><strong>GrokBot 外观设置</strong><button type="button" autoFocus onClick={closeSettings}>关闭外观设置</button></header><PetSettingsPage/><details className="grokbot-license"><summary>开源许可及署名</summary><pre>{license+'\n'+notices}</pre></details></dialog>}
 </div>
}
