import React,{useEffect,useLayoutEffect,useMemo,useRef,useState,useId} from 'react';

// Adapted interaction design from DeepSeek Harness TurnNavigator.
// Evera already loads its current branch locally, so no Host projection is needed.
function previewText(message,limit){
 const text=(message.content||[]).filter(p=>p.type==='text'&&typeof p.text==='string').map(p=>p.text).join(' ').replace(/\s+/g,' ').trim();
 const chars=Array.from(text);return chars.length>limit?chars.slice(0,limit).join('')+'…':text;
}
export function buildTurnItems(messages){
 const items=[];
 for(const m of messages||[]){
  if(m.role==='user'&&typeof m.id==='string'){
   items.push({id:m.id,prompt:previewText(m,50)||((m.attachments||[]).length?'[附件]':'[空消息]'),response:''});
  }else if(m.role==='assistant'&&items.length){
   const text=previewText(m,120);if(text)items.at(-1).response=text;
  }
 }
 return items;
}
// Fixed-pitch windowing: preserve every logical turn, mount only the nearby marks.
const VIRTUAL_THRESHOLD=120,OVERSCAN=5;
export function visibleRailIndexes(count,pitch,scrollTop,height,pinned=[]){
 if(count<VIRTUAL_THRESHOLD)return Array.from({length:count},(_,i)=>i);
 const start=Math.max(0,Math.floor((Math.max(0,scrollTop)-3)/pitch)-OVERSCAN);
 const end=Math.min(count,Math.ceil((Math.max(0,scrollTop)+Math.max(pitch,height))/pitch)+OVERSCAN);
 const indexes=new Set(Array.from({length:Math.max(0,end-start)},(_,i)=>start+i));
 for(const i of pinned)if(Number.isInteger(i)&&i>=0&&i<count)indexes.add(i);
 return [...indexes].sort((a,b)=>a-b);
}
export default function TurnRail({messages,viewportRef}){
 const items=useMemo(()=>buildTurnItems(messages),[messages]),ids=JSON.stringify(items.map(t=>t.id));
 const [pitch,setPitch]=useState(()=>typeof matchMedia==='function'&&matchMedia('(max-width:600px), (pointer:coarse)').matches?18:12),[railView,setRailView]=useState({top:0,height:420});
 const [active,setActive]=useState(null),[hover,setHover]=useState(null),[focus,setFocus]=useState(null),[band,setBand]=useState(null),[fade,setFade]=useState({top:false,bottom:false}),[previewTop,setPreviewTop]=useState(null);
 const railRef=useRef(null),tooltipRef=useRef(null),pointer=useRef(false),anchors=useRef(new Map()),pendingFocus=useRef(null),previewId=useId();
 const virtual=items.length>=VIRTUAL_THRESHOLD,indexById=useMemo(()=>new Map(items.map((t,i)=>[t.id,i])),[items]);
 const activeIndex=indexById.get(active),focusIndex=indexById.get(focus);
 const indexes=visibleRailIndexes(items.length,pitch,railView.top,railView.height,[focusIndex,activeIndex]);
 useEffect(()=>{const m=matchMedia('(max-width:600px), (pointer:coarse)'),change=()=>setPitch(m.matches?18:12);change();m.addEventListener('change',change);return()=>m.removeEventListener('change',change)},[]);
 useLayoutEffect(()=>{const rail=railRef.current;if(!rail)return;const measure=()=>setRailView(old=>old.top===rail.scrollTop&&old.height===rail.clientHeight?old:{top:rail.scrollTop,height:rail.clientHeight});measure();const observer=new ResizeObserver(measure);observer.observe(rail);return()=>observer.disconnect()},[virtual,ids,pitch]);
 useEffect(()=>{
  const viewport=viewportRef.current;if(!viewport||!items.length)return;
  let raf=0,nodes=[];
  const refreshAnchors=()=>{nodes=Array.from(viewport.querySelectorAll('[data-evera-turn]'));anchors.current=new Map(nodes.map(n=>[n.dataset.everaTurn,n]))};
  const sync=()=>{
   raf=0;const rect=viewport.getBoundingClientRect(),footer=viewport.querySelector('.footer');
   const usable=Math.max(0,Math.min(rect.height,footer?footer.getBoundingClientRect().top-rect.top:rect.height));
   const height=Math.max(0,Math.min(420,usable-40));const top=usable/2;
   setBand(old=>old&&old.top===top&&old.height===height?old:{top,height});
   if(!nodes.length||!nodes[0].isConnected||!nodes.at(-1).isConnected)refreshAnchors();
   if(!nodes.length){setActive(null);return}
   const line=rect.top+Math.min(120,Math.max(24,usable*.24));
   let current=nodes[0];
   if(viewport.scrollTop>0&&viewport.scrollHeight-viewport.clientHeight-viewport.scrollTop<=3)current=nodes.at(-1);
   else{let lo=0,hi=nodes.length;while(lo<hi){const mid=(lo+hi)>>>1;if(nodes[mid].getBoundingClientRect().top<=line)lo=mid+1;else hi=mid}current=nodes[Math.max(0,lo-1)]}
   setActive(current.dataset.everaTurn);
  };
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(sync)};
  refreshAnchors();
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
  observer?.observe(viewport);
  for(const selector of ['.messages','.footer']){const n=viewport.querySelector(selector);if(n)observer?.observe(n)}
  const list=viewport.querySelector('.messages'),mutation=typeof MutationObserver==='function'?new MutationObserver(records=>{if(records.some(r=>Array.from([...r.addedNodes,...r.removedNodes]).some(n=>n.nodeType===1&&(n.matches?.('[data-evera-turn]')||n.querySelector?.('[data-evera-turn]')))))refreshAnchors();schedule()}):null;
  if(list)mutation?.observe(list,{childList:true,subtree:true});
  viewport.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);schedule();
  return()=>{cancelAnimationFrame(raf);observer?.disconnect();mutation?.disconnect();viewport.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule)};
 },[viewportRef,ids]);
 function updateFade(){const rail=railRef.current;if(!rail)return;setRailView(old=>old.top===rail.scrollTop&&old.height===rail.clientHeight?old:{top:rail.scrollTop,height:rail.clientHeight});const top=rail.scrollTop>2,bottom=rail.scrollHeight-rail.clientHeight-rail.scrollTop>2;setFade(old=>old.top===top&&old.bottom===bottom?old:{top,bottom})}
 function followActive(){
  const rail=railRef.current;if(!rail)return;
  if(!pointer.current&&focus===null){
   const index=indexById.get(active);
   if(index!==undefined){const y=3+index*pitch;if(y<rail.scrollTop||y+pitch>rail.scrollTop+rail.clientHeight)rail.scrollTop=Math.max(0,y+pitch/2-rail.clientHeight/2)}
  }
  updateFade();
 }
 useEffect(followActive,[active,ids,band,focus,pitch]);
 function jump(id){
  const viewport=viewportRef.current,node=anchors.current.get(id)||Array.from(viewport?.querySelectorAll('[data-evera-turn]')||[]).find(n=>n.dataset.everaTurn===id);
  if(!viewport||!node||!viewport.contains(node))return;
  const y=viewport.scrollTop+node.getBoundingClientRect().top-viewport.getBoundingClientRect().top-16;
  viewport.scrollTo({top:Math.max(0,y),behavior:'instant'});setActive(id);setHover(null);
 }
 function keydown(e,index){
  let next;
  if(e.key==='ArrowDown')next=Math.min(items.length-1,index+1);
  else if(e.key==='ArrowUp')next=Math.max(0,index-1);
  else if(e.key==='Home')next=0;
  else if(e.key==='End')next=items.length-1;
  else if(e.key==='Escape'){setHover(null);setFocus(null);return}
  else return;
  e.preventDefault();const rail=railRef.current;if(!rail)return;
  const id=items[next]?.id;if(!id)return;
  const mark=Array.from(rail.querySelectorAll('button')).find(b=>b.dataset.turn===id);
  if(mark){mark.focus();return}
  pendingFocus.current=id;setFocus(id);
  rail.scrollTop=Math.max(0,3+next*pitch+pitch/2-rail.clientHeight/2);updateFade();
 }
 useLayoutEffect(()=>{if(!pendingFocus.current)return;const mark=Array.from(railRef.current?.querySelectorAll('button')||[]).find(b=>b.dataset.turn===pendingFocus.current);if(mark){pendingFocus.current=null;mark.focus({preventScroll:true})}},[focus,railView,ids]);
 const preview=items.find(t=>t.id===(hover||focus));
 const positionPreview=()=>{const rail=railRef.current,viewport=viewportRef.current,tip=tooltipRef.current;if(!rail||!viewport||!preview||!tip)return;const mark=Array.from(rail.querySelectorAll('button')).find(b=>b.dataset.turn===preview.id);if(!mark)return;const rect=rail.getBoundingClientRect(),vp=viewport.getBoundingClientRect(),half=tip.offsetHeight/2,footer=viewport.querySelector('.footer'),bottom=Math.min(vp.bottom,footer?.getBoundingClientRect().top??vp.bottom);const min=vp.top-rect.top+half+6,max=bottom-rect.top-half-6,center=mark.getBoundingClientRect().top-rect.top+mark.offsetHeight/2;setPreviewTop(max>=min?Math.min(max,Math.max(min,center)):(min+max)/2)};
 useEffect(positionPreview,[preview?.id,preview?.prompt,preview?.response,band,ids,fade]);
 if(items.length<2)return null;
 return <nav className="turn-rail" aria-label="当前对话轮次导航" style={band?{top:band.top,maxHeight:band.height,visibility:band.height<24?'hidden':'visible'}:undefined} onPointerEnter={()=>{pointer.current=true}} onPointerLeave={()=>{pointer.current=false;setHover(null);followActive()}}>
  <div ref={railRef} className={'turn-rail-scroll'+(fade.top?' fade-top':'')+(fade.bottom?' fade-bottom':'')} onScroll={()=>{updateFade();positionPreview()}}>
   <div className={virtual?'turn-rail-window':undefined} style={virtual?{height:items.length*pitch}:undefined}>{indexes.map(i=>{const item=items[i];return <button type="button" className="turn-rail-mark" key={item.id} style={virtual?{position:'absolute',top:i*pitch,left:0,height:pitch}:{height:pitch}} data-turn={item.id} aria-current={active===item.id?'true':undefined} aria-label={'跳转到第 '+(i+1)+' 轮：'+item.prompt} aria-describedby={preview?.id===item.id?previewId:undefined} onPointerEnter={()=>setHover(item.id)} tabIndex={(focus||active||items[0]?.id)===item.id?0:-1} onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setFocus(item.id)}} onBlur={()=>setFocus(null)} onClick={()=>jump(item.id)} onKeyDown={e=>keydown(e,i)}/>})}</div>
  </div>
  {preview&&<div ref={tooltipRef} className="turn-rail-preview" role="tooltip" id={previewId} style={previewTop===null?undefined:{top:previewTop}}><small>第 {items.indexOf(preview)+1} 轮</small><strong>{preview.prompt}</strong>{preview.response&&<span>{preview.response}</span>}</div>}
 </nav>
}
