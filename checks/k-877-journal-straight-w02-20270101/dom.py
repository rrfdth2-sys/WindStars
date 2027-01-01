"""Adapt only W01's previous DOM fixture. Keep game, off-screen WebGL and user profiles out."""
from common import *
def adapt(prior):
 assert h(prior)=='f6296d2912652105e07fa18601e4b60ad064e918c4473fa47277efce5788ae52'
 x=prior.read_text()
 def edit(a,b,n=1):
  nonlocal x
  x=once(x,a,b,n)
 edit("import {tmpdir} from 'node:os'","import {homedir} from 'node:os'")
 edit("resolve(process.argv[2],'app')","resolve(process.argv[2])")
 edit("const text=n=>read(join(root,n),'utf8')","const text=n=>n.startsWith('trace/')?view.body('/'+n.slice(6)).toString('utf8'):read(join(root,n),'utf8')")
 edit(x[x.index('const {entry,validate}'):x.index('const code=text')],"""const {entry,inventory,root:base,handleTrace}=await import(launcher.href)
const view=inventory()
const {chromium}=createRequire(pathToFileURL(join(base,'play.mjs')))('./runtime/index.js')
const list=view.pins.target
assert.equal(list.length,101)
assert.equal(view.pins.output,'df0ae8ce603bb15ffccc67c020e5bd297dabf13fe4c8e64f4c6ae43341c0bd66')
""")
 for a,b in [('index-Dwu4ngRO.js','index-DIXeZPBr.js'),('function Xf()','function Kf()'),('function Hf(n,l,t){','function Qf(n,l,t){'),
  ('const w=n.step,M=n.physicsPipeline','const w=n.step,L=n.physicsPipeline'),('globalThis.__wsF=L;','globalThis.__wsF=M;'),
  ('const k3="wind-stars-v1"','const e3="wind-stars-v1"'),('const Fp={ox','const ur={iron:'),('const rw="windstars.m02-through."','const cw="windstars.m02-through."'),
  ('const Jn=new km','const Jn=new Mm'),('const l=dw(L6(localStorage,','const l=hw(L6(localStorage,'),
  ('windstars.drybank876.wintrace1.',PREFIX),('D876-W01',REC),('DryBank-876-W01',DEST),('Hf({colliders','Qf({colliders')]:edit(a,b)
 edit("const tmp=mkdtempSync(join(tmpdir(),'w01-dom-')),exportDir=join(tmp,'out')","""const tmp=homedir(),exportDir=join(tmp,'Downloads','WindStars','DryBank-877-W02')
assert.equal(tmp,resolve(process.argv[4]))
assert(tmp.endsWith('/profile-w02')&&readdirSync(tmp).length===0)""")
 edit("'windstars.drybank876.trace1.'","'windstars.drybank876.trace1.','windstars.drybank876.wintrace1.','windstars.drybank877.trace6.','windstars.drybank876.trace4.','windstars.drybank876.trace5.'")
 edit("  // A DOM fixture", "  console.error('W02 scoped test storage succeeded')\n  // A DOM fixture")
 edit("getContext:()=>null","getContext:()=>null")
 edit("  await run.click()\n  assert(await page.evaluate", "  console.error('W02 real DOM buttons ready, WebGL disabled')\n  await run.click()\n  assert(await page.evaluate")
 edit("assert(j.recorder==='D877-W02'", """assert(j.source===view.pins.source&&j.build===view.pins.app)
  assert(j.support.targetStart.drawWidth===null&&j.support.targetEnd.drawWidth===null)
  assert(j.support.targetStart.canvasWidth>0&&j.support.targetStart.viewportCssWidth===1280)
  assert(j.recorder==='D877-W02'""")
 edit("  assert.deepEqual(counts,{written:2,denied:1})","""  assert.deepEqual(counts,{written:2,denied:1})
  const {readTrace}=await import(new URL('read-trace.mjs',launcher))
  const report=await readTrace(read(join(exportDir,first)))
  assert.equal(report.status,'HOLD')
  assert(report.issues.includes('menu-or-unrendered')&&report.issues.includes('draw-buffer-unverified')&&report.gameplayIntervals===null)
  const issueList=report.issues
  const sampleName=first
  const target=j.support.targetStart""")
 edit("  process.stdout.write(JSON.stringify(result))","""  result.exitChecks={issueList,measuredFPS:null,target,playerSHA:view.pins.raw,web:view.pins.output}
  if(!page.isClosed())await page.close()
  await ctx.close()
  await fileCheck()
  async function fileCheck(){
   assert.equal(read(join(exportDir,sampleName),'utf8'),content)
   result.afterBrowserCloseIdentical=true
  }
  ctx=null
  process.stdout.write(JSON.stringify(result))""")
 edit("  rmSync(tmp,{recursive:true,force:true})","  // Scratch files remain in this synthetic test directory.")
 edit("readFileSync as read,mkdtempSync,rmSync,readdirSync","readFileSync as read,readdirSync")
 return x.encode()
if __name__=='__main__':
 prior,base,browser,stage=map(Path,sys.argv[1:])
 assert stage.resolve()==stage and not stage.exists()
 stage.mkdir(mode=0o700)
 home=stage/'profile-w02';home.mkdir()
 src=stage/'dom.mjs'
 put(src,adapt(prior))
 run(stage,'node','--check',src)
 env={'HOME':str(home),'TMPDIR':str(stage)}
 result=run(stage,'node',src,base/NAME,browser,home,extra=env,timeout=85)
 report=json.loads(result.stdout)
 assert report['afterBrowserCloseIdentical']and report['record']['recorder']==REC
 save(stage/'dom.json',report)
 print('W02 Chromium DOM only',report['timer'],report['download'],report['exitChecks']['issueList'])
