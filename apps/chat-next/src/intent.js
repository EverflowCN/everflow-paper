// Conservative, local-only intent detection. Never call a model to classify intent.
// The manual search, solve and chat modes always take priority.
export function resolveStudyIntent({mode,scope='all',query='',hasImage=false}){
 if(mode!=='chat'&&scope==='targeted')return {mode:'search',scope:'targeted'};
 if(mode!=='auto')return {mode,scope};
 if(hasImage)return {mode:'chat',scope};
 const text=String(query).normalize('NFKC').trim();
 if(/^(?:开始|生成|进行)?\s*(?:我的)?\s*408\s*(?:错题专项(?:训练|练习)?|专项错题(?:训练|练习)?)[。！？?]?$/.test(text))return {mode:'search',scope:'targeted'};
 const year=text.match(/(?:19|20)\d{2}(?:\s*年)?/);
 const number=text.match(/(?:第\s*)?(\d{1,2})\s*(?:题|小题)/);
 const is408=/408|数据结构|计组|计算机组成原理|操作系统|计网|计算机网络/.test(text);
 const isMath=/数学二|数二/.test(text);
 const conflicting=is408&&isMath;
 const explicitScope=scope!=='all';
 const resolved=explicitScope?scope:is408&&!isMath?'408':isMath&&!is408?'math2':'all';
 const search=/查找|检索|找出|找一下|找一道|找几道|看看原题|查看原题|只看题目|不要解析|不需要解析|不要解答/.test(text);
 const solve=/怎么做|如何做|怎么解|如何解|讲解|精讲|解析|解答|求解|分析这道|帮我做/.test(text);
 const wrong=/错题/.test(text),favorite=/收藏/.test(text);
 if(!conflicting&&is408&&(wrong||favorite)&&!(wrong&&favorite)&&(search||/^(?:我的)?\s*408\s*(?:错题|收藏)(?:本|题目)?[。！？?]?$/.test(text)))return {mode:'search',scope:wrong?'wrong':'favorite'};
 const exact=year&&number&&!conflicting&&(is408||isMath||explicitScope);
 if(exact){
  // Prefer local retrieval if the user explicitly asks for the question itself.
  if(search||!solve)return {mode:'search',scope:resolved};
  return {mode:'solve',scope:resolved};
 }
 if(search&&!conflicting&&(is408||isMath||explicitScope))return {mode:'search',scope:resolved};
 return {mode:'chat',scope};
}
