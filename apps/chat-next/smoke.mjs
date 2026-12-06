import {chromium} from 'playwright';
import {extractArtifacts,artifactFilename} from './src/artifacts.js';
import {thinkingParams,supportsThinking} from './src/thinking.js';
import {buildContext,quotedDraft,contextBudget,omittedExcerpt,noteText} from './src/context-window.js';
import {sessionMatches,referenceDraft} from './src/session-reference.js';
import {runAgent,runTool,sumRoundUsage,boundAgentHistory} from './src/agent-tools.js';
import {parseWidget,polynomial,derivative,subnet,cacheMapping} from './src/widgets.js';
import {readUsage,mergeUsage} from './src/request-usage.js';
import {requestState} from './src/request-state.js';
assert.equal(requestState(true,{role:'assistant',content:[]}).state,'waiting');
assert.equal(requestState(true,{role:'assistant',content:[{type:'reasoning',text:'a'}]}).state,'thinking');
assert.equal(requestState(true,{role:'assistant',content:[{type:'data',name:'evera-agent-steps',data:[{status:'running'}]}]}).state,'working');
assert.equal(requestState(true,{role:'assistant',content:[{type:'text',text:'a'}]}).state,'writing');
assert.equal(requestState(false,{role:'assistant',status:{type:'incomplete',reason:'cancelled'},content:[]}).state,'stopped');
import {studySummary} from './src/study-dashboard.js';
import {endpoint,normalizeApiKey} from './src/adapter.js';
import {quickSortTrace,graphTrace,pageTrace} from './src/algorithm-traces.js';
import {resolveStudyIntent,resolveStudyRequest} from './src/intent.js';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const roots={dist:resolve('dist'),site:resolve('../../site')};
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.woff':'font/woff','.wasm':'application/wasm','.bcmap':'application/octet-stream','.pfb':'application/octet-stream','.ttf':'font/ttf'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;const next=path.startsWith('/chat-next/');const root=next?roots.dist:roots.site;const file=resolve(root,'.'+(next?path.slice('/chat-next'.length):path)+(path.endsWith('/')?'index.html':''));if(!file.startsWith(root+'/'))throw Error('invalid path');const body=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('not found')}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
try{
 await mkdir('test-results',{recursive:true});
 browser=await chromium.launch({headless:true});

 // Verify actual chrome geometry, no horizontal overflow and touch-safe pet docking.
 for(const [width,height,touch,label] of [[1440,900,false,'desktop'],[1180,820,true,'tablet-landscape'],[820,1180,true,'tablet-portrait'],[390,844,true,'phone'],[320,650,true,'phone-small']]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  try{
   await p.addInitScript(()=>localStorage.setItem('evera-ui-pet-v1',JSON.stringify({enabled:true,floating:true})));
   await p.goto(origin+'/chat-next/');await p.getByRole('textbox',{name:'输入问题'}).waitFor();
   await p.getByRole('textbox',{name:'输入问题'}).fill('三端排版检查');
   const bounds=await p.evaluate(()=>{const v=innerWidth,h=innerHeight,rect=s=>document.querySelector(s)?.getBoundingClientRect(),send=rect('.composer .send'),top=rect('.top .right'),composer=rect('.composer'),mode=rect('.mode-buttons');return {v,h,overflow:document.documentElement.scrollWidth>v+1,top:top.right<=v+1,send:send.right<=v+1&&send.bottom<=h+1&&send.left>=0,composer:composer.left>=0&&composer.right<=v+1,mode:mode.left>=0&&mode.right<=v+1,floating:!!document.querySelector('[data-grokbot-floating]')}});
   assert(!bounds.overflow&&bounds.top&&bounds.send&&bounds.composer&&bounds.mode,JSON.stringify({label,bounds}));if(touch)assert.equal(bounds.floating,false);
   if(width<=600){const more=p.getByRole('button',{name:'更多快捷工具'});await more.click();const group=p.getByRole('group',{name:'更多快捷操作'});await group.getByRole('button',{name:'切换主题',exact:true}).click();assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');await more.click();await group.getByRole('button',{name:'切换主题',exact:true}).click();assert.equal(await p.locator('html').getAttribute('data-theme'),'light');}
   await p.screenshot({path:'test-results/responsive-'+label+'.png'});
  }finally{await p.close()}
 }
 console.log('Desktop/tablet/phone geometry and touch docking passed');
 const motionPage=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 try{
  await motionPage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'Motion 测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  await motionPage.goto(origin+'/chat-next/');
  const modes=motionPage.getByRole('group',{name:'学习模式'});await modes.locator('.motion-selection').waitFor();await modes.getByRole('button',{name:'题库检索'}).click();assert.equal(await modes.getByRole('button',{name:'题库检索'}).getAttribute('aria-pressed'),'true');const scopes=motionPage.getByRole('group',{name:'题库范围'});await scopes.locator('.motion-selection').waitFor();const math=scopes.getByRole('button',{name:'数学二',exact:true});await math.click();assert.equal(await math.getAttribute('aria-pressed'),'true');await motionPage.setViewportSize({width:390,height:844});await motionPage.waitForFunction(()=>{const group=document.querySelector('.scope-buttons'),s=group?.querySelector('.motion-selection'),b=group?.querySelector('button[aria-pressed=true]');if(!s||!b)return false;const x=s.getBoundingClientRect(),y=b.getBoundingClientRect();return ['x','y','width','height'].every(k=>Math.abs(x[k]-y[k])<1)});await motionPage.screenshot({path:'test-results/motion-scope-mobile.png'});await motionPage.setViewportSize({width:1280,height:900});await modes.getByRole('button',{name:'直接问 AI'}).click();
  assert.equal(await modes.locator('.motion-selection').evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
  await motionPage.getByRole('button',{name:'收起侧栏'}).click();assert.equal(await motionPage.locator('.motion-side-rail').getAttribute('inert'),'');assert.equal(await motionPage.locator('.motion-side-rail').evaluate(e=>e.getBoundingClientRect().width),0);
  await motionPage.getByRole('button',{name:'展开侧栏'}).click();assert.equal(await motionPage.locator('.motion-side-rail').getAttribute('aria-hidden'),'false');
  let release;const wait=new Promise(r=>release=r);await motionPage.route('**/v1/chat/completions',async route=>{await wait;await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'真实响应测试'}}]})})});
  await motionPage.getByRole('textbox',{name:'输入问题'}).fill('解释特征值');await motionPage.getByRole('button',{name:'发送',exact:true}).click();
  try{await motionPage.getByText('等待模型回复…',{exact:true}).waitFor();assert.equal(await motionPage.locator('.reply-status .motion-spin').evaluate(e=>getComputedStyle(e).animationName),'none')}finally{release()}
  await motionPage.getByText('真实响应测试',{exact:true}).waitFor();
  await motionPage.getByRole('button',{name:'记忆中心',exact:true}).click();const memory=motionPage.getByRole('dialog',{name:'记忆中心'});await memory.waitFor();await memory.getByRole('textbox',{name:'记忆内容'}).fill('优先讲解408基本原理');await memory.getByRole('button',{name:'保存记忆',exact:true}).click();await memory.getByText('优先讲解408基本原理',{exact:true}).waitFor();assert.equal(await memory.getByRole('button',{name:'确认加入当前会话摘要'}).isDisabled(),true);await memory.getByRole('checkbox').check();await memory.getByRole('button',{name:'确认加入当前会话摘要'}).click();await memory.getByText(/已加入当前会话摘要/).waitFor();await memory.getByRole('button',{name:'删除',exact:true}).click();await memory.getByRole('button',{name:'确认删除',exact:true}).click();await memory.getByText('没有匹配的记忆。',{exact:true}).waitFor();await motionPage.keyboard.press('Escape');await memory.waitFor({state:'hidden'});
  await motionPage.getByRole('button',{name:'工具中心',exact:true}).click();const toolCenter=motionPage.getByRole('dialog',{name:'工具中心'});await toolCenter.waitFor();await toolCenter.getByRole('button',{name:'执行工具'}).click();await toolCenter.getByLabel('工具执行结果').getByText('192.168.1.128',{exact:true}).waitFor();await toolCenter.getByRole('button',{name:/Cache 地址映射/}).click();await toolCenter.getByRole('button',{name:'执行工具'}).click();await toolCenter.getByLabel('工具执行结果').getByText('Tag',{exact:true}).waitFor();await toolCenter.getByRole('textbox',{name:'筛选工具'}).fill('no-such-tool');await toolCenter.getByText('没有匹配的工具。',{exact:true}).waitFor();await motionPage.keyboard.press('Escape');await toolCenter.waitFor({state:'hidden'});await motionPage.locator('.progress-tracker[data-phase=done]').last().waitFor();const progress=motionPage.locator('.progress-tracker[data-phase=done]').last();await progress.getByRole('button').click();await progress.getByText('仅显示已观察到的请求状态，不估算完成比例。',{exact:true}).waitFor();await progress.getByRole('button').click();
  await motionPage.keyboard.press('Control+k');const command=motionPage.getByRole('dialog',{name:'全局快捷命令'});await command.waitFor();const commandInput=command.getByRole('combobox',{name:'搜索命令和对话'});await commandInput.fill('切换模型');await command.getByRole('option',{name:/切换模型服务/}).waitFor();await motionPage.keyboard.press('Escape');await command.waitFor({state:'hidden'});await motionPage.getByRole('button',{name:'打开快捷命令'}).click();await commandInput.fill('不匹配的字符串999');await command.getByText('未找到匹配的命令或对话').waitFor();await commandInput.fill('题库检索');await command.getByRole('option',{name:/^题库检索/}).waitFor();await commandInput.press('Enter');await command.waitFor({state:'hidden'});assert.equal(await modes.getByRole('button',{name:'题库检索'}).getAttribute('aria-pressed'),'true');await modes.getByRole('button',{name:'直接问 AI'}).click();
  const pet=motionPage.getByLabel('Evera 宠物',{exact:true});await motionPage.waitForFunction(()=>document.querySelector('.pet-dock')?.dataset.petState==='done');await pet.locator('.grokbot-dock-face svg').waitFor();await motionPage.waitForFunction(()=>Array.from(document.querySelectorAll('.grokbot-dock-face svg > g path')).some(p=>Boolean(p.getAttribute('d'))));await pet.getByRole('button',{name:'打开宠物面板'}).click();await pet.getByRole('button',{name:'外观设置',exact:true}).click();const settings=motionPage.getByRole('dialog',{name:'GrokBot 外观设置'});await settings.waitFor();const petName=settings.getByRole('textbox',{name:'宠物名称'});assert.equal(await petName.inputValue(),'evera');await petName.fill('若水');await petName.press('Tab');assert.equal(await motionPage.evaluate(()=>JSON.parse(localStorage.getItem('evera-grokbot:appearance')).name),'若水');await settings.getByRole('button',{name:'活力红',exact:true}).click();assert.equal(await settings.getByRole('button',{name:'活力红',exact:true}).getAttribute('aria-pressed'),'true');await settings.getByRole('button',{name:'圆角方',exact:true}).click();await settings.getByRole('button',{name:'眼镜',exact:true}).click();await settings.getByRole('button',{name:'关闭外观设置'}).click();await settings.waitFor({state:'hidden'});await pet.getByRole('button',{name:'悬浮并拖动'}).click();const floating=pet.locator('[data-grokbot-floating]');await floating.waitFor({state:'attached'});const body=floating.getByRole('button',{name:'若水：就绪',exact:true});const petBox=await body.boundingBox();await motionPage.mouse.move(petBox.x+25,petBox.y+25);await motionPage.mouse.down();await motionPage.mouse.move(petBox.x-65,petBox.y-45,{steps:8});await motionPage.mouse.up();const moved=await body.boundingBox();assert(moved.x<petBox.x-30);await body.click({button:'right'});await floating.getByRole('button',{name:'活力红',exact:true}).waitFor();await motionPage.keyboard.press('Escape');await pet.getByRole('button',{name:'停靠宠物'}).click();await pet.getByRole('button',{name:'打开宠物面板'}).click();await pet.getByRole('button',{name:'隐藏宠物'}).click();await pet.getByRole('button',{name:'显示宠物'}).click();await pet.locator('.pet-trigger').waitFor();await pet.locator('.pet-label strong').getByText('若水',{exact:true}).waitFor();assert.equal(await motionPage.locator('.reply-status').count(),0);
  await motionPage.evaluate(()=>{window.__motionCopied='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__motionCopied=text}}})});
  const replyCopy=motionPage.locator('.message.assistant').last().getByRole('button',{name:'复制',exact:true});await replyCopy.click();await motionPage.waitForFunction(()=>document.querySelector('.message.assistant .motion-copy')?.dataset.copyState==='done');assert.equal(await motionPage.evaluate(()=>window.__motionCopied),'真实响应测试');
  await motionPage.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('denied')}}}));await replyCopy.click();await motionPage.waitForFunction(()=>document.querySelector('.message.assistant .motion-copy')?.dataset.copyState==='error');
  await motionPage.screenshot({path:'test-results/motion-desktop.png'});
 }finally{await motionPage.close()}


 const budgetPage=await browser.newPage({viewport:{width:1280,height:900}});
 try{
  await budgetPage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'上下文测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  await budgetPage.goto(origin+'/chat-next/');const presets=budgetPage.getByRole('group',{name:'历史文本范围'});await presets.getByRole('button',{name:'精简',exact:true}).click();
  assert.equal(await presets.getByRole('button',{name:'精简',exact:true}).getAttribute('aria-pressed'),'true');await budgetPage.getByLabel('文本上下文预算').getByText(/24,000/).waitFor();
  await presets.getByRole('button',{name:'扩展',exact:true}).click();await budgetPage.getByLabel('文本上下文预算').getByText(/96,000/).waitFor();
  await budgetPage.getByRole('button',{name:'打开上下文管理'}).click();const contextPanel=budgetPage.getByRole('dialog',{name:'上下文管理'});await contextPanel.waitFor();await contextPanel.getByRole('group',{name:'面板预算设置'}).getByRole('button',{name:/精简/}).click();await contextPanel.getByText('0 / 24,000',{exact:true}).waitFor();await contextPanel.getByRole('group',{name:'面板预算设置'}).getByRole('button',{name:/扩展/}).click();await contextPanel.getByRole('button',{name:'历史范围',exact:true}).click();await contextPanel.getByText('暂无历史消息。',{exact:true}).waitFor();await contextPanel.getByRole('button',{name:'发送预览',exact:true}).click();await contextPanel.getByText('输入问题后可查看预算预览。',{exact:true}).waitFor();await budgetPage.keyboard.press('Escape');await contextPanel.waitFor({state:'hidden'});
  await budgetPage.getByRole('button',{name:'会话摘要 · 未启用',exact:true}).click();await budgetPage.getByRole('textbox',{name:'摘要内容'}).fill('复习特征值与相似对角化');
  await budgetPage.getByRole('button',{name:'确认使用',exact:true}).click();await budgetPage.getByRole('button',{name:'会话摘要 · 已启用',exact:true}).waitFor();
  const calls=[];await budgetPage.route('**/v1/chat/completions',async r=>{calls.push(r.request().postDataJSON());await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'摘要验证成功'}}]})})});
  await budgetPage.getByRole('textbox',{name:'输入问题'}).fill('继续');await budgetPage.getByRole('button',{name:'发送',exact:true}).click();await budgetPage.getByText('摘要验证成功',{exact:true}).waitFor();assert.equal(calls.length,1);assert(calls[0].messages.at(-1).content.includes('复习特征值与相似对角化'));
 }finally{await budgetPage.close()}


 const richFence=String.fromCharCode(96).repeat(3);
 const quizSpec={version:1,type:'quiz',title:'极限题卡校验',stem:'求极限 $\\lim_{x\\to0}\\frac{\\sin x-x}{x^3}$',options:['$-\\frac{1}{6}$','$\\frac{1}{6}$','$0$','$-\\frac13$'],answer:0,explanation:'泰勒展开 $\\sin x=x-\\frac{x^3}{6}+o(x^3)$'};
 const ganttSpec={version:1,type:'gantt',title:'复习排期',tasks:[{label:'数学二',start:0,duration:4,progress:25},{label:'408',start:2,duration:5,progress:40}],unit:'天'};
 const graphSpec={version:1,type:'graph',title:'二叉树判定',nodes:[{id:'start',label:'开始',layer:0,kind:'terminal'},{id:'q',label:'节点为空？',layer:1,kind:'decision'},{id:'yes',label:'返回',layer:2},{id:'no',label:'继续遍历',layer:2}],edges:[{from:'start',to:'q'},{from:'q',to:'yes',label:'是'},{from:'q',to:'no',label:'否'}]};
 assert.equal(parseWidget(JSON.stringify(ganttSpec)).tasks.length,2);assert.equal(parseWidget(JSON.stringify(graphSpec)).edges.length,3);
 assert.equal(parseWidget(JSON.stringify({...ganttSpec,tasks:[{label:'无效',start:365,duration:2}]})),null);
 assert.equal(parseWidget(JSON.stringify({...graphSpec,edges:[{from:'start',to:'missing'}]})),null);
 const mindmapSpec={version:1,type:'mindmap',title:'计算机网络知识图',nodes:[{id:'root',label:'计算机网络',layer:0},{id:'a',label:'传输层',layer:1},{id:'b',label:'网络层',layer:1},{id:'c',label:'TCP',layer:2}],edges:[{from:'root',to:'a'},{from:'root',to:'b'},{from:'a',to:'c'}]};
 assert.equal(parseWidget(JSON.stringify(mindmapSpec)).nodes.length,4);assert.equal(parseWidget(JSON.stringify({...mindmapSpec,edges:[{from:'root',to:'a'},{from:'root',to:'b'},{from:'b',to:'a'}]})),null);
 const richPage=await browser.newPage({viewport:{width:1100,height:850}});
 try{
  await richPage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'渲染测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  const richContent=[quizSpec,ganttSpec,graphSpec].map(s=>richFence+'evera-ui\n'+JSON.stringify(s)+'\n'+richFence).join('\n\n')+'\n\n'+richFence+'html\n<h1>独立网页测试</h1><script>parent.window.PREVIEW_RAN=true</script><img src="https://example.invalid/leak" onerror="parent.window.PREVIEW_RAN=true"><a href="https://example.invalid/escape">链接</a>\n'+richFence;
  await richPage.route('**/v1/chat/completions',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:richContent}}]})}));
  let external=0;await richPage.route('https://example.invalid/**',route=>{external++;return route.abort()});
  await richPage.goto(origin+'/chat-next/');await richPage.getByRole('textbox',{name:'输入问题'}).fill('生成极限题、甘特图、流程图和网页');await richPage.getByRole('button',{name:'发送',exact:true}).click();
  const quiz=richPage.getByLabel('极限题卡校验');await quiz.locator('.widget-math .katex').first().waitFor();assert.equal(await quiz.locator('.widget-option .katex').count(),4);
  await quiz.locator('.widget-option').first().click();await quiz.getByRole('button',{name:'提交答案'}).click();await quiz.getByText('回答正确。',{exact:true}).waitFor();assert(await quiz.locator('[role=status] .katex').count()>0);
  await richPage.getByLabel('甘特图',{exact:true}).getByRole('button',{name:'数学二，开始 0，工期 4天'}).click();await richPage.getByText('数学二：开始 0，结束 4，完成 25%',{exact:true}).waitFor();
  const gantt=richPage.getByLabel('甘特图',{exact:true});await gantt.getByRole('spinbutton',{name:'完成百分比'}).fill('60');await gantt.getByText('数学二：开始 0，结束 4，完成 60%',{exact:true}).waitFor();await gantt.getByRole('button',{name:'恢复原排期'}).click();await gantt.getByText('数学二：开始 0，结束 4，完成 25%',{exact:true}).waitFor();
  await richPage.getByLabel('分支流程图',{exact:true}).getByRole('button',{name:'节点为空？'}).click();assert.equal(await richPage.locator('.widget-graph-scroll [role=status]').textContent(),'节点为空？');const graph=richPage.getByRole('region',{name:'二叉树判定'});await graph.getByRole('button',{name:'放大画布'}).click();await graph.getByText('125%',{exact:true}).waitFor();await graph.getByRole('button',{name:'重置缩放'}).click();await graph.getByText('100%',{exact:true}).waitFor();
  await richPage.getByRole('button',{name:'网页预览',exact:true}).click();const iframe=richPage.locator('iframe[title="隔离 HTML 网页预览"]');assert.equal(await iframe.getAttribute('sandbox'),'');await richPage.frameLocator('iframe[title="隔离 HTML 网页预览"]').getByRole('heading',{name:'独立网页测试'}).waitFor();
  assert.equal(await richPage.evaluate(()=>window.PREVIEW_RAN),undefined);assert.equal(external,0);
  assert.equal(await richPage.frameLocator('iframe[title="隔离 HTML 网页预览"]').locator('script').count(),0);
  assert.equal(await richPage.frameLocator('iframe[title="隔离 HTML 网页预览"]').locator('a').getAttribute('href'),null);
  await richPage.screenshot({path:'test-results/rich-rendering.png'});
  await richPage.unroute('**/v1/chat/completions');await richPage.route('**/v1/chat/completions',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:richFence+'evera-ui\n'+JSON.stringify(mindmapSpec)+'\n'+richFence}}]})}));
  await richPage.setViewportSize({width:390,height:900});await richPage.getByRole('button',{name:'展开侧栏'}).waitFor();assert.equal(await richPage.locator('.motion-side-rail').getAttribute('aria-hidden'),'true');await richPage.getByRole('textbox',{name:'输入问题'}).fill('生成计算机网络思维导图');await richPage.getByRole('button',{name:'发送',exact:true}).click();const mind=richPage.getByRole('region',{name:'计算机网络知识图'});await mind.getByLabel('思维导图',{exact:true}).waitFor();await mind.getByRole('button',{name:'TCP',exact:true}).click();await mind.locator('[aria-label="TCP"][aria-pressed="true"]').waitFor();await mind.getByRole('button',{name:'放大画布'}).click();await mind.getByText('125%',{exact:true}).waitFor();await mind.getByRole('button',{name:'全屏查看画布'}).click();const canvas=richPage.getByRole('dialog',{name:'计算机网络知识图 · 全屏工作台'});await canvas.waitFor();await canvas.getByText('125%',{exact:true}).waitFor();await canvas.locator('[aria-label="TCP"][aria-pressed="true"]').waitFor();await canvas.getByRole('button',{name:'放大画布'}).click();await canvas.getByText('150%',{exact:true}).waitFor();await richPage.keyboard.press('Escape');await canvas.waitFor({state:'hidden'});await mind.getByText('150%',{exact:true}).waitFor();await mind.getByRole('button',{name:'全屏查看画布'}).focus();assert(await richPage.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1));await richPage.screenshot({path:'test-results/mindmap-390.png'});
 }finally{await richPage.close()}
 console.log('Rich rendering: KaTeX quiz, native graph and Gantt, sandboxed static HTML passed');


 const fences='\x60\x60\x60';
 const artifactFixture=[{id:'a1',role:'assistant',content:[{type:'text',text:fences+'html\n<h1>Artifact preview</h1>\n'+fences+'\n'+fences+'evera-ui\n{}\n'+fences+'\n'+fences+'python\nprint(1)'}]},{id:'u1',role:'user',content:[{type:'text',text:fences+'js\nprivate input\n'+fences}]}];
 const extracted=extractArtifacts(artifactFixture);assert.equal(extracted.length,1);assert.equal(extracted[0].code,'<h1>Artifact preview</h1>');assert(artifactFilename(extracted[0]).endsWith('.html'));
 const artifactPage=await browser.newPage({viewport:{width:1280,height:900}});
 try{
  await artifactPage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'成果测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  await artifactPage.route('**/v1/chat/completions',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:fences+'html\n<h1>Artifact preview</h1>\n<script>window.ARTIFACT_EXECUTED=true</script>\n'+fences}}]})}));
  await artifactPage.goto(origin+'/chat-next/');await artifactPage.getByRole('textbox',{name:'输入问题'}).fill('生成代码');await artifactPage.getByRole('button',{name:'发送',exact:true}).click();
  await artifactPage.getByRole('button',{name:'成果工作台',exact:true}).click();await artifactPage.locator('.artifacts-source pre').waitFor();assert((await artifactPage.locator('.artifacts-source pre').textContent()).includes('Artifact preview'));
  assert.equal(await artifactPage.evaluate(()=>window.ARTIFACT_EXECUTED),undefined);
  const workspace=artifactPage.getByLabel('成果代码工作台',{exact:true});await workspace.getByRole('button',{name:'编辑',exact:true}).click();const editor=workspace.getByRole('textbox',{name:'编辑成果源码'});const original=await editor.inputValue();await editor.fill('<h1>本地编辑验证</h1><script>window.bad=true</script>');await workspace.getByRole('button',{name:'网页预览',exact:true}).click();const preview=workspace.locator('iframe');assert.equal(await preview.getAttribute('sandbox'),'');await workspace.frameLocator('iframe').getByRole('heading',{name:'本地编辑验证'}).waitFor();assert.equal(await workspace.frameLocator('iframe').locator('script').count(),0);await workspace.getByRole('button',{name:'全屏代码工作台'}).click();const full=artifactPage.getByRole('dialog',{name:'全屏代码工作台'});await full.waitFor();await full.frameLocator('iframe').getByRole('heading',{name:'本地编辑验证'}).waitFor();await artifactPage.keyboard.press('Escape');await full.waitFor({state:'hidden'});await workspace.getByRole('button',{name:'源码',exact:true}).click();await workspace.getByText(/本地编辑验证/).waitFor();
  const [download]=await Promise.all([artifactPage.waitForEvent('download'),artifactPage.getByRole('button',{name:'下载源码'}).click()]);assert(download.suggestedFilename().endsWith('.html'));
  await workspace.getByRole('button',{name:'恢复原版'}).click();await workspace.getByRole('button',{name:'编辑',exact:true}).click();assert.equal(await editor.inputValue(),original);
  await artifactPage.getByRole('button',{name:'关闭成果工作台'}).click();assert.equal(await artifactPage.locator('.artifacts-pane').count(),0);
 }finally{await artifactPage.close()}
 console.log('Artifacts: complete assistant code fences, inert preview and download passed');


 const supported={base:'https://api.deepseek.com/v1',model:'deepseek-v4-pro'};
 assert(supportsThinking(supported));assert.deepEqual(thinkingParams(supported,'default'),{});
 assert.deepEqual(thinkingParams(supported,'max'),{thinking:{type:'enabled'},reasoning_effort:'max'});
 assert.deepEqual(thinkingParams(supported,'none'),{thinking:{type:'disabled'},reasoning_effort:'none'});
 assert.deepEqual(thinkingParams({...supported,base:'https://other.example/v1'},'high'),{});
 assert.deepEqual(thinkingParams({...supported,model:'deepseek-chat'},'high'),{});
 const thinkPage=await browser.newPage({viewport:{width:1280,height:900}});
 try{
  await thinkPage.addInitScript(()=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'ds',profiles:[{id:'ds',name:'DeepSeek 测试',base:'https://api.deepseek.com/v1',model:'deepseek-v4-pro',key:'mock-only',remember:true}]})));
  const calls=[];await thinkPage.route('https://api.deepseek.com/**',async route=>{if(route.request().method()==='OPTIONS'){await route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'POST, OPTIONS','access-control-allow-headers':'authorization, content-type'}});return}calls.push(route.request().postDataJSON());await route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify({choices:[{message:{content:'思考配置测试成功'}}]})})});
  await thinkPage.goto(origin+'/chat-next/');await thinkPage.getByRole('group',{name:'思考强度'}).getByRole('button',{name:'最高',exact:true}).click();
  await thinkPage.getByRole('textbox',{name:'输入问题'}).fill('解释矩阵相似');
  await thinkPage.getByRole('button',{name:'发送',exact:true}).click();await thinkPage.getByText('思考配置测试成功',{exact:true}).waitFor();assert.equal(calls.length,1);assert.deepEqual(calls[0].thinking,{type:'enabled'});assert.equal(calls[0].reasoning_effort,'max');
 }finally{await thinkPage.close()}
 console.log('Thinking: official model gating and outgoing effort parameters passed');


 const refFixture=[{id:'old',title:'线代笔记',messages:[{role:'assistant',content:[{type:'reasoning',text:'SECRET_REASONING'},{type:'text',text:'特征值计算'}]}]},{id:'current',title:'当前',messages:[{role:'user',content:[{type:'text',text:'特征值'}]}]},{id:'archive',archived:true,messages:[{role:'user',content:[{type:'text',text:'特征值'}]}]}];
 const refs=sessionMatches(refFixture,'current','特征值');assert.equal(refs.length,1);assert(!referenceDraft(refs[0]).includes('SECRET_REASONING'));
 const refPage=await browser.newPage({viewport:{width:1280,height:900}});
 try{
  await refPage.addInitScript(({origin})=>{localStorage.setItem('evera-chat-next-threads-v1',JSON.stringify([{id:'old',title:'线代历史',customTitle:true,messages:[{id:'old-u',role:'user',content:[{type:'text',text:'特征值练习'}]},{id:'old-a',role:'assistant',content:[{type:'text',text:'矩阵对角化需要特征向量。'},{type:'reasoning',text:'PRIVATE_REASONING'}]}]}]));localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'引用测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]}))},{origin});
  const calls=[];await refPage.route('**/v1/chat/completions',async route=>{calls.push(route.request().postDataJSON());await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'引用验证成功'}}]})})});
  await refPage.goto(origin+'/chat-next/');const input=refPage.getByRole('textbox',{name:'输入问题'});await input.fill('继续解释');
  await refPage.getByRole('button',{name:'引用历史会话',exact:true}).click();await refPage.getByRole('textbox',{name:'搜索历史会话内容'}).fill('对角化');
  await refPage.locator('.session-reference-results button').click();assert.equal(calls.length,0);
  await refPage.getByRole('button',{name:'插入引用'}).click();assert.equal(await input.inputValue(),'继续解释');assert((await refPage.getByLabel('待发送引用').textContent()).includes('矩阵对角化'));assert(!(await refPage.getByLabel('待发送引用').textContent()).includes('PRIVATE_REASONING'));assert.equal(calls.length,0);
  await refPage.getByRole('button',{name:'发送',exact:true}).click();await refPage.getByText('引用验证成功',{exact:true}).waitFor();assert.equal(calls.length,1);assert(calls[0].messages.at(-1).content.includes('跨会话引用'));
 }finally{await refPage.close()}
 console.log('Cross-session reference: local search, explicit preview, no hidden reasoning or pre-send requests passed');


 const contextFixture=Array.from({length:10},(_,i)=>[{role:'user',content:[{type:'text',text:'问'+i+'x'.repeat(100)}]},{role:'assistant',content:[{type:'text',text:'答'+i}]}]).flat();
 const boundedContext=buildContext(contextFixture,{budget:250});assert.equal(boundedContext.stats.omitted,16);assert.equal(boundedContext.selected[0].role,'user');assert.equal(boundedContext.selected.at(-1).content[0].text,'答9');
 assert.equal(buildContext(contextFixture).stats.included,20);
 const ctxMessage=(role,text)=>({role,content:[{type:'text',text}]});
 const longCtx=[ctxMessage('user','问'.repeat(25000)),ctxMessage('assistant','答'.repeat(25000)),ctxMessage('assistant','补'.repeat(25000))];
 for(const budget of [1,250,24000,48000,96000]){const c=buildContext(longCtx,{budget});assert(c.stats.chars<=budget);assert.equal(c.stats.chars,c.outgoing.reduce((n,m)=>n+m.content.length,0));assert.equal(c.selected[0].role,'user')}
 const latest=buildContext([...longCtx,ctxMessage('user','新问题')],{budget:24000});assert.equal(latest.outgoing.at(-1).content,'新问题');assert.equal(latest.stats.omitted,3);
 const noteCtx=buildContext([...longCtx,ctxMessage('user','新问题')],{budget:24000,note:'线代复习目标'});
 assert(noteCtx.stats.chars<=24000);assert(noteCtx.outgoing.at(-1).content.includes('线代复习目标'));assert(noteCtx.stats.noteChars>0);
 const old=[{role:'user',content:[{type:'text',text:'旧问题'},{type:'reasoning',text:'SECRET_REASON'}]},ctxMessage('assistant','旧答案'),ctxMessage('user','[文档资料：秘密]')];
 const excerpt=omittedExcerpt(old,[]);assert(excerpt.includes('旧问题'));assert(!excerpt.includes('SECRET_REASON'));assert(!excerpt.includes('秘密'));assert.equal(omittedExcerpt(old,old),'');
 assert.equal(contextBudget('compact'),24000);assert.equal(contextBudget('extended'),96000);assert.equal(contextBudget('invalid'),48000);
 assert(quotedDraft('一个公式','assistant').includes('一个公式'));
 const quotePage=await browser.newPage({viewport:{width:1280,height:900}});
 try{
  await quotePage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'引用测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  const bodies=[];await quotePage.route('**/v1/chat/completions',async route=>{bodies.push(route.request().postDataJSON());await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'第一步：计算特征值。\n\n第二步：求特征向量。'}}],usage:{prompt_tokens:10,completion_tokens:20,total_tokens:30}})})});
  await quotePage.goto(origin+'/chat-next/');const input=quotePage.getByRole('textbox',{name:'输入问题'});await input.fill('矩阵怎么对角化？');await quotePage.getByRole('button',{name:'发送',exact:true}).click();
  await quotePage.getByText('第一步：计算特征值。',{exact:true}).waitFor();
  await quotePage.getByRole('button',{name:'发送',exact:true}).waitFor();
  await input.fill('详细解释');await quotePage.locator('.message.assistant').getByRole('button',{name:'引用消息',exact:true}).click();
  assert.equal(await input.inputValue(),'详细解释');assert((await quotePage.getByLabel('待发送引用').textContent()).includes('第二步：求特征向量。'));assert.equal(bodies.length,1);
  await input.fill('');await quotePage.evaluate(()=>{const p=Array.from(document.querySelectorAll('.message.assistant .markdown p')).find(n=>n.textContent==='第一步：计算特征值。');const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r)});
  await quotePage.getByRole('button',{name:'追问选中文字'}).click();assert.equal(await input.inputValue(),'');assert((await quotePage.getByLabel('待发送引用').textContent()).includes('第一步：计算特征值。'));assert(!(await quotePage.getByLabel('待发送引用').textContent()).includes('第二步'));
  assert.equal(bodies.length,1);await quotePage.getByRole('button',{name:'发送',exact:true}).click();
  await quotePage.waitForFunction(()=>document.querySelectorAll('.message.assistant').length===2);
  await quotePage.getByRole('button',{name:'发送',exact:true}).waitFor();
  assert.equal(bodies.length,2);assert(bodies[1].messages.at(-1).content.includes('第一步：计算特征值。'));
  await quotePage.getByLabel('文本上下文预算').waitFor();await quotePage.screenshot({path:'test-results/quote-context.png'});
 }finally{await quotePage.close()}
 console.log('Quote and context: exact selected text, draft preservation, explicit send, whole-turn budget passed');


 // Current-conversation navigation uses existing branch messages, no API traffic.
 const railPage=await browser.newPage({viewport:{width:1280,height:900}});
 try{
  await railPage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'导航测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  let railRequests=0;
  await railPage.route('**/v1/chat/completions',async route=>{
   railRequests++;
   const body=route.request().postDataJSON();
   const answer='第 '+railRequests+' 轮回答\n\n'+Array.from({length:24},(_,i)=>'复习段落 '+(i+1)+'：验证消息导航与滚动定位。').join('\n\n');
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:answer}}]})});
  });
  await railPage.goto(origin+'/chat-next/');
  const input=railPage.getByRole('textbox',{name:'输入问题'});
  for(let i=1;i<=5;i++){
   await input.fill('测试第 '+i+' 轮问题');await railPage.getByRole('button',{name:'发送',exact:true}).click();
   await railPage.getByText('第 '+i+' 轮回答',{exact:true}).waitFor();
   await railPage.getByRole('button',{name:'发送',exact:true}).waitFor();
  }
  const rail=railPage.getByRole('navigation',{name:'当前对话轮次导航'}),first=rail.getByRole('button',{name:/跳转到第 1 轮/}),third=rail.getByRole('button',{name:/跳转到第 3 轮/}),last=rail.getByRole('button',{name:/跳转到第 5 轮/});
  assert.equal(await rail.getByRole('button').count(),5);
  await third.hover();await rail.getByRole('tooltip').getByText('测试第 3 轮问题',{exact:true}).waitFor();
  await first.click();
  await railPage.waitForFunction(()=>{const viewport=document.querySelector('.viewport'),target=viewport.querySelector('[data-evera-turn]');return Math.abs(target.getBoundingClientRect().top-viewport.getBoundingClientRect().top)<42});
  await railPage.waitForFunction(()=>document.querySelector('.turn-rail-mark[aria-current=true]')?.getAttribute('aria-label')?.includes('第 1 轮'));
  await first.focus();await first.press('End');assert.equal(await last.evaluate(el=>el===document.activeElement),true);await last.press('Enter');
  await railPage.waitForFunction(()=>{const viewport=document.querySelector('.viewport'),target=Array.from(viewport.querySelectorAll('[data-evera-turn]')).at(-1);return Math.abs(target.getBoundingClientRect().top-viewport.getBoundingClientRect().top)<42});
  await railPage.evaluate(()=>{const vp=document.querySelector('.viewport');vp.scrollTop=0});
  await railPage.waitForFunction(()=>document.querySelector('.turn-rail-mark[aria-current=true]')?.getAttribute('aria-label')?.includes('第 1 轮'));
  assert.equal(railRequests,5);
  await railPage.screenshot({path:'test-results/turn-rail-desktop.png'});
  await railPage.setViewportSize({width:390,height:900});
  await railPage.getByRole('button',{name:'展开侧栏',exact:true}).waitFor();assert.equal(await railPage.locator('.motion-side-rail').getAttribute('aria-hidden'),'true');
  await third.click();await railPage.waitForFunction(()=>{const vp=document.querySelector('.viewport'),node=vp.querySelectorAll('[data-evera-turn]')[2];return Math.abs(node.getBoundingClientRect().top-vp.getBoundingClientRect().top)<42});
  assert.equal(await railPage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await railPage.screenshot({path:'test-results/turn-rail-mobile.png'});
  assert.equal(railRequests,5);
 }finally{await railPage.close()}
 console.log('Turn rail: preview, exact jump, keyboard, scroll tracking, mobile, no additional API requests passed');

 // Seed 88 historical turns, then exercise the overflow rail without model calls.
 const longRail=await browser.newPage({viewport:{width:1440,height:900}});
 try{
  await longRail.addInitScript(()=>{
   const make=(id,n)=>({id,title:'历史导航 '+id,customTitle:true,messages:Array.from({length:n},(_,i)=>[
    {id:id+'-u-'+i,role:'user',content:[{type:'text',text:'历史问题 '+(i+1)}]},
    {id:id+'-a-'+i,role:'assistant',content:[{type:'text',text:'历史回答 '+(i+1)+'\n\n'+Array.from({length:7},(_,j)=>'复习内容 '+(j+1)).join('\n\n')}]}
   ]).flat()});
   localStorage.setItem('evera-chat-next-threads-v1',JSON.stringify([make('长会话',88),make('短会话',2)]));
  });
  let calls=0;await longRail.route('**/chat/completions',async route=>{calls++;await route.abort()});
  await longRail.goto(origin+'/chat-next/');
  await longRail.getByRole('button',{name:'历史导航 长会话',exact:true}).click();
  const rail=longRail.getByRole('navigation',{name:'当前对话轮次导航'});
  await rail.waitFor();assert.equal(await rail.getByRole('button').count(),88);
  const scroll=rail.locator('.turn-rail-scroll');
  assert(await scroll.evaluate(el=>el.scrollHeight>el.clientHeight));
  await rail.getByRole('button',{name:/跳转到第 1 轮：/}).focus();
  await rail.getByRole('button',{name:/跳转到第 1 轮：/}).press('Enter');
  await longRail.waitForFunction(()=>document.querySelector('.turn-rail-mark[aria-current=true]')?.getAttribute('aria-label')?.includes('第 1 轮：'));
  await rail.getByRole('button',{name:/跳转到第 1 轮：/}).press('End');
  await rail.getByRole('button',{name:/跳转到第 88 轮：/}).press('Enter');
  await longRail.waitForFunction(()=>document.querySelector('.turn-rail-mark[aria-current=true]')?.getAttribute('aria-label')?.includes('第 88 轮：'));
  await rail.getByRole('button',{name:/跳转到第 88 轮：/}).hover();
  await rail.getByRole('tooltip').getByText('历史问题 88',{exact:true}).waitFor();
  await longRail.waitForFunction(()=>{const t=document.querySelector('.turn-rail-preview')?.getBoundingClientRect(),v=document.querySelector('.viewport').getBoundingClientRect(),f=document.querySelector('.footer').getBoundingClientRect();return t&&t.top>=v.top-1&&t.bottom<=Math.min(v.bottom,f.top)+1});
  await longRail.screenshot({path:'test-results/turn-rail-long-history.png'});
  await longRail.getByRole('button',{name:'历史导航 短会话',exact:true}).click();
  await rail.waitFor();assert.equal(await rail.getByRole('button').count(),2);
  assert.equal(await rail.getByRole('button',{name:/跳转到第 88 轮：/}).count(),0);
  await longRail.reload();
  await longRail.getByRole('button',{name:'历史导航 长会话',exact:true}).click();
  await rail.waitFor();assert.equal(await rail.getByRole('button').count(),88);
  assert.equal(calls,0);
 }finally{await longRail.close()}
 console.log('Long turn rail: 88 restored turns, overflow, keyboard, preview bounds, conversation switching and zero model requests passed');

 // More than 120 turns uses the fixed-pitch window, retaining logical jump targets.
 const hugeRail=await browser.newPage({viewport:{width:1440,height:900}});
 try{
  await hugeRail.addInitScript(()=>{
   const messages=Array.from({length:320},(_,i)=>[
    {id:'hu-u-'+i,role:'user',content:[{type:'text',text:'长历史问题 '+(i+1)}]},
    {id:'hu-a-'+i,role:'assistant',content:[{type:'text',text:'长历史回答 '+(i+1)+'\n\n'+Array.from({length:5},(_,j)=>'复习段落 '+j).join('\n\n')}]}
   ]).flat();
   localStorage.setItem('evera-chat-next-threads-v1',JSON.stringify([{id:'huge',title:'320轮历史测试',customTitle:true,messages}]));
  });
  let calls=0;await hugeRail.route('**/chat/completions',async route=>{calls++;await route.abort()});
  await hugeRail.goto(origin+'/chat-next/');
  await hugeRail.getByRole('button',{name:'320轮历史测试',exact:true}).click();
  const rail=hugeRail.getByRole('navigation',{name:'当前对话轮次导航'}),scroll=rail.locator('.turn-rail-scroll');
  await rail.locator('.turn-rail-window').waitFor();
  assert((await rail.getByRole('button').count())<70);
  assert.equal(await hugeRail.locator('[data-evera-turn]').count(),320);
  const initial=rail.locator('button[tabindex="0"]');await initial.focus();await initial.press('Home');
  const first=rail.getByRole('button',{name:/跳转到第 1 轮：/});
  await first.waitFor();await first.press('Enter');
  await hugeRail.waitForFunction(()=>document.querySelector('.turn-rail-mark[aria-current=true]')?.getAttribute('aria-label')?.includes('第 1 轮：'));
  await first.press('End');
  const last=rail.getByRole('button',{name:/跳转到第 320 轮：/});await last.waitFor();
  await hugeRail.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')?.includes('第 320 轮：'));
  await last.press('Enter');
  await hugeRail.waitForFunction(()=>document.querySelector('.turn-rail-mark[aria-current=true]')?.getAttribute('aria-label')?.includes('第 320 轮：'));
  await scroll.evaluate(el=>{el.scrollTop=1490});
  const middle=rail.getByRole('button',{name:/跳转到第 150 轮：/});await middle.waitFor();
  await middle.click();
  await hugeRail.waitForFunction(()=>document.querySelector('.turn-rail-mark[aria-current=true]')?.getAttribute('aria-label')?.includes('第 150 轮：'));
  assert((await rail.getByRole('button').count())<70);
  assert.equal(calls,0);
  await hugeRail.screenshot({path:'test-results/turn-rail-virtual-320.png'});
 }finally{await hugeRail.close()}
 console.log('Virtual rail: 320 logical turns, bounded mounted marks, Home/End and middle jump passed');




 // A valid tiny two-page PDF, generated locally without a fixture dependency.
 const makeTextPDF=()=>{
  const stream='BT /F1 12 Tf 40 100 Td (LOCAL PDF CONTENT) Tj ET';
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>'];
  let data='%PDF-1.4\n',offsets=[0];objects.forEach((o,i)=>{offsets.push(data.length);data+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=data.length;
  data+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
  return Buffer.from(data,'ascii');
 };
 const documentPage=await browser.newPage({viewport:{width:390,height:900}});
 try{
  await documentPage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'文档测试',base:origin+'/v1',model:'mock-model',key:'',remember:false,agentTools:true}]})),{origin});
  let requests=0;
  await documentPage.route('**/v1/chat/completions',async route=>{requests++;const body=route.request().postDataJSON();assert(!body.tools);assert(body.messages.at(-1).content.includes('KEEP_THIS'));assert(!body.messages.at(-1).content.includes('REMOVE_THIS'));await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'文档分析完成'}}]})})});
  documentPage.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('PDF browser:',m.text().slice(0,800))});
  documentPage.on('pageerror',e=>console.log('PDF page error:',e.message));
  await documentPage.goto(origin+'/chat-next/');
  const picker=documentPage.getByLabel('选择文档文件'),dialog=documentPage.getByRole('dialog',{name:'文档文字预览'});
  await picker.setInputFiles({name:'notes.txt',mimeType:'text/plain',buffer:Buffer.from('KEEP_THIS\nREMOVE_THIS')});
  const preview=dialog.getByRole('textbox',{name:'待发送的文档文字'});
  await preview.waitFor();assert.equal(await preview.inputValue(),'KEEP_THIS\nREMOVE_THIS');assert.equal(requests,0);
  await preview.fill('KEEP_THIS');await dialog.getByRole('button',{name:'插入到输入框'}).click();
  assert.equal(requests,0);assert((await documentPage.getByRole('textbox',{name:'输入问题'}).inputValue()).includes('KEEP_THIS'));
  await documentPage.getByRole('button',{name:'发送',exact:true}).click();await documentPage.getByText('文档分析完成',{exact:true}).waitFor();assert.equal(requests,1);
  await picker.setInputFiles({name:'sample.pdf',mimeType:'application/pdf',buffer:makeTextPDF()});
  await preview.waitFor({timeout:30000});assert((await preview.inputValue()).includes('LOCAL PDF CONTENT'));assert((await preview.inputValue()).includes('第 1 页'));assert.equal(requests,1);
  await documentPage.screenshot({path:'test-results/document-preview-390.png',fullPage:true});
  const before=await preview.inputValue();await preview.fill(before+'\nEDITED');await dialog.getByRole('button',{name:'页面预览',exact:true}).click();
  const first=dialog.locator('canvas[data-ready="true"]');await first.waitFor({timeout:30000}).catch(async e=>{console.error('PDF preview failure:',await dialog.innerText());await documentPage.screenshot({path:'test-results/pdf-preview-failure.png'});throw e});assert.equal(await first.getAttribute('aria-label'),'PDF 第 1 页');assert(await first.evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)if(d[i]<160&&d[i+1]<160&&d[i+2]<160&&d[i+3]>0)return true;return false}),'PDF page must contain visible ink');assert(await dialog.getByRole('button',{name:'上一页',exact:true}).isDisabled());const w1=await first.evaluate(c=>c.width);
  await dialog.getByRole('button',{name:'下一页',exact:true}).click();await dialog.locator('canvas[data-ready="true"][aria-label="PDF 第 2 页"]').waitFor({timeout:30000});assert.notEqual(await first.evaluate(c=>c.width),w1);assert(await dialog.getByRole('button',{name:'下一页',exact:true}).isDisabled());
  await documentPage.screenshot({path:'test-results/pdf-page-preview-390.png',fullPage:true});
  await dialog.getByRole('button',{name:'上一页',exact:true}).click();await dialog.locator('canvas[data-ready="true"][aria-label="PDF 第 1 页"]').waitFor({timeout:30000});
  await dialog.getByRole('button',{name:'文字预览',exact:true}).click();assert.equal(await preview.inputValue(),before+'\nEDITED');assert.equal(requests,1);
  await dialog.getByRole('button',{name:'取消',exact:true}).click();assert.equal(requests,1);
 }finally{await documentPage.close()}
 console.log('Document preview: local text/PDF extraction, edit, explicit send, no auto tools passed');


 // Agent tools: fragmented SSE call, bounded round loop, usage aggregation and no private tools.
 const agentSignal=new AbortController().signal;
 const emptyLookup=async()=>({rows:[],failures:0});
 assert.equal((await runTool('read_file','{}',{lookup:emptyLookup,signal:agentSignal})).ok,false);
 assert.equal((await runTool('ipv4_subnet','{"ip":"192.168.1.37","prefix":24,"extra":1}',{lookup:emptyLookup,signal:agentSignal})).ok,false);
 assert.equal((await runTool('ipv4_subnet','{"ip":"192.168.1.37","prefix":24}',{lookup:emptyLookup,signal:agentSignal})).value.network,'192.168.1.0');
 assert.equal(sumRoundUsage([{total:10},null]).total,null);

 const smallHistory=boundAgentHistory([{role:'system',content:'system'},{role:'user',content:'x'.repeat(80)},{role:'assistant',content:'old'},{role:'user',content:'latest'}],50);
 assert.equal(smallHistory.omitted,2);assert.deepEqual(smallHistory.messages.map(m=>m.content),['system','latest']);
 const jsonResponse=(message,finish_reason='stop',total=8)=>new Response(JSON.stringify({choices:[{message,finish_reason}],usage:{total_tokens:total}}),{headers:{'Content-Type':'application/json'}});
 let duplicates=0,duplicateRequests=0,duplicateFinal;
 const publicLookup=async()=>{duplicates++;return {rows:[],failures:0}};
 const duplicateTool=(id,args)=>({id,type:'function',function:{name:'search_questions',arguments:args}});
 const duplicateRequest=async(history,tools)=>{duplicateRequests++;return duplicateRequests===1?jsonResponse({content:null,tool_calls:[duplicateTool('a','{"query":"树","subject":"408"}'),duplicateTool('b','{"subject":"408","query":"树"}')]},'tool_calls'):jsonResponse({content:'完成'})};
 for await(const state of runAgent({request:duplicateRequest,messages:[{role:'user',content:'查树题'}],signal:agentSignal,kind:'custom',lookup:publicLookup}))duplicateFinal=state;
 assert.equal(duplicates,1);assert.equal(duplicateFinal.events[1].reused,true);assert.equal(duplicateFinal.usage.total,16);assert.equal(duplicateFinal.requestCount,2);
 let incompleteFinal;
 const truncated=async()=>new Response('data: '+JSON.stringify({choices:[{delta:{content:'部分答案'},finish_reason:'length'}],usage:{total_tokens:17}})+'\n\ndata: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
 for await(const state of runAgent({request:truncated,messages:[{role:'user',content:'问题'}],signal:agentSignal,kind:'custom',lookup:emptyLookup}))incompleteFinal=state;
 assert.equal(incompleteFinal.complete,false);assert.equal(incompleteFinal.usage.total,17);
 let blocked=0;
 const rejected=async()=>jsonResponse({tool_calls:[duplicateTool('c','{"query":"树","subject":"408"}')]},'length');
 await assert.rejects(async()=>{for await(const _ of runAgent({request:rejected,messages:[{role:'user',content:'问题'}],signal:agentSignal,kind:'custom',lookup:async()=>{blocked++;return {rows:[],failures:0}}})){}},/未完整结束/);
 assert.equal(blocked,0);
 console.log('Agent guardrails: bounded history, deduplicated tool execution and interrupted usage passed');

 let agentCalls=0;const received=[];
 const agentRequest=async(messages,tools)=>{
  received.push({messages:structuredClone(messages),tools});agentCalls++;
  const chunks=agentCalls===1?[
   {choices:[{delta:{tool_calls:[{index:0,id:'call_1',type:'function',function:{name:'ipv4_',arguments:'{"ip":"192.168.'}}]}}]},
   {choices:[{delta:{tool_calls:[{index:0,function:{name:'subnet',arguments:'1.37","prefix":24}'}}]},finish_reason:'tool_calls'}],usage:{prompt_tokens:10,completion_tokens:5,total_tokens:15}}
  ]:[{choices:[{delta:{content:'网络地址是 192.168.1.0'},finish_reason:'stop'}],usage:{prompt_tokens:20,completion_tokens:5,total_tokens:25}}];
  return new Response(chunks.map(c=>'data: '+JSON.stringify(c)+'\n\n').join('')+'data: [DONE]\n\n',{headers:{'Content-Type':'text/event-stream'}});
 };
 let finalAgent;for await(const state of runAgent({request:agentRequest,messages:[{role:'user',content:'计算子网'}],signal:agentSignal,kind:'custom',lookup:emptyLookup}))finalAgent=state;
 assert.equal(agentCalls,2);assert.equal(finalAgent.usage.total,40);assert.equal(finalAgent.events[0].status,'complete');assert.equal(finalAgent.answer,'网络地址是 192.168.1.0');assert.equal(received[1].messages.at(-1).role,'tool');assert.equal(JSON.parse(received[1].messages.at(-1).content).value.network,'192.168.1.0');
 const agentPage=await browser.newPage({viewport:{width:390,height:900}});
 try{
  await agentPage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'工具测试',base:origin+'/v1',model:'mock-model',key:'',remember:false,agentTools:true}]})),{origin});
  let requests=0;
  await agentPage.route('**/v1/chat/completions',async route=>{
   const body=route.request().postDataJSON();requests++;assert.equal(body.tools.length,3);
   const msg=requests===1?{content:null,tool_calls:[{id:'call_browser',type:'function',function:{name:'cache_mapping',arguments:'{"address":1024,"blockBytes":16,"sets":64}'}}]}:{content:'计算完成：Tag 为 1'};
   if(requests===2){assert.equal(body.messages.at(-1).role,'tool');assert.equal(JSON.parse(body.messages.at(-1).content).value.tag,1)}
   await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:msg,finish_reason:requests===1?'tool_calls':'stop'}],usage:{prompt_tokens:10,completion_tokens:5,total_tokens:15}})});
  });
  await agentPage.goto(origin+'/chat-next/');await agentPage.getByRole('textbox',{name:'输入问题'}).fill('计算 Cache 地址');await agentPage.getByRole('button',{name:'发送',exact:true}).click();
  await agentPage.getByText('计算完成：Tag 为 1',{exact:true}).waitFor();
  await agentPage.getByLabel('工具调用记录').getByText('工具调用 · 1 次').waitFor();assert.equal(requests,2);
  await agentPage.getByRole('button',{name:'本次用量',exact:true}).click();await agentPage.locator('.usage-panel').getByText('30',{exact:true}).waitFor();
  await agentPage.getByText('工具调用 · 1 次',{exact:true}).click();await agentPage.getByText('Tag 1 · 组号 0 · 块内偏移 0',{exact:true}).waitFor();
  await agentPage.getByText('本轮模型请求 2 次',{exact:true}).waitFor();
  await agentPage.screenshot({path:'test-results/agent-tools-390.png',fullPage:true});
 }finally{await agentPage.close()}
 console.log('Agent tools: validated calls, streamed arguments, multi-request usage and browser tool trace passed');

 assert.equal(polynomial([0,0,1],2),4);assert.equal(derivative([0,0,1],2),4);
 assert.equal(subnet('192.168.1.37',24).network,'192.168.1.0');assert.equal(subnet('192.168.1.37',24).broadcast,'192.168.1.255');
 assert.deepEqual(cacheMapping(1024,16,64),{offset:0,set:0,tag:1,offsetBits:4,indexBits:6});
 assert.equal(parseWidget('{"version":1,"title":"不安全","type":"html","html":"<script>window.evil=1</script>"}'),null);
 assert.equal(parseWidget('{"version":1,"title":"无效","type":"function","coefficients":[1],"domain":[2,1]}'),null);
 const specs=[
  {version:1,title:'函数切线',type:'function',coefficients:[0,0,1],domain:[-2,2]},
  {version:1,title:'快速排序演示',type:'algorithm',algorithm:'quicksort',values:[6,2,8,1]},
  {version:1,title:'子网计算器',type:'calculator',calculator:'subnet'},
  {version:1,title:'小测验',type:'quiz',stem:'2+2等于多少？',options:['3','4'],answer:1,explanation:'2+2=4'},
  {version:1,title:'考点图表',type:'chart',items:[{label:'图',value:3},{label:'树',value:5}],unit:'题'},
  {version:1,title:'学习流程',type:'flow',steps:['预习','练习']},
  {version:1,title:'今日计划',type:'checklist',tasks:['数学','408']},
  {version:1,title:'线性实验',type:'lab',inputs:[{label:'输入',min:0,max:10,value:1}],outputs:[{label:'输出',coefficients:[2],constant:1}]}
 ];
 for(const spec of specs)assert.equal(parseWidget(JSON.stringify(spec)).type,spec.type);
 const fence=o=>'```evera-ui\n'+JSON.stringify(o)+'\n```';
 const widgetPage=await browser.newPage({viewport:{width:390,height:900}});
 try{
  let calls=0;
  await widgetPage.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'组件测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  await widgetPage.route('**/v1/chat/completions',async route=>{const body=route.request().postDataJSON();assert(body.messages[0].content.includes('evera-ui'));const content=specs.slice(calls*3,(calls+1)*3).map(fence).join('\n\n');calls++;await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content}}]})})});
  await widgetPage.goto(origin+'/chat-next/');
  const input=widgetPage.getByRole('textbox',{name:'输入问题'});
  const send=async q=>{await input.fill(q);await widgetPage.getByRole('button',{name:'发送',exact:true}).click()};
  await send('生成交互组件');
  const plot=widgetPage.getByRole('region',{name:'函数切线',exact:true});await plot.waitFor();
  const range=plot.getByRole('slider');await range.focus();await range.press('End');
  await plot.getByText('4',{exact:true}).first().waitFor();
  const sorter=widgetPage.getByRole('region',{name:'快速排序演示',exact:true});await sorter.getByRole('button',{name:'下一步'}).click();
  await widgetPage.getByRole('region',{name:'子网计算器',exact:true}).getByText('192.168.1.0',{exact:true}).waitFor();
  assert.equal(calls,1);
  await send('生成第二组组件');
  const quiz=widgetPage.getByRole('region',{name:'小测验',exact:true});await quiz.getByRole('button',{name:'B. 4',exact:true}).click();await quiz.getByRole('button',{name:'提交答案'}).click();await quiz.getByText(/回答正确/).waitFor();
  await widgetPage.getByRole('region',{name:'考点图表',exact:true}).waitFor();await widgetPage.getByRole('region',{name:'学习流程',exact:true}).waitFor();
  await send('生成第三组组件');
  const checklist=widgetPage.getByRole('region',{name:'今日计划',exact:true});await checklist.getByRole('checkbox',{name:'数学'}).check();
  await checklist.getByText('已完成 1 / 2',{exact:true}).waitFor();
  const lab=widgetPage.getByRole('region',{name:'线性实验',exact:true});await lab.getByRole('slider').focus();await lab.getByRole('slider').press('End');await lab.getByText('21',{exact:true}).waitFor();
  assert.equal(calls,3);assert.equal(await widgetPage.locator('.evera-widget').count(),8);
  await widgetPage.waitForFunction(async()=>await new Promise(resolve=>{const req=indexedDB.open('evera-chat-next-history-v1',1);req.onerror=()=>resolve(false);req.onsuccess=()=>{const db=req.result;const g=db.transaction('state').objectStore('state').get('threads');g.onsuccess=()=>{resolve((g.result||[]).some(t=>t.messages.filter(m=>m.role==='assistant').length===3));db.close()};g.onerror=()=>{db.close();resolve(false)}}}));
  await widgetPage.screenshot({path:'test-results/generative-ui-390.png',fullPage:true});
  await widgetPage.reload();await widgetPage.getByRole('button',{name:'展开侧栏'}).click();await widgetPage.getByRole('button',{name:'生成交互组件',exact:true}).click();
  await widgetPage.getByRole('region',{name:'今日计划',exact:true}).getByText('已完成 1 / 2',{exact:true}).waitFor();assert.equal(calls,3);
  console.log('Generative UI: eight declarative widget types, local interaction and saved checklist passed');
 }finally{await widgetPage.close()}

 // Hold the stream open between deltas: raw widget JSON must not flash in the chat.
 const streamWidget=await browser.newPage({viewport:{width:390,height:900}});
 try{
  await streamWidget.addInitScript(({origin})=>{
   localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'流式组件测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]}));
   const original=window.fetch.bind(window);
   window.fetch=(input,init)=>{
    if(!String(typeof input==='string'?input:input.url||input).endsWith('/v1/chat/completions'))return original(input,init);
    const encoder=new TextEncoder(),event=content=>encoder.encode('data: '+JSON.stringify({choices:[{delta:{content}}]})+'\n\n');
    return Promise.resolve(new Response(new ReadableStream({start(controller){
     controller.enqueue(event('```evera-ui\n{"version":1,"title":"流式小测","type":"quiz",'));
     window.finishWidget=()=>{controller.enqueue(event('"stem":"1+1?","options":["1","2"],"answer":1}\n```'));controller.enqueue(encoder.encode('data: [DONE]\n\n'));controller.close()};
    }}),{headers:{'Content-Type':'text/event-stream'}}));
   };
  },{origin});
  await streamWidget.goto(origin+'/chat-next/');
  await streamWidget.getByRole('textbox',{name:'输入问题'}).fill('生成交互组件');
  await streamWidget.getByRole('button',{name:'发送',exact:true}).click();
  await streamWidget.getByText('正在生成交互组件…',{exact:true}).waitFor();
  assert.equal(await streamWidget.locator('pre').count(),0);
  await streamWidget.evaluate(()=>window.finishWidget());
  await streamWidget.getByRole('region',{name:'流式小测',exact:true}).getByRole('button',{name:'B. 2',exact:true}).waitFor();
  assert.equal(await streamWidget.getByText('正在生成交互组件…',{exact:true}).count(),0);
  console.log('Streaming widget: pending state hides raw protocol and renders validated completed component');
 }finally{await streamWidget.close()}

 assert.equal(readUsage(null,'custom'),null);
 assert.equal(readUsage({prompt_tokens:0,completion_tokens:12},'custom').total,12);
 assert.equal(readUsage({prompt_tokens:3,completion_tokens:2,cost:0.01},'custom').cost,null);
 assert.equal(readUsage({total_tokens:10,cost:0.001},'openrouter').cost,0.001);
 assert.equal(mergeUsage(readUsage({total_tokens:10},'custom'),null).total,10);

 assert.equal(resolveStudyRequest({mode:'auto',query:'你查一下',previousQuery:'我的408错题'}).mode,'review');
 assert.equal(resolveStudyRequest({mode:'auto',query:'分析我的错题'}).mode,'review-ai');
 assert.equal(resolveStudyRequest({mode:'auto',query:'你好',previousQuery:'我的408错题'}).mode,'chat');
 assert.equal(resolveStudyRequest({mode:'auto',query:'开始408错题专项训练'}).scope,'targeted');
 assert.equal(resolveStudyRequest({mode:'auto',query:'查一下',previousQuery:'2026年408第8题'}).query,'2026年408第8题');
 const study=await browser.newPage({viewport:{width:390,height:900}});
 try{
  await study.addInitScript(({origin})=>{
   localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'学习分析测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]}));
   localStorage.setItem('everflow-408-zhenti-wall-v1',JSON.stringify({'2026-8':{correct:false,attempts:3,correctCount:1,note:'NEVER_SEND_PRIVATE_NOTE'},'2026-1':{correct:true,attempts:1,correctCount:1}}));
   localStorage.setItem('everflow-math-papers-progress-v1',JSON.stringify({'2026-math2-test-1':{judgements:{a:'wrong',b:'correct'},answers:{a:'NEVER_SEND_PRIVATE_ANSWER'}}}));
  },{origin});
  const requests=[];await study.route('**/v1/chat/completions',async route=>{requests.push(route.request().postDataJSON());await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'基于记录的分析完成'}}]})})});
  await study.goto(origin+'/chat-next/');
  await study.getByRole('button',{name:'智能学习模式',exact:true}).click();
  const input=study.getByRole('textbox',{name:'输入问题'});
  async function send(q){await input.fill(q);await study.getByRole('button',{name:'发送',exact:true}).click()}
  await send('我的408错题');await study.getByText(/已作答 2 道；最近一次正确 1 道、错误 1 道/).waitFor();assert.equal(requests.length,0);
  await send('你查一下');await study.getByText(/本次为本地查询，未调用 API/).last().waitFor();assert.equal(requests.length,0);
  await send('分析我的错题');await study.getByText('基于记录的分析完成',{exact:true}).waitFor();
  assert.equal(requests.length,1);const serialized=JSON.stringify(requests[0]);assert(serialized.includes('已作答 2 道'));assert(serialized.includes('自判错误 1 道'));assert(serialized.includes('2026年408真题'));assert(!serialized.includes('NEVER_SEND_PRIVATE'));
  await send('你好');await study.getByText('基于记录的分析完成',{exact:true}).last().waitFor();await study.getByText('基于记录的分析完成',{exact:true}).nth(1).waitFor();assert.equal(requests.length,2);assert(!JSON.stringify(requests[1]).includes('已作答 2 道'));
  console.log('Contextual study review: real local records, follow-up, bounded AI evidence and no private notes passed');
 }finally{await study.close()}

 const stored={'everflow-408-zhenti-wall-v1':JSON.stringify({'2026-8':{correct:false,attempts:3,correctCount:1,favorite:true,note:'preserve'},'2025-8':{correct:true,attempts:2,correctCount:2},'2024-9':{favorite:true},'2023-7':{correct:true,attempts:2,correctCount:9}}),'evera-chat-question-attempt-v1:test':JSON.stringify({correct:true,attempts:2,correctCount:1,synced:true})};
 const mockStorage={getItem:k=>stored[k]??null,key:i=>Object.keys(stored)[i],length:Object.keys(stored).length};
 const stat=studySummary(mockStorage,{'2026':{'8':'查找'}});
 assert.equal(stat.wall.answered,3);assert.equal(stat.wall.wrong,1);assert.equal(stat.wall.attempts,5);assert.equal(stat.wall.correctAttempts,3);assert.equal(stat.wall.attemptRecords,2);assert.equal(stat.chat.attempts,2);assert.equal(stat.favorites,2);
 for(const width of [1440,390]){
  const dashboard=await browser.newPage({viewport:{width,height:900}});
  try{
   await dashboard.addInitScript(data=>Object.entries(data).forEach(([k,v])=>localStorage.setItem(k,v)),stored);
   await dashboard.goto(origin+'/chat-next/');
   if(width===390)await dashboard.getByRole('button',{name:'展开侧栏'}).click();
   await dashboard.getByRole('button',{name:'学习统计',exact:true}).click();
   const dialog=dashboard.getByRole('dialog',{name:'学习统计'});await dialog.waitFor();
   await dialog.getByText('累计作答 5 次 · 累计正确率 60.0% · 有完整次数统计的题目 2 / 3',{exact:true}).waitFor();
   await dialog.getByText('累计作答 2 次 · 累计正确率 50.0% · 有完整次数统计的题目 1 / 1',{exact:true}).waitFor();
   await dialog.getByRole('button',{name:'年份分布',exact:true}).click();
   await dialog.getByText('2026',{exact:true}).waitFor();
   await dashboard.screenshot({path:'test-results/study-dashboard-'+width+'.png',fullPage:true});
   await dialog.getByRole('button',{name:'开始错题专项',exact:true}).click();await dialog.waitFor({state:'hidden'});
   assert.equal(await dashboard.getByRole('button',{name:'错题专项',exact:true}).getAttribute('aria-pressed'),'true');
   const unchanged=await dashboard.evaluate(()=>localStorage.getItem('everflow-408-zhenti-wall-v1'));assert.equal(unchanged,stored['everflow-408-zhenti-wall-v1']);
   console.log('Study dashboard: separate totals, valid denominators, year filters and read-only practice shortcut passed '+width);
  }finally{await dashboard.close()}
 }

 assert.equal(endpoint(' https://api.openai.com/ '),'https://api.openai.com/v1/chat/completions');
 assert.equal(endpoint('https://openrouter.ai'),'https://openrouter.ai/api/v1/chat/completions');
 assert.equal(endpoint('https://api.deepseek.com'),'https://api.deepseek.com/chat/completions');
 assert.equal(endpoint('https://open.bigmodel.cn'),'https://open.bigmodel.cn/api/paas/v4/chat/completions');
 assert.equal(normalizeApiKey(' Bearer mock-only-not-real '),'mock-only-not-real');
 assert.equal(normalizeApiKey('mock-only-not-real'),'mock-only-not-real');
 assert.throws(()=>normalizeApiKey('abc\u200bdef'),/不可见字符/);

 assert.equal(endpoint('https://open.bigmodel.cn/api/paas/v4/'),'https://open.bigmodel.cn/api/paas/v4/chat/completions');
 assert.equal(endpoint('https://example.com/compat/v1/models'),'https://example.com/compat/v1/chat/completions');
 assert.equal(endpoint('https://example.com/compat/v1/chat/completions/'),'https://example.com/compat/v1/chat/completions');
 assert.throws(()=>endpoint('https://example.com/v1/responses'),/Chat Completions/);
 assert.throws(()=>endpoint('http://example.com/v1'),/HTTPS/);
 assert.equal(endpoint('http://localhost:11434'),'http://localhost:11434/v1/chat/completions');
 const diagnostic=await browser.newPage({viewport:{width:390,height:900}});
 try{
  await diagnostic.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'诊断测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  await diagnostic.goto(origin+'/chat-next/');
  await diagnostic.getByRole('button',{name:'更多快捷工具'}).click();await diagnostic.getByRole('group',{name:'更多快捷操作'}).getByRole('button',{name:'设置',exact:true}).click();
  await diagnostic.getByText(origin+'/v1/chat/completions',{exact:true}).waitFor();
  let status=401,html=false;
  await diagnostic.route('**/v1/chat/completions',async route=>{
   if(html){await route.fulfill({status:200,contentType:'text/html',body:'<html>login</html>'});return}
   await route.fulfill({status,contentType:'application/json',body:JSON.stringify({error:'mock error'})})
  });
  for(const code of [401,402,429]){status=code;await diagnostic.getByRole('button',{name:'测试连接',exact:true}).click();await diagnostic.getByRole('alert').filter({hasText:'HTTP '+code}).waitFor()}
  html=true;await diagnostic.getByRole('button',{name:'测试连接',exact:true}).click();await diagnostic.getByRole('alert').filter({hasText:'服务未返回 JSON'}).waitFor();
  await diagnostic.screenshot({path:'test-results/api-diagnostics-390.png',fullPage:true});
  console.log('API diagnostics: normalized URLs, explicit HTTP status and HTML gateway response passed');
  await diagnostic.getByRole('button',{name:'智谱 GLM-5.4 预设',exact:true}).click();
  await diagnostic.getByText('https://open.bigmodel.cn/api/paas/v4/chat/completions',{exact:true}).waitFor();
  assert.equal(await diagnostic.getByLabel('模型 ID',{exact:true}).inputValue(),'glm-5.4');
  await diagnostic.getByRole('button',{name:'测试连接',exact:true}).click();
  await diagnostic.getByRole('alert').filter({hasText:'未填写 API Key'}).waitFor();
  await diagnostic.getByLabel('API Key',{exact:true}).fill('Bearer mock-only-not-real');
  await diagnostic.route('https://open.bigmodel.cn/**',route=>{if(route.request().method()==='POST')assert.equal(route.request().headers().authorization,'Bearer mock-only-not-real');return route.fulfill({status:401,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'POST,OPTIONS'},contentType:'application/json',body:JSON.stringify({error:{code:'1002',message:'invalid'}})})});
  await diagnostic.getByRole('button',{name:'测试连接',exact:true}).click();
  await diagnostic.getByRole('alert').filter({hasText:'智谱 1002 / HTTP 401'}).waitFor();
  console.log('BigModel preset, missing key and provider-specific error code passed');

 }finally{await diagnostic.close()}

 for(const values of [[6,2,8,1,4,2],[3,3,3],[-2,0,-1],[9,8,7,6,5],[1,2,3,4]]){
  assert.deepEqual(quickSortTrace(values).at(-1).values,[...values].sort((a,b)=>a-b));
 }
 assert.deepEqual(graphTrace('A','bfs').at(-1).order,['A','B','C','D','E','F']);
 assert.deepEqual(graphTrace('A','dfs').at(-1).order,['A','B','D','E','F','C']);
 assert.equal(pageTrace([1,2,3,1,4,2,5],3,'FIFO').at(-1).faults,5);
 assert.equal(pageTrace([1,2,3,1,4,2,5],3,'LRU').at(-1).faults,6);
 for(const width of [1440,390]){
  const lab=await browser.newPage({viewport:{width,height:900}});
  try{
   const errors=[];lab.on('pageerror',e=>errors.push(e.message));await lab.goto(origin+'/chat-next/');
   if(width===390)await lab.getByRole('button',{name:'展开侧栏'}).click();
   await lab.getByRole('button',{name:'408 算法演示',exact:true}).click();
   const dialog=lab.getByRole('dialog',{name:'408 算法演示'});
   await dialog.waitFor();
   const range=dialog.getByRole('slider',{name:'演示步骤'});
   async function last(){await range.focus();await range.press('End')}
   await last();
   assert.deepEqual(await dialog.locator('.algo-cell>strong').allTextContents(),['1','2','2','4','6','8']);
   await dialog.getByRole('button',{name:'BFS',exact:true}).click();await last();
   await dialog.getByText('A → B → C → D → E → F',{exact:true}).waitFor();
   await lab.screenshot({path:'test-results/algorithm-bfs-'+width+'.png',fullPage:true});
   await dialog.getByRole('button',{name:'DFS',exact:true}).click();await last();
   await dialog.getByText('A → B → D → E → F → C',{exact:true}).waitFor();
   await dialog.getByRole('button',{name:'FIFO',exact:true}).click();await last();
   await dialog.getByText('5 / 7 · 71.4%',{exact:true}).waitFor();
   await dialog.getByRole('button',{name:'LRU',exact:true}).click();await last();
   await dialog.getByText('6 / 7 · 85.7%',{exact:true}).waitFor();
   await lab.screenshot({path:'test-results/algorithm-lru-'+width+'.png',fullPage:true});
   await dialog.getByLabel('页面访问序列',{exact:true}).fill('abc');
   await dialog.getByRole('alert').waitFor();
   await lab.keyboard.press('Escape');
   await dialog.waitFor({state:'hidden'});assert.deepEqual(errors,[]);
   console.log('Algorithm lab: quicksort, BFS/DFS, FIFO/LRU, validation and responsive dialog passed '+width);
  }finally{await lab.close()}
 }

 const branching=await browser.newPage({viewport:{width:1440,height:900}});
 try{
  let requests=0;
  await branching.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'分支测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  await branching.route('**/v1/chat/completions',async route=>{requests++;await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'分支回答 '+requests}}]})})});
  await branching.goto(origin+'/chat-next/');
  await branching.getByRole('textbox',{name:'输入问题'}).fill('分支持久化测试');
  await branching.getByRole('button',{name:'发送',exact:true}).click();
  await branching.getByText('分支回答 1',{exact:true}).waitFor();
  await branching.locator('.message.assistant').getByRole('button',{name:'重新生成'}).click();
  await branching.getByText('分支回答 2',{exact:true}).waitFor();
  await branching.waitForFunction(async()=>await new Promise(resolve=>{const req=indexedDB.open('evera-chat-next-history-v1',1);req.onerror=()=>resolve(false);req.onsuccess=()=>{const db=req.result;const g=db.transaction('state').objectStore('state').get('threads');g.onsuccess=()=>{resolve((g.result||[]).some(t=>t.repository?.messages.filter(x=>x.message.role==='assistant').length===2));db.close()};g.onerror=()=>{db.close();resolve(false)}}}));
  await branching.reload();
  await branching.getByRole('button',{name:'分支持久化测试',exact:true}).click();
  await branching.getByText('分支回答 2',{exact:true}).waitFor();
  await branching.locator('.message.assistant').getByRole('button',{name:'上一版本'}).click();
  await branching.getByText('分支回答 1',{exact:true}).waitFor();
  await branching.locator('.message.assistant').getByRole('button',{name:'下一版本'}).click();
  await branching.getByText('分支回答 2',{exact:true}).waitFor();
  assert.equal(requests,2);
  await branching.screenshot({path:'test-results/branch-history.png',fullPage:true});
  console.log('Regenerated response branches survive reload and switch without extra model calls');
 }finally{await branching.close()}

 for(const [query,expected,scope] of [['2026年408第8题','search','408'],['讲解2026年408第8题','solve','408'],['查找2026年408第8题，不要解析','search','408'],['我的408错题','search','wrong'],['查找数学二极限题','search','math2'],['解释二重积分','chat','all'],['2026年408第8题和数学二比较','chat','all']]){
  assert.deepEqual(resolveStudyIntent({mode:'auto',query}),{mode:expected,scope});
 }
 assert.equal(resolveStudyIntent({mode:'auto',query:'2026年408第8题',hasImage:true}).mode,'chat');
 assert.equal(resolveStudyIntent({mode:'chat',query:'2026年408第8题'}).mode,'chat');
 const smart=await browser.newPage({viewport:{width:390,height:900}});
 try{
  let paidCalls=0;
  await smart.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'智能测试',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
  await smart.route('**/v1/chat/completions',async route=>{paidCalls++;await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'智能解析测试通过'}}]})})});
  await smart.goto(origin+'/chat-next/');
  await smart.getByRole('button',{name:'智能学习模式',exact:true}).click();
  const input=smart.getByRole('textbox',{name:'输入问题'});
  await input.fill('2026年408第8题');
  await smart.getByText('智能：本地查题 · 不调用 API',{exact:true}).waitFor();
  await smart.getByRole('button',{name:'发送',exact:true}).click();
  await smart.locator('.question-card').first().waitFor({timeout:30000});
  assert.equal(paidCalls,0);
  await input.fill('2099年408第8题');
  await smart.getByRole('button',{name:'发送',exact:true}).click();
  await smart.getByText(/不会自动调用模型/).waitFor({timeout:30000});
  assert.equal(paidCalls,0);
  await input.fill('讲解2026年408第8题');
  await smart.getByText('智能：先查题，再调用所选模型解析',{exact:true}).waitFor();
  await smart.getByRole('button',{name:'发送',exact:true}).click();
  await smart.getByText(/智能解析测试通过/).waitFor({timeout:30000});
  assert.equal(paidCalls,1);
  const sourceCard=smart.getByRole('region',{name:'本地资料引用'});await sourceCard.waitFor();const sourceToggle=sourceCard.getByRole('button',{name:/本地题库引用/});assert.equal(await sourceToggle.getAttribute('aria-expanded'),'false');await sourceToggle.click();await sourceCard.locator('.source-row').first().waitFor();assert.equal(await sourceCard.locator('.source-row').count(),1);assert((await sourceCard.locator('.source-row').innerText()).includes('2026'));assert.equal(await sourceCard.locator('.source-row a').count(),1);await sourceToggle.click();assert.equal(await sourceCard.locator('.source-content').count(),0);assert.equal(paidCalls,1);
  console.log('Smart routing: local search, no-match without API fallback, explicit solve and collapsible source preview passed');
  await smart.getByRole('button',{name:'新对话',exact:true}).click();
  await smart.getByRole('button',{name:'开始408错题专项',exact:true}).click();
  assert.equal(await input.inputValue(),'开始408错题专项训练');
  await smart.getByRole('button',{name:'发送',exact:true}).click();
  await smart.getByText(/暂无可自动判分的408错题专项/).waitFor();
  assert.equal(paidCalls,1);
  await smart.evaluate(()=>localStorage.setItem('everflow-408-zhenti-wall-v1',JSON.stringify({'2026-8':{correct:false,attempts:3,correctCount:1,note:'原记录保留'},'2026-1':{correct:true,attempts:2,correctCount:2}})));
  await input.fill('开始练习');
  await smart.getByRole('button',{name:'发送',exact:true}).click();
  await smart.getByText(/已生成 1 道408错题专项练习/).waitFor({timeout:30000});
  assert.equal(await smart.locator('.question-card').count(),1);
  const original=await smart.evaluate(()=>JSON.parse(localStorage.getItem('everflow-408-zhenti-wall-v1'))['2026-8']);
  assert.equal(original.attempts,3);assert.equal(original.note,'原记录保留');assert.equal(paidCalls,1);
  console.log('Targeted practice uses recorded wrong answers, handles empty records and preserves progress without model calls');

 }finally{await smart.close()}

 for(const width of [1440,820,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
  await page.goto(origin+'/chat-next/');await page.getByRole('heading',{name:'今天，想弄懂什么？'}).waitFor();
  const input=page.getByRole('textbox',{name:'输入问题'});await input.fill('2026年408第8题');
  assert.equal(await page.locator('select').count(),0,'native select must not return');
  await page.getByRole('button',{name:'选择模型服务'}).click();
  await page.getByRole('dialog',{name:'选择模型服务'}).waitFor();
  const filter=page.getByRole('textbox',{name:'搜索模型服务'});
  await filter.fill('no-matching-profile');
  await page.getByText('没有匹配的模型服务。').waitFor();
  await filter.fill('');
  await page.getByRole('group',{name:'可用模型服务'}).getByRole('button').first().waitFor();
  await page.screenshot({path:'test-results/model-picker-'+width+'.png',fullPage:true});
  await page.keyboard.press('Escape');
  await page.getByRole('dialog',{name:'选择模型服务'}).waitFor({state:'hidden'});
  await page.getByRole('button',{name:'题库检索',exact:true}).click();
  await page.getByRole('group',{name:'题库范围'}).getByRole('button',{name:'408',exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'题库检索',exact:true}).getAttribute('aria-pressed'),'true');
  assert.equal(await page.getByRole('group',{name:'题库范围'}).getByRole('button',{name:'408',exact:true}).getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:'发送',exact:true}).click();
  await page.getByText(/检索到 \d+ 道题/).first().waitFor({timeout:30000});
  const card=page.locator('.question-card').first();await card.waitFor();
  assert.equal(await card.locator('.question-options>button').count(),4);assert.equal(await card.getAttribute('data-state'),'idle');assert.equal(await card.getByRole('button',{name:'提交答案',exact:true}).isEnabled(),false);
  await card.locator('.question-options>button').first().click();
  await card.getByRole('button',{name:'提交答案',exact:true}).click();
  await card.getByText('回答错误，参考答案 D',{exact:true}).waitFor();assert.equal(await card.getAttribute('data-state'),'wrong');assert.equal(await card.locator('.question-options>button[data-result=correct]').count(),1);assert.equal(await card.locator('.question-options>button[data-result=wrong]').count(),1);const analysisToggle=card.getByRole('button',{name:'参考解析',exact:true});if(await analysisToggle.count()){await analysisToggle.click();assert.equal(await analysisToggle.getAttribute('aria-expanded'),'false');assert.equal(await card.locator('.question-explanation').count(),0);await analysisToggle.click();await card.locator('.question-explanation').waitFor()}
  await page.evaluate(()=>localStorage.setItem('everflow-408-zhenti-wall-v1',JSON.stringify({'2026-8':{note:'保留我的笔记',attempts:3,correctCount:2,status:'fuzzy',favorite:false}})));
  page.once('dialog',d=>d.accept());
  await card.getByRole('button',{name:'同步本次答题至408',exact:true}).click();
  await card.getByRole('button',{name:'已同步至408',exact:true}).waitFor();
  await card.getByRole('button',{name:'收藏',exact:true}).click();
  await card.getByRole('button',{name:'已收藏',exact:true}).waitFor();
  const record=await page.evaluate(()=>JSON.parse(localStorage.getItem('everflow-408-zhenti-wall-v1'))['2026-8']);
  assert.equal(record.note,'保留我的笔记');assert.equal(record.status,'fuzzy');assert.equal(record.attempts,4);assert.equal(record.correctCount,2);assert.equal(record.correct,false);assert.equal(record.favorite,true);

  await card.getByRole('button',{name:'重新作答',exact:true}).click();
  await card.locator('.question-options>button').nth(3).click();
  await card.getByRole('button',{name:'提交答案',exact:true}).click();
  await card.getByText('回答正确',{exact:true}).waitFor();
  await card.getByText('本地练习 2 次',{exact:true}).waitFor();
  const stillWrong=await page.evaluate(()=>JSON.parse(localStorage.getItem('everflow-408-zhenti-wall-v1'))['2026-8']);
  assert.equal(stillWrong.correct,false,'unsynced retry must not alter study record');
  assert.equal(stillWrong.attempts,4);
  if(width===1440){
   await card.getByRole('button',{name:'练习同考点',exact:true}).click();
   await card.locator('.related-item').first().waitFor({timeout:30000});
   const related=card.locator('.related-item');
   assert.equal(await related.count(),3);
   const labels=await related.locator(':scope > button').allTextContents();
   const years=labels.map(s=>s.match(/\d{4}/)?.[0]);
   assert.equal(new Set(years).size,3);assert(!years.includes('2026'));assert(years.every(Boolean));
   await related.first().locator(':scope > button').click();
   await related.first().locator('.question-card .question-stem').waitFor();
   const unchanged=await page.evaluate(()=>JSON.parse(localStorage.getItem('everflow-408-zhenti-wall-v1'))['2026-8']);
   assert.equal(unchanged.attempts,4);
   await page.screenshot({path:'test-results/related-questions.png',fullPage:true});
   console.log('Cross-year topic recommendations render real question cards without changing progress');
  }



  const layout=await page.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,composer:document.querySelector('.composer').getBoundingClientRect().toJSON()}));
  assert(layout.scroll<=layout.width+1,'horizontal overflow at '+width);
  assert(layout.composer.left>=0&&layout.composer.right<=width+1,'composer overflow at '+width);
  assert.deepEqual(errors,[],'browser errors at '+width);
  await page.screenshot({path:'test-results/chat-'+width+'.png',fullPage:true});
  console.log('Browser smoke passed:',width);
  }catch(e){await page.screenshot({path:'test-results/failure-'+width+'.png',fullPage:true}).catch(()=>{});console.error('Browser failure:',width,errors,await page.locator('body').innerText().catch(()=>''));throw e}finally{await page.close()}
 }
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let calls=0;
 await page.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'mock',profiles:[{id:'mock',name:'测试服务',base:origin+'/v1',model:'mock-model',key:'',remember:false}]})),{origin});
 await page.route('**/v1/chat/completions',async route=>{calls++;const body=route.request().postDataJSON();assert.equal(body.model,'mock-model');assert.equal(body.stream,true);assert.equal(body.messages.at(-1).content,'解释二重积分');await route.fulfill({status:200,contentType:'text/event-stream',body:'data: '+JSON.stringify({choices:[{delta:{reasoning_content:'模拟推导'}}]})+'\n\n'+'data: '+JSON.stringify({choices:[{delta:{content:'模拟回答：$x^2$'}}]})+'\n\n'+'data: '+JSON.stringify({choices:[],usage:{prompt_tokens:120,completion_tokens:80,total_tokens:200,completion_tokens_details:{reasoning_tokens:30},prompt_tokens_details:{cached_tokens:40}}})+'\n\n'+'data: [DONE]\n\n'})});
 try{
 await page.goto(origin+'/chat-next/');await page.getByRole('textbox',{name:'输入问题'}).fill('解释二重积分');await page.getByRole('button',{name:'发送',exact:true}).click();
 await page.getByText('模拟回答：',{exact:false}).first().waitFor({timeout:20000});
 const think=page.getByRole('button',{name:'深度思考',exact:true});await think.waitFor();assert.equal(await think.getAttribute('aria-expanded'),'false');
 await think.click();await page.getByText('模拟推导',{exact:true}).waitFor();
 const usage=page.getByRole('button',{name:'本次用量',exact:true});await usage.waitFor();await usage.click();
 await page.getByText('200 Tokens',{exact:true}).waitFor();
 const panel=page.locator('.usage-panel');await panel.getByText('120',{exact:true}).waitFor();await panel.getByText('80',{exact:true}).waitFor();await panel.getByText('30',{exact:true}).waitFor();await panel.getByText('40',{exact:true}).waitFor();
 await panel.getByText('实际扣款未返回，请以服务商账单为准。',{exact:true}).waitFor();
 await page.locator('.katex').first().waitFor();assert.equal(calls,1);
 await page.waitForFunction(async()=>await new Promise(resolve=>{const open=indexedDB.open('evera-chat-next-history-v1',1);open.onerror=()=>resolve(false);open.onsuccess=()=>{const db=open.result;const get=db.transaction('state').objectStore('state').get('threads');get.onsuccess=()=>{resolve((get.result||[]).some(t=>t.messages.some(m=>m.role==='assistant'&&m.content.some(p=>p.type==='data'&&p.name==='evera-request-usage'&&p.data.usage?.total===200))));db.close()};get.onerror=()=>{resolve(false);db.close()}}}));
 assert.deepEqual(errors,[]);
 await page.screenshot({path:'test-results/mock-api.png',fullPage:true});
 await page.reload();await page.getByRole('button',{name:'解释二重积分',exact:true}).click();await page.getByRole('button',{name:'本次用量',exact:true}).waitFor();await page.getByText('200 Tokens',{exact:true}).waitFor();
 assert.equal(calls,1);
 console.log('Mock streaming, reasoning, KaTeX and local usage persistence passed');
 await page.route('**/v1/models',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:[{id:'mock-model'},{id:'mock-alternative'}]})}));
 if(await page.getByRole('button',{name:'更多快捷工具'}).isVisible()){await page.getByRole('button',{name:'更多快捷工具'}).click();await page.getByRole('group',{name:'更多快捷操作'}).getByRole('button',{name:'设置',exact:true}).click()}else await page.getByRole('button',{name:'设置',exact:true}).click();
 await page.getByRole('button',{name:'获取模型列表',exact:true}).click();
 await page.getByRole('button',{name:'mock-alternative',exact:true}).waitFor();
 await page.getByRole('textbox',{name:'筛选可用模型'}).fill('alternative');
 await page.getByRole('button',{name:'mock-alternative',exact:true}).click();
 assert.equal(await page.getByLabel('模型 ID',{exact:true}).inputValue(),'mock-alternative');
 await page.unroute('**/v1/chat/completions');
 await page.route('**/v1/chat/completions',async route=>{const body=route.request().postDataJSON();assert.equal(body.model,'mock-alternative');assert.equal(body.stream,true);await route.fulfill({status:200,contentType:'text/event-stream',body:'data: '+JSON.stringify({choices:[{delta:{content:'OK'}}]})+'\n\n'+'data: [DONE]\n\n'})});
 await page.getByRole('button',{name:'测试连接',exact:true}).click();
 await page.getByText(/连接成功 · \d+ ms/).waitFor();
 await page.getByRole('button',{name:'保存并使用',exact:true}).click();
 await page.getByRole('button',{name:'管理对话 解释二重积分',exact:true}).click();
 await page.getByRole('textbox',{name:'对话名称'}).fill('积分复习');
 await page.getByRole('button',{name:'保存名称'}).click();
 await page.getByRole('button',{name:'管理对话 积分复习',exact:true}).click();
 await page.getByRole('button',{name:'置顶对话',exact:true}).click();
 await page.getByText('置顶',{exact:true}).waitFor();
 await page.getByRole('button',{name:'管理对话 积分复习',exact:true}).click();
 await page.getByRole('button',{name:'归档对话',exact:true}).click();
 await page.getByRole('button',{name:'归档',exact:true}).click();
 await page.getByRole('button',{name:'积分复习',exact:true}).waitFor();
 assert.equal(await page.locator('select').count(),0);
 assert.deepEqual(errors,[]);
 console.log('Model discovery, connection check and history rename/pin/archive passed');
 await page.waitForFunction(async()=>await new Promise(resolve=>{const req=indexedDB.open('evera-chat-next-history-v1',1);req.onerror=()=>resolve(false);req.onsuccess=()=>{const db=req.result;const get=db.transaction('state').objectStore('state').get('threads');get.onsuccess=()=>{resolve((get.result||[]).some(t=>t.title==='积分复习'&&t.pinned&&t.archived));db.close()};get.onerror=()=>{resolve(false);db.close()}}}));
 await page.reload();
 await page.getByRole('button',{name:'归档',exact:true}).click();
 await page.getByRole('button',{name:'积分复习',exact:true}).click();
 await page.getByText('模拟回答：',{exact:false}).first().waitFor();
 console.log('IndexedDB archive survives reload');
 const image=await browser.newPage({viewport:{width:390,height:900}});
 try{
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lXcAAAAASUVORK5CYII=','base64');
 await image.addInitScript(({origin})=>localStorage.setItem('evera-chat-next-profiles-v1',JSON.stringify({active:'vision',profiles:[{id:'vision',name:'视觉测试',base:origin+'/v1',model:'mock-vision',key:'',remember:false}]})),{origin});
 await image.route('**/v1/chat/completions',async route=>{const body=route.request().postDataJSON();assert.equal(body.model,'mock-vision');const parts=body.messages.at(-1).content;assert(Array.isArray(parts));assert(parts.some(p=>p.type==='image_url'&&p.image_url.url.startsWith('data:image/png;base64,')));assert(parts.some(p=>p.type==='text'&&p.text==='分析截图'));await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'图片分析成功'}}]})})});
 await image.goto(origin+'/chat-next/');await image.getByRole('button',{name:'添加图片'}).waitFor();
 await image.getByLabel('选择图片文件').setInputFiles({name:'不支持.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')});
 await image.getByRole('alert').filter({hasText:'仅支持 PNG'}).waitFor();
 await image.locator('.attachment-controls').evaluate((el,bytes)=>{const dt=new DataTransfer();dt.items.add(new File([new Uint8Array(bytes)],'拖拽.png',{type:'image/png'}));el.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}))},[...png]);
 await image.getByRole('button',{name:'移除图片 拖拽.png'}).waitFor();
 assert.equal(await image.locator('.composer-attachments .attachment-thumb').count(),1);
 await image.getByRole('button',{name:'移除图片 拖拽.png'}).click();
 await image.getByRole('button',{name:'移除图片 拖拽.png'}).waitFor({state:'hidden'});

 await image.getByLabel('选择图片文件').setInputFiles({name:'题目.png',mimeType:'image/png',buffer:png});
 await image.getByRole('button',{name:'移除图片 题目.png'}).waitFor();
 await image.getByRole('button',{name:'移除图片 题目.png'}).click();
 await image.getByRole('button',{name:'移除图片 题目.png'}).waitFor({state:'hidden'});
 await image.getByRole('textbox',{name:'输入问题'}).evaluate((el,bytes)=>{const dt=new DataTransfer();dt.items.add(new File([new Uint8Array(bytes)],'粘贴截图.png',{type:'image/png'}));el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))},[...png]);
 await image.getByRole('button',{name:'移除图片 粘贴截图.png'}).waitFor();
 await image.getByRole('textbox',{name:'输入问题'}).fill('分析截图');
 await image.getByRole('button',{name:'发送',exact:true}).click();
 await image.getByText('图片分析成功',{exact:true}).waitFor();
 await image.waitForFunction(async()=>await new Promise(resolve=>{const r=indexedDB.open('evera-chat-next-history-v1',1);r.onerror=()=>resolve(false);r.onsuccess=()=>{const db=r.result;const g=db.transaction('state').objectStore('state').get('threads');g.onsuccess=()=>{resolve((g.result||[]).some(t=>t.messages.some(m=>m.attachments?.some(a=>a.content?.some(p=>p.type==='image')))));db.close()};g.onerror=()=>{db.close();resolve(false)}}}));
 await image.reload();
 await image.getByRole('button',{name:'展开侧栏'}).click();
 await image.getByRole('button',{name:'分析截图',exact:true}).click();
 await image.getByText('图片分析成功',{exact:true}).waitFor();
 await image.getByRole('img',{name:'粘贴截图.png',exact:true}).first().waitFor();
 await image.screenshot({path:'test-results/image-chat-390.png',fullPage:true});
 console.log('Vision payload, file removal, clipboard paste and persisted image restore passed');
 }finally{await image.close()}

 const migrated=await browser.newPage();
 try{await migrated.addInitScript(()=>localStorage.setItem('evera-chat-next-threads-v1',JSON.stringify([{id:'legacy-thread',title:'旧历史迁移',messages:[{id:'legacy-user',role:'user',content:[{type:'text',text:'迁移测试'}]}]}])));
 await migrated.goto(origin+'/chat-next/');await migrated.getByRole('button',{name:'旧历史迁移',exact:true}).click();await migrated.locator('.messages').getByText('迁移测试',{exact:true}).waitFor();assert.equal(await migrated.evaluate(()=>JSON.parse(localStorage.getItem('evera-chat-next-threads-v1')).length),1);
 console.log('Legacy localStorage migration preserves original snapshot');
 }finally{await migrated.close()}
 const oldChat=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 try{
  await oldChat.addInitScript(()=>localStorage.setItem('evera-chat-history-v1',JSON.stringify([{id:'original-chat',title:'旧聊天保留',messages:[{role:'user',content:'旧版提问'},{role:'assistant',content:'旧版回答'}]}])));
  await oldChat.goto(origin+'/chat/');await oldChat.waitForURL('**/chat-next/');
  const suggestion=oldChat.getByRole('button',{name:'408 原理精讲',exact:true});await suggestion.waitFor();assert.equal(await suggestion.evaluate(el=>getComputedStyle(el).animationName),'none');
  await suggestion.click();assert.match(await oldChat.getByRole('textbox',{name:'输入问题'}).inputValue(),/TCP 三次握手/);assert.equal(await oldChat.locator('.message.user').count(),0);
  await oldChat.getByRole('textbox',{name:'输入问题'}).fill('TCP');const ghost=oldChat.getByRole('button',{name:'补全为 TCP 三次握手的状态变化与易错点'});await ghost.waitFor();await ghost.click();assert.match(await oldChat.getByRole('textbox',{name:'输入问题'}).inputValue(),/TCP 三次握手/);assert.equal(await oldChat.locator('.message.user').count(),0);
  await oldChat.getByRole('button',{name:'旧聊天保留',exact:true}).click();await oldChat.locator('.messages').getByText('旧版回答',{exact:true}).waitFor();
  const more=oldChat.locator('.message.assistant').last().getByRole('button',{name:'更多消息操作'});await more.click();const download=oldChat.getByRole('button',{name:'保存文本',exact:true});await download.waitFor();await oldChat.keyboard.press('Escape');await download.waitFor({state:'hidden'});await more.click();const dl=oldChat.waitForEvent('download');await download.click();assert.equal((await dl).suggestedFilename(),'Evera-message.txt');const notices=oldChat.getByLabel('操作通知',{exact:true});await notices.locator('.motion-toast').filter({hasText:'已发起文本下载'}).waitFor();assert.equal(await notices.locator('.motion-toast').first().evaluate(el=>getComputedStyle(el).animationName),'none');await notices.getByRole('button',{name:'关闭此通知'}).click();await notices.waitFor({state:'hidden'});assert.equal(await oldChat.getByRole('link',{name:'返回旧版聊天'}).count(),0);
  await oldChat.getByRole('button',{name:'学习统计',exact:true}).click();const plan=oldChat.getByLabel('手动学习计划');await plan.getByRole('textbox',{name:'新增学习任务'}).fill('复盘数学二');await plan.getByRole('button',{name:'添加',exact:true}).click();await plan.getByRole('textbox',{name:'新增学习任务'}).fill('练习408');await plan.getByRole('button',{name:'添加',exact:true}).click();await plan.getByRole('button',{name:'上移 练习408'}).click();assert.match(await plan.locator('li').first().innerText(),/练习408/);await plan.getByRole('checkbox',{name:'练习408'}).check();await oldChat.getByRole('button',{name:'关闭学习统计'}).click();
  await oldChat.reload();await oldChat.getByRole('button',{name:'旧聊天保留',exact:true}).waitFor();assert.equal(await oldChat.getByRole('button',{name:'旧聊天保留',exact:true}).count(),1);assert.equal(await oldChat.evaluate(()=>JSON.parse(localStorage.getItem('evera-chat-history-v1')).length),1);
  await oldChat.getByRole('button',{name:'学习统计',exact:true}).click();const restoredPlan=oldChat.getByLabel('手动学习计划');assert.match(await restoredPlan.locator('li').first().innerText(),/练习408/);assert(await restoredPlan.getByRole('checkbox',{name:'练习408'}).isChecked());await oldChat.getByRole('button',{name:'关闭学习统计'}).click();
  await oldChat.keyboard.press('Control+k');const cmd=oldChat.getByRole('dialog',{name:'全局快捷命令'});await cmd.getByRole('combobox').fill('Motion UI Lab');await cmd.getByRole('option',{name:/Motion UI Lab/}).click();const lab=oldChat.getByRole('dialog',{name:'Motion UI Lab'});await lab.waitFor();await lab.getByRole('button',{name:'查题',exact:true}).click();assert.equal(await lab.getByRole('button',{name:'查题',exact:true}).getAttribute('aria-pressed'),'true');await lab.getByRole('button',{name:'切换状态',exact:true}).click();await lab.getByRole('button',{name:'已完成',exact:true}).waitFor();await oldChat.keyboard.press('Escape');await lab.waitFor({state:'hidden'});
  console.log('Old chat migration, study tasks and Motion UI Lab passed');
 }finally{await oldChat.close()}
 }catch(e){await page.screenshot({path:'test-results/failure-api.png',fullPage:true}).catch(()=>{});console.error('API smoke failure:',errors,await page.locator('body').innerText().catch(()=>''));throw e}finally{await page.close()}
}finally{await browser?.close();server.close()}
