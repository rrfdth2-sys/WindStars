"""Replay 850c5978 under a serial landing probe. Overlay timers in memory only."""
import hashlib,json,os,sys
from pathlib import Path
assert __debug__
os.umask(0o077)
probe=Path(__file__).resolve().parent
prev=probe.parent/'p0-mobile-fixed-20261230'
def checked(path,digest):
 raw=path.read_bytes()
 assert hashlib.sha256(raw).hexdigest()==digest,path.name
 return raw.decode()
def edit(code,a,b):
 assert code.count(a)==1,a[:100]
 return code.replace(a,b)
runner=checked(prev/'run.py','302bad7a7d750bba6bcf879f0a98887de9bba68876b014130a5a407ba2b0dda3')
for name,digest in {
 'watch.mjs':'598162c16d41f188a600272193debde506c72cddb059ccfaa0e875f1df16017a',
 'candidate.py':'0b794c8162e4e87111427a0160c2886add3cf0c409f6c44ff51e80b95a4273c1',
 'changes.json':'64e4dad325c8f6afc7691ea41bb0310154540ab5b42c45f33e3d7dad658d87a1'
}.items():checked(prev/name,digest)
def observe(root,s):
 rail='src/cartography/m02-dual-entry.ts'
 sealed='src/world/sealed-cells.ts'
 r=checked(root/rail,'3e648f231be4990e073760334a2f01b618963c5ec1fdc880d060d464e70ceb16')
 r=edit(r,'yardSeatBusy=dispatch.busy;',"""globalThis.__p0LandingTap(dispatch,'tick','yard');
      globalThis.__p0LandingTap(state,'tick','services');
      yardSeatBusy=dispatch.busy;""")
 c=checked(root/sealed,'95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5')
 for old,tag in [('guard.close()','closeGuard'),('protect(plan.handles,guard.coverage())','protect'),('if(armed&&!edit)retire()','retire')]:
  prefix='if(armed&&!edit)' if tag=='retire' else ''
  c=edit(c,old,prefix+"globalThis.__p0LandingTime('"+tag+"',()=>"+old[len(prefix):]+")")
 s=edit(s,'const observe={name:"profile"', 'Object.assign(staged,'+json.dumps({rail:r,sealed:c})+');\nconst observe={name:"profile"')
 s=edit(s,'// Timing boundaries only,', (probe/'landing.mjs').read_text()+'\n// Timing boundaries only,')
 s=edit(s,"   const wall=key+'Wall'", "   const stop=performance.now();span(key,begin,stop)\n   const wall=key+'Wall'")
 s=edit(s,"Math.round((performance.now()-begin)*1000)", "Math.round((stop-begin)*1000)")
 s=edit(s," const startWall=performance.now(),startCPU=tickCPU()", " observeLanding(w,phys,game)\n const startWall=performance.now(),startCPU=tickCPU()")
 s=edit(s,"  const wall=performance.now(),start=tickCPU()", "  const stamp=beginStep(p),wall=performance.now(),start=tickCPU()")
 s=edit(s,"  p.cpu=tickCPU()-start;p.wall=Math.round(1000*(performance.now()-wall))",
  "  p.cpu=tickCPU()-start;p.t=Math.round(wall*1000);p.end=nowUS();p.wall=p.end-p.t;p.n=ticks.length+1;endStep(p,stamp)")
 s=edit(s," function finish(){"," async function finish(){")
 s=edit(s,"  const data={...dumpFrames(),","  await finishObs()\n  const data={...dumpFrames(),")
 # Keep the original 114-step entrance and 32-step destination observation.
 # Revisit the same layer from an ordinary surface destination by its real menu.
 cut=s.index(" mark('crystal')\n phase='caveWalk'")
 return s[:cut]+""" mark('crystal')
 travel("L0","site-5")
 mark('return')
 travel("L-1","windstars.base.strata.crystal")
 mark('repeat')
 log('done')
 assert.equal(ticks.length,213)
 await finish()
}
await withHost(null,null,run,'tour')
"""
assert os.sched_getaffinity(0)=={8}
sys.path.insert(0,str(prev))
runner=edit(runner,'out.mkdir()','s=observe(root,s)\nout.mkdir()')
exec(compile(runner,'checked-mobile-runner.py','exec'),dict(__file__=str(prev/'run.py'),observe=observe))
