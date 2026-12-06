// Deterministic educational traces. Each snapshot is independent of the next.
export function quickSortTrace(input){
 if(!Array.isArray(input)||input.length<2||input.length>12||!input.every(v=>Number.isInteger(v)&&v>=-99&&v<=99))throw Error('请输入2—12个 -99 至 99 的整数');
 const a=[...input],frames=[],fixed=new Set();
 function frame(note,lo=-1,hi=-1,pivot=-1,scan=-1,boundary=-1){frames.push({values:[...a],note,lo,hi,pivot,scan,boundary,fixed:[...fixed]})}
 frame('初始序列。采用末尾元素作为枢轴（Lomuto 分区）。');
 function sort(lo,hi){if(lo>hi)return;if(lo===hi){fixed.add(lo);frame('单元素子区间已经有序。',lo,hi);return}
  const p=a[hi];let i=lo;frame('选取枢轴 '+p+'；边界 i 指向下一个小于枢轴的元素应放入的位置。',lo,hi,hi,-1,i);
  for(let j=lo;j<hi;j++){frame('比较 a['+j+']='+a[j]+' 与枢轴 '+p+'。',lo,hi,hi,j,i);
   if(a[j]<p){[a[i],a[j]]=[a[j],a[i]];frame('小于枢轴：交换 a['+i+'] 和 a['+j+']，随后 i 右移。',lo,hi,hi,j,i);i++}
   else frame('不小于枢轴：保持当前位置，继续扫描。',lo,hi,hi,j,i);
  }
  [a[i],a[hi]]=[a[hi],a[i]];fixed.add(i);frame('交换枢轴与边界元素，枢轴落在最终位置 '+i+'。',lo,hi,i,-1,i);sort(lo,i-1);sort(i+1,hi);
 }
 sort(0,a.length-1);frame('排序完成：所有位置均已确定。');return frames;
}
export const GRAPH={A:['B','C'],B:['A','D','E'],C:['A','F'],D:['B'],E:['B','F'],F:['C','E']};
export function graphTrace(start='A',kind='bfs'){
 if(!Object.hasOwn(GRAPH,start)||!['bfs','dfs'].includes(kind))throw Error('无效遍历参数');
 const discovered=new Set([start]),order=[],frames=[],frontier=[start];
 function snap(note,current=null,edge=null){frames.push({note,current,edge,frontier:[...frontier],discovered:[...discovered],order:[...order]})}
 snap('从 '+start+' 开始，标记并'+(kind==='bfs'?'入队':'入栈')+'。');
 if(kind==='bfs'){while(frontier.length){const v=frontier.shift();order.push(v);snap(v+' 出队，访问该顶点。',v);for(const w of GRAPH[v]){if(discovered.has(w)){snap(w+' 已发现，跳过。',v,[v,w]);continue}discovered.add(w);frontier.push(w);snap('发现 '+w+'，立即标记并入队。',v,[v,w])}}}
 else {order.push(start);snap('访问 '+start+'，进入其递归调用。',start);function visit(v){for(const w of GRAPH[v]){if(discovered.has(w)){snap(w+' 已访问，跳过。',v,[v,w]);continue}discovered.add(w);frontier.push(w);order.push(w);snap('访问 '+w+'，递归深入。',w,[v,w]);visit(w)}frontier.pop();snap('顶点 '+v+' 的邻接点处理完毕，回溯。',v)}visit(start)}
 snap('遍历完成：'+order.join(' → '));return frames;
}
export function pageTrace(input,capacity,policy){
 if(!Array.isArray(input)||input.length<1||input.length>20||!input.every(v=>Number.isInteger(v)&&v>=0&&v<=99)||!Number.isInteger(capacity)||capacity<2||capacity>5||!['FIFO','LRU'].includes(policy))throw Error('请输入1—20个0至99的页号，页框数量2—5');
 const slots=Array(capacity).fill(null),order=[],frames=[];let faults=0;
 frames.push({slots:[...slots],order:[],index:-1,faults,hit:null,evicted:null,note:'初始页框为空。'});
 input.forEach((page,index)=>{const hit=slots.includes(page);let evicted=null;
 if(hit){if(policy==='LRU'){order.splice(order.indexOf(page),1);order.push(page)}}
 else{faults++;let slot=slots.indexOf(null);if(slot===-1){evicted=order.shift();slot=slots.indexOf(evicted)}slots[slot]=page;order.push(page)}
 frames.push({slots:[...slots],order:[...order],index,faults,hit,evicted,note:'访问页 '+page+'：'+(hit?'命中'+(policy==='LRU'?'，更新最近访问次序。':'，入队次序不变。'):'缺页'+(evicted===null?'，装入空闲页框。':'，淘汰页 '+evicted+'。'))});
 });return frames;
}
