import {webkit} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
const root=resolve('dist');
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.woff':'font/woff','.wasm':'application/wasm','.bcmap':'application/octet-stream','.pfb':'application/octet-stream','.ttf':'font/ttf'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith('/chat-next/'))throw Error('not found');const file=resolve(root,'.'+path.slice('/chat-next'.length)+(path.endsWith('/')?'index.html':''));if(!file.startsWith(root+'/'))throw Error('invalid path');const body=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});res.end(body)}catch{res.writeHead(404);res.end('not found')}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
function pdfFixture(){
 const stream='BT /F1 12 Tf 40 100 Td (WEBKIT PDF TEST) Tj ET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
 let data='%PDF-1.4\n',offsets=[0];objects.forEach((o,i)=>{offsets.push(data.length);data+=(i+1)+' 0 obj\n'+o+'\nendobj\n'});const xref=data.length;
 data+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return Buffer.from(data,'ascii');
}
async function bounds(p,label){const b=await p.evaluate(()=>{const v=innerWidth,h=visualViewport?.height||innerHeight,r=s=>document.querySelector(s)?.getBoundingClientRect(),send=r('.composer .send'),top=r('.top .right'),composer=r('.composer'),mode=r('.mode-buttons'),shell=r('.shell');return {v,h,overflow:document.documentElement.scrollWidth>v+1,top:top.right<=v+1,send:send.right<=v+1&&send.bottom<=h+2&&send.left>=0,composer:composer.left>=0&&composer.right<=v+1,mode:mode.left>=0&&mode.right<=v+1,visible:Math.abs(shell.height-h)<=2,floating:!!document.querySelector('[data-grokbot-floating]')}});assert(!b.overflow&&b.top&&b.send&&b.composer&&b.mode&&b.visible,JSON.stringify({label,b}));assert.equal(b.floating,false)}
let browser;
try{
 await mkdir('test-results',{recursive:true});browser=await webkit.launch({headless:true});
 for(const [width,height,label] of [[1366,1024,'ipad-pro-landscape'],[1194,834,'ipad-landscape'],[834,1194,'ipad-portrait'],[390,844,'iphone'],[320,650,'iphone-small']]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('WebKit:',m.text().slice(0,400))});
  try{
   await p.addInitScript(()=>{localStorage.setItem('evera-ui-pet-v1',JSON.stringify({enabled:true,floating:true}));localStorage.setItem('evera-chat-next-dark','true')});
   await p.goto(origin+'/chat-next/');const input=p.getByRole('textbox',{name:'输入问题'});await input.waitFor();await input.fill('iPad / iPhone 排版验证');
   await bounds(p,label);assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');assert.equal(await input.evaluate(e=>getComputedStyle(e).fontSize),'16px');
   await p.screenshot({path:'test-results/webkit-'+label+'.png'});
   if(label==='ipad-pro-landscape'){assert.equal(Math.round(await p.locator('.motion-side-rail').evaluate(e=>e.getBoundingClientRect().width)),224);await p.setViewportSize({width:834,height:1194});await p.getByRole('button',{name:'展开侧栏'}).waitFor();await bounds(p,'rotated-portrait');await p.getByRole('button',{name:'展开侧栏'}).click();await p.getByRole('button',{name:'收起侧栏'}).click();await p.getByRole('button',{name:'展开侧栏'}).waitFor()}
   if(label==='iphone'){
    const more=p.getByRole('button',{name:'更多快捷工具'});await more.click();const quick=p.getByRole('group',{name:'更多快捷操作'});await quick.getByRole('button',{name:'切换主题',exact:true}).click();assert.equal(await p.locator('html').getAttribute('data-theme'),'light');await more.click();await quick.getByRole('button',{name:'切换主题',exact:true}).click();assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');await more.click();await quick.getByRole('button',{name:'快捷命令',exact:true}).click();const palette=p.getByRole('dialog',{name:'全局快捷命令'});await palette.waitFor();await p.keyboard.press('Escape');await palette.waitFor({state:'hidden'});await more.evaluate(el=>{if(document.activeElement!==el)throw Error('Mobile toolbar focus was not restored')});
    await p.setViewportSize({width:390,height:460});await p.waitForFunction(()=>document.documentElement.dataset.shortViewport==='true');await bounds(p,'short-viewport');await input.fill(Array.from({length:16},(_,i)=>'长草稿测试 '+i).join('\n'));await p.setViewportSize({width:390,height:350});await p.waitForFunction(()=>Math.abs(document.querySelector('.shell').getBoundingClientRect().height-350)<3);await bounds(p,'long-draft-short-viewport');const manage=p.getByRole('button',{name:'打开上下文管理'});await manage.click();const context=p.getByRole('dialog',{name:'上下文管理'});await context.getByRole('button',{name:/扩展/}).click();await context.getByRole('button',{name:'关闭上下文管理'}).click();assert.match(await input.inputValue(),/长草稿测试 15/);await p.setViewportSize({width:390,height:844});await input.fill('iPad / iPhone 排版验证');
    await p.getByLabel('选择文档文件').setInputFiles({name:'webkit.pdf',mimeType:'application/pdf',buffer:pdfFixture()});
    const dialog=p.getByRole('dialog',{name:'文档文字预览'});await dialog.getByRole('textbox',{name:'待发送的文档文字'}).waitFor({timeout:30000});await dialog.getByRole('button',{name:'页面预览',exact:true}).click();const canvas=dialog.locator('canvas[data-ready="true"]');await canvas.waitFor({timeout:30000});
    assert(await canvas.evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;for(let i=0;i<d.length;i+=4)if(d[i]<160&&d[i+1]<160&&d[i+2]<160&&d[i+3]>0)return true;return false}));
    await p.screenshot({path:'test-results/webkit-pdf-iphone.png'});await dialog.getByRole('button',{name:'取消',exact:true}).click();
   }
   assert.deepEqual(errors,[]);
  }catch(e){console.error('WebKit failure',label,errors,await p.locator('body').innerText().catch(()=>''));await p.screenshot({path:'test-results/webkit-failure-'+label+'.png'}).catch(()=>{});throw e}finally{await p.close()}
 }
 console.log('WebKit touch layouts, rotation, reduced visible height and real PDF pixels passed');
}finally{await browser?.close();server.close()}
