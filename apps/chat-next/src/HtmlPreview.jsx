import React,{useMemo,useState} from 'react';
// Static HTML, never an active document in the application's origin.
// A template is inert while parsing. Strip navigation, active/embed tags and
// event/resource attributes. The iframe has no sandbox permissions and CSP
// prohibits external resources, scripts, forms and connections.
export function staticPreview(source){
 const tpl=document.createElement('template');tpl.innerHTML=String(source||'').slice(0,120000);
 const blocked=new Set(['script','iframe','frame','frameset','object','embed','link','meta','base','form','input','button','textarea','select','option','portal','fencedframe','template','audio','video','source','track','foreignobject','animate','animatetransform','set']);
 for(const el of [...tpl.content.querySelectorAll('*')]){
  if(blocked.has(el.localName.toLowerCase())){el.remove();continue}
  for(const attr of [...el.attributes]){
   const n=attr.name.toLowerCase(),v=attr.value.trim();
   if(n.startsWith('on')||['srcset','ping','action','formaction','target','download','srcdoc','poster','background','autofocus','form','contenteditable'].includes(n)||(n==='src'&&!/^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(v))||((n==='href'||n==='xlink:href')&&!/^#[\w.-]+$/.test(v)))el.removeAttribute(attr.name);
  }
 }
 const csp="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src 'none'; connect-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; media-src 'none'";
 return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font:14px/1.55 system-ui,sans-serif;margin:16px;color:#20252b;background:#fff}*{box-sizing:border-box}svg,img{max-width:100%;height:auto}table{max-width:100%}</style></head><body>'+tpl.innerHTML+'</body></html>';
}
export default function HtmlPreview({code}){const [show,setShow]=useState(false);const doc=useMemo(()=>show?staticPreview(code):'',[show,code]);return <section className="html-preview"><div className="html-preview-toolbar"><strong>HTML 网页成果</strong><button type="button" aria-pressed={show} onClick={()=>setShow(v=>!v)}>{show?'查看源码':'网页预览'}</button></div>{show?<><iframe title="隔离 HTML 网页预览" sandbox="" referrerPolicy="no-referrer" srcDoc={doc}/><small>静态隔离预览 · 禁止脚本、网络和表单</small></>:<pre><code>{code}</code></pre>}</section>}
