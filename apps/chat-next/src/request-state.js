// Shared, observable request stages. No estimated completion percentage.
export function requestState(running,message){
 const parts=message?.role==='assistant'&&Array.isArray(message.content)?message.content:[];
 const usage=parts.find(p=>p.type==='data'&&p.name==='evera-request-usage')?.data;
 const raw=parts.find(p=>p.type==='data'&&p.name==='evera-agent-steps')?.data;
 const steps=Array.isArray(raw)?raw:[],tool=steps.find(s=>s.status==='running');
 const hasText=parts.some(p=>p.type==='text'&&p.text),hasReason=parts.some(p=>p.type==='reasoning'&&p.text);
 let state='idle',label='准备就绪';
 if(running){if(tool){state='working';label='工具执行中'}else if(hasText){state='writing';label='正在回复'}else if(hasReason){state='thinking';label='正在思考'}else{state='waiting';label='等待回复'}}
 else if(message?.role==='assistant'&&message.status?.type==='incomplete'){state=message.status.reason==='error'?'error':'stopped';label=state==='error'?'请求失败':'生成已停止'}
 else if(message?.role==='assistant'&&message.status?.type==='complete'){state='done';label='本轮已完成'}
 return {state,label,usage,steps,tool,hasText,hasReason};
}
