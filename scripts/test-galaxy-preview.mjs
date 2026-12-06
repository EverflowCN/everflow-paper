import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from '../.galaxy-browser/node_modules/playwright/index.mjs';
const root=resolve('site/galaxy'),mime={'.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith('/galaxy/'))throw Error('invalid path');const path=resolve(root,decodeURIComponent(u.pathname.slice(8))||'index.html');if(!path.startsWith(root+sep))throw Error('invalid path');const data=await readFile(path);res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404);res.end()}});
await mkdir('.galaxy-results',{recursive:true});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,page;const errors=[],images=[];
try{
 browser=await chromium.launch({headless:true});page=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.resourceType()==='image')images.push(r.url())});
 await page.goto('http://127.0.0.1:'+server.address().port+'/galaxy/');const f=page.frameLocator('#galaxy');await f.getByRole('heading',{name:'太阳系',exact:true}).waitFor();assert.equal(await f.locator('#scene svg').count(),1);assert.equal(await f.locator('#scene svg [role=button]').count(),9);await page.screenshot({path:'.galaxy-results/vector-solar.png'});
 await f.locator('#panel').getByRole('button',{name:'火星',exact:true}).click();await f.getByRole('button',{name:'接近天体'}).click();await f.getByRole('button',{name:'降临地表'}).click();assert.equal(await f.locator('#scene polyline').count(),12);await page.screenshot({path:'.galaxy-results/vector-terrain.png'});
 await f.getByRole('button',{name:'太阳系',exact:true}).click();await f.locator('#panel').getByRole('button',{name:'木星',exact:true}).click();await f.getByRole('button',{name:'接近天体'}).click();assert(await f.getByRole('button',{name:'降临地表'}).isDisabled());
 await f.getByRole('button',{name:'考研宇宙'}).click();await f.locator('#panel').getByRole('button',{name:'真题',exact:true}).click();await f.getByRole('button',{name:'设为当前阶段'}).click();await f.locator('#panel').getByRole('button',{name:'数学大陆'}).click();await f.getByPlaceholder('新学习任务').fill('复习线代');await f.getByRole('button',{name:'添加任务'}).click();await f.getByRole('checkbox',{name:'复习线代'}).check();await f.getByText('学习任务 1/1',{exact:true}).waitFor();
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'.galaxy-results/vector-mobile.png'});assert.equal(await f.locator('img,canvas').count(),0);assert.deepEqual(images,[]);assert.deepEqual(errors,[]);console.log('Vector solar, contour terrain, study tasks, mobile and no image requests passed');
}finally{await browser?.close();await new Promise(r=>server.close(r))}
