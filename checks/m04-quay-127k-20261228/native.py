"""Run in a new isolated directory using the original M03 host. Never copy a game or profile to the evidence directory."""
from pathlib import Path
import sys,os,json,hashlib,subprocess,shutil
assert __debug__
here=Path(__file__).resolve().parent
base='572114b3de2a4056110772acecb389cb04c9700f63aa1541c565640d00f81c85'
def digest(root):
 h=hashlib.sha256()
 fs=sorted(str(f.relative_to(root)) for t in root.iterdir() if t.name!='node_modules' for f in ([t] if t.is_file() else t.rglob('*')) if f.is_file())
 assert len(fs) in (854,856)
 for i in fs:h.update(i.encode()+b'\0'+(root/i).read_bytes()+b'\0')
 return h.hexdigest()
def run(h,d,a,inputs,seed,out,control=None):
 os.umask(0o077)
 assert len(os.sched_getaffinity(0))==1 and os.getpriority(os.PRIO_PROCESS,0)==19 and os.sched_getscheduler(0)==os.SCHED_IDLE
 for k,expected in [('yard.mjs','4d42d4c0cd709b3627e83cdfa280f0672afc01230bf24355b54b53ea3a158744'),('host.ts','ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'),('input.json','490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6')]:
  assert hashlib.sha256((h/k).read_bytes()).hexdigest()==expected
 root=d/'coach'
 expected=digest(root)
 assert expected==json.loads((d/'result.json').read_bytes())['source']
 guided=expected!=base
 if guided:assert expected==json.loads((here/'stage.json').read_bytes())['candidate']
 src=(h/'yard.mjs').read_text()
 def sub(first,last,insert):
  nonlocal src
  a=src.index(first);b=src.index(last,a+1);src=src[:a]+insert+'\n'+src[b:]
 def one(x,y):
  nonlocal src
  assert src.count(x)==1,x
  src=src.replace(x,y)
 sub('const report = {lane,caseName:', '  scope: field','const report = {lane,caseName:"quay",source:"'+expected+'",changes:{},guided:'+str(guided).lower()+',')
 sub('  // One fixture at the measured exit', '  const seed=JSON.stringify(seedData);',"""  const destination=[0,(await mod("land")).ground(0,115),115];
  seedData.position={region:"windstars.base.site.meadow",layer:"L0",xyz:[0,0,0],yaw:0};
  seedData.prefs.quality=2;
  report.scope="Joint K at original meadow. Isolated synthetic v2 copy. No renderer or device.";
  const messages=[];let goodWeather=true;""")
 one('  const save = () => {','  const save = () => {\n    counter.persist()')
 sub('  const guide=(await mod("preview/m04-tour/guide"))','  assert.deepEqual(counts(),beforeRidge);',(here/'counter.mjs').read_text())
 one('      school.tick(step,game.p,quality);','      school.tick(step,game.p,quality);\n      if(!carried)onCollect()')
 one("const base = field ? source","const base = true ? source")
 one("let row={n,x:p.x","let row={n,stars:counter.found.length,star4:+counter.found.includes(3),quay:+copy.book.data.visits.includes('windstars.base.trail.quay'),x:p.x")
 one("      const carried=io.simulate(step);", """      if(report.ticks%60===0||report.ticks===1089){
        const list=phys.props.map(({body},i)=>{
          const p=body.translation(),v=body.linvel()
          return [i,Math.hypot(v.x,v.y,v.z),p.x,p.y,p.z]
        }).sort((a,b)=>b[1]-a[1])
        append(local('moving.local.jsonl'),JSON.stringify([report.ticks,list.slice(0,3)])+'\\n')
      }
      const carried=io.simulate(step);""")
 ledger='assert(n===worldSteps&&n===a.steps-begin.steps&&n===s.steps&&n===s.restored&&s.bypass===0&&s.remaining===s.masked)'
 one(ledger,ledger[:-1]+',JSON.stringify({n,worldSteps,delta:a.steps-begin.steps,s,g,p:game.p.toArray()}))')
 one('gap=p.distanceTo(highP)','gap=p.distanceTo(start73)')
 script=(here/'play.mjs').read_text()
 if control:
  assert not guided and control==here/'hold-input.json'
  script=script.split('if(!report.guided){')[0]+"""
 const events=JSON.parse(here("hold-input.json"))
 while(report.ticks<1090){
   for(const [n,k,on] of events.keys)if(n===report.ticks)key72(k,on)
   for(const [n,x,y,kind] of events.stick)if(n===report.ticks)stick75(x,-y,kind)
   tick()
 }
 assert.fail("Expected HOLD did not reproduce on original K")
 """
 sub('const endTest=(complete)=>','} catch (e) {\n  console.error(e.stack?',script)
 assert src.count('game.warp(')==1 and 'game.warp=()=>assert.fail' in src and 'phys.warp=()=>assert.fail' in src
 for x in ('__inject','setTranslation(','setEnabled(','setNextKinematic','shaft.request(','control.command(','.box(','transform(src,id)','setVelocity(','game.p.set(','game.p.copy(','game.p.add('):assert x not in src,x
 out.mkdir()
 for k in ('input.json','host.ts'):shutil.copyfile(h/k,out/k)
 (out/'yard.mjs').write_text(src)
 shutil.copyfile(here/'survey.json',out/'survey.json')
 if control:shutil.copyfile(control,out/'hold-input.json')
 cmd=['node','--v8-pool-size=1',out/'yard.mjs',root,a/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed]
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 with (out/'run.log').open('x') as log:
  p=subprocess.run(cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=660)
 assert digest(root)==expected
 print((out/'run.log').read_text()[-950:])
 if control:
  log=(out/'run.log').read_text()
  assert p.returncode==1 and 'FINISH HOLD 1090 {' in log and 'out-of-domain-or-motion' in log
  print('Reproduced earlier HOLD on joint K')
  return
 p.check_returncode()
 assert json.loads((out/'complete.local.json').read_bytes())['state']=='ROUND_TRIP'
if __name__=='__main__':run(*(Path(x).resolve() for x in sys.argv[1:]))
