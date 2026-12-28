"""Run a pinned R8-63 SSR probe. Inputs and rich traces stay private.
The short probe is the unchanged P0-124 control with additional stage counters.
A course run uses the M02-65 same-session controls.
"""
import sys,os,hashlib,json,subprocess,time
from pathlib import Path
assert __debug__
sha=lambda b:hashlib.sha256(b).hexdigest()
j=lambda p:json.loads(p.read_bytes())
def inventory(root):
 return {p.relative_to(root).as_posix():p.read_bytes() for top in root.iterdir() if top.name!='node_modules' for p in ([top] if top.is_file() else top.rglob('*')) if p.is_file()}
def rootsha(d):
 h=hashlib.sha256()
 for k,b in sorted(d.items()):h.update(k.encode()+b'\0'+b+b'\0')
 return h.hexdigest()
def sub(t,a,b):
 assert t.count(a)==1,(a,t.count(a))
 return t.replace(a,b)
def make(template,base,game,d,kind):
 a=j(base/'result.json')
 b=j(game/'result.json')
 check=rootsha(inventory(game/'coach'))
 assert check==b['source'] and rootsha(inventory(base/'coach'))==a['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
 assert sha((base/'manifest.json').read_bytes())==a['web']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
 d.mkdir()
 src=(template/'yard.mjs').read_text()
 driver=sha(src.encode())
 for k,h in [('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')]:
  raw=(template/k).read_bytes()
  assert sha(raw)==h
  (d/k).write_bytes(raw)
 flags=b['observed']['effective']
 change={k:v for k,v in flags.items() if k not in a['observed']['effective']}
 assert flags==a['observed']['effective']|change and all(k.startswith("VITE_WS_PRIVATE_P0_") and v=='1' for k,v in change.items())
 if a['source']!=check:
  src=sub(src,'source:"'+a["source"]+'"','source:"'+check+'"')
  if change:
   src=sub(src,'const flags = {','const flags = {\n  ...'+json.dumps({k[len("VITE_WS_"):]:v for k,v in change.items()})+',')
   src=sub(src,'const allow={','const allow={...'+json.dumps(change)+',')
 if kind=='short':
  assert driver=='af91c56bf14f6a49fcf179fe9cfee0fd39eca635bbe5b6a70b95d7d2b71bd47c'
  src=sub(src,"  const w=phys.world,stepWorld=w.step;", """  const perf127=[],read127=()=>[canvas.__p0SealedRead().queries,narrow127,canvas.__p0SealedRead().fullIndexes];
  let narrow127=0;
  const C127=globalThis.__r121.Collider.prototype,I127=C127.intersectsShape;
  C127.intersectsShape=function(...args){narrow127++;return I127.apply(this,args)};
  const w=phys.world,stepWorld=w.step;""")
  src=sub(src,"      const cpu0=process.threadCpuUsage(),time0=performance.now();", """      const pre127=read127();
      const cpu0=process.threadCpuUsage(),time0=performance.now();""")
  src=sub(src,"      scope121='ui';rail.updateUI();scope121='observe';observe();scope121='pose';","""      scope121='ui';
      const mid127=read127(),c127=process.threadCpuUsage(),t127=performance.now();
      rail.updateUI();
      const uiWall127=performance.now()-t127,ui127=process.threadCpuUsage(c127),post127=read127();
      perf127.push([ui127.user+ui127.system,Math.round(1000*uiWall127),...mid127.map((x,i)=>x-pre127[i]),...post127.map((x,i)=>x-mid127[i]),w.colliders.len(),canvas.__p0SolverRead().masked]);
      scope121='observe';observe();scope121='pose';""")
  src=sub(src,"  const tail=prev121();","""  const tail=prev121();
  flush('perf127.json',{rows:perf127,narrow:narrow127,stats:[canvas.__p0SealedRead(),canvas.__p0LocalRead(),canvas.__p0Guard53(),canvas.__p0SolverRead(),canvas.__p0DockSweepRead()]});""")
 elif kind in ('course','journey'):
  assert driver==dict(course='acc725e4f750a23f42652c158a565dacb682e312b54c88f397ba7e2f6b673544',
      journey='efeb5d2de179620147aad88c5cc8ebc640d020252eaa8d7d4ea6114817f75fba')[kind]
  ext=(template/'down65.mjs').read_bytes()
  assert sha(ext)=='e69c9ed081473e81f15b064866d0d1803be71b04d0a8fc86e59d85b8654930e8'
  (d/'down65.mjs').write_bytes(ext)
  src=sub(src,"      name: 'pinned-r8-world',","""      name: 'pinned-r8-world',
      transform(source,path) {
        if (path.endsWith('/src/physics.ts')) {
          assert(source.includes('export class Physics {'));
          return source.replace('export class Physics {','globalThis.__r127=R;export class Physics {');
        }
      },""")
  mark='  (await mod("world/sealed-cells")).armSealedCells(phys,canvas);'
  src=sub(src,mark,"""  const R127=globalThis.__r127,w127=phys.world,roster127=[];
  const inventory127={world:w127.colliders.len(),bodies:w127.bodies.len(),fixed:0,mesh:0,tri:0};
  w127.forEachCollider(c=>{
    roster127.push(c);
    if(!c.parent())inventory127.fixed++;
    if(c.shapeType()===R127.ShapeType.TriMesh){
      inventory127.mesh++;inventory127.tri+=c.indices().length/3;
    }
  });
  assert.equal(roster127.length,inventory127.world);
  const clocks127=[],qp127=w127.queryPipeline,update127=qp127.update;
  qp127.update=function(...args){
    const u=process.threadCpuUsage(),t=performance.now();
    try{return update127.apply(this,args)}
    finally{
      const y=performance.now()-t,c=process.threadCpuUsage(u);
      clocks127.push([report.ticks,Math.round(1000*y),c.user+c.system]);
    }
  };
"""+mark+"""
  inventory127.enabled=roster127.filter(c=>c.isEnabled()).length;
  inventory127.enabledStatic=roster127.filter(c=>c.isEnabled()&&!c.parent()).length;
  console.log('inventory',inventory127);
  let narrow127=0,solve127=0;
  const C127=R127.Collider.prototype,I127=C127.intersectsShape;
  C127.intersectsShape=function(...args){narrow127++;return I127.apply(this,args)};
  const perf127=[],read127=()=>{const s=canvas.__p0SealedRead();return [s.queries,narrow127,s.fullIndexes]};
  const snap127=()=>[canvas.__p0SealedRead(),canvas.__p0LocalRead(),canvas.__p0Guard53(),canvas.__p0SolverRead(),canvas.__p0DockSweepRead()];
  const init127=snap127();
  clocks127.length=0;""")
  src=sub(src,'worldSteps++;const t0=performance.now();try{return stepWorld.apply(this,args)}finally{solveWall=performance.now()-t0}',"""worldSteps++;
    const u=process.threadCpuUsage(),t0=performance.now();
    try{return stepWorld.apply(this,args)}finally{
      solveWall=performance.now()-t0;
      const c=process.threadCpuUsage(u);solve127=c.user+c.system;
    }""")
  src=sub(src,"      const cpu0=process.threadCpuUsage(),time0=performance.now();", """      const pre127=read127();
      const cpu0=process.threadCpuUsage(),time0=performance.now();""")
  src=sub(src,"      rail.updateUI();observe();","""      const mid127=read127(),c127=process.threadCpuUsage(),t127=performance.now();
      rail.updateUI();
      const uiWall127=performance.now()-t127,ui127=process.threadCpuUsage(c127),post127=read127(),s127=canvas.__p0SolverRead();
      perf127.push([ui127.user+ui127.system,Math.round(1000*uiWall127),...mid127.map((x,i)=>x-pre127[i]),...post127.map((x,i)=>x-mid127[i]),w.colliders.len(),s127.masked,solve127]);
      observe();""")
  src=sub(src,"  assert.equal(reads.checked,report.ticks);","""  assert.equal(reads.checked,report.ticks);
  const end127=snap127();
  assert.equal(clocks127.length,end127[0].fullIndexes-init127[0].fullIndexes);
  flush('clock123.json',{inventory:inventory127,clocks:clocks127,simulated:report.ticks/60});
  flush('perf127.json',{rows:perf127,narrow:narrow127,stats:end127,start:init127});""")
 else:raise ValueError(kind)
 (d/'yard.mjs').write_text(src)
 return dict(driver=sha(src.encode()),reference=driver,source=check,flags=change)
def run(base,game,template,inputs,seed,d,kind='short'):
 meta=make(template,base,game,d,kind)
 env=dict(HOME=str(d),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 root=game/'coach'
 meta.update(start=time.time(),loadStart=os.getloadavg())
 print('starting',d.name,meta,flush=True)
 with (d/'run.log').open('w') as f:
  q=subprocess.run(['nice','-n','10','node',d/'yard.mjs',root,base/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed],cwd=root,env=env,stdout=f,stderr=subprocess.STDOUT)
 meta.update(code=q.returncode,end=time.time(),loadEnd=os.getloadavg())
 (d/'meta.json').write_text(json.dumps(meta))
 print('end',d.name,round(meta['end']-meta['start'],1),(d/'run.log').read_text()[-600:],flush=True)
 q.check_returncode()
 assert meta['source']==rootsha(inventory(root))
if __name__=='__main__':
 run(*[Path(x).resolve() for x in sys.argv[1:7]],*sys.argv[7:])
