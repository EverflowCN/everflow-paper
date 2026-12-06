// Preserve the old app's stored text. Never delete legacy storage or send anything on import.
export function convertOldChat(value){
 if(!Array.isArray(value))return [];
 const seen=new Set(),out=[];
 for(const thread of value.slice(0,60)){
  if(!thread||typeof thread.id!=='string'||!thread.id||seen.has(thread.id)||!Array.isArray(thread.messages))continue;
  const id='old-chat:'+thread.id.slice(0,120);if(seen.has(id))continue;seen.add(thread.id);seen.add(id);
  const messages=thread.messages.slice(0,300).flatMap((m,i)=>{
   if(!m||!['user','assistant'].includes(m.role)||typeof m.content!=='string')return [];
   let text=m.content.slice(0,100000);
   if(m.imageId)text+='\\n\\n[旧版图片未保存，请重新上传]';
   if(Array.isArray(m.results)&&m.results.length)text+='\\n\\n[旧版题卡未迁移，请重新检索原题]';
   if(!text.trim())return [];
   return [{id:id+':'+i,role:m.role,content:[{type:'text',text}],createdAt:new Date(Number.isFinite(thread.createdAt)?thread.createdAt:0)}];
  });
  if(!messages.length)continue;
  out.push({id,title:String(thread.title||'旧版对话').slice(0,80),customTitle:true,pinned:Boolean(thread.pinned),createdAt:Number.isFinite(thread.createdAt)?thread.createdAt:0,updatedAt:Number.isFinite(thread.updatedAt)?thread.updatedAt:0,messages});
 }
 return out;
}
