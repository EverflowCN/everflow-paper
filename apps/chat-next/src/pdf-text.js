import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
GlobalWorkerOptions.workerSrc=workerUrl;
export async function readPDF(bytes,signal,{maxChars,maxPages}){
 if(signal?.aborted)throw new DOMException('Stopped','AbortError');
 const task=getDocument({data:bytes,isEvalSupported:false,enableXfa:false,disableFontFace:true,useWorkerFetch:false,stopAtErrors:true});
 let timeout,reader,abort;
 const stop=new Promise((_,reject)=>{
  abort=()=>reject(new DOMException('Stopped','AbortError'));
  signal?.addEventListener('abort',abort,{once:true});
  timeout=setTimeout(()=>reject(Error('PDF 本地解析超时，请拆分文件后重试。')),20000);
 });
 const work=async()=>{
  const doc=await task.promise;let text='',pages=0,truncated=doc.numPages>maxPages,characters=0;
  for(let i=1;i<=Math.min(maxPages,doc.numPages);i++){
   if(signal?.aborted)throw new DOMException('Stopped','AbortError');
   if(text.length>=maxChars){truncated=true;break}
   const page=await doc.getPage(i),label='\n\n[第 '+i+' 页]\n';let pageText='';
   reader=page.streamTextContent().getReader();
   try{
    while(true){
     const {done,value}=await reader.read();if(done)break;
     for(const item of value?.items||[]){
      if(typeof item.str!=='string')continue;
      pageText+=item.str+(item.hasEOL?'\n':' ');
      if(text.length+label.length+pageText.length>maxChars){truncated=true;break}
     }
     if(text.length+label.length+pageText.length>maxChars)break;
    }
   }finally{try{await reader.cancel()}catch{}reader=null;page.cleanup()}
   const room=Math.max(0,maxChars-text.length-label.length),excerpt=pageText.slice(0,room);
   characters+=excerpt.trim().length;pages=i;
   text=(text+label+excerpt).slice(0,maxChars);
   if(pageText.length>room){truncated=true;break}
  }
  if(!characters)throw Error('已读取范围内没有可提取文字；扫描件需要 OCR，此版本暂不支持。');
  return {text:text.trim(),truncated,pages,totalPages:doc.numPages};
 };
 try{return await Promise.race([work(),stop])}
 catch(e){if(e?.name==='PasswordException')throw Error('PDF 需要密码，暂不支持加密 PDF。');if(e?.name==='InvalidPDFException')throw Error('PDF 文件损坏或格式无效。');throw e}
 finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);try{if(reader)void reader.cancel().catch(()=>{})}catch{}try{await task.destroy()}catch{}}
}
