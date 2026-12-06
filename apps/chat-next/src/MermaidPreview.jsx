import React,{useState,useEffect,useRef} from 'react';
import {diagramSource} from './diagram-rules.js';
let runtime;
function loadRuntime(){return runtime||(runtime=import('./generated/diagram-frame.js?raw').then(m=>m.default).catch(e=>{runtime=null;throw e}))}
export default function MermaidPreview({code}){
 const source=diagramSource(code),[show,setShow]=useState(false),[doc,setDoc]=useState(''),[status,setStatus]=useState(''),[height,setHeight]=useState(340),frame=useRef(null);
 useEffect(()=>{
  if(!show||!source)return;
  let live=true,timer;
  setStatus('正在加载图表渲染器…');setDoc('');setHeight(340);
  const receive=e=>{
   if(e.source!==frame.current?.contentWindow||e.origin!=='null')return;
   if(e.data?.kind==='evera-diagram-ready'){frame.current.contentWindow.postMessage({kind:'evera-diagram-source',source},'*');return}
   if(e.data?.kind==='evera-diagram-result'){
    clearTimeout(timer);setStatus(e.data.status==='ok'?'':'图表解析失败，请检查源码。');
    if(Number.isFinite(e.data.height))setHeight(Math.min(700,Math.max(100,e.data.height)));
   }
  };
  window.addEventListener('message',receive);
  loadRuntime().then(js=>{
   if(!live)return;
   const nonce=Array.from(crypto.getRandomValues(new Uint8Array(18)),n=>n.toString(16).padStart(2,'0')).join('');
   const csp="default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
   setDoc('<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:10px;background:white;color:#20252b;font:14px system-ui,sans-serif}#diagram{width:100%;overflow:auto}svg{display:block;margin:auto}</style></head><body><div id="diagram"></div><script nonce="'+nonce+'">'+js.replace(/<\/script/gi,'<\\/script')+'</script></body></html>');
   timer=setTimeout(()=>{if(live)setStatus('渲染超时，请切换至源码。')},20000);
  }).catch(()=>{if(live)setStatus('图表渲染器加载失败。')});
  return()=>{live=false;clearTimeout(timer);window.removeEventListener('message',receive)};
 },[source,show]);
 return <section className="html-preview mermaid-preview"><div className="html-preview-toolbar"><strong>Mermaid 图表</strong><button type="button" aria-pressed={show} disabled={!source} onClick={()=>setShow(v=>!v)}>{show?'查看源码':'渲染图表'}</button></div>{!source&&<small>图表不符合支持范围或安全限制，保留原始源码。</small>}{show&&source?<>{status&&<small role="status">{status}</small>}{doc&&<iframe ref={frame} title="隔离 Mermaid 图表" sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={doc} style={{height}}/>}<small>本地渲染 · 隔离运行 · 禁止外部连接</small></>:<pre><code>{code}</code></pre>}</section>
}
