/* Browser-local provider profiles. Balance requests are restricted to verified provider origins.
 * No organization/admin keys are requested, and unsupported balances are never fabricated.
 */
export function providerKind(base){
 try{const u=new URL(base);if(u.origin==='https://api.deepseek.com')return 'deepseek';if(u.origin==='https://openrouter.ai')return 'openrouter';if(u.origin==='https://api.openai.com')return 'openai';if(['localhost','127.0.0.1','[::1]'].includes(u.hostname))return 'local';return 'custom'}catch{return 'custom'}
}
export function balanceRequest(kind){return kind==='deepseek'?'https://api.deepseek.com/user/balance':kind==='openrouter'?'https://openrouter.ai/api/v1/key':null}
export function parseBalance(kind,json){
 if(kind==='deepseek'){const rows=(Array.isArray(json?.balance_infos)?json.balance_infos:[]).filter(x=>x&&typeof x.total_balance==='string'&&/^-?\d+(\.\d+)?$/.test(x.total_balance)&&/^[A-Z]{3}$/.test(x.currency||''));if(!rows.length)throw Error('未返回可识别的余额');return rows.map(x=>x.currency+' '+x.total_balance).join(' / ')+(json.is_available===false?' · 不可用':'')}
 if(kind==='openrouter'){const d=json?.data;if(!d||typeof d!=='object')throw Error('未返回 Key 信息');if(typeof d.limit_remaining==='number'&&Number.isFinite(d.limit_remaining))return 'Key 剩余额度 $'+d.limit_remaining.toFixed(4);if(typeof d.usage==='number'&&Number.isFinite(d.usage))return 'Key 已用 $'+d.usage.toFixed(4)+' · 无剩余额度数据';throw Error('未返回可用额度信息')}
 throw Error('不支持自动查询')
}
export const PROVIDERS=[{label:'OpenAI',base:'https://api.openai.com/v1'},{label:'DeepSeek',base:'https://api.deepseek.com/v1'},{label:'OpenRouter',base:'https://openrouter.ai/api/v1'},{label:'Ollama',base:'http://localhost:11434/v1'},{label:'LM Studio',base:'http://localhost:1234/v1'},{label:'自定义',base:''}];
