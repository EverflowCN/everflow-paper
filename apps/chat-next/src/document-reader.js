// Local extraction only; raw documents never leave the browser.
export const DOCUMENT_ACCEPT='.txt,.md,.markdown,.csv,.tex,.log,.json,.pdf';
export const DOCUMENT_LIMIT=12000;
const PDF_BYTES=12*1024*1024,TEXT_BYTES=2*1024*1024,MAX_PAGES=20;
const extension=name=>String(name||'').split('.').at(-1).toLowerCase();
export function documentName(name){return String(name||'未命名').replace(/[\u0000-\u001f\u007f]/g,' ').slice(0,150)}
export function documentDraft(name,text){return '[文档资料：'+documentName(name)+']\n'+text+'\n[文档资料结束]'}
export function decodeText(bytes){
 let encoding='utf-8';
 if(bytes[0]===255&&bytes[1]===254)encoding='utf-16le';
 else if(bytes[0]===254&&bytes[1]===255)encoding='utf-16be';
 let value;try{value=new TextDecoder(encoding,{fatal:true}).decode(bytes)}catch{throw Error('文件不是有效的 UTF-8 或带 BOM 的 UTF-16 文本，请转换编码后重试。')}
 if(value.includes('\0'))throw Error('文件包含二进制数据，不能作为纯文本读取。');
 return value.replace(/\r\n?/g,'\n');
}
function check(signal){if(signal?.aborted)throw new DOMException('Stopped','AbortError')}
export async function readDocument(file,signal){
 const ext=extension(file.name),isPDF=ext==='pdf';
 if(!['txt','md','markdown','csv','tex','log','json','pdf'].includes(ext))throw Error('暂支持 TXT、MD、CSV、TEX、LOG、JSON 和有文字层的 PDF。');
 if(file.size<1||file.size>(isPDF?PDF_BYTES:TEXT_BYTES))throw Error(isPDF?'PDF 文件上限为 12 MB。':'文本文件上限为 2 MB。');
 check(signal);
 const bytes=new Uint8Array(await file.arrayBuffer());check(signal);
 if(!isPDF){
  const value=decodeText(bytes);if(!value.trim())throw Error('文件没有可读取的文本。');
  return {name:documentName(file.name),text:value.slice(0,DOCUMENT_LIMIT),truncated:value.length>DOCUMENT_LIMIT,pages:null,totalPages:null};
 }
 const {readPDF}=await import('./pdf-text.js');check(signal);
 return {name:documentName(file.name),...await readPDF(bytes,signal,{maxChars:DOCUMENT_LIMIT,maxPages:MAX_PAGES})};
}
