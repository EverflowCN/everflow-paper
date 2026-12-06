export const VERTICES=['A','B','C','D','E','F'];
export const DEFAULT_EDGES='A B 4, A C 2, B C 1, B D 5, B E 7, C D 8, C F 10, D E 2, D F 6, E F 3';
const id=(a,b)=>[a,b].sort().join('');
export function parseEdges(input){
 const seen=new Set(),edges=[];
 for(const row of String(input).trim().split(/[,，;\n；]+/)){
  if(!row.trim())continue;
  const m=row.trim().toUpperCase().match(/^([A-F])\s+([A-F])\s+(\d{1,2})$/);
  if(!m||m[1]===m[2])throw Error('每条边使用“顶点 顶点 权值”，例如 A B 4；权值为0—99，禁止自环。');
  const key=id(m[1],m[2]);if(seen.has(key))throw Error('重复边 '+key+'，请保留一条。');seen.add(key);
  edges.push({a:key[0],b:key[1],w:Number(m[3]),id:key});
 }
 if(!edges.length)throw Error('至少输入一条边。');
 return edges.sort((a,b)=>a.w-b.w||a.id.localeCompare(b.id));
}
export function weightedTrace(edges,start,mode){
 if(!VERTICES.includes(start)||!['dijkstra','prim','kruskal'].includes(mode))throw Error('算法参数无效');
 const frames=[],visited=new Set(),chosen=[],dist=Object.fromEntries(VERTICES.map(v=>[v,Infinity])),prev={},parent=Object.fromEntries(VERTICES.map(v=>[v,v]));
 let total=0;
 function root(v){while(parent[v]!==v)v=parent[v];return v}
 function snap(note,edge=null,current=null){
  frames.push({note,edge,current,visited:[...visited],chosen:[...chosen],dist:{...dist},prev:{...prev},groups:Object.fromEntries(VERTICES.map(v=>[v,root(v)])),total});
 }
 if(mode==='dijkstra'){
  dist[start]=0;snap('初始化：源点 '+start+' 的距离为 0，其他顶点为 ∞。');
  while(true){
   const v=VERTICES.filter(v=>!visited.has(v)&&Number.isFinite(dist[v])).sort((a,b)=>dist[a]-dist[b]||a.localeCompare(b))[0];
   if(!v)break;
   visited.add(v);snap('选取未确定顶点 '+v+'，最短距离 '+dist[v]+' 已确定。',null,v);
   for(const e of edges.filter(e=>e.a===v||e.b===v)){
    const w=e.a===v?e.b:e.a;if(visited.has(w))continue;
    const d=dist[v]+e.w,old=dist[w];
    if(d<old){dist[w]=d;prev[w]=v;snap('松弛 '+v+' → '+w+'：'+dist[v]+' + '+e.w+' = '+d+'，更新原距离 '+(Number.isFinite(old)?old:'∞')+'。',e.id,v)}
    else snap('检查 '+v+' → '+w+'：'+d+' ≥ '+old+'，距离不变。',e.id,v);
   }
  }
  snap(visited.size===VERTICES.length?'全部最短距离已确定。':'遍历结束，剩余顶点不可达（∞）。');
 }else if(mode==='prim'){
  visited.add(start);snap('从 '+start+' 出发，生成树顶点集合仅含源点。');
  while(visited.size<VERTICES.length){
   const e=edges.find(e=>visited.has(e.a)!==visited.has(e.b));if(!e)break;
   snap('选择跨越已选集合与未选集合的最小权边 '+e.id+'（'+e.w+'）。',e.id);
   const v=visited.has(e.a)?e.b:e.a;visited.add(v);chosen.push(e.id);total+=e.w;
   snap('加入 '+e.id+' 和顶点 '+v+'，累计权值 '+total+'。',e.id,v);
  }
  snap(visited.size===VERTICES.length?'最小生成树完成，权值和 '+total+'。':'图不连通，仅得到源点所在连通分量的生成树。');
 }else{
  snap('所有边按权值递增排序，同权按端点字母顺序。');
  for(const e of edges){
   const a=root(e.a),b=root(e.b);
   snap('检查边 '+e.id+'（'+e.w+'），两端属于'+(a===b?'同一':'不同')+'连通分量。',e.id);
   if(a===b){snap('舍弃 '+e.id+'：加入会形成环。',e.id);continue}
   parent[b]=a;chosen.push(e.id);total+=e.w;visited.add(e.a);visited.add(e.b);
   snap('加入 '+e.id+'，合并连通分量，累计权值 '+total+'。',e.id);
   if(chosen.length===VERTICES.length-1)break;
  }
  snap(chosen.length===VERTICES.length-1?'最小生成树完成，权值和 '+total+'。':'图不连通，得到最小生成森林，权值和 '+total+'。');
 }
 return frames;
}
