import {safeImage} from './adapter.js';
function parts(content){return (content||[]).filter(p=>p.type==='text'||p.type==='reasoning'||(p.type==='image'&&safeImage(p.image))||(p.type==='data'&&['evera-question','evera-request-usage','evera-source','evera-agent-steps'].includes(p.name))).map(p=>p.type==='data'?{type:'data',name:p.name,data:p.data}:p.type==='image'?{type:'image',image:p.image,filename:p.filename}:{type:p.type,text:p.text})}
export function snapshotMessage(m){
 const base={id:m.id,role:m.role,content:parts(m.content)};
 if(m.role==='user')base.attachments=(m.attachments||[]).map(a=>({id:a.id,type:a.type,name:a.name,contentType:a.contentType,status:{type:'complete'},content:parts(a.content).filter(p=>p.type==='image')})).filter(a=>a.content.length);
 return base;
}
export function snapshotRepository(repository){
 const items=repository.messages.map(({parentId,message:m})=>{
  const message={...snapshotMessage(m),createdAt:new Date(m.createdAt||0).toISOString(),metadata:m.role==='assistant'?{custom:{},unstable_state:null,unstable_annotations:[],unstable_data:[],steps:[]}:{custom:{}}};
  if(m.role==='assistant')message.status=m.status?.type==='incomplete'?{type:'incomplete',reason:m.status.reason||'other'}:{type:'complete',reason:'stop'};
  return {parentId,message};
 });
 return {version:1,headId:repository.headId??null,messages:items};
}
export function restoreRepository(saved){
 if(saved?.version!==1||!Array.isArray(saved.messages))throw Error('对话分支格式异常');
 const ids=new Set();
 for(const item of saved.messages){if(!item?.message?.id||ids.has(item.message.id)||!['user','assistant','system'].includes(item.message.role)||!Array.isArray(item.message.content))throw Error('分支消息格式异常');ids.add(item.message.id)}
 if(saved.headId!==null&&!ids.has(saved.headId))throw Error('分支位置无效');
 for(const item of saved.messages)if(item.parentId!==null&&!ids.has(item.parentId))throw Error('分支父消息缺失');
 return {headId:saved.headId,messages:saved.messages.map(({parentId,message})=>({parentId,message:{...message,createdAt:new Date(message.createdAt)}}))};
}
