// Normalize only explicitly labeled single-choice options; never guess missing answers.
export function questionCard(q){
 const options=String(q.options||'').split(/\n(?=[A-H][.．、]\s*)/).map(s=>s.match(/^([A-H])[.．、]\s*([\s\S]*)$/)).filter(Boolean).map(m=>({label:m[1],text:m[2]}));
 const keys=options.map(o=>o.label);const answer=String(q.answer||'').trim().toUpperCase();
 const gradable=['single','choice','single-choice'].includes(q.type)&&options.length>=2&&keys.length===new Set(keys).size&&keys.includes(answer)&&!q.hasDiagram&&/站内已核验|站内已校对/.test(q.verification||'');
 return {id:String(q.id),title:String(q.title||'题库'),subject:String(q.subject||''),year:Number(q.year)||0,number:Number(q.number)||0,stem:String(q.stem||''),options,rawOptions:options.length? '':String(q.options||''),answer:gradable?answer:'',analysis:gradable?String(q.analysis||''):'',verification:String(q.verification||'未核验'),link:String(q.link||''),hasDiagram:!!q.hasDiagram,topic:String(q.topic||''),gradable};
}
