// Read-only summaries. Wall and chat records overlap after explicit sync,
// so never add the two totals together. No API keys or conversation text read.
const WALL='everflow-408-zhenti-wall-v1',PREFIX='evera-chat-question-attempt-v1:';
function counter(v){return Number.isSafeInteger(v)&&v>=0?v:null}
function stats(rows){
 const answered=rows.filter(r=>typeof r.correct==='boolean');
 const valid=answered.filter(r=>counter(r.attempts)!==null&&r.attempts>0&&counter(r.correctCount)!==null&&r.correctCount<=r.attempts);
 const attempts=valid.reduce((n,r)=>n+r.attempts,0),correctAttempts=valid.reduce((n,r)=>n+r.correctCount,0);
 const correct=answered.filter(r=>r.correct).length;
 return {answered:answered.length,correct,wrong:answered.length-correct,attempts,correctAttempts,attemptRecords:valid.length,latestRate:answered.length?correct/answered.length:null,attemptRate:attempts?correctAttempts/attempts:null};
}
export function studySummary(storage,index={}){
 let wall={},issues=0;
 try{const raw=storage.getItem(WALL);if(raw){const parsed=JSON.parse(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error();wall=parsed}}catch{issues++}
 const records=[],chapters=new Map(),years=new Map();
 for(const [key,r] of Object.entries(wall)){
  if(!/^(?:2009|201\d|202[0-6])-(?:[1-9]|[1-3]\d|4[0-7])$/.test(key)||!r||typeof r!=='object'||Array.isArray(r)){issues++;continue}
  const [year,n]=key.split('-');const row={...r,key,year,number:Number(n),topic:index[year]?.[n]||'待归类'};records.push(row);
  if(typeof r.correct==='boolean'){if(!years.has(year))years.set(year,[]);years.get(year).push(row);if(!chapters.has(row.topic))chapters.set(row.topic,[]);chapters.get(row.topic).push(row)}
 }
 const chat=[];try{for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k?.startsWith(PREFIX))continue;try{const r=JSON.parse(storage.getItem(k));if(!r||typeof r.correct!=='boolean'||!counter(r.attempts)){issues++;continue}chat.push(r)}catch{issues++}}}catch{issues++}
 return {wall:stats(records),chat:stats(chat),favorites:records.filter(r=>r.favorite===true).length,weak:records.filter(r=>r.status==='weak'||r.status==='fuzzy').length,
  chapters:[...chapters].map(([topic,rows])=>({topic,...stats(rows)})).sort((a,b)=>b.wrong-a.wrong||b.answered-a.answered||a.topic.localeCompare(b.topic)),
  years:[...years].map(([year,rows])=>({year,...stats(rows)})).sort((a,b)=>Number(b.year)-Number(a.year)),issues};
}
