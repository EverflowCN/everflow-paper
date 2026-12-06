// Only documented official DeepSeek Chat Completions models are enabled.
// Do not infer vendor capabilities from model name on unknown compatible gateways.
export const THINKING_OPTIONS=[['default','默认'],['none','关闭'],['low','低'],['high','高'],['max','最高']];
export function supportsThinking(profile){
 try{const u=new URL(profile?.base||'');return u.origin==='https://api.deepseek.com'&&['deepseek-flash','deepseek-v4-pro'].includes(String(profile?.model||'').trim())}catch{return false}
}
export function thinkingParams(profile,effort){
 if(!supportsThinking(profile)||!THINKING_OPTIONS.some(([k])=>k===effort)||effort==='default')return {};
 return effort==='none'?{thinking:{type:'disabled'},reasoning_effort:'none'}:{thinking:{type:'enabled'},reasoning_effort:effort};
}
