"""Build a fixed-input desktop fresh-start observer from the original Web probe.
Only the observer is transformed. Never edit, repackage or inject into the game."""
from pathlib import Path
import hashlib
from run import sha,sub
assert __debug__
def source():
 f=Path(__file__).with_name('web.mjs')
 assert sha(f.read_bytes())=='f308c67941b87cb3540b45c630f4ad503358bcf3d0124412f57009d1ea01f1ba'
 s=f.read_text()
 s=s[:s.index("assert(['probe'")]+"""assert.equal(mode,'field')
assert.equal(sha(read(chrome)),'78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121')
const copy={}
"""+s[s.index("const game=await import"):]
 s=sub(s,"assert.equal(sha(JSON.stringify(Object.entries(copy))),'aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc')","assert.deepEqual(copy,{})")
 s=sub(s,"isMobile:true,hasTouch:true","isMobile:false,hasTouch:false")
 s=sub(s,"width:844,height:390","width:1912,height:948")
 s=sub(s,"q.width===844&&q.height===390","q.width===1912&&q.height===948")
 s=sub(s,"q.preserved!==8","q.preserved!==0")
 s=sub(s," for(const [k,v] of Object.entries(copy))localStorage.setItem(k,v)"," if(Object.keys(copy).length)throw Error('not fresh')")
 s=s[:s.index(" for(const ty of ['pointerdown'")]+""" for(const ty of ['pointerdown','pointerup','pointermove','pointercancel','keydown','keyup'])document.addEventListener(ty,e=>{
   const a=window.audit127,c=document.querySelector('#world')
   if(!a.track||!c||!c.__p0SealedRead)return
   if(e.target===c&&ty.startsWith('pointer')||e.code==='KeyS'||e.code==='KeyW')
    a.input.push([c.__p0SealedRead().steps,ty,e.code||e.pointerType,e.isTrusted,e.buttons,e.clientX,e.clientY])
 },true)
"""+s[s.index(' a.step=(photo=false)'):]
 s=sub(s,"    if(photo){","""    q.sky=[Number(document.querySelector('#sun').value),...['flow','shake','blur'].map(k=>document.getElementById(k).checked)]
    if(photo){""")
 s=s[:s.index(" if(await page.locator('#adaptive')")]+""" await page.locator('#settings').click()
 await page.locator('#adaptive').uncheck()
 await page.locator('#flow').uncheck()
 await page.locator('#sun').fill('9.10')
 await page.locator('#weather').selectOption({index:0})
 await page.locator('#close').click()
"""+s[s.index(" report.env=await page.evaluate"):]
 s=s[:s.index(" async function touch(")]+""" const end=1092,photos=new Map([[48,'start'],[204,'still'],[324,'look'],[414,'forward'],[540,'ready'],[630,'out'],[762,'far'],[870,'back'],[1008,'settle'],[end,'finish']])
 await step()
 assert.equal(row.n,12)
 while(row.n<end){
  const n=row.n
  if(n===234){
   await page.evaluate(()=>{window.audit127.track=true})
   await page.mouse.move(956,474)
   await page.mouse.down({button:'right'})
  }
  if(n>=234&&n<414){
   const frame=1+(n-234)/6,x=frame<=15?frame:30-frame
   await page.mouse.move(956+x*18,474+x*2)
  }
  if(n===414)await page.mouse.up({button:'right'})
  if(n===552)await page.keyboard.down('KeyS')
  if(n===708)await page.keyboard.up('KeyS')
  if(n===780)await page.keyboard.down('KeyW')
  if(n===936)await page.keyboard.up('KeyW')
  await step(photos.get(n+6))
  assert.equal(row.phase,'walk');assert(row.capsule&&!row.busy&&row.owner!=='m02.ridge-tide')
  assert(row.weather===0&&row.sky[0]===9.1&&!row.sky[1])
 }
 assert.equal(row.n,end)
 assert(row.ground&&row.capsule&&!row.busy)
"""+s[s.index(" assert.equal(errors.length,0)"):]
 return s
def make(folder):
 f=folder/'field.mjs'
 assert not f.exists()
 f.write_text(source())
 return f
