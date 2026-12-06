import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
import {handleOptions,json,requireTrustedOrigin} from '../../lib/common.js';
// Only the already-public browser project key, not a service-role secret.
const PUBLIC_KEY="sb_publishable_zODWdr4Dhh8FBxixEAvqaA_k0r50Y-i";
const AUTH='https://xzodetdohinktagxuwhs.supabase.co/auth/v1/user';
const UPSTREAM='https://open.bigmodel.cn/api/paas/v4/chat/completions';
export const config={maxDuration:180};
function validRequest(p){
 if(!p||typeof p!=='object'||Array.isArray(p)||!/^glm-[a-z0-9.-]{1,60}$/i.test(p.model||'')||p.stream!==true||!Array.isArray(p.messages)||p.messages.length<1||p.messages.length>16)return false;
 if(!p.messages.every(m=>m&&['system','user','assistant'].includes(m.role)&&typeof m.content==='string'&&m.content.length<=48000))return false;
 return JSON.stringify(p.messages).length<=500000;
}
export default async function handler(req,res){
 if(handleOptions(req,res))return;
 if(req.method!=='POST')return json(req,res,405,{relayError:'method_not_allowed'});
 if(!requireTrustedOrigin(req,res))return;
 const authorization=String(req.headers.authorization||'');
 if(!/^Bearer [A-Za-z0-9_.-]{20,8192}$/.test(authorization))return json(req,res,401,{relayError:'login_required'});
 let actor;
 try{
  const auth=await fetch(AUTH,{headers:{Authorization:authorization,apikey:PUBLIC_KEY},redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!auth.ok)return json(req,res,401,{relayError:'login_required'});
  actor=await auth.json();
 }catch{return json(req,res,503,{relayError:'auth_unavailable'})}
 if(actor?.app_metadata?.role!=='owner')return json(req,res,403,{relayError:'owner_required'});
 let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{}
 const key=body?.apiKey,p=body?.request;
 if(typeof key!=='string'||key.length<8||key.length>1024||! /^[\x21-\x7e]+$/.test(key)||!validRequest(p))return json(req,res,400,{relayError:'invalid_request'});
 // Explicit allowlist: do not forward arbitrary URLs, arbitrary headers, login tokens or extra parameters.
 const payload={model:p.model,stream:true,messages:p.messages.map(m=>({role:m.role,content:m.content})),max_tokens:8192};
 if(/^glm-5\.[34](?:$|-)/i.test(p.model))if(['low','high','max'].includes(p.reasoning_effort))payload.reasoning_effort=p.reasoning_effort;
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),170000);
 const disconnect=()=>controller.abort();res.once('close',disconnect);
 try{
  const upstream=await fetch(UPSTREAM,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:controller.signal,redirect:'error'});
  if(!upstream.ok){
   let code=null;try{const data=await upstream.json();const c=Number(data?.error?.code??data?.code);if(Number.isInteger(c)&&c>=1000&&c<=9999)code=c}catch{}
   return json(req,res,upstream.status,{error:{code},upstreamStatus:upstream.status});
  }
  const type=upstream.headers.get('content-type')||'';
  if(!type.includes('text/event-stream')&&!type.includes('application/json'))return json(req,res,502,{relayError:'invalid_upstream_response'});
  res.statusCode=upstream.status;res.setHeader('Content-Type',type);res.setHeader('Cache-Control','no-store');res.setHeader('X-Accel-Buffering','no');
  if(!upstream.body)return json(req,res,502,{relayError:'invalid_upstream_response'});
  await pipeline(Readable.fromWeb(upstream.body),res);
 }catch{if(!res.headersSent&&!res.destroyed)return json(req,res,502,{relayError:'upstream_unavailable'});if(!res.destroyed)res.destroy()}
 finally{clearTimeout(timeout);res.off('close',disconnect)}
}
