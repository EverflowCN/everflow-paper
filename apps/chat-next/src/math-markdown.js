// Keep the stored response intact; normalize only the rendering input.
export function normalizeMathMarkdown(value){
 const text=String(value??'');
 // Skip fenced code (including an unfinished streaming fence), inline code,
 // and existing dollar math. Convert only paired TeX delimiters.
 const protectedOrMath=/^ {0,3}(?:`{3,}|~{3,})[^\n]*(?:\n[\s\S]*?(?:^ {0,3}(?:`{3,}|~{3,})[ \t]*$|$(?![\s\S]))|$)|(`+)[\s\S]*?\1|\$\$[\s\S]*?\$\$|\$(?!\$)(?:\\.|[^$\n\\])+\$|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/gm;
 return text.replace(protectedOrMath,(match,code,display,inline)=>{
  if(display!==undefined)return '\n\n$$\n'+display.trim()+'\n$$\n\n';
  if(inline!==undefined&&!inline.includes('\n'))return '$'+inline+'$';
  return match;
 });
}
// A paragraph containing only inline math is an independent equation.
// Do not promote equations embedded in prose, headings, or table cells.
export function remarkStandaloneMath(){
 return tree=>{
  function walk(node){
   if(!Array.isArray(node.children))return;
   node.children=node.children.map(child=>{
    if(child.type==='paragraph'){
     const meaningful=child.children.filter(n=>n.type!=='text'||n.value.trim());
     if(meaningful.length===1&&meaningful[0].type==='inlineMath'){
      const value=meaningful[0].value;
      return {type:'math',value,data:{hName:'pre',hChildren:[{type:'element',tagName:'code',properties:{className:['language-math','math-display']},children:[{type:'text',value}]}]}};
     }
    }
    walk(child);return child;
   });
  }
  walk(tree);
 };
}
