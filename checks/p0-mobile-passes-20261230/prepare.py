"""Create an offline test driver in a new private folder. Never rewrite a game or bundle."""
import hashlib,os,sys,subprocess
from pathlib import Path
assert __debug__
os.umask(0o077)
me=Path(__file__).resolve().parent
prior,tsout,site,out=map(lambda p:Path(p).resolve(),sys.argv[1:])
digest=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert digest(prior/'visit.mjs')=='71f5a19e14237036f979060b17b01228d91de45233b03332f612814ad339ce2e'
assert digest(tsout/'tree.ts')==digest(me/'tree.ts')
assert digest(tsout/'tree.mjs')=='4513563a49753e574627c6fff458733e67e3a7518e98534264ef7eff71290b5c'
assert digest(site/'runner/web/assets/three-Bm3G5O4Q.js')=='95998ba931b5eeeb8eb393d47f3ed414cd408f21d78d30cf77d6551aaeeb94aa'
assert not out.exists() and not out.is_relative_to(site)
out.mkdir()
a=(prior/'visit.mjs').read_text().splitlines()
def section(i,j):return '\n'.join(a[i-1:j])+'\n'
tree=(tsout/'tree.mjs').read_text().replace('export function makeFarTreeView','function makeFarTreeView')
(out/'observer.js').write_text("(()=>{\n"+tree+(me/'observe.js.in').read_text()+"\n})()\n")
s=section(3,30)+r"""
import {createRequire} from 'node:module'
const {chromium}=createRequire(boot)('./runtime/index.js')
const raw=chromium.launchPersistentContext
const observer=read(new URL('./observer.js',import.meta.url),'utf8')
result.observer=hash(observer)
result.pair=[]
result.scope="Offline original four-site Web. One trusted meadow walk, in-memory renderer A/B/A in a single animation callback. Extra render counts included. No FPS."
chromium.launchPersistentContext=async function(...args){
 const context=await raw.apply(this,args)
 await context.addInitScript({content:observer})
 return context
}
let notify=()=>{}
"""+section(31,35)+section(42,108)+r"""
   if(line.startsWith('treeProbe ')){
     const msg=JSON.parse(line.slice(10))
     result.pair.push(msg);dump()
     console.log('probe',msg.k,msg.x?.lane||msg.x?.why||'')
     if(['end','error'].includes(msg.k))notify()
   }
"""+section(109,111)+r"""
 assert(await page.evaluate(()=>window.__wsTreePair()))
"""+section(112,120)+section(180,218).replace("sample:!paper?probe(q('route').textContent,r.p):undefined,","")+r"""
 const end=()=>result.pair.some(a=>a.k==='end'||a.k==='error')
 if(!end())await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('pair timeout')),95000)
   notify=()=>{clearTimeout(timer);resolve()}
 })
 const m=result.pair,anchor=m[0]?.x
 assert(m.at(-1).k==='end'&&m.at(-1).x.unwrapped&&anchor.n===m.at(-1).x.after)
 assert(anchor.ground&&anchor.quality===2&&!anchor.adaptive&&Math.abs(anchor.p[2]-107)<1.5)
 assert.deepEqual(m.filter(a=>a.k==='pass').map(a=>a.x.lane),['mirror','main','grade'])
 for(const {x:a} of m.filter(a=>a.k==='pass')){
   assert(!a.lost&&a.sameOther&&a.pixels.every(q=>q.mixed>0&&!q.different))
   if(a.shadowPixels)assert(a.shadowPixels.every(q=>q.mixed>0&&!q.different))
   const [original,filtered,back]=a.tallies
   assert.deepEqual(original,back)
   assert.deepEqual(original.shadow,filtered.shadow)
   assert.deepEqual(original.allExceptFar,filtered.allExceptFar)
   if(a.lane!=='grade')assert(original.far[1]>filtered.far[1])
 }
 assert(result.events.every(e=>e.trusted))
 assert.deepEqual(result.events.filter(e=>e.type==='keyup').map(e=>e.key),['KeyM','KeyW'])
 assert(!errors.length)
 result.status='SAME_CALLBACK_ONLY'
}
"""+section(245,254)
(out/'compare.mjs').write_text(s)
for name in ['observer.js','compare.mjs']:subprocess.run(['node','--check',out/name],check=True)
