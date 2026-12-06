// Keep chat attempts separate from existing study progress until explicitly synced.
const PREFIX='evera-chat-question-attempt-v1:',WALL='everflow-408-zhenti-wall-v1';
function object(key){const raw=localStorage.getItem(key);const v=raw===null?{}:JSON.parse(raw);if(!v||typeof v!=='object'||Array.isArray(v))throw Error('本地记录格式异常，未覆盖原数据');return v}
function identity(q){return PREFIX+encodeURIComponent([q.title,q.number,q.id].join('|'))}
export function readAttempt(q){try{return object(identity(q))}catch{return {}}}
export function saveAttempt(q,selected,previous){
 if(!q.gradable||!q.options.some(o=>o.label===selected))throw Error('该题不支持自动判分');
 const old=object(identity(q)),now=new Date().toISOString();
 const next={...old,id:crypto.randomUUID(),selected,correct:selected===q.answer,attempts:Number(old.attempts||0)+1,correctCount:Number(old.correctCount||0)+(selected===q.answer?1:0),answeredAt:now,submitted:true,synced:false};
 localStorage.setItem(identity(q),JSON.stringify(next));return next;
}
export function resetAttempt(q){const old=object(identity(q)),next={...old,selected:'',submitted:false};localStorage.setItem(identity(q),JSON.stringify(next));return next}
export function wallKey(q){
 try{const u=new URL(q.link,location.origin),year=Number(u.searchParams.get('year')),n=Number(u.searchParams.get('q'));if(u.origin!==location.origin||u.pathname!=='/zhenti/'||!Number.isInteger(year)||year<2009||year>2026||!Number.isInteger(n)||n<1||n>47||n!==q.number||q.title!==year+'年408真题')return null;return {year,n,key:year+'-'+n}}catch{return null}
}
export function syncAttempt(q,attempt){
 const target=wallKey(q);if(!target||!q.gradable||!attempt?.submitted||!attempt.id||!q.options.some(o=>o.label===attempt.selected))throw Error('当前记录无法同步');
 const local=object(identity(q));if(local.id!==attempt.id)throw Error('此题有更新的答题记录，请重新打开卡片');
 const records=object(WALL),old=records[target.key]||{};
 if(typeof old!=='object'||Array.isArray(old))throw Error('原题库记录格式异常，未覆盖');
 if(old.lastChatAttemptId!==attempt.id){
  const now=new Date().toISOString(),correct=attempt.selected===q.answer;
  const next={...old,answer:attempt.selected,correct,attempts:Number(old.attempts||0)+1,correctCount:Number(old.correctCount||0)+(correct?1:0),lastAnsweredAt:now,updatedAt:now,lastChatAttemptId:attempt.id};
  delete next.draftAnswer;records[target.key]=next;localStorage.setItem(WALL,JSON.stringify(records));
  document.dispatchEvent(new CustomEvent('everflow:zhenti-records-change',{detail:{year:target.year,q:target.n}}));
 }
 const updated={...local,synced:true};localStorage.setItem(identity(q),JSON.stringify(updated));return updated;
}
export function getFavorite(q){const target=wallKey(q);if(!target)return false;try{return Boolean(object(WALL)[target.key]?.favorite)}catch{return false}}
export function toggleFavorite(q){const target=wallKey(q);if(!target)throw Error('仅支持站内408真题收藏');const records=object(WALL),old=records[target.key]||{};if(typeof old!=='object'||Array.isArray(old))throw Error('原题库记录格式异常');const favorite=!old.favorite;records[target.key]={...old,favorite,updatedAt:new Date().toISOString()};localStorage.setItem(WALL,JSON.stringify(records));document.dispatchEvent(new CustomEvent('everflow:zhenti-records-change',{detail:{year:target.year,q:target.n}}));return favorite}
