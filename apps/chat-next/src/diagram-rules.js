// Bounded source input; no user-controlled renderer configuration.
export function diagramSource(raw){
 if(typeof raw!=='string'||raw.length>12000)return null;
 const s=raw.trim();
 if(!s||s.split(/\r?\n/).length>180||/^\s*---/m.test(s)||/%%\s*\{|<|(?:https?|ftp|file|data|javascript|blob):|^\s*(?:click|classDef|style|linkStyle|accDescr|accTitle|init|config|tickInterval|axisFormat|excludes|includes)\b/im.test(s))return null;
 if(!/^(?:flowchart|graph|gantt|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram|erDiagram|pie|mindmap|timeline)\b/i.test(s))return null;
 if(/^gantt\b/i.test(s)){
  const dates=[...s.matchAll(/\b(\d{4})-(\d{2})-(\d{2})\b/g)];
  for(const m of dates)if(+m[1]<2000||+m[1]>2100||+m[2]<1||+m[2]>12||+m[3]<1||+m[3]>31)return null;
  const times=dates.map(m=>Date.parse(m[0]+'T00:00:00Z'));
  if(times.some(n=>!Number.isFinite(n))||(times.length&&Math.max(...times)-Math.min(...times)>366*86400000))return null;
  let duration=0;for(const m of s.matchAll(/(?:^|[\s,])(\d+)\s*(ms|s|m|h|d|w|M|y)\b/gm)){if(+m[1]>366||!['d','w'].includes(m[2]))return null;duration+=+m[1]*(m[2]==='w'?7:1)}
  if(duration>366)return null;
 }
 return s;
}
