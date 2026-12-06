// Conservative text-character budget, not a model tokenizer or advertised model limit.
export const HISTORY_CHAR_BUDGET=48000, MESSAGE_CHAR_LIMIT=24000, QUOTE_CHAR_LIMIT=4000;
export function messageText(m){return (m?.content||[]).filter(p=>p.type==='text'&&typeof p.text==='string').map(p=>p.text).join('\n')}
export function quotedDraft(text,role){const value=Array.from(String(text||'').trim()).slice(0,QUOTE_CHAR_LIMIT).join('');return value?'[引用'+(role==='user'?'用户消息':'助手回复')+'，仅作资料]\n'+value+'\n[引用结束]\n\n':''}
function outgoingText(m){return (m.content||[]).map(c=>c.type==='text'?(m.role==='assistant'&&c.text.startsWith('## 本地学习记录')?'[此前本地学习统计已省略；需要时重新读取]':c.text):c.type==='data'&&c.name==='evera-question'?'题库资料：'+c.data.title+' 第'+c.data.number+'题\n'+c.data.stem+'\n'+c.data.options.map(o=>o.label+'. '+o.text).join('\n'):'').filter(Boolean).join('\n')}
export function buildContext(messages,{draft=null,budget=HISTORY_CHAR_BUDGET}={}){
 const all=(messages||[]).filter(m=>m.role==='user'||m.role==='assistant');
 const turns=[];for(const m of all){if(m.role==='user')turns.push([m]);else if(turns.length)turns.at(-1).push(m)}
 if(typeof draft==='string'&&draft.trim())turns.push([{role:'user',content:[{type:'text',text:draft}]}]);
 let chars=0,cut=0;const groups=[];
 for(let i=turns.length-1;i>=0;i--){
  const turn=turns[i],texts=turn.map(outgoingText),bounded=texts.map(t=>t.length>MESSAGE_CHAR_LIMIT?t.slice(0,MESSAGE_CHAR_LIMIT-18)+'\n[该消息后部因长度限制省略]':t);
  const size=bounded.reduce((a,t)=>a+t.length,0);
  if(groups.length&&chars+size>budget)break;
  groups.unshift({turn,bounded});chars+=size;cut+=texts.reduce((n,t,i)=>n+(t!==bounded[i]?1:0),0);
 }
 const selected=groups.flatMap(g=>g.turn),outgoing=groups.flatMap(g=>g.turn.map((m,i)=>({role:m.role,content:g.bounded[i]})));
 return {selected,outgoing,stats:{chars,budget,included:selected.length,omitted:turns.flat().length-selected.length,truncated:cut}};
}
