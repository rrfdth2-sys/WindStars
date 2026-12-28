"""M03 private SSR. Reuse a SHA-checked M02-75 host, never its game tree or recall patch."""
from pathlib import Path
import sys,os,json,hashlib,subprocess,shutil,time
assert __debug__
here=Path(__file__).resolve().parent
def digest(root):
 h=hashlib.sha256()
 files=sorted(str(f.relative_to(root)) for top in root.iterdir() if top.name!='node_modules' for f in ([top] if top.is_file() else top.rglob('*')) if f.is_file())
 assert len(files)==854
 for i in files:h.update(i.encode()+b'\0'+(root/i).read_bytes()+b'\0')
 return h.hexdigest()
def run(h,d,a,inputs,seed,out,cmds):
 os.umask(0o077)
 assert len(os.sched_getaffinity(0))==1 and os.getpriority(os.PRIO_PROCESS,0)==19 and os.sched_getscheduler(0)==os.SCHED_IDLE
 for k,expected in [('yard.mjs','b4ab8273b6c42bce690e73d679c49eeb683ac6809aef5930f5d7b8f5e19a25b3'),('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')]:
  assert hashlib.sha256((h/k).read_bytes()).hexdigest()==expected
 root=d/'coach'
 expected=digest(root)
 assert expected==json.loads((d/'result.json').read_bytes())['source']
 clean=expected=='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
 if not clean: assert expected==json.loads((here/'stage.json').read_bytes())['candidate']
 src=(h/'yard.mjs').read_text()
 def sub(first,last,insert):
  nonlocal src
  a=src.index(first);b=src.index(last,a+1)
  src=src[:a]+insert+src[b:]
 def one(x,y):
  nonlocal src
  assert src.count(x)==1,x
  src=src.replace(x,y)
 sub('const report = {lane,caseName:', '  scope: field','const report = {lane,caseName:"surface",source:"'+expected+'",changes:{},guided:'+str(not clean).lower()+',\n')
 sub('  const originStation=', '  const seed=JSON.stringify(seedData);',"""  // One fixture at the measured exit of step 2289. Offsets relative to the stock meadow origin.
  const destination=[-86.00006866455078,9.29403938293457,-87.43472290039062];
  const datum=[0,(await mod('land')).ground(0,115),115];
  seedData.position={region:"windstars.base.site.meadow",layer:"L0",xyz:destination.map((x,i)=>x-datum[i]),yaw:0};
  report.scope="K native, isolated synthetic normal restore at M02-75 ore-upper. Original Rapier and input callbacks. No GPU.";
  const messages=[];let goodWeather=true;
""")
 one('const start=world.restore(initial);assert(start&&phys.canStand(start));',"""const start=world.restore(initial);
    assert(start&&phys.canStand(start)&&start.distanceTo(new V(...destination))<.04,JSON.stringify({site:world.locate(new V(...destination),0),start}));""")
 one('  append(...nodes) {','  append(...nodes) { (this.parts??=[]).push(...nodes);')
 one('  prepend() {}','  prepend(...args) {(this.parts??=[]).unshift(...args)}')
 one('snapshot().collected.length},noop);','snapshot().collected.length},text=>messages.push([report.ticks,text]));')
 one('if(n<=452)assert(a.active===106)','// The exit is in a different streaming cell. Keep the ledger relative to its own initial count.')
 one('assert(a.active===106+a.wokenHandles-a.retiredHandles', 'assert(a.active===begin.active+(a.wokenHandles-begin.wokenHandles)-(a.retiredHandles-begin.retiredHandles)')
 one("t.fault===(userStop75?'user-stop':'')","t.fault===''")
 sub('const finish72=()=>','const {planWay,wayGoals,wayNodes}',"")
 sub('const foot73=()=>','const ore75=phys.carriers.',"")
 sub('const sample75=()=>','const stand75=()=>',(here/'observe.mjs').read_text()+'\n')
 sub("at75('access','arrival')",'const stick75=',"")
 sub('const highReady75=()=>','} catch (e) {\n  console.error(e.stack?',(here/'surface.mjs').read_text()+'\n')
 assert src.count('game.warp(')==1 and 'game.warp=()=>assert.fail' in src and 'phys.warp=()=>assert.fail' in src
 for x in ('__inject','__before121','setTranslation(','setEnabled(','setNextKinematic','shaft.request(','control.command(','.box(','transform(src,id)','setVelocity(','game.p.set(','game.p.copy(','game.p.add('):assert x not in src,x
 out.mkdir()
 for k in ('input.json','host.ts'):shutil.copyfile(h/k,out/k)
 (out/'yard.mjs').write_text(src)
 (out/'commands.jsonl').write_bytes(cmds.read_bytes())
 cmd=['node','--v8-pool-size=1',out/'yard.mjs',root,a/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed]
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 with (out/'run.log').open('x') as log:
  p=subprocess.run(cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=1080)
 assert digest(root)==expected
 print((out/'run.log').read_text()[-1300:])
 p.check_returncode()
 assert json.loads((out/'complete.local.json').read_bytes())['state']=='AT_STATION'
if __name__=='__main__':run(*(Path(x).resolve() for x in sys.argv[1:]))

