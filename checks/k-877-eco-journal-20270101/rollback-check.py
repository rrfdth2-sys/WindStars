"""CPU compatibility, using only the temporary natural A1 -> A2 -> B3 slot, no profile copies."""
import sys,hashlib,json,os,shutil,subprocess
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
os.umask(0o077)
here=Path(__file__).resolve().parent
before,current,session=(Path(x).resolve()for x in sys.argv[1:])
def h(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def obj(f):return json.loads(f.read_bytes())
def events(f):return list(map(json.loads,f.read_bytes().splitlines()))
assert h(here/'native.mjs')=='eb3b66f0a05fa16ad754e649f5240972d22a5405bd8ac3ec66c99e8b8fe01ffc'
db=session/'terrain.sqlite'
assert db.is_file()and not db.is_symlink()
for x in ['A1','A2','B3']:
 log=events(session/x/'route.jsonl')
 assert log[0]['mode']==x and log[0]['event']=='startup'
 if x=='A1':assert log[0]['storage']=={'keys':[]}
 if x=='A2':assert log[-1]['event']=='exit' and log[-1]['storage']['visits']==['windstars.base.trail.summit']
 if x=='B3':
  assert log[-1]['event']=='exit'and log[0]['storage']==events(session/'A2/route.jsonl')[-1]['storage']
  assert [z['control']for z in log if z['event']=='button'].count('冰蓝星花')==1
  assert [z['text']for z in log if z['event']=='completion']==['已收录 · 风写在松梢']
  prior=log[-1]['storage']
assert prior['visits']==['windstars.base.trail.summit','windstars.base.journal.windward']
assert not (session/'C1').exists()and not(session/'C2').exists()
source=(here/'native.mjs').read_text()
host=source[:source.index('async function play(){')]
host=host.replace("['A1','A2','B1','B2','B3']","['C1','C2']").replace("mode.startsWith('A')","mode==='C1'")
host+=r"""
async function check(){
 const start=view()
 log('startup',{mode,pin,entryObserved:sha(observed),storage:start})
 assert.deepEqual(start,JSON.parse(read(join(root,'prior.json'))))
 assert.deepEqual(start.visits,['windstars.base.trail.summit',id])
 await import(entry.href)
 await globalThis.__ready
 hook.deregister()
 ts=performance.now()
 for(let i=0;i<2;i++)await frame('startup')
 assert(distance(xy(),savedXZ(start))<.25)
 click('map')
 assert(dialog().open&&el('title').textContent.includes('L+1'))
 click(el('layerNav').children.find(x=>x.dataset.layer==='L0'),'view L0')
 const box=el('trailCard')
 assert(box.isConnected&&!el('journey').hidden)
 log('card',{text:box.textContent})
 assert(/循星之旅\s*1\s*\/\s*7/.test(box.textContent))
 assert(box.textContent.includes('流灯茶棚'))
 click('close')
 assert(!dialog().open)
 const panel=show()
 assert.equal(panel.heading,old?title:badge)
 assert(el('wayList').textContent.includes(old?first:again))
 click('close')
 assert(!dialog().open)
 const f=await frame('last')
 assert(f.ground&&distance(xy(),savedXZ(start))<.25)
 dispatchEvent(new Event('pagehide'))
 await tick()
 const end=view()
 log('exit',{mode,storage:end})
 for(const k of ['keys','navigation','mirror','visits','stars','items','quests','unlocked','layer','region','quality'])assert.deepEqual(end[k],start[k],k)
 assert(distance(savedXZ(end),savedXZ(start))<.25)
 assert(!env.errors.length)
 console.log('checked',mode,panel.heading,end.sha)
}
try{await check();process.exit(0)}
catch(e){log('failure',{reason:String(e).split('\n')[0].slice(0,150),call:String(e.stack).match(/roundtrip\.mjs:\d+:\d+/)?.[0]});throw e}
"""
assert not any(k in host for k in ['setItem(','.clear(','.removeItem(','isTrusted:true','world.step(','setTranslation(','game.warp','setClock('])
for mode,copy,tree,appName in [('C1','A2',before,'WindStars-DryBank-Complete-Terrain-20270101'),('C2','B3',current,'WindStars-Journal-20270101')]:
 work=session/mode
 work.mkdir()
 app=tree/appName
 pins=obj(session/copy/'pin.json')
 assert pins==events(session/copy/'route.jsonl')[0]['pin']
 assert pins['driver']==h(here/'native.mjs')
 for name in ('dom.json','env.mjs','lists.mjs'):
  src=session/copy/name
  assert not src.is_symlink() and h(src)==pins[name.split('.')[0]]
  shutil.copyfile(src,work/name)
 assert h(app/'web'/pins['index'])==pins['indexSHA']==obj(tree/'build.json')['indexSHA']
 assert h(app/'play.mjs')==obj(tree/'launcher.json')['launcher']
 env=dict(PATH=os.environ['PATH'],HOME=str(work),TMPDIR=str(work),NODE_PATH=str(before/'node_modules'),LANG='C.UTF-8',NODE_ENV='production',GOMAXPROCS='1',UV_THREADPOOL_SIZE='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',RAYON_NUM_THREADS='1')
 assert subprocess.check_output(['node','play.mjs','--verify'],cwd=app,env=env,text=True).strip()=='OK 101 '+pins['manifest']
 driver=work/'roundtrip.mjs';driver.write_text(host)
 pins['driver']=h(driver)
 (work/'pin.json').write_text(json.dumps(pins))
 (work/'prior.json').write_text(json.dumps(prior))
 path=work/'route.jsonl'
 subprocess.run(['node','--experimental-webstorage','--localstorage-file='+str(db),'--max-old-space-size=3100','--v8-pool-size=1',driver,work,before/'node_modules/three',work,path,app,mode],env=env,cwd=work,check=True,timeout=120)
 z=events(path)
 assert z[-1]['event']=='exit' and z[0]['storage']==prior and z[-1]['storage']['visits']==prior['visits']
 prior=z[-1]['storage']
