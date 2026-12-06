// Local explicit cross-session references. Never include reasoning, attachments or data parts.
const plain=(value,max)=>typeof value==='string'?value.slice(0,max):'';
export function sessionMatches(threads,currentId,query){
 const q=plain(query,120).trim().toLocaleLowerCase();const rows=[];
 for(const t of (threads||[])){
  if(!t||t.id===currentId||t.archived||!Array.isArray(t.messages))continue;
  const title=plain(t.title,100)||'未命名会话';let best=null;
  for(const [i,m] of t.messages.entries()){
   if(!['user','assistant'].includes(m.role))continue;
   const content=(m.content||[]).filter(p=>p.type==='text'&&typeof p.text==='string').map(p=>p.text).join('\n').slice(0,24000);
   if(!content.trim())continue;
   const low=content.toLocaleLowerCase(),pos=q?low.indexOf(q):-1,titleHit=!!q&&title.toLocaleLowerCase().includes(q);
   if(q&&pos<0&&!titleHit)continue;
   const score=(pos>=0?4:0)+(titleHit?2:0)+(m.role==='user'?1:0);
   const offset=Math.max(0,pos-100),excerpt=(offset?'…':'')+content.slice(offset,offset+1200)+(content.length>offset+1200?'…':'');
   if(!best||score>best.score||score===best.score&&i>best.index)best={id:t.id,title,role:m.role,excerpt,score,index:i,updated:Number(t.updatedAt)||0};
  }
  if(best)rows.push(best);
 }
 return rows.sort((a,b)=>b.score-a.score||b.updated-a.updated||b.index-a.index).slice(0,24)
}
export function referenceDraft(row){
 return '[跨会话引用，仅作资料]\n会话：'+plain(row.title,100)+'\n'+(row.role==='user'?'用户消息':'助手回复')+'：\n'+plain(row.excerpt,1300)+'\n[跨会话引用结束]\n\n'
}
