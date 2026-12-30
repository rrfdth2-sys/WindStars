"""Build three tiny observation adapters from the pinned native WorldCore harness. No app source writes."""
import json,sys,os,hashlib,shutil,subprocess
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
os.umask(0o077)
here=Path(__file__).resolve().parent
stock,variant,prior,eco,out=[Path(p).resolve()for p in sys.argv[1:]]
assert not out.exists() and all(not out.is_relative_to(d)for d in (stock,variant,prior,eco))
sha=lambda b:hashlib.sha256(b).hexdigest()
pin=lambda f:sha(f.read_bytes())
def inventory(root):
 d={f.relative_to(root).as_posix():f for f in root.rglob('*') if f.is_file()and 'node_modules'not in f.relative_to(root).parts}
 h=hashlib.sha256()
 for k,v in sorted(d.items()):h.update(k.encode()+b'\0'+v.read_bytes()+b'\0')
 return h.hexdigest(),d
files={'short.ts':'dbecf24adb6c5664614d46751191e0bfafc88950f11b918a9ea40f64121d7d29',
 'prefix':'239296bde5949e17531ef7dd4bfa7dc7835c533a7db865d7e8cc0e6c6282b3bc',
 'bindings.ts':'e0c75c4e2073d37857e3726fc6420da639f329f105ce23016ec4cfde49b44900',
 'clock.node':'7be82d604531e5c49b2262884d1797522c7147eb477398c4424be8d1a5ca7228',
 'config.json':'c30b3b68e613645cbeb020f5a0e74bea2019f58820422c8921aa82c788ef1148'}
assert all(pin(prior/k)==v for k,v in files.items())
assert pin(eco/'checked.json')=='2dc4e3f4bc9f74ba0370f6681de0085b3598cfb2bb934a497dc6373e3478ada5'
c=json.loads((eco/'checked.json').read_bytes())
assert c['patch']==pin(eco/'eco.patch')
tree,a=inventory(stock);other,b=inventory(variant)
assert tree==c['source'] and other==c['variant'] and len(a)==len(b)==861 and a.keys()==b.keys()
assert [k for k in a if pin(a[k])!=pin(b[k])]==['src/eco.ts']
assert pin(a['src/eco.ts'])==c['stock'] and pin(b['src/eco.ts'])==c['candidate']
pins=json.loads((eco/'receipt.json').read_bytes())['sourcePins']
assert all(pin(a[k])==v for k,v in pins.items())
meter='src/cartography/m02-full-world-perf.local.ts'
assert pin(prior/meter)==pins[meter]
base=(prior/'short.ts').read_text()
for t in ['selected&&!selected.disabled','dest.click()',"""selectDest('L-1','windstars.base.strata.crystal')""","assert.equal(step,1/60)","eco(camera.position.x, camera.position.z, quality);","guard(check)"]:assert t in base,t
assert 'WorldCore(scene,phys' in (prior/'prefix').read_text()
src=base
changes=[]
def replace(before,after):
 global src
 assert src.count(before)==1,before[:90]
 src=src.replace(before,after)
 changes.append((before,after))
replace('let replacements=0',(here/'probe.ts.in').read_text()+'\nlet replacements=0')
replace(" if(!id.endsWith('/src/cartography/m02-full-world-perf.local.ts'))return null",
 " if(!id.endsWith('/src/cartography/m02-full-world-perf.local.ts'))return observeFile(source,id)")
replace(" const sealed=()=>canvas.__p0SealedRead()", (here/'inspect.ts.in').read_text()+'\n const sealed=()=>canvas.__p0SealedRead()')
replace('school.draw(camera.position,quality);cut(6);','school.draw(camera.position,quality);edge("in",offset/stride);cut(6);')
replace('quality);cut(7);','quality);cut(7);edge("out",offset/stride);')
replace('   const stamp=performance.now()','   edge("start",n)\n   const stamp=performance.now()')
replace('   const row=timed(stamp)','   const row=timed(stamp)\n   edge("end",n)')
replace('   rows[n].snapshotUs=wall()-observer','   rows[n].snapshotUs=wall()-observer\n   inspectGrid(n)')
replace(' last=performance.now()',' write(local("sampling"),"start")\n last=performance.now()')
replace(" flush('raw.json',{summary,rows})"," flush('raw.json',{summary,rows})\n finishInspection()")
clean=src
for old,new in reversed(changes):
 assert clean.count(new)==1
 clean=clean.replace(new,old)
assert clean==base
assert src.count('await worldTick()')==base.count('await worldTick()')
assert all(w not in src for w in ['global.gc(','--expose-gc','setFlagsFromString'])
out.mkdir(parents=True)
for label,root,digest in [('A1',stock,tree),('B',variant,other),('A2',stock,tree)]:
 run=out/label
 (run/meter).parent.mkdir(parents=True)
 (run/'node_modules').symlink_to(stock/'node_modules',target_is_directory=True)
 for f in [meter,'prefix','bindings.ts','clock.node']:shutil.copyfile(prior/f,run/f)
 runPins={**pins,'src/eco.ts':pin(root/'src/eco.ts')}
 meta=dict(label=label,root=digest,pins=runPins,privateFiles=files,patch=c['patch'],observer=sha(src.encode()),stripped=sha(clean.encode()))
 (run/'run-config.json').write_text(json.dumps(meta,indent=1)+'\n')
 (run/'measured.ts').write_text(src)
 subprocess.run(['node','-e',"""
 const ts=require('typescript'),fs=require('fs')
 const r=ts.transpileModule(fs.readFileSync('measured.ts','utf8'),{reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}})
 if(r.diagnostics.length)throw Error(JSON.stringify(r.diagnostics).slice(0,420))
 fs.writeFileSync('measured.mjs',fs.readFileSync('prefix','utf8')+'\\n'+r.outputText)
 """],cwd=run,check=True)
 subprocess.run(['node','--check','measured.mjs'],cwd=run,check=True)
 print(label,digest,pin(run/'measured.mjs'))
assert len({pin(out/k/'measured.mjs')for k in ['A1','B','A2']})==1
