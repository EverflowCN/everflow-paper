// IndexedDB history store; the original localStorage key remains an import source.
const DB='evera-chat-next-history-v1',STORE='state',KEY='threads';
let opening=null;
function openDB(){
 if(opening)return opening;
 opening=new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB){reject(Error('浏览器不支持 IndexedDB'));return}
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opening=null};resolve(db)};
  req.onerror=()=>reject(req.error||Error('无法打开历史数据库'));
  req.onblocked=()=>reject(Error('历史数据库正在被其他页面占用'));
 }).catch(e=>{opening=null;throw e});
 return opening;
}
export async function loadHistory(legacy,oldChat=[]){
 const db=await openDB();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),get=store.get(KEY);let result;
  get.onsuccess=()=>{
   if(Array.isArray(get.result))result=get.result;else if(get.result===undefined)result=Array.isArray(legacy)?legacy:[];else{tx.abort();reject(Error('历史数据库格式异常'));return}
   const marker=store.get('old-chat-import-v1');
   marker.onsuccess=()=>{
    if(!marker.result){
     const ids=new Set(result.map(t=>t.id));
     result=[...result,...oldChat.filter(t=>!ids.has(t.id))];
     store.put(true,'old-chat-import-v1');
     store.put(result,KEY);
    }else if(get.result===undefined)store.put(result,KEY);
   };
  };
  tx.oncomplete=()=>resolve(result);
  tx.onerror=tx.onabort=()=>reject(tx.error||Error('历史读取失败'));
 });
}
let queue=Promise.resolve();
export function writeHistory(threads){
 const snapshot=structuredClone(threads);
 const task=queue.catch(()=>{}).then(async()=>{
  const db=await openDB();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,'readwrite');
   tx.objectStore(STORE).put(snapshot,KEY);
   tx.oncomplete=()=>resolve();
   tx.onerror=tx.onabort=()=>reject(tx.error||Error('历史保存失败'));
  });
 });
 queue=task;return task;
}
