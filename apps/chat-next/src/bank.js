import {questionCard} from './question-card.js';
import {studySummary} from './study-dashboard.js';
const subjectNames={ds:'数据结构',co:'计算机组成原理',os:'操作系统',cn:'计算机网络'};
let bank=[],imported=[],loaded=new Set();
function read(k,d){try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch{return d}}
function options(v){return Array.isArray(v)?v.map((x,i)=>String.fromCharCode(65+i)+'. '+(typeof x==='object'?x.text??x.content??JSON.stringify(x):x)).join('\n'):v&&typeof v==='object'?Object.entries(v).map(([k,x])=>k+'. '+(typeof x==='object'?x.text??x.content??JSON.stringify(x):x)).join('\n'):String(v||'')}
function normalize(q,meta){const raw=q.stem??q.question??q.content??q.title??'';return {id:String(q.id??meta.title+'-'+(q.number??q.no??meta.number??'')),title:meta.title,year:Number(q.year??meta.year)||0,number:Number(q.number??q.no??meta.number)||0,subject:meta.subject,type:String(q.type||''),topic:String(q.knowledgePoint??q.topic??subjectNames[q.subject]??''),stem:typeof raw==='string'?raw:JSON.stringify(raw),options:options(q.options??q.choices),answer:String(q.answer??q.referenceAnswer??''),analysis:String(q.analysis??q.explanation??''),verification:meta.verification??((typeof q.verification==='string'?q.verification:q.verification?.status)||'未核验'),link:meta.link||'',hasDiagram:Boolean(q.diagram||q.images?.length||q.figure||q.media?.length)}}
function safeLink(s){if(!s)return '';try{const u=new URL(s,location.origin);return u.protocol==='https:'||u.origin===location.origin?u.href:''}catch{return ''}}
async function getJSON(path,signal){let r=await fetch(path,{signal});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
const extraYears=new Set([2010,2011,2012,2013,2014,2017,2018,2020,2021,2022,2025]);
function evidenceRank(q){if(q?.verification?.status!=='verified'||!q.stem)return 0;const mode=String(q.verification.mode||'');return /original-paper|original-scan|original-question-screenshot|public-paper-transcription|table-transcription|instruction-transcription/i.test(mode)?3:/paraphrase/i.test(mode)?1:2}
function mergeVerified(layers){const merged=new Map();for(const layer of layers)for(const [number,q] of Object.entries(layer?.questions||{})){if(evidenceRank(q)>evidenceRank(merged.get(number)))merged.set(number,q)}return [...merged.values()]}
async function load408(year,signal){const base=await getJSON('/data/zhenti/'+year+'.json',signal);const paths=['/data/zhenti/supplement/'+year+'.json',...(extraYears.has(year)?['/data/zhenti/supplement/'+year+'-extra.json']:[])];const layers=await Promise.all(paths.map(p=>getJSON(p,signal).catch(()=>null)));return mergeVerified([base,...layers])}
async function loadBank(scope,query,signal){
 const y=queryInfo(query,scope).y,jobs=[];
 if(['all','408','wrong','favorite'].includes(scope)){for(const year of (y>=2009&&y<=2026?[y]:Array.from({length:18},(_,i)=>2009+i))){const path='/data/zhenti/'+year+'.json';jobs.push([path,async()=>{const questions=await load408(year,signal);return questions.map(q=>normalize(q,{title:year+'年408真题',year,subject:'408',link:'/zhenti/?year='+year+'&q='+q.number,verification:'站内已核验'+(q.verification?.mode==='cross-checked-paraphrase'?'（改写题干）':'')}))}])}}
 if(['all','math2','simulation'].includes(scope)){for(const name of ['lx-ruc-math2-2009-2025.json','zhangyu-2027-math2.json']){const path='/data/math-papers/'+name;jobs.push([path,async()=>{const d=await getJSON(path,signal);return (d.papers||[]).flatMap(p=>(p.questions||[]).filter(q=>q.stem&&q.verification!=='pending').map(q=>normalize(q,{title:p.name,year:p.year,subject:'math2',link:safeLink(q.provenanceUrl),verification:q.verification==='proofread'?'站内已校对':q.verification==='source-transcription'?'来源转录，未逐题核对':'未核验'}))) }])}}
 if(scope==='simulation'&&y!==2027){jobs.push(['math-simulation-bundle',async()=>{const coreUrl=new URL('/assets/js/math-papers-core.js',window.location.origin).href;const core=await import(/* @vite-ignore */ coreUrl);core.setCatalogRef(await getJSON('/data/math-papers/catalog.json',signal));const doc=await core.loadBundle();return doc.papers.flatMap(p=>p.questions.filter(q=>q.latex).map(q=>normalize({...q,stem:[q.latex,...(q.subparts||[])].join('\n'),options:q.choices,diagram:q.figures_svg?.length||Object.keys(q.choice_svgs||{}).length},{title:p.year+'年'+p.series_name+'第'+p.paper_no+'套',year:p.year,subject:'simulation',verification:'站内模拟卷题源，无标准答案'}))) }])}
 let failures=0;await Promise.all(jobs.filter(([p])=>!loaded.has(p)).map(async([p,fn])=>{try{let rows=await fn();if(signal.aborted)return;bank.push(...rows);loaded.add(p)}catch{failures++}}));return failures
}
function queryInfo(query,scope){query=query.normalize('NFKC');const y=Number(query.match(/(?:19|20)\d{2}/)?.[0]),n=Number(query.match(/(?:第\s*)?(\d{1,2})\s*(?:题|小题)/)?.[1]??query.match(/(?:19|20)\d{2}\s*(?:年)?\s*[-—]\s*(\d{1,2})\b/)?.[1]),series=/张宇|李林|李艳芳|欧几里得|超越|余炳森/.exec(query)?.[0],setNo=Number(query.match(/(?:第\s*)?(\d+)\s*套/)?.[1]);let subject=scope;if(scope==='all'){if(series||/模拟卷|模拟题/.test(query))subject='simulation';else if(/408|数据结构|计组|计算机组成原理|操作系统|计算机网络|计网/.test(query))subject='408';else if(/数学二|数二/.test(query))subject='math2'}return {query,y,n,series,setNo,subject}}
function search(query,scope){const info=queryInfo(query,scope);({query}=info);const {y,n,series,setNo,subject}=info;
 const text=query.toLowerCase().replace(/请问|请|我的|错题|收藏|全部|模拟题|(?:第\s*)?\d+\s*套|(?:19|20)\d{2}\s*(?:年)?(?:\s*[-—]\s*\d{1,2})?|(?:第\s*)?\d{1,2}\s*(?:题|小题)|408|数学二|数二|真题|模拟卷|查找|帮我|找出|相似题|解析|解答|求解|怎么做|如何做|讲解|一下|详细|题目|原题|张宇|李林|李艳芳|欧几里得|超越|余炳森|年|[？?]/g,' ').trim();
 const tokens=[...new Set((text.match(/[a-z0-9]+|[\u4e00-\u9fff]+/g)||[]).flatMap(s=>/^[\u4e00-\u9fff]+$/.test(s)&&s.length>2?[s,...Array.from({length:s.length-1},(_,i)=>s.slice(i,i+2))]:[s]).filter(s=>s.length>1))];
 const records=read('everflow-408-zhenti-wall-v1',{});const scoped=q=>subject==='wrong'?q.subject==='408'&&records[q.year+'-'+q.number]?.correct===false:subject==='favorite'?q.subject==='408'&&records[q.year+'-'+q.number]?.favorite===true:subject==='all'?q.subject!=='simulation':subject==='simulation'?(q.subject==='simulation'||(q.subject==='math2'&&q.year===2027)):q.subject===subject;return [...bank,...imported].filter(q=>scoped(q)&&(!y||q.year===y)&&(!n||q.number===n)&&(!series||q.title.includes(series))&&(!setNo||q.title.replace(/\s/g,'').includes('第'+setNo+'套'))).map(q=>{const hay=[q.title,q.topic,q.stem,q.options].join(' ').toLowerCase();let score=tokens.reduce((v,t)=>v+(hay.includes(t)?t.length:0)+(q.topic.toLowerCase().includes(t)?t.length*2:0),0);return {q,score:tokens.length&&!score?0:score+(y?5:0)+(n?10:0)+(series?3:0)+(setNo?3:0)}}).filter(({score})=>score>0||(!tokens.length&&!y&&!n&&(scope==='wrong'||scope==='favorite'||scope==='simulation'))).sort((a,b)=>b.score-a.score).slice(0,8).map(x=>x.q)}

export async function findQuestions(query,scope,signal){const resolved=queryInfo(query,scope).subject;const failures=await loadBank(resolved,query,signal);if(signal.aborted)throw new DOMException('Stopped','AbortError');return {rows:search(query,resolved),failures}}


// Related results are derived only from the real question bank. Chapter labels
// are a coarse classification, not proof of an identical solution method.
function terms(s){const normalized=String(s||'').normalize('NFKC').toLowerCase();const found=normalized.match(/[a-z][a-z0-9]{1,}|[\u4e00-\u9fff]{2,}/g)||[];return new Set(found.flatMap(t=>/^[\u4e00-\u9fff]+$/.test(t)?Array.from({length:t.length-1},(_,i)=>t.slice(i,i+2)):[t]).filter(t=>!['下列','关于','正确','错误','最大','最小','可以','的是','一个','以下','其中','分别','选项','的是','结点'].includes(t)))}
function overlap(a,b){const common=[...a].filter(x=>b.has(x)).length;return common/Math.sqrt(Math.max(1,a.size*b.size))}
let topicIndexPromise;
async function getTopicIndex(){if(!topicIndexPromise)topicIndexPromise=getJSON('/data/zhenti/topic-index.json').then(d=>d.years||{}).catch(e=>{topicIndexPromise=null;throw e});return topicIndexPromise}
export async function relatedQuestions(source,signal){
 const is408=source.subject==='408'||/^\d{4}年408真题$/.test(source.title);
 const isMath=source.subject==='math2'&&source.year>=2009&&source.year<=2025;
 if(!is408&&!isMath)return {rows:[],reason:'当前题源暂无可核对的同考点索引'};
 const failures=await loadBank(is408?'408':'math2','',signal);
 if(signal.aborted)throw new DOMException('Stopped','AbortError');
 let index={};if(is408){try{index=await getTopicIndex()}catch{return {rows:[],reason:'考点索引暂不可用'}}}
 const topic=is408?index[source.year]?.[source.number]:source.topic;
 const validTopic=topic&&topic!=='待归类';
 if(!validTopic)return {rows:[],reason:'当前题目尚无明确考点标签'};
 const words=terms(source.stem+' '+(Array.isArray(source.options)?source.options.map(o=>o.text).join(' '):String(source.options||'')));
 const unique=new Map();
 for(const q of bank){if(q.subject!==(is408?'408':'math2')||q.year===source.year||q.number<1||!q.stem||(!is408&&q.year>2025))continue;
 const candidateTopic=is408?index[q.year]?.[q.number]:q.topic;
 if(candidateTopic!==topic)continue;
 const score=overlap(words,terms(q.stem+' '+q.options));
 const k=q.year+'-'+q.number;if(!unique.has(k))unique.set(k,{...q,relatedTopic:topic,relatedScore:score});}
 const ranked=[...unique.values()].sort((a,b)=>b.relatedScore-a.relatedScore||b.year-a.year||a.number-b.number);
 const rows=[],years=new Set();for(const q of ranked){if(years.has(q.year))continue;years.add(q.year);rows.push(q);if(rows.length===3)break}
 return {rows,topic,failures,reason:rows.length?'':'暂未找到其他年份的同考点题目'};
}


// A wrong-answer training set uses existing records only. No attempt is written
// by choosing or opening a set, and no external model receives learning data.
export async function targetedPractice(signal){
 const records=read('everflow-408-zhenti-wall-v1',{});
 const wrong=Object.entries(records||{}).filter(([key,r])=>/^(?:2009|201\d|202[0-6])-(?:[1-9]|[1-3]\d|40)$/.test(key)&&r?.correct===false);
 if(!wrong.length)return {rows:[],recordCount:0,eligibleCount:0,failures:0,topics:[]};
 const years=[...new Set(wrong.map(([k])=>k.split('-')[0]))];
 const loadedResults=await Promise.all(years.map(y=>loadBank('408',y,signal)));
 if(signal.aborted)throw new DOMException('Stopped','AbortError');
 const failures=loadedResults.reduce((a,b)=>a+b,0);
 let index={};try{index=await getTopicIndex()}catch{}
 if(signal.aborted)throw new DOMException('Stopped','AbortError');
 const map=new Map(wrong),seen=new Set(),eligible=[];
 const finite=(v)=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
 for(const q of bank){
  const key=q.year+'-'+q.number;if(q.subject!=='408'||!map.has(key)||seen.has(key)||!questionCard(q).gradable)continue;
  seen.add(key);const r=map.get(key),topic=index[q.year]?.[q.number]||'待归类';
  const missed=Math.max(1,finite(r.attempts)-finite(r.correctCount));
  eligible.push({...q,practiceTopic:topic,missed,mastery:r.status==='weak'?2:r.status==='fuzzy'?1:0});
 }
 const groups=new Map();
 for(const q of eligible){const list=groups.get(q.practiceTopic)||[];list.push(q);groups.set(q.practiceTopic,list)}
 const topics=[...groups].map(([topic,rows])=>({topic,count:rows.length,missed:rows.reduce((n,q)=>n+q.missed,0),rows:rows.sort((a,b)=>b.mastery-a.mastery||b.missed-a.missed||b.year-a.year||a.number-b.number)})).sort((a,b)=>b.count-a.count||b.missed-a.missed||a.topic.localeCompare(b.topic));
 const rows=[];for(let round=0;rows.length<6&&round<eligible.length;round++){let added=false;for(const t of topics){if(t.rows[round]){rows.push(t.rows[round]);added=true;if(rows.length===6)break}}if(!added)break}
 return {rows,recordCount:wrong.length,eligibleCount:eligible.length,failures,topics:topics.map(({topic,count})=>({topic,count}))};
}


// Summaries are computed locally. Only bounded structured statistics and
// verified sample question text may be sent after an explicit analysis request.
export async function localStudyReview(scope,signal){
 const include408=scope!=='math2',includeMath=scope!=='408';
 let index={},indexMissing=false;
 if(include408){try{index=await getTopicIndex()}catch{indexMissing=true}}
 if(signal.aborted)throw new DOMException('Stopped','AbortError');
 const summary=studySummary(localStorage,index);
 const lines=['## 本地学习记录','仅统计当前浏览器已保存的记录，不代表所有线下练习。'];
 let rows=[],count=0;
 if(include408){
  const s=summary.wall;count+=s.answered;
  lines.push('### 408 真题库','已作答 '+s.answered+' 道；最近一次正确 '+s.correct+' 道、错误 '+s.wrong+' 道；最近一次正确率 '+(s.latestRate===null?'暂无':(s.latestRate*100).toFixed(1)+'%')+'。','有完整次数统计的 '+s.attemptRecords+' 道题累计作答 '+s.attempts+' 次、正确 '+s.correctAttempts+' 次。');
  if(indexMissing)lines.push('考点索引读取失败，不能准确按考点归类。');
  else if(summary.chapters.length)lines.push('按错题数排序的考点（最多12项）：'+summary.chapters.slice(0,12).map(t=>t.topic+' '+t.wrong+'/'+t.answered+' 错').join('；')+'。');
  const result=await targetedPractice(signal);rows=result.rows;
  if(result.recordCount)lines.push('选择题当前错题 '+result.recordCount+' 道；其中符合自动判分条件的题 '+result.eligibleCount+' 道，本次最多展示6道样题。'+(result.failures?'部分题库读取失败。':''));
 }
 if(includeMath){
  let correct=0,wrong=0,judgedPapers=0,invalid=false;
  try{
   const raw=localStorage.getItem('everflow-math-papers-progress-v1');
   const records=raw===null?{}:JSON.parse(raw);
   if(!records||typeof records!=='object'||Array.isArray(records))throw Error();
   for(const [id,record] of Object.entries(records)){
    if(!/^\d{4}-math2-[a-z0-9_-]+-\d+$/i.test(id)||!record||typeof record!=='object')continue;
    const judgments=record.judgements;if(!judgments||typeof judgments!=='object'||Array.isArray(judgments))continue;
    const vals=Object.values(judgments),c=vals.filter(v=>v==='correct').length,w=vals.filter(v=>v==='wrong').length;
    if(c+w)judgedPapers++;correct+=c;wrong+=w;
   }
  }catch{invalid=true}
  count+=correct+wrong;
  lines.push('### 数学二套题自判记录',invalid?'本地记录格式异常，未能统计。':'已自判 '+(correct+wrong)+' 道（'+judgedPapers+' 套涉及判分）；自判正确 '+correct+' 道、自判错误 '+wrong+' 道。自判不是客观自动评分，尚未关联具体数学二错题题面。');
 }
 if(summary.issues)lines.push('部分异常格式记录已跳过；未修改原数据。');
 if(!count)lines.push('暂无所选范围内的有效判分记录，请先在题库作答并判分。');
 return {text:lines.join('\n\n'),rows,count};
}
