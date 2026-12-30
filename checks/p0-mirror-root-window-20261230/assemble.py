"""Assemble a single, hash-pinned 22-tick native driver. A1, B, A2 use separate processes."""
import os,sys,json,hashlib,subprocess,re,shutil
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
root,w,check,prior=map(lambda p:Path(p).resolve(),sys.argv[1:])
assert root!=w and root not in w.parents and not (w/'A1.attempt').exists()
def pin(p,d):
 b=p.read_bytes();assert hashlib.sha256(b).hexdigest()==d,p.name
 return b.decode()
def once(s,k,r):
 assert s.count(k)==1,k
 return s.replace(k,r)
meta=json.loads(pin(w/'types.json','c890711414bb61b1ed9205f3fde7c0f57c702f33b89944c654446fac988e0c9b'))
pin(w/'guards.json','8d80ee65a9b3aa6c3423050a877a1ef2f73870d3072ae376d743e14167809aa9')
window=json.loads(pin(w/'window.json','ee9d39a8d747f30ed6cb6d70e72d847551ef7ee2c81bc7ea4884518e69d3cad7'))
assert window['pin']==meta['pin'] and window['profile']==meta['profile'] and window['epoch']==meta['epoch']
for k,d in meta['original'].items():
 pin(root/k,d);pin(w/k,meta['candidate'][k])
prefix=(check/'prefix').read_text()
norm=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;','const base=!HERE!,{web,disk,flora}=base;',prefix)
assert hashlib.sha256(norm.encode()).hexdigest()=='fb2af988ed505df30c0c9c15e63c6d76b9691ea7e52f5441cb946c39d5b951a2'
assert prefix.rstrip()==(w/'prefix').read_text().rstrip()
pin(w/'bindings.ts','e0c75c4e2073d37857e3726fc6420da639f329f105ce23016ec4cfde49b44900')
assert (w/'clock.node').read_bytes()==(check/'clock.node').read_bytes()
meter='src/cartography/m02-full-world-perf.local.ts'
pin(root/meter,'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e')
assert (root/meter).read_bytes()==(check/meter).read_bytes()
(w/meter).parent.mkdir(exist_ok=True,parents=True);shutil.copyfile(check/meter,w/meter)
ref=pin(prior/'probe.mjs','28e86f40d7e3cfb9460fd175ac0d3907a7930821b6760a0d4649b3df63fb3eda')
inspection=ref[ref.index('const digestCache='):ref.index('function meters()')]
assert inspection.count('function inspect(')==1
prefix=once(prefix,'define:{__WS_PRIVATE_CREEK__:',"""define:{...(candidateOn?{
      "import.meta.env.VITE_WS_PRIVATE_K_ROOT_WINDOW":JSON.stringify("1"),
      "import.meta.env.VITE_WS_PRIVATE_K_ROOT_PROFILE":JSON.stringify(meta15.profile),
      "import.meta.env.VITE_WS_PRIVATE_K_ROOT_EPOCH":JSON.stringify(meta15.epoch)}:{}),__WS_PRIVATE_CREEK__:""")
driver=orig=pin(check/'short.ts','dbecf24adb6c5664614d46751191e0bfafc88950f11b918a9ea40f64121d7d29')
assert '"mode": "A"' in orig and 'tripRecorder' not in orig
driver=once(driver,'  const main=read("src/main.ts","utf8"),',''' const archive15=candidateOn?(await mod('nature')).archiveFor(scene):undefined
 assert.equal(!!archive15,candidateOn)
 attachReader15(mark15)
 const main=candidateOn?here("src/main.ts"):read("src/main.ts","utf8"),''')
driver=once(driver,'androidPreviewScope,view}){','androidPreviewScope,view,archive15,quality}){')
driver=once(driver,' install({world,chooseLanding,',' install({archive15,quality:2,world,chooseLanding,')
driver=once(driver,'total=18','total=22')
driver=once(driver,'   const stamp=performance.now()',"""   mark15('start'+n)
   const stamp=performance.now()""")
driver=once(driver,'   rows[n].snapshotUs=wall()-observer','   rows[n].snapshotUs=wall()-observer\n   observe15(n,scene,camera)')
driver=once(driver,'     paused++',"""     paused++
     mark15('pause'+paused)""")
driver=once(driver," el('map').click()"," mark15('map')\n el('map').click()\n mark15('mapDone')")
driver=once(driver," const dest=selectDest("," mark15('tab')\n const dest=selectDest(")
driver=once(driver,' await pause(5)',""" episode15=archive15?.current
 mark15('tabDone')
 await pause(5)""")
driver=once(driver,' const anchor=last,'," mark15('click')\n const anchor=last,")
driver=once(driver,' const endCpu=cpu(),done=wall(),after=sealed()',""" const endCpu=cpu(),done=wall(),after=sealed()
 mark15('confirmed')""")
driver=once(driver,' const check=sealed()',""" const arrived=sealed()
 assert(phys.grounded&&place().region==='辉晶洞窟')
 const drag=(x,type)=>canvas['on'+type]({clientX:320+x,clientY:165,pointerId:21,pointerType:'touch',button:0,type})
 drag(0,'pointerdown');drag(400,'pointermove')
 await worldTick();await worldTick()
 drag(0,'pointermove');drag(0,'pointerup')
 await worldTick();await worldTick()
 const check=sealed()
 mark15('final')""")
driver=once(driver," flush('raw.json',{summary,rows})",""" flush(arm15+'.raw.json',{summary,rows})
 const simple=x=>({steps:x.steps,queries:x.queries,active:x.active,total:x.total,buffers:x.buffers.map(Boolean)})
 await finish15(scene,archive15,simple(arrived),simple(check))""")
driver=once(driver,'post.length===1&&post[0].ownerSteps===rows[17].step1','post.length===5&&post.every((x,i)=>x.ownerSteps===rows[i+17].step1)')
driver=once(driver,'await withHost(null,null,run,','hook15(probe)\nawait withHost(null,null,run,')
def render(x):return x.split('  function render(now: number)')[1].split(' const timed=')[0]
assert render(driver)==render(orig)
assert 'await pause(5)' in driver and driver.count('await sleep(')==orig.count('await sleep(')
(w/'host').write_text('\n'.join([prefix,inspection,(here/'io.mjs').read_text(),(here/'observers.mjs').read_text()]))
(w/'engine.ts').write_text(driver)
subprocess.run(['node','-e',"""
const fs=require('node:fs'),ts=require('typescript')
const code=ts.transpileModule(fs.readFileSync('engine.ts','utf8'),{reportDiagnostics:true,
 compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
if(code.diagnostics.length)throw Error(JSON.stringify(code.diagnostics).slice(0,380))
fs.writeFileSync('engine.mjs',fs.readFileSync('host','utf8')+'\\n'+code.outputText)
"""],cwd=w,check=True)
subprocess.run(['node','--check',w/'engine.mjs'],check=True)
print('Assembly passed, pinned map and loop. No timing run started.')
