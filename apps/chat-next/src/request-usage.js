// Usage is authoritative only when the upstream returns it. Never infer billing from text length.
const integer=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const money=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:null;
export function readUsage(raw,kind){
 if(!raw||typeof raw!=='object')return null;
 const input=integer(raw.prompt_tokens),output=integer(raw.completion_tokens),total=integer(raw.total_tokens),reasoning=integer(raw.completion_tokens_details?.reasoning_tokens),cached=integer(raw.prompt_tokens_details?.cached_tokens??raw.prompt_cache_hit_tokens);
 const cost=kind==='openrouter'?money(raw.cost):null;
 if([input,output,total,reasoning,cached,cost].every(v=>v===null))return null;
 return {input,output,total:total??(input!==null&&output!==null?input+output:null),reasoning,cached,cost,currency:cost!==null?'USD':null};
}
export function mergeUsage(previous,next){
 if(!next)return previous;
 return {...previous,...Object.fromEntries(Object.entries(next).filter(([,v])=>v!==null))};
}
export function elapsedLabel(ms){return !Number.isFinite(ms)||ms<0?'—':(ms/1000).toFixed(1)+' 秒'}
