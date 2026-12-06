// Local, user-authored memory cards. No automatic extraction or model transmission.
const KEY='evera-chat-next-memory-v1';
export const MEMORY_LIMIT=100, MEMORY_TEXT_LIMIT=1000;
export function normalizeMemory(value){
 if(!Array.isArray(value))return [];
 const seen=new Set(),rows=[];
 for(const m of value){
  if(!m||typeof m.id!=='string'||!m.id||seen.has(m.id)||typeof m.text!=='string'||!m.text.trim())continue;
  seen.add(m.id);rows.push({id:m.id.slice(0,100),text:m.text.trim().slice(0,MEMORY_TEXT_LIMIT),category:['study','preference','general'].includes(m.category)?m.category:'general',updatedAt:Number.isFinite(m.updatedAt)?m.updatedAt:0});
  if(rows.length>=MEMORY_LIMIT)break;
 }
 return rows;
}
export function loadMemories(){try{return normalizeMemory(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch{return []}}
export function saveMemories(rows){try{localStorage.setItem(KEY,JSON.stringify(normalizeMemory(rows)));return true}catch{return false}}
export function appendMemoryNote(note,cards,limit=2000){
 const existing=String(note||'').trim();const add=cards.map(m=>m.text.trim()).filter(Boolean).join('\n');
 const next=[existing,add&&'用户选定的记忆：\n'+add].filter(Boolean).join('\n\n');
 return next.length<=limit?next:null;
}
