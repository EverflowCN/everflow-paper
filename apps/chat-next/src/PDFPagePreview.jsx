import React,{useState,useEffect,useRef} from 'react';
import {ChevronLeft,ChevronRight,LoaderCircle} from 'lucide-react';
import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
GlobalWorkerOptions.workerSrc=workerUrl;

// Canvas-only local PDF preview. No annotation links, scripts or model requests.
export default function PDFPagePreview({file}){
 const [doc,setDoc]=useState(null),[page,setPage]=useState(1),[error,setError]=useState(''),[ready,setReady]=useState(false);
 const canvas=useRef(null),[direction,setDirection]=useState('next');
 useEffect(()=>{
  let live=true,task=null;
  setDoc(null);setPage(1);setReady(false);setError('');
  const timer=setTimeout(()=>{if(live){live=false;setError('PDF 预览超时，请重新打开。');if(task)void task.destroy().catch(()=>{})}},20000);
  (async()=>{try{
   if(!file||file.size<1||file.size>12*1024*1024)throw Error('PDF 文件上限为 12 MB。');
   const bytes=new Uint8Array(await file.arrayBuffer());if(!live)return;
   task=getDocument({data:bytes,isEvalSupported:false,enableXfa:false,disableFontFace:false,useSystemFonts:true,useWorkerFetch:false,stopAtErrors:true,standardFontDataUrl:import.meta.env.BASE_URL+'pdf-resources/standard_fonts/',cMapUrl:import.meta.env.BASE_URL+'pdf-resources/cmaps/',cMapPacked:true,wasmUrl:import.meta.env.BASE_URL+'pdf-resources/wasm/'});
   const loaded=await task.promise;if(live)setDoc(loaded);
  }catch(e){if(live){console.warn('PDF preview loading failed:',e?.name,e?.message);setError(e?.name==='PasswordException'?'暂不支持加密 PDF。':'无法打开 PDF 版式预览。')}}finally{clearTimeout(timer)}})();
  return()=>{live=false;clearTimeout(timer);if(task)void task.destroy().catch(()=>{})};
 },[file]);
 useEffect(()=>{
  if(!doc)return;let live=true,render=null,p=null;
  setReady(false);setError('');
  const timeout=setTimeout(()=>{if(live){live=false;render?.cancel();setError('本页渲染超时，可尝试其他页。')}},15000);
  (async()=>{try{
   p=await doc.getPage(page);if(!live)return;
   const base=p.getViewport({scale:1});
   if(!Number.isFinite(base.width)||!Number.isFinite(base.height)||base.width<=0||base.height<=0)throw Error('Invalid page');
   const scale=Math.min(2,1500/Math.max(base.width,base.height));
   const viewport=p.getViewport({scale});
   const buffer=document.createElement('canvas');buffer.width=Math.max(1,Math.ceil(viewport.width));buffer.height=Math.max(1,Math.ceil(viewport.height));
   render=p.render({canvas:buffer,viewport,background:'white'});
   await render.promise;if(!live||!canvas.current)return;
   const target=canvas.current;target.width=buffer.width;target.height=buffer.height;
   target.getContext('2d').drawImage(buffer,0,0);setReady(true);
  }catch(e){if(live){console.warn('PDF page rendering failed:',e?.name,e?.message);setError('本页无法渲染，请尝试其他页。')}}finally{clearTimeout(timeout);try{p?.cleanup()}catch{}}})();
  return()=>{live=false;clearTimeout(timeout);render?.cancel()};
 },[doc,page]);
 function go(delta){if(!doc)return;setReady(false);setDirection(delta>0?'next':'prev');setPage(p=>Math.max(1,Math.min(doc.numPages,p+delta)))}
 return <section className="pdf-page-preview" aria-label="PDF 版式预览"><div className="pdf-page-controls"><button type="button" aria-label="上一页" disabled={!doc||page<=1} onClick={()=>go(-1)}><ChevronLeft size={19}/></button><span aria-live="polite">第 {page} / {doc?.numPages||'…'} 页</span><button type="button" aria-label="下一页" disabled={!doc||page>=doc.numPages} onClick={()=>go(1)}><ChevronRight size={19}/></button></div>{error?<p role="alert">{error}</p>:!ready?<p role="status"><LoaderCircle size={16} className="motion-spin"/>正在渲染页面…</p>:null}<div className="pdf-paper-stage" hidden={!ready}><canvas ref={canvas} role="img" aria-label={'PDF 第 '+page+' 页'} data-direction={direction} data-ready={ready}/></div><small>仅在本机渲染原始文件；不会发送页面图像。导入仍仅使用文字预览中的可编辑文本。</small></section>
}
