"""Stock mobile input, no address reuse. Overlay timings or the isolated range predicate."""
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
mode=sys.argv[4]
assert mode in ('detail','tape','A','B')
# Always start from the actual stock tree. No address overlay.
sys.argv[4]='A'
from detail import details
def observe(root,s):
 for part,sha in {
  'solver-regions':'9ce5fc0ae30b6f565b2e2e32fcc190301419c47f73e2b0d8b185627d0653b376',
  'dock-sweep':'95544fe480c8653e984704e6847b9cb9256aa06a6223078a5347bac07d530456',
  'sealed-cells':'95dcb6f92f88a86e00f3708e7f5439bb0253c1d11c46de6f819c2f8cb73987c5'
 }.items():checked(root/'src/world'/(part+'.ts'),sha)
 assert 'VITE_WS_PRIVATE_P0_MOTION_ADDRESSES' not in s
 extra={}
 if mode=='detail':extra=details(root,edit)
 if mode=='tape':
  key='src/world/sealed-cells.ts'
  c=(root/key).read_text()
  c=edit(c,'      const rr=r*r+1e-7;',"""      const rr=r*r+1e-7;
      globalThis.__tape(cells,x,y,z,X,Y,Z,rr,speed);""")
  extra[key]=c
  s=edit(s,'// Timing boundaries only,',"""const historyTape={frames:[],boxes:null}
globalThis.__tape=(cells,...values)=>{
 if(!account)return
 historyTape.boxes??=cells.map(({min,max})=>[...min,...max])
 const n=ticks.length+1
 if(historyTape.frames.at(-1)?.n!==n){
  historyTape.frames.push({n,live:cells.map(c=>+c.live).join(''),samples:[]})
 }
 historyTape.frames.at(-1).samples.push(values)
}
// Timing boundaries only,""")
  s=edit(s,"  flush('profile.json',data)","  flush('private-sweeps.json',historyTape)\n  flush('profile.json',data)")
 if mode=='B':
  from partial import trial
  extra,flag=trial(root,edit)
  s=edit(s,'const flags={','const flags={'+json.dumps(flag)+':"1",')
 s=edit(s,'const observe={name:"profile"', 'Object.assign(staged,'+json.dumps(extra)+');\nconst observe={name:"profile"')
 s=edit(s,'// Timing boundaries only,',(probe/'monitor.mjs').read_text().replace('__DETAIL__',json.dumps(mode=='detail'))+'\n// Timing boundaries only,')
 s=edit(s,'    return await run({...context,beforeArm','    swArm(R,phys.world)\n    return await run({...context,beforeArm')
 s=edit(s,'  const wall=performance.now(),start=tickCPU()','  const snap=swRead(),wall=performance.now(),start=tickCPU()')
 s=edit(s,'  p.cpu=tickCPU()-start;p.wall=Math.round(1000*(performance.now()-wall))','''  p.cpu=tickCPU()-start;p.t=Math.round(1000*wall);p.end=Math.round(1000*performance.now());p.wall=p.end-p.t
  const post=swRead();p.ready=Math.round((post[1]-snap[1])/1000)''')
 s=edit(s,' function finish(){',' async function finish(){')
 s=edit(s,'  const data={...dumpFrames(),','  await swFinish()\n  const data={...dumpFrames(),')
 s=edit(s,'\n finish()\n','\n await finish()\n')
 return s
assert os.sched_getaffinity(0)=={8}
sys.path.insert(0,str(prev))
runner=edit(runner,'out.mkdir()','s=observe(root,s)\nout.mkdir()')
runner=edit(runner,'arm=which','arm=mode')
runner=edit(runner,'print(which,','print(mode,')
exec(compile(runner,'checked-mobile-runner.py','exec'),dict(__file__=str(prev/'run.py'),observe=observe,mode=mode))
