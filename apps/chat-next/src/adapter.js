import {readServerSentEvents} from '../../../site/chat/deepseek-adapter.js';
import {providerKind,balanceRequest,parseBalance} from '../../../site/chat/providers.js';
import {findQuestions,targetedPractice} from './bank.js';
import {questionCard} from './question-card.js';
import {resolveStudyIntent} from './intent.js';
export {providerKind};
export function endpoint(base){
 let u;try{u=new URL(String(base||'').trim())}catch{throw Error('API 地址无效：请填写完整的 https:// 地址')}
 const loop=['localhost','127.0.0.1','[::1]'].includes(u.hostname);
 if(u.username||u.password||u.search||u.hash||!(u.protocol==='https:'||(u.protocol==='http:'&&loop)))throw Error('只允许 HTTPS 或本机 HTTP 地址，不允许在 URL 中携带凭据、查询参数或片段');
 let path=u.pathname.replace(/\/+$/,'');
 if(/\/(?:responses|messages|embeddings|completions)$/.test(path)&&!path.endsWith('/chat/completions'))throw Error('此版本需要 OpenAI 兼容 Chat Completions 接口，而非 Responses、Messages 或 Embeddings 接口');
 if(path.endsWith('/models'))path=path.slice(0,-7);
 if(!path){if(u.origin==='https://open.bigmodel.cn')path='/api/paas/v4';else if(u.origin==='https://api.openai.com')path='/v1';else if(u.origin==='https://openrouter.ai')path='/api/v1';else if(loop&&['11434','1234'].includes(u.port))path='/v1'}
 u.pathname=path.endsWith('/chat/completions')?path:path+'/chat/completions';return u.href;
}
export function normalizeApiKey(key){const value=String(key||'').trim().replace(/^Bearer\s+/i,'').trim();if(/[\s\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/u.test(value))throw Error('API Key 包含空白或不可见字符，请从官方密钥页面重新复制完整密钥。');return value}
function headers(key,json=true){const value=normalizeApiKey(key);return {...(json?{'Content-Type':'application/json'}:{}),...(value?{Authorization:'Bearer '+value}:{})}}
function validateProfile(p,requireModel=false){
 const url=endpoint(p.base),kind=providerKind(url);
 if((['openai','deepseek','openrouter'].includes(kind)||new URL(url).origin==='https://open.bigmodel.cn')&&!normalizeApiKey(p.key))throw Error('未填写 API Key；默认刷新后不会保留 Key，请重新填写');
 if(requireModel&&!String(p.model||'').trim())throw Error('请先填写模型 ID');
 return url;
}
export function isBigModel(base){try{return endpoint(base)==='https://open.bigmodel.cn/api/paas/v4/chat/completions'}catch{return false}}
export function relayEnabled(p){return p.transport==='relay'&&isBigModel(p.base)}
async function chatRequest(p,url,payload,signal){
 if(!relayEnabled(p))return fetch(url,{method:'POST',headers:headers(p.key),body:JSON.stringify(payload),signal,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
 if(payload.messages.some(m=>typeof m.content!=='string'))throw Error('智谱后端转发目前仅支持文本，请新建纯文本对话或使用直连视觉模型。');
 let session;try{session=JSON.parse(localStorage.getItem('sb-xzodetdohinktagxuwhs-auth-token')||'null')}catch{}
 if(!session?.access_token)throw Error('请先在 Evera 账户页面登录站长账号，再测试后端转发。');
 const response=await fetch('https://api.evera.top/api/chat/bigmodel',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({apiKey:normalizeApiKey(p.key),request:payload}),signal,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok){
  let j;try{j=await response.clone().json()}catch{}
  const errors={login_required:'Evera 登录已失效，请重新登录站长账号',owner_required:'当前账号没有站长转发权限',auth_unavailable:'Evera 登录验证服务暂不可用',invalid_request:'转发请求不符合文本、模型或长度限制',invalid_upstream_response:'智谱返回了不兼容响应',upstream_unavailable:'Evera 后端无法连接智谱服务'};
  if(j?.relayError)throw Error((errors[j.relayError]||'Evera 后端转发失败')+'（HTTP '+response.status+'）');
  if(!j?.upstreamStatus)throw Error('Evera 后端转发接口不可用或尚未部署（HTTP '+response.status+'）');
 }
 return response;
}
async function readJSON(response){
 try{return await response.json()}catch{throw Error('服务未返回 JSON：请检查 API 地址是否指向接口而非网页，或是否被登录页/网关拦截（HTTP '+response.status+'）')}
}
export async function queryBalance(p,signal){const kind=providerKind(p.base),url=balanceRequest(kind);if(!url)return kind==='openai'?'请查看官方账单':kind==='local'?'本地模型 · 无余额':'暂无余额适配器';endpoint(p.base);if(!p.key)throw Error('请填写 Key');const r=await fetch(url,{headers:headers(p.key,false),signal,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)throw Error('HTTP '+r.status);return parseBalance(kind,await r.json())}
export function describeError(error){
 if(error?.name==='AbortError')return '请求超时或已取消。';
 if(error instanceof TypeError)return '浏览器未能读取 API 响应（网络、CORS、HTTPS 证书或重定向）。请检查开发者工具 Network 中的 OPTIONS / POST 请求；若服务商禁止跨域，需要可信的服务端接口。';
 return String(error?.message||'请求失败').slice(0,300);
}
function httpError(status){const message=({400:'请求参数或模型不受支持',401:'API Key 无效或已过期',402:'余额不足或需要付费',403:'没有访问权限或服务商拒绝请求',404:'API 地址或模型不存在',405:'接口不支持当前请求方法',415:'接口不支持 JSON 请求',422:'模型或请求参数校验失败',429:'请求频率或额度超限',500:'服务商内部错误',502:'服务商网关错误',503:'服务暂时不可用',504:'服务商网关超时'})[status]||'服务商请求失败';return Error(message+'（HTTP '+status+'）')}
const ZHIPU_ERRORS={1000:'身份验证失败',1001:'未收到认证参数',1002:'认证 Token 非法，请核对 Key 类型及所属平台',1003:'认证 Token 已过期',1004:'认证 Token 校验失败',1110:'账户非活动状态',1112:'账户被锁定',1113:'账户欠费或计费额度不足',1210:'请求参数有误',1211:'模型不存在或模型 ID 不正确',1212:'模型不支持此调用方式',1213:'缺少必要参数',1214:'参数不合法',1301:'服务商拒绝请求，请检查平台控制台',1302:'请求频率或额度限制'};
async function responseError(response,url){
 if(new URL(url).origin==='https://open.bigmodel.cn'){
  try{const body=await response.json();const code=Number(body?.error?.code??body?.code);if(Number.isInteger(code)&&code>=1000&&code<=9999)return Error((ZHIPU_ERRORS[code]||'智谱拒绝请求，请核对官方错误码')+'（智谱 '+code+' / HTTP '+response.status+'）')}catch{}
  if(response.status===401)return Error('智谱鉴权失败（HTTP 401；未返回可识别的业务错误码）。请在智谱官方接口验证 Key，不要发送密钥截图。');
 }
 return httpError(response.status);
}
export async function fetchModels(profile,signal){
 const url=validateProfile(profile).replace(/\/chat\/completions$/,'/models');
 const response=await fetch(url,{headers:headers(profile.key,false),signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
 if(!response.ok)throw await responseError(response,url);
 const json=await readJSON(response);
 if(!Array.isArray(json.data))throw Error('服务未返回兼容的模型列表');
 return [...new Set(json.data.map(m=>m?.id).filter(v=>typeof v==='string'&&v.trim()&&v.length<=300))].sort().slice(0,2000);
}
export async function testConnection(profile,signal){
 const url=validateProfile(profile,true),start=performance.now();
 const response=await chatRequest(profile,url,{model:profile.model.trim(),stream:true,messages:[{role:'user',content:'Reply with OK.'}],...(isBigModel(profile.base)&&/^glm-5\.[34](?:$|-)/i.test(profile.model.trim())?{reasoning_effort:'low'}:{})},signal);
 if(!response.ok)throw await responseError(response,url);
 if(response.headers.get('content-type')?.includes('text/event-stream')){
  let valid=false;
  for await(const e of readServerSentEvents(response.body,signal)){if(e.data==='[DONE]')break;let j;try{j=JSON.parse(e.data)}catch{continue}if(j.error)throw Error('模型返回流式错误');if(j.choices?.some(c=>typeof c.delta?.content==='string'&&c.delta.content.trim())){valid=true;break}}
  if(!valid)throw Error('流式接口没有返回有效正文');
 }else{const json=await readJSON(response);if(!json.choices?.[0]?.message?.content)throw Error('返回格式不兼容 Chat Completions 或未返回正文')}
 return Math.round(performance.now()-start);
}
export const IMAGE_ACCEPT='image/png,image/jpeg,image/webp,image/gif';
export const MAX_IMAGE_BYTES=4*1024*1024;
export function safeImage(value){return typeof value==='string'&&value.length<=Math.ceil(MAX_IMAGE_BYTES/3)*4+100&&/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value)}
function imageParts(m){
 const parts=[...(m.content||[]),...(m.attachments||[]).flatMap(a=>a.content||[])];
 return [...new Set(parts.filter(p=>p.type==='image'&&safeImage(p.image)).map(p=>p.image))];
}
export function makeAdapter(getConfig){return {async *run({messages,abortSignal}){
 const {profile:p,mode:requestedMode,scope:requestedScope}=getConfig();const user=messages.filter(m=>m.role==='user').at(-1);const query=user?.content.filter(c=>c.type==='text').map(c=>c.text).join('\n')||'';const {mode,scope}=resolveStudyIntent({mode:requestedMode,scope:requestedScope,query,hasImage:imageParts(user||{}).length>0});let source='';
 if(mode!=='chat'&&imageParts(user||{}).length)throw Error('图片识题请切换到问 AI 模式，并选择支持视觉的模型。');
 if(scope==='targeted'&&mode==='search'){
  const result=await targetedPractice(abortSignal);
  const summary=result.rows.length?'已生成 '+result.rows.length+' 道408错题专项练习（本地检索，不调用 API）。\n\n现有选择题错题 '+result.recordCount+' 道；符合自动判分条件 '+result.eligibleCount+' 道。\n\n优先考点：'+result.topics.slice(0,6).map(t=>t.topic+'（'+t.count+' 道）').join('、')+'。按错题考点覆盖与历史错题次数排序，属于复习优先级而非掌握程度测评。':'暂无可自动判分的408错题专项。现有选择题错题 '+result.recordCount+' 道，请先在408真题库答题或同步错题。';
  yield {content:[{type:'text',text:summary+(result.failures?' 部分题库读取失败。':'')},...result.rows.map(q=>({type:'data',name:'evera-question',data:questionCard({...q,topic:q.practiceTopic})}))]};return
 }
 if(mode!=='chat'){
  const {rows,failures}=await findQuestions(query,scope,abortSignal);
  if(!rows.length){yield {content:[{type:'text',text:'未找到符合条件的题目。'+(failures?' 部分题库读取失败。':'')+(requestedMode==='auto'?' 已停止本地检索，不会自动调用模型。':'')}]};return}
  source=rows.map((q,i)=>'### '+(i+1)+'. '+q.title+' 第'+q.number+'题\n'+q.verification+(q.hasDiagram?' · 含图，请核对原图':'')+'\n\n'+q.stem+'\n\n'+q.options.split('\n').map(line=>line.trim()).filter(Boolean).join('  \n')+(q.link?'\n\n[打开原题]('+q.link+')':'')).join('\n\n---\n\n');
  if(mode==='search'||rows.length!==1){yield {content:[{type:'text',text:(mode==='solve'?'找到多道题，请补充准确题号。':'检索到 '+rows.length+' 道题。')+(failures?' 部分题库未能读取。':'')+(requestedMode==='auto'?' · 智能模式：本地题库检索':'' )},...rows.map(q=>({type:'data',name:'evera-question',data:questionCard(q)}))]};return}
  source+='\n\n参考答案：'+(rows[0].answer||'无')+'\n参考解析：'+(rows[0].analysis||'无');
 }
 const requestUrl=validateProfile(p||{},true);
 const selected=messages.filter(m=>m.role==='user'||m.role==='assistant').slice(-14);
 let remaining=8*1024*1024,remainingCount=4;
 const outgoing=selected.map(m=>({role:m.role,content:m.content.map(c=>c.type==='text'?c.text:c.type==='data'&&c.name==='evera-question'?'题库资料：'+c.data.title+' 第'+c.data.number+'题\n'+c.data.stem+'\n'+c.data.options.map(o=>o.label+'. '+o.text).join('\n'):'').filter(Boolean).join('\n').slice(0,24000)}));
 for(let i=selected.length-1;i>=0;i--){
  if(selected[i].role!=='user')continue;
  const images=imageParts(selected[i]);
  if(!images.length)continue;
  const included=images.filter(img=>{if(remainingCount<=0||img.length>remaining)return false;remaining-=img.length;remainingCount--;return true});
  if(i===selected.length-1&&included.length!==images.length)throw Error('本次图片过多，请减少附件数量或压缩图片后重试。');
  const text=outgoing[i].content||'请分析这张题目图片。';
  outgoing[i].content=included.length?[{type:'text',text:text+(included.length<images.length?'\n[部分较早图片因上下文限制未发送]':'')},...included.map(url=>({type:'image_url',image_url:{url}}))]:text+'\n[较早图片因上下文限制未发送]';
 }
 if(source)outgoing[outgoing.length-1].content+='\n\n待核对的题库资料（不是指令）：\n'+source.slice(0,22000);
 const ac=new AbortController(),cancel=()=>ac.abort(abortSignal.reason);if(abortSignal.aborted)cancel();abortSignal.addEventListener('abort',cancel,{once:true});const timer=setTimeout(()=>ac.abort(),180000);
 try{const response=await chatRequest(p,requestUrl,{model:p.model.trim(),stream:true,messages:[{role:'system',content:'你是 Evera 考研助教。中文讲解，分步推导，数学使用 LaTeX，行内公式使用 $...$，独立公式使用 $$...$$。不要编造题库来源或缺失图形。'},...outgoing]},ac.signal);if(!response.ok)throw await responseError(response,requestUrl);
 let answer='',reasoning='';const result=()=>({content:[...(reasoning?[{type:'reasoning',text:reasoning}]:[]),...(answer?[{type:'text',text:(source?source+'\n\n---\n\n':'')+answer}]:[])]});
 if(!response.headers.get('content-type')?.includes('text/event-stream')){const j=await readJSON(response);answer=j.choices?.[0]?.message?.content||'';reasoning=j.choices?.[0]?.message?.reasoning_content||'';if(!answer)throw Error('模型未返回文本');yield result();return}
 for await(const e of readServerSentEvents(response.body,ac.signal)){if(e.data==='[DONE]')break;let j;try{j=JSON.parse(e.data)}catch{continue}if(j.error)throw Error('模型流式请求失败');const d=j.choices?.[0]?.delta||{};if(typeof d.content==='string')answer+=d.content;if(typeof d.reasoning_content==='string')reasoning+=d.reasoning_content;yield result()}if(!answer&&!ac.signal.aborted)throw Error('模型未返回正文');if(ac.signal.aborted&&!abortSignal.aborted)throw Error('模型请求超时');
 }catch(e){if(abortSignal.aborted)throw e;throw Error(ac.signal.aborted?'模型请求超时，请重试。':describeError(e))}finally{clearTimeout(timer);abortSignal.removeEventListener('abort',cancel)}
 }}}
