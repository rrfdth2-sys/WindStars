"""Optional attribution only. Replay 877's original 51 reads, not the walking candidate."""
import hashlib,json,sys,subprocess,os
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
os.umask(0o077)
F,REF,OLD,SHIP,H,T=map(lambda s:Path(s).resolve(),sys.argv[1:])
T.mkdir(mode=0o700)
lib=OLD/'source/coach'
app=OLD/'WindStars-Journal-Straight-20270101'
nm=lib/'node_modules'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def check(a,b,c):assert sha(a)==sha(b)==c
def add(p,x):assert not p.exists();p.write_text(x)
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
assert list(map(sha,[F/'station.mjs',F/'meter.mjs',REF/'dom.json',REF/'detail.json',REF/'pins.json']))==["d69ad5fd520a1d386f588e7e264e603deed363f43ba11e12bd41aa085e8f5b80","8bd456b29ad56b75b654708818afc9cf746b64310fa9a000e6a4c45bc5e5ef95","8b115854ee34282e9bc612eabb367330a741387d04e547d08ad6fa30e416046f","6d8e99db51c3ce1bae1f92c189ebc0051a791244ec066856aab1a2e81aa65138","1ff4a8387f5d857aa198b97c04938a7eefd9a557eb40b985e8c9a1aca1eb594a"]
same={}
for k in ['world/local-index.ts','world/sealed-cells.ts','world/p0-owner53.ts','world/solver-regions.ts','cartography/m02-docked-passenger.local.ts','cartography/m02-transfer-native-fixture.ts','physics.ts']:
 a=lib/'src'/k
 check(a,SHIP/'source/coach/src'/k,sha(a));same[k]=sha(a)
for k in ['dom.json','pins.json']:add(T/k,(REF/k).read_text())
add(T/'meter.mjs',(F/'meter.mjs').read_text())
s=(F/'station.mjs').read_text()
probe=r"""
// Narrow logging scope. No filter, sweep, signal, position, selector or input changes.
const logSeat=[],trace={active:null}
const call0=globalThis.__fp.call
globalThis.__fp.call=function(name,f){
 if(name!=="bench"||!began)return call0(name,f)
 const {canvas,phys}=__snap()
 const seal=canvas.__p0SealedRead()
 if(seal.steps<942||seal.steps>1018)return call0(name,f)
 const before=canvas.__p0LocalRead(),n=seal.steps
 const x=trace.active={n,actorEnabled:phys.capsule.isEnabled(),age:before.age,queries:[],stop:[],reason:[],readout:null}
 try{
  const r=call0(name,f)
  x.readout=r&&[r.benchSupported,r.standSupported,r.standingClear,r.torsoClear]
  return r
 }finally{
  trace.active=null
  const after=canvas.__p0LocalRead(),s=canvas.__p0SealedRead()
  Object.assign(x,{full:s.fullIndexes-seal.fullIndexes,demand:after.demand-before.demand,reads:after.reads-before.reads,endAge:after.age})
  logSeat.push(x)
 }
}
function observeGuard(raw){
 let s=sealDetail(raw)
 const a='function me(o,x,S,d,b){'
 s=patch(s,a,a+'if(globalThis.__seat.active)globalThis.__seat.active.queries.push([o,!!x,B,j,d?b[3]:null,S===n.capsule.handle]);')
 const b='return!1}}return!0}))&&(se(j?"mutation":o),p.demand++,g.update(a.colliders))'
 const c='if(globalThis.__seat.active){const q=v.translation(),f=c.i*7;globalThis.__seat.active.stop.push([o,v===n.capsule,v.isEnabled(),B,j,Q,X,O,Array.from(y.slice(f,f+3)),[q.x,q.y,q.z],!!c.proof,!!d,d?b[3]:null]);}return!1}}return!0}))&&(globalThis.__seat.active?.reason.push([j?"mutation":o,B,j,!!x]),se(j?"mutation":o),p.demand++,g.update(a.colliders))'
 return patch(s,b,c)
}
globalThis.__seat=trace
"""
s=once(s,'const meter=measure(env),hooked=[]','const meter=measure(env),hooked=[]\n'+probe)
s=once(s,'const sealed=sealDetail(src);','const sealed=observeGuard(src);')
s=once(s,'const data={meter:meter.out,','const data={logSeat,meter:meter.out,')
add(T/'station.mjs',s)
env={'HOME':str(T),'TMPDIR':str(T),'LANG':'C.UTF-8','NODE_PATH':str(nm),'PATH':os.environ['PATH'],'UV_THREADPOOL_SIZE':'1','RAYON_NUM_THREADS':'1','OPENBLAS_NUM_THREADS':'1'}
subprocess.run(['timeout','180s','node','--max-old-space-size=3000','--v8-pool-size=1',T/'station.mjs',T,nm/'three',H,T,app,'A','detail'],check=True,env=env,cwd=T)
a,b=[json.loads((path/'detail.json').read_bytes()) for path in [REF,T]]
for k in ['frameSha','inputSha','steps','events','assetSet','vehicle','guards','saveUnchanged','final','missing','frames','inputs','slotHash']:
 assert a[k]==b[k],k
r=dict(origin=sha(REF/'detail.json'),files=same,instrument=sha(T/'station.mjs'),manifest=b['pin']['observed'],frameSha=b['frameSha'],inputSha=b['inputSha'],sameTrace=True,reads=b['logSeat'])
add(T/'seat.json',json.dumps(r,separators=(',',':'))+'\n')
print('readouts',len(r['reads']),'refreshes',sum(x['full']for x in r['reads']))
