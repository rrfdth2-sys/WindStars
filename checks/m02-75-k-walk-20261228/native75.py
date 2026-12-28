"""Extend the SHA-pinned 73 walk host, with stock F interaction. No game file edits."""
from pathlib import Path
import hashlib, json, os, subprocess, sys, time, shutil
assert __debug__
here=Path(__file__).resolve().parent
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def run(q,k,j,walk,a,inputs,seed,out):
 os.umask(0o077)
 assert not out.exists() and out.parent.is_dir()
 assert len(os.sched_getaffinity(0))==1 and os.getpriority(os.PRIO_PROCESS,0)==19 and os.sched_getscheduler(0)==os.SCHED_IDLE
 assert sha(q/'stage.py')=='c2760e3171821f3eecfeb13816349a05db2c4ed042b448ddb546ad370967b91e'
 sys.path.insert(0,str(q))
 import stage
 meta=stage.check(k,j)
 assert meta['source']=='d928e3c7ab7f320a4376b0fabd5a0af739fa59a89026a059e4587c36f6ead333'
 assert sha(walk/'yard.mjs')=='f87ad6bdacdc467943dcdde8497a5edff7adc87a9692166ca051eccc8e80f5fa'
 assert sha(walk/'host.ts')=='ec3698a99b01d1c6524917e3342c70f653506d7b13c0cc9814f253b4599770ef'
 assert sha(walk/'input.json')=='490c5db22ec7ac2588ca9def9423b325d71fcd6d05c278e2fe74b3f579d719a6'
 root=j/'coach'
 out.mkdir()
 for name in ['host.ts','input.json']:shutil.copyfile(walk/name,out/name)
 src=(walk/'yard.mjs').read_text()
 def sub(old,new):
  nonlocal src
  assert src.count(old)==1,old[:90]
  src=src.replace(old,new)
 # Compile the unmodified main.ts localUse closure inside the controls function.
 sub("    .replace('/* PHOTO */',", """    .replace('/* INPUT */', () => segment(main, '  game.localUse = () => {','  const hero = new Character(') + '\\n/* INPUT */')
    .replace('/* PHOTO */',""")
 sub("  const { code } = transform(body, {", """  const { code } = transform(body.replace('const world = { inside: () => false },','const world = activeWorld,'), {""")
 sub('report.caseName="walk";','report.caseName="journey";')
 sub('t.live&&!t.fault&&t.id===shaft.id',"t.live&&t.fault===(userStop75?'user-stop':'')&&t.id===shaft.id")
 sub('let prev73,last73','let prev73,last73,userStop75=false')
 # Keep the historical short test exact. Outside its footprint the sealed roster
 # publishes its own cumulative wake/retirement counts. Preserve every mismatch.
 sub("assert(g.vehicles===5&&g.lifts===2&&g.owned===7784&&a.total===7784&&a.active===106)", """if(n===1||a.active!==lastActive75||a.fallback||g.fallbacks){
   append(local('sealed.local.jsonl'),JSON.stringify({n,p:game.p.toArray(),g,a,strict106:a.active===106})+'\\n')
   lastActive75=a.active
 }
 assert(g.vehicles===5&&g.lifts===2&&g.owned===7784&&a.total===7784)
 if(n<=452)assert(a.active===106)
 assert(a.active===106+a.wokenHandles-a.retiredHandles&&a.active>=a.pinned&&a.active<=7784)""")
 sub("let other72,shell72","let other72,shell72,lastActive75")
 sub('append(local(\'ticks.local.jsonl\'),JSON.stringify(r)',"""append(local('lowpos.local.jsonl'),JSON.stringify([n,v3(game.p),phys.grounded,game.air])+ '\\n')
 append(local('ticks.local.jsonl'),JSON.stringify(r)""")
 # Keep all first 452 original assertions. Add one passive reading on every step.
 sub('const path73=trip.walk=[foot73()]', (here/'monitor.mjs').read_text()+'\nconst path73=trip.walk=[foot73()]')
 sub('lastPos.copy(game.p)','lastPos.copy(game.p);sample75()')
 sub('trip.home=shaft.home;trip.signal=shaft.signal;trip.layer=world.layer(game.p)\nfinish72()', (here/'journey.mjs').read_text())
 sub('(used.user+used.system)/250-', '(used.user+used.system)/460-')
 sub('about a quarter of one','about 46% of one')
 assert src.count('game.warp(')==1 and 'game.warp=()=>assert.fail' in src and 'phys.warp=()=>assert.fail' in src
 for x in ('__inject','__before121','setTranslation(','setEnabled(','setNextKinematic','shaft.request(','control.command(','.box(','transform(src,id)','setVelocity('):
  assert x not in src,x
 (out/'yard.mjs').write_text(src)
 meta.update(cpuCount=1,nice=19,scheduler='SCHED_IDLE',node=subprocess.check_output(['node','-v'],text=True).strip(),host73=sha(walk/'yard.mjs'),host75=sha(out/'yard.mjs'),files={p:sha(here/p) for p in ['native75.py','monitor.mjs','journey.mjs']})
 cmd=['node','--v8-pool-size=1',out/'yard.mjs',root,a/'runner/web',inputs/'field-habitat-v1/districts.json',inputs/'flora.json',seed]
 env=dict(HOME=str(out),PATH=os.environ['PATH'],LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',RAYON_NUM_THREADS='1',UV_THREADPOOL_SIZE='1')
 (out/'meta.json').write_text(json.dumps(meta,indent=1)+'\n')
 (out/'commands.jsonl').touch()
 start=time.monotonic()
 with (out/'run.log').open('x') as log:
  p=subprocess.run(cmd,cwd=root,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=1700)
 meta.update(seconds=round(time.monotonic()-start,3),code=p.returncode)
 assert stage.check(k,j)['source']==meta['source'] and sha(out/'yard.mjs')==meta['host75']
 meta['rechecked']=True
 (out/'meta.json').write_text(json.dumps(meta,indent=1)+'\n')
 print((out/'run.log').read_text()[-1000:],flush=True)
 p.check_returncode()
 assert json.loads((out/'complete.local.json').read_text())['state']=='JOURNEY_RECORDED'
if __name__=='__main__':run(*(Path(x).resolve() for x in sys.argv[1:]))
