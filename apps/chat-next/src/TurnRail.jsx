import React,{useEffect,useMemo,useRef,useState,useId} from 'react';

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
export default function TurnRail({messages,viewportRef}){
 const items=useMemo(()=>buildTurnItems(messages),[messages]),ids=JSON.stringify(items.map(t=>t.id));
 const [active,setActive]=useState(null),[hover,setHover]=useState(null),[focus,setFocus]=useState(null),[band,setBand]=useState(null),[fade,setFade]=useState({top:false,bottom:false}),[previewTop,setPreviewTop]=useState(null);
 const railRef=useRef(null),pointer=useRef(false),anchors=useRef(new Map()),previewId=useId();
 useEffect(()=>{
  const viewport=viewportRef.current;if(!viewport||!items.length)return;
  let raf=0;
  const sync=()=>{
   raf=0;const rect=viewport.getBoundingClientRect(),footer=viewport.querySelector('.footer');
   const usable=Math.max(0,Math.min(rect.height,footer?footer.getBoundingClientRect().top-rect.top:rect.height));
   const height=Math.max(0,Math.min(420,usable-40));const top=usable/2;
   setBand(old=>old&&old.top===top&&old.height===height?old:{top,height});
   const nodes=Array.from(viewport.querySelectorAll('[data-evera-turn]'));
   anchors.current=new Map(nodes.map(n=>[n.dataset.everaTurn,n]));
   if(!nodes.length){setActive(null);return}
   const line=rect.top+Math.min(120,Math.max(24,usable*.24));
   let current=nodes[0];
   if(viewport.scrollTop>0&&viewport.scrollHeight-viewport.clientHeight-viewport.scrollTop<=3)current=nodes.at(-1);
   else for(const node of nodes){if(node.getBoundingClientRect().top<=line)current=node;else break}
   setActive(current.dataset.everaTurn);
  };
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(sync)};
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
  observer?.observe(viewport);
  for(const selector of ['.messages','.footer']){const n=viewport.querySelector(selector);if(n)observer?.observe(n)}
  viewport.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);schedule();
  return()=>{cancelAnimationFrame(raf);observer?.disconnect();viewport.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule)};
 },[viewportRef,ids]);
 function updateFade(){const rail=railRef.current;if(!rail)return;const top=rail.scrollTop>2,bottom=rail.scrollHeight-rail.clientHeight-rail.scrollTop>2;setFade(old=>old.top===top&&old.bottom===bottom?old:{top,bottom})}
 useEffect(()=>{
  const rail=railRef.current;if(!rail)return;
  if(!pointer.current&&focus===null){
   const mark=Array.from(rail.querySelectorAll('button')).find(b=>b.dataset.turn===active);
   if(mark&&(mark.offsetTop<rail.scrollTop||mark.offsetTop+mark.offsetHeight>rail.scrollTop+rail.clientHeight))rail.scrollTop=mark.offsetTop+mark.offsetHeight/2-rail.clientHeight/2;
  }
  updateFade();
 },[active,ids,band,focus]);
 function jump(id){
  const viewport=viewportRef.current,node=anchors.current.get(id)||Array.from(viewport?.querySelectorAll('[data-evera-turn]')||[]).find(n=>n.dataset.everaTurn===id);
  if(!viewport||!node)return;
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
  e.preventDefault();railRef.current?.querySelectorAll('button')[next]?.focus();
 }
 const preview=items.find(t=>t.id===(hover||focus));
 const positionPreview=()=>{const rail=railRef.current;if(!rail||!preview)return;const mark=Array.from(rail.querySelectorAll('button')).find(b=>b.dataset.turn===preview.id);if(!mark)return;const center=mark.getBoundingClientRect().top-rail.getBoundingClientRect().top+mark.offsetHeight/2;setPreviewTop(Math.min(Math.max(0,center),rail.clientHeight))};
 useEffect(positionPreview,[preview?.id,band,ids,fade]);
 if(items.length<2)return null;
 return <nav className="turn-rail" aria-label="当前对话轮次导航" style={band?{top:band.top,maxHeight:band.height,visibility:band.height<24?'hidden':'visible'}:undefined} onPointerEnter={()=>{pointer.current=true}} onPointerLeave={()=>{pointer.current=false;setHover(null)}}>
  <div ref={railRef} className={'turn-rail-scroll'+(fade.top?' fade-top':'')+(fade.bottom?' fade-bottom':'')} onScroll={()=>{updateFade();positionPreview()}}>
   {items.map((item,i)=><button type="button" className="turn-rail-mark" key={item.id} data-turn={item.id} aria-current={active===item.id?'true':undefined} aria-label={'跳转到第 '+(i+1)+' 轮：'+item.prompt} aria-describedby={preview?.id===item.id?previewId:undefined} onPointerEnter={()=>setHover(item.id)} onFocus={()=>setFocus(item.id)} onBlur={()=>setFocus(null)} onClick={()=>jump(item.id)} onKeyDown={e=>keydown(e,i)}/>)}
  </div>
  {preview&&<div className="turn-rail-preview" role="tooltip" id={previewId} style={previewTop===null?undefined:{top:previewTop}}><small>第 {items.indexOf(preview)+1} 轮</small><strong>{preview.prompt}</strong>{preview.response&&<span>{preview.response}</span>}</div>}
 </nav>
}
