import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import handler from './api/chat/bigmodel.js';
const originalFetch=globalThis.fetch;
test('owner-only fixed BigModel relay',async()=>{
 let calls=[],role='owner',status=200;
 globalThis.fetch=async(url,options)=>{
  if(String(url).startsWith('http://127.0.0.1:'))return originalFetch(url,options);
  calls.push({url,options});
  if(String(url).endsWith('/auth/v1/user'))return Response.json({app_metadata:{role}});
  assert.equal(url,'https://open.bigmodel.cn/api/paas/v4/chat/completions');
  assert.equal(options.headers.Authorization,'Bearer synthetic-key');
  const p=JSON.parse(options.body);assert.equal(p.model,'glm-5.4');assert.equal(p.max_tokens,8192);assert.equal(p.stream,true);assert(!p.url);
  return status===200?new Response('data: {"choices":[{"delta":{"content":"OK"}}]}\n\ndata: [DONE]\n\n',{headers:{'content-type':'text/event-stream'}}):Response.json({error:{code:1002,message:'synthetic secret'}},{status});
 };
 const server=createServer(async(req,res)=>{const buffers=[];for await(const chunk of req)buffers.push(chunk);req.body=Buffer.concat(buffers).toString();await handler(req,res)});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const headers={Origin:'https://evera.top',Authorization:'Bearer '+ 'a'.repeat(30),'Content-Type':'application/json'};
 const request={apiKey:'synthetic-key',request:{model:'glm-5.4',stream:true,messages:[{role:'user',content:'hello'}],url:'https://bad.example'}};
 const post=(body=request,h=headers)=>originalFetch(url,{method:'POST',headers:h,body:JSON.stringify(body)});
 try{
  const noAuth=await post(request,{...headers,Authorization:''});assert.equal(noAuth.status,401);assert.equal(calls.length,0);
  role='member';const forbidden=await post();assert.equal(forbidden.status,403);assert.equal(calls.length,1);
  role='owner';const malformed=await post({...request,request:{...request.request,messages:[{role:'user',content:[{type:'image_url'}]}]}});assert.equal(malformed.status,400);assert.equal(calls.length,2);
  const ok=await post();assert.equal(ok.status,200);assert.match(await ok.text(),/data: \[DONE\]/);
  status=401;const bad=await post();assert.equal(bad.status,401);const result=await bad.json();assert.deepEqual(result,{error:{code:1002},upstreamStatus:401});assert(!JSON.stringify(result).includes('synthetic secret'));
  const origin=await post(request,{...headers,Origin:'https://untrusted.example'});assert.equal(origin.status,403);
 }finally{globalThis.fetch=originalFetch;await new Promise(resolve=>server.close(resolve))}
});
