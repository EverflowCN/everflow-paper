import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from '../.galaxy-browser/node_modules/playwright/index.mjs';
const root=resolve('site/galaxy');
const mime={'.html':'text/html; charset=utf-8','.txt':'text/plain; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(!url.pathname.startsWith('/galaxy/'))throw Error('not preview');const rel=decodeURIComponent(url.pathname.slice('/galaxy/'.length))||'index.html';const path=resolve(root,rel);if(!path.startsWith(root+sep))throw Error('bad path');const data=await readFile(path);res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream','access-control-allow-origin':'*'});res.end(data)}catch{res.writeHead(404);res.end()}});
await mkdir('.galaxy-results',{recursive:true});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,page;const errors=[];
try{
 browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 page=await browser.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')console.log('browser:',m.text().slice(0,500))});
 await page.goto('http://127.0.0.1:'+server.address().port+'/galaxy/',{waitUntil:'domcontentloaded',timeout:120000});
 const frame=page.frameLocator('#galaxy');
 await frame.getByRole('heading',{name:'太阳系探索',exact:true}).waitFor({timeout:120000});
 assert.equal(await frame.locator('body.journey-solar-active').count(),1);
 await frame.locator('#solarstrip button').first().waitFor({timeout:30000});
 await page.screenshot({path:'.galaxy-results/solar.png'});
 const child=page.frames().find(f=>f.parentFrame()===page.mainFrame());assert(child);
 // Verify sandbox cannot access the host origin.
 assert.equal(await child.evaluate(()=>{try{void parent.document.body;return false}catch{return true}}),true);
 await child.evaluate(()=>selectSolarBody('mars'));
 await frame.getByRole('button',{name:'降临地表',exact:true}).click({timeout:30000});
 await frame.locator('body.journey-planet-landed').waitFor();
 await page.screenshot({path:'.galaxy-results/mars.png'});
 await frame.getByRole('button',{name:'返回行星轨道'}).click();
 assert.equal(await frame.locator('body.journey-planet-landed').count(),0);
 await child.evaluate(()=>selectSolarBody('jupiter'));
 await child.waitForFunction(()=>document.getElementById('j-solar-land').disabled);
 await frame.getByRole('button',{name:'返回考研宇宙',exact:true}).click();
 await frame.getByRole('heading',{name:'考研远征',exact:true}).waitFor();
 await page.screenshot({path:'.galaxy-results/galaxy.png'});
 assert.deepEqual(errors,[]);
 console.log('Isolated Galaxy preview: solar entry, Mars surface, orbit return, gas giant guard and origin isolation passed');
}finally{if(page){await page.screenshot({path:'.galaxy-results/last.png'}).catch(()=>{});console.log('Page errors:',JSON.stringify(errors))}await browser?.close();await new Promise(r=>server.close(r))}
