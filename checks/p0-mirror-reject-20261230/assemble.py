"""Prepare all three arms once. Reuse the actual 11-boundary WorldCore adapter. No inner timing."""
import os,json,re,sys,hashlib,subprocess,shutil
from pathlib import Path
assert __debug__
os.umask(0o077)
here=Path(__file__).resolve().parent
root,work,old,prior=map(lambda s:Path(s).resolve(),sys.argv[1:])
def sha(b):return hashlib.sha256(b).hexdigest()
def fixed(path,h):
 b=path.read_bytes();assert sha(b)==h,path.name
 return b.decode()
def once(s,x,y):
 assert s.count(x)==1,x
 return s.replace(x,y)
g=work/'guard'
fixed(g/'guard.json','d87774a7cd5c8a15d7165515134ec867056c63bbdcd4c99d07d28e278f91a3bd')
fixed(g/'private.json','bcbaf47b1df2b317092c29c57eef9bca1c29aef55ebad73e19f073fad42562ef')
fixed(g/'census.json','6d476a7b5b1df2d86febc275b66279664029be80b43276aaca3ed506e7cb1142')
types=json.loads((g/'types.json').read_bytes())
assert types['strict'] and types['diagnostics']==0 and types['candidate']==sha((g/'src/nature.ts').read_bytes())=='dfb42e14a780fdbb886bcd495eb4ce221fc80f5bea73f15b77b0b22030b37bc7'
fixed(work/'visual/pixels.json','8ad0bb84362cdae0dc9a08b809a9446b546102c76fc7e31a5886f1221cfc7b9a')
ref=fixed(prior/'probe.mjs','28e86f40d7e3cfb9460fd175ac0d3907a7930821b6760a0d4649b3df63fb3eda')
inspection=ref[ref.index('const digestCache='):ref.index('function meters()')]
assert inspection.count('function inspect(')==1
check=old/'check'
driver=fixed(check/'short.ts','dbecf24adb6c5664614d46751191e0bfafc88950f11b918a9ea40f64121d7d29')
assert 'tripRecorder'not in driver and '"mode": "A"' in driver
prefix=(check/'prefix').read_text()
assert prefix==(old/'fixture/prefix').read_text() and 'VITE_WS_PRIVATE_K_'not in prefix
norm=re.sub(r'const base=\{.*?\},\{web,disk,flora\}=base;','const base=!HERE!,{web,disk,flora}=base;',prefix)
assert sha(norm.encode())=='fb2af988ed505df30c0c9c15e63c6d76b9691ea7e52f5441cb946c39d5b951a2'
fixed(check/'bindings.ts','e0c75c4e2073d37857e3726fc6420da639f329f105ce23016ec4cfde49b44900')
meter='src/cartography/m02-full-world-perf.local.ts'
assert (root/meter).read_bytes()==(check/meter).read_bytes()
fixed(root/meter,'2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e')
# The meter, simulation, controls, map and frame function remain the original ones.
driver=once(driver,'   const stamp=performance.now()','   const sampleMemory=memory()\n   const stamp=performance.now()')
driver=once(driver,'   rows[n].snapshotUs=wall()-observer','   rows[n].snapshotUs=wall()-observer\n   observeWorld(n,camera,sampleMemory)')
driver=once(driver,' console.log(\'pass\',summary.initial',' runWindows(scene,camera,eco,grass,cpu,wall)\n const afterReplay=sealed();guard(afterReplay);assert.equal(afterReplay.steps,check.steps);assert.equal(afterReplay.queries,check.queries)\n console.log(\'pass\',summary.initial')
driver=once(driver,'await withHost(null,null,run,','hook(probe)\nawait withHost(null,null,run,')
assert driver.split('  function render(now: number)')[1].split(' const timed=')[0]==(check/'short.ts').read_text().split('  function render(now: number)')[1].split(' const timed=')[0]
for name in ['A1','B','A2']:
 d=work/name;d.mkdir()
 (d/'node_modules').symlink_to(root/'node_modules',target_is_directory=True)
 (d/meter).parent.mkdir(parents=True)
 for k in ['clock.node','bindings.ts',meter]:shutil.copyfile(check/k,d/k)
 for k in ['private.json','census.json']:shutil.copyfile(g/k,d/k)
 pre=prefix
 if name=='B':
  shutil.copyfile(g/'src/nature.ts',d/'src/nature.ts')
  pre=once(pre,'define:{__WS_PRIVATE_CREEK__:','define:{"import.meta.env.VITE_WS_PRIVATE_K_REJECT":JSON.stringify("1"),__WS_PRIVATE_CREEK__:')
 probe=once((here/'observers.mjs').read_text(),'/* ARM */',json.dumps(name))
 (d/'prefix').write_text(pre+'\n'+inspection+'\n'+probe)
 (d/'driver.ts').write_text(driver)
 subprocess.run(['node','-e',"""
const ts=require('typescript'),fs=require('node:fs')
const r=ts.transpileModule(fs.readFileSync('driver.ts','utf8'),{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
if(r.diagnostics.length)throw Error(JSON.stringify(r.diagnostics).slice(0,450))
fs.writeFileSync('driver.mjs',fs.readFileSync('prefix','utf8')+'\\n'+r.outputText)
"""],cwd=d,check=True)
 subprocess.run(['node','--check',d/'driver.mjs'],check=True)
 print(name,sha(driver.encode()),sha((d/'driver.mjs').read_bytes()))
