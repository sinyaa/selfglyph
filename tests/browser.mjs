import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
import {demo} from '../examples/serve.mjs'
import {examples} from '../packages/core/examples.mjs'
const server=demo(0)
await mkdir('artifacts',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1280,height:850}})
 const url='http://127.0.0.1:'+server.address().port
 const errors=[]
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 page.on('request',r=>{if(!r.url().startsWith(url+'/'))errors.push('External request')})
 await page.goto(url)
 await page.locator('output').filter({hasText:'Valid'}).waitFor({timeout:10000})
 const canvas=page.locator('canvas')
 console.log(browser.version(),await canvas.evaluate(c=>{const gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'WebGL2'}))
 await page.screenshot({path:'artifacts/studio.png',fullPage:true})
 await page.getByText('Pause',{exact:true}).click()
 for(const q of ['high','medium','low']){
  await page.selectOption('select',q)
  for(const name of Object.keys(examples)){
   await page.locator('nav').getByText(name,{exact:true}).click()
   await page.locator('h1').filter({hasText:name}).waitFor()
   await page.waitForFunction(()=>document.querySelector('#info').textContent.includes('TRI'))
   await canvas.screenshot({path:'artifacts/'+name+'-'+q+'.png'})
  }
 }
 await page.fill('textarea','{"format":"<script>"}')
 await page.click('#apply')
 await page.locator('output.bad').waitFor()
 await page.click('#reset')
 await page.locator('output:not(.bad)').waitFor()
 await canvas.evaluate(c=>{const ext=c.getContext('webgl2').getExtension('WEBGL_lose_context');ext.loseContext();c.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),100));c.addEventListener('webglcontextrestored',()=>c.dataset.restored='yes')})
 await page.waitForSelector('canvas[data-restored=yes]')
 await page.click('nav button')
 await page.locator('h1').filter({hasText:'Pepper'}).waitFor()
 for(const n of [6,25,10]){
  await page.goto(url+'/examples/crowd.html?n='+n)
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('fps'),null,{timeout:30000})
  console.log(await page.locator('output').textContent())
  await page.locator('canvas').screenshot({path:'artifacts/crowd-'+n+'.png'})
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();server.close()}
