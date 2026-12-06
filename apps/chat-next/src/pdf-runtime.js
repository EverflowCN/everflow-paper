// Both extraction and canvas rendering use the same officially polyfilled build.
import {getDocument as openDocument,GlobalWorkerOptions} from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
GlobalWorkerOptions.workerSrc=workerUrl;
const assets=new URL(import.meta.env.BASE_URL+'pdf-resources/',location.origin);
export function getDocument(options){
 return openDocument({...options,standardFontDataUrl:new URL('standard_fonts/',assets).href,cMapUrl:new URL('cmaps/',assets).href,cMapPacked:true,wasmUrl:new URL('wasm/',assets).href,isEvalSupported:false,enableXfa:false,useWorkerFetch:false});
}
