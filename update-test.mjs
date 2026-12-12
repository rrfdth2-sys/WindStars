import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const server=await createServer({server:{port:3211,host:'127.0.0.1',strictPort:true,watch:null}})
await server.listen()
let b
try{
b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await b.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true})
const errors=[]
page.on('pageerror',e=>{errors.push(e);console.error(e)})
page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
await page.addInitScript(()=>{
const raf=requestAnimationFrame
window.requestAnimationFrame=f=>f.name==='animate'?(window.tick=f):raf(f)
if(!localStorage.getItem('wind-stars-v1'))localStorage.setItem('wind-stars-v1',JSON.stringify({open:[0,1],found:[2,5]}))
})
const ready=async()=>{
 await page.waitForFunction(()=>!!window.debug,null,{timeout:60000})
 const state=await page.evaluate(()=>debug.stats())
 assert.deepEqual(state.open,[0,1]);assert.deepEqual(state.found,[2,5])
 return page.evaluate(()=>debug.phys.world.colliders.len())
}
const go=async fn=>{await Promise.all([page.waitForEvent('load'),fn()]);return ready()}
const install=n=>go(()=>page.setInputFiles('#packFile','packs/cloud-'+n+'.json'))
const back=()=>go(()=>page.evaluate(()=>document.querySelector('#expansions button').click()))
await page.goto('http://127.0.0.1:3211/')
const base=await ready()
console.log('base',base)
await page.tap('#settings');await page.tap('#content summary')
assert(await page.isVisible('#packFile'))
assert.equal(await install(1),base+2)
console.log('PASS install and load v1')
const visit=async(i,y)=>{
 const pos=await page.evaluate(i=>{
 document.querySelectorAll('#expansions button')[i].click()
 for(let n=0;n<60;n++)debug.simulate(1/60)
 return debug.p.y
 },i)
 assert(Math.abs(pos-y)<.1,'surface '+pos)
 await page.keyboard.down('w')
 await page.evaluate(()=>{for(let n=0;n<120;n++){debug.simulate(1/60);if(document.querySelector('#expansions').textContent.split('已点亮').length>1 && Math.abs(debug.p.z%1)<1 && Math.abs(debug.p.z-(debug.p.y>105?46:78))<1.5)break}})
 await page.keyboard.up('w')
}
const lit=()=>page.evaluate(()=>Array.from(document.querySelectorAll('#expansions button')).slice(1).map(b=>b.textContent.includes('已点亮')))
await visit(1,98);assert.deepEqual(await lit(),[true]);console.log('PASS walk, collision and quest')
const bad=JSON.parse(fs.readFileSync('packs/cloud-2.json'));bad.payload.name='changed'
await page.setInputFiles('#packFile',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(bad))})
await page.waitForFunction(()=>document.querySelector('#packStatus').textContent.includes('校验失败'))
assert.equal(await go(()=>page.reload()),base+2)
console.log('PASS tampered update rejected and v1 reloaded')
assert.equal(await install(2),base+3)
assert.deepEqual(await lit(),[true,false])
await visit(2,109);assert.deepEqual(await lit(),[true,true])
console.log('PASS upgrade to v2 inherits quest, new island walkable')
await page.evaluate(()=>{tick(performance.now())})
await page.screenshot({path:'cloud.png'})
assert.equal(await back(),base+2);assert.deepEqual(await lit(),[true])
assert.equal(await back(),base);assert.deepEqual(await lit(),[])
console.log('PASS rollback and uninstall remove colliders')
assert.equal(await install(2),base+3);assert.deepEqual(await lit(),[true,true])
assert.deepEqual(errors,[])
console.log('PASS reinstall restored both quests, base progress intact at every load')
}finally{await b?.close();await server.close()}
