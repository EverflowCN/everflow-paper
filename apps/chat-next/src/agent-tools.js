// Browser-only, allowlisted tools. Inspired by Harness's registry/step separation.
// No shell, arbitrary URLs, private study records, or arbitrary code execution.
import {subnet,cacheMapping} from './widgets.js';
import {readUsage,mergeUsage} from './request-usage.js';
import {readServerSentEvents} from '../../../site/chat/deepseek-adapter.js';
const definitions=[
 ['search_questions','检索站内公开408或数学二真题，结果可能未核验。',{query:{type:'string'},subject:{type:'string',enum:['408','math2']}},['query','subject']],
 ['ipv4_subnet','计算 IPv4 网络地址、掩码和广播地址。',{ip:{type:'string'},prefix:{type:'integer',minimum:0,maximum:32}},['ip','prefix']],
 ['cache_mapping','按字节地址、块大小、组数计算 Cache Tag、组号和偏移。',{address:{type:'integer'},blockBytes:{type:'integer'},sets:{type:'integer'}},['address','blockBytes','sets']]
];
export const TOOL_SCHEMAS=definitions.map(([name,description,properties,required])=>({type:'function',function:{name,description,parameters:{type:'object',properties,required,additionalProperties:false}}}));
const registry=new Map(definitions.map(([name,,properties,required])=>[name,{properties,required}]));
const fail=error=>({ok:false,error});
export async function runTool(name,raw,{lookup,signal}){
 if(signal.aborted)throw new DOMException('Stopped','AbortError');
 const def=registry.get(name);if(!def)return fail('未注册的工具');
 if(typeof raw!=='string'||raw.length>2000)return fail('参数长度超限');
 let a;try{a=JSON.parse(raw)}catch{return fail('参数不是合法 JSON')}
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!Object.hasOwn(def.properties,k))||def.required.some(k=>!Object.hasOwn(a,k)))return fail('参数字段不匹配');
 try{
  if(name==='ipv4_subnet'){const value=subnet(a.ip,a.prefix);return value?{ok:true,value}:fail('无效 IPv4 地址或前缀')}
  if(name==='cache_mapping'){const value=cacheMapping(a.address,a.blockBytes,a.sets);return value?{ok:true,value}:fail('无效 Cache 参数')}
  if(typeof a.query!=='string'||!a.query.trim()||a.query.length>160||!['408','math2'].includes(a.subject))return fail('检索参数无效');
  const result=await lookup(a.query,a.subject,signal);
  if(signal.aborted)throw new DOMException('Stopped','AbortError');
  return {ok:true,failures:result.failures,rows:result.rows.filter(q=>q.subject===a.subject&&(a.subject==='408'?q.year>=2009&&q.year<=2026:q.year>=2009&&q.year<=2025)).slice(0,3).map(q=>({title:q.title,number:q.number,verification:q.verification,hasDiagram:q.hasDiagram,stem:q.stem.slice(0,1200),options:q.options.slice(0,600),answer:q.answer.slice(0,300),analysis:q.analysis.slice(0,600)}))};
 }catch(e){if(signal.aborted)throw e;return fail('本地工具执行失败')}
}
export function sumRoundUsage(rounds){
 if(!rounds.length||rounds.every(x=>!x))return null;
 const out={};for(const k of ['input','output','total','reasoning','cached','cost'])out[k]=rounds.every(r=>Number.isFinite(r?.[k]))?rounds.reduce((n,r)=>n+r[k],0):null;
 out.currency=out.cost===null?null:'USD';return out;
}
function appendCalls(map,items){
 if(!Array.isArray(items))return;
 for(const c of items){
  const i=c.index??(items.length===1?0:items.indexOf(c));
  if(!Number.isInteger(i)||i<0||i>=2)throw Error('模型工具调用数量超限');
  const old=map.get(i)||{id:'',type:'function',function:{name:'',arguments:''}};
  for(const [key,fragment,limit] of [['id',c.id,120],['name',c.function?.name,80],['arguments',c.function?.arguments,2000]]){
   if(fragment===undefined)continue;if(typeof fragment!=='string')throw Error('工具调用格式无效');
   const dst=key==='id'?old:old.function;dst[key]+=fragment;if(dst[key].length>limit)throw Error('工具调用参数超限');
  }
  if(c.type&&c.type!=='function')throw Error('不支持的工具类型');map.set(i,old);
 }
}
export async function* runAgent({request,messages,signal,kind,lookup}){
 const history=[...messages],rounds=[],events=[];let reasoning='',firstReason=null,firstAnswer=null;
 const started=performance.now();
 const state=(answer,complete=false,usage=null)=>({answer,reasoning,events:[...events],usage:sumRoundUsage([...rounds, ...(complete?[]:[usage])]),elapsedMs:Math.round(performance.now()-started),thinkingMs:firstReason!==null&&firstAnswer!==null?Math.max(0,Math.round(firstAnswer-firstReason)):null,complete});
 for(let step=0;step<3;step++){
  if(signal.aborted)throw new DOMException('Stopped','AbortError');
  const allowTools=step<2;
  const response=await request(history,allowTools?TOOL_SCHEMAS:null);
  let answer='',roundReason='',roundUsage=null,finished=false;const calls=new Map();
  const consume=(j,stream)=>{
   if(j.error)throw Error('模型返回工具请求错误');
   roundUsage=mergeUsage(roundUsage,readUsage(j.usage,kind));
   const c=j.choices?.[0],d=stream?c?.delta:c?.message;
   if(typeof d?.reasoning_content==='string'&&d.reasoning_content){if(firstReason===null)firstReason=performance.now();roundReason+=d.reasoning_content;reasoning+=d.reasoning_content}
   if(typeof d?.content==='string'&&d.content){if(firstAnswer===null)firstAnswer=performance.now();answer+=d.content}
   appendCalls(calls,d?.tool_calls);
   if(c?.finish_reason)finished=true;
  };
  if(response.headers.get('content-type')?.includes('text/event-stream')){
   for await(const e of readServerSentEvents(response.body,signal)){
    if(e.data==='[DONE]'){finished=true;break}let j;try{j=JSON.parse(e.data)}catch{continue}
    consume(j,true);yield state(calls.size?'':answer,false,roundUsage);
   }
  }else{consume(await response.json(),false);finished=true}
  if(signal.aborted)throw new DOMException('Stopped','AbortError');
  rounds.push(roundUsage);
  if(!calls.size){if(!answer)throw Error('模型未返回正文');yield state(answer,finished);return}
  if(!finished)throw Error('工具调用流未完整结束，未执行工具');
  if(!allowTools)throw Error('已达到本轮工具调用上限');
  const list=[...calls].sort((a,b)=>a[0]-b[0]).map(([,v])=>v);
  if(list.some(c=>!/^[A-Za-z0-9_-]{1,120}$/.test(c.id)||!c.function.name)||new Set(list.map(c=>c.id)).size!==list.length)throw Error('模型工具调用 ID 无效');
  history.push({role:'assistant',content:answer||null,...(roundReason?{reasoning_content:roundReason}:{}),tool_calls:list});
  for(const call of list){
   const name=call.function.name;const label=registry.has(name)?name:'unknown_tool';
   events.push({name:label,status:'running'});yield {...state('',false),usage:sumRoundUsage(rounds)};
   const output=await runTool(name,call.function.arguments,{lookup,signal});
   if(signal.aborted)throw new DOMException('Stopped','AbortError');
   events[events.length-1]={name:label,status:output.ok?'complete':'error'};
   history.push({role:'tool',tool_call_id:call.id,content:JSON.stringify(output)});
   yield {...state('',false),usage:sumRoundUsage(rounds)};
  }
 }
 throw Error('工具执行轮次超限');
}
