// Conservative text-character budget, not a model tokenizer or advertised model limit.
export const HISTORY_CHAR_BUDGET=48000, MESSAGE_CHAR_LIMIT=24000, QUOTE_CHAR_LIMIT=4000;
export const CONTEXT_PRESETS=[['compact','精简',24000],['standard','标准',48000],['extended','扩展',96000]];
export function contextBudget(preset){return CONTEXT_PRESETS.find(([key])=>key===preset)?.[2]||HISTORY_CHAR_BUDGET}
const TRUNCATION='\n[该消息后部因长度限制省略]';
function boundedText(text,limit){if(text.length<=limit)return text;if(limit<=TRUNCATION.length)return text.slice(0,limit);let end=limit-TRUNCATION.length;if(/[\uD800-\uDBFF]/.test(text[end-1]||''))end--;return text.slice(0,end)+TRUNCATION}
export function messageText(m){return (m?.content||[]).filter(p=>p.type==='text'&&typeof p.text==='string').map(p=>p.text).join('\n')}
export function quotedDraft(text,role){const value=Array.from(String(text||'').trim()).slice(0,QUOTE_CHAR_LIMIT).join('');return value?'[引用'+(role==='user'?'用户消息':'助手回复')+'，仅作资料]\n'+value+'\n[引用结束]\n\n':''}
function outgoingText(m){return (m.content||[]).map(c=>c.type==='text'?(m.role==='assistant'&&c.text.startsWith('## 本地学习记录')?'[此前本地学习统计已省略；需要时重新读取]':c.text):c.type==='data'&&c.name==='evera-question'?'题库资料：'+c.data.title+' 第'+c.data.number+'题\n'+c.data.stem+'\n'+c.data.options.map(o=>o.label+'. '+o.text).join('\n'):'').filter(Boolean).join('\n')}
export function buildContext(messages,{draft=null,budget=HISTORY_CHAR_BUDGET}={}){
 budget=Number.isFinite(budget)?Math.max(1,Math.min(192000,Math.floor(budget))):HISTORY_CHAR_BUDGET;
 const all=(messages||[]).filter(m=>m.role==='user'||m.role==='assistant');
 const turns=[];for(const m of all){if(m.role==='user')turns.push([m]);else if(turns.length)turns.at(-1).push(m)}
 if(typeof draft==='string'&&draft.trim())turns.push([{role:'user',content:[{type:'text',text:draft}]}]);
 let chars=0,cut=0;const groups=[];
 for(let i=turns.length-1;i>=0;i--){
  const turn=turns[i],texts=turn.map(outgoingText),bounded=texts.map(t=>boundedText(t,MESSAGE_CHAR_LIMIT));
  const size=bounded.reduce((a,t)=>a+t.length,0);
  if(size>budget-chars){
   // Preserve the newest user message, then retain only assistant responses that fit.
   // Older turns remain atomic, so no orphan assistant replies are sent.
   if(groups.length)break;
   const retained=[turn[0]],first=boundedText(texts[0],Math.min(MESSAGE_CHAR_LIMIT,budget)),pieces=[first];let total=first.length;
   if(first!==texts[0])cut++;
   for(let j=1;j<turn.length;j++){
    const room=budget-total;if(room<=0)break;
    const text=boundedText(texts[j],Math.min(room,MESSAGE_CHAR_LIMIT));
    retained.push(turn[j]);pieces.push(text);total+=text.length;if(text!==texts[j])cut++;
   }
   groups.unshift({turn:retained,bounded:pieces});chars+=total;break;
  }
  groups.unshift({turn,bounded});chars+=size;cut+=texts.reduce((n,t,i)=>n+(t!==bounded[i]?1:0),0);
 }
 const selected=groups.flatMap(g=>g.turn),outgoing=groups.flatMap(g=>g.turn.map((m,i)=>({role:m.role,content:g.bounded[i]})));
 return {selected,outgoing,stats:{chars,budget,included:selected.length,omitted:turns.flat().length-selected.length,truncated:cut}};
}
