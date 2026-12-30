"""Verify the exact game tree, locate the rider data flow and extract a minimal earlier trace.
The signed build and the original session are both read-only.
"""
import hashlib,itertools,json,lzma,os,re,sys,zipfile
from pathlib import Path
assert __debug__
os.umask(0o077)
d=Path(__file__).resolve().parent
work,prev,perf=[Path(x).resolve()for x in sys.argv[1:]]
root=work/'coach'
src=root/'src'
def sha(b):return hashlib.sha256(b).hexdigest()
def write(k,obj):
 b=(json.dumps(obj,indent=2,ensure_ascii=False)+'\n').encode()
 assert not(d/k).exists() or (d/k).read_bytes()==b
 (d/k).write_bytes(b)
sys.path.insert(0,str(perf))
from prepare import check,digest
tree=check(root)
assert len(tree)==861
source=digest(tree)
assert source=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
signed=json.loads((work/'signed.json').read_bytes())
apk=work/'delivery'/signed['apk'];web=work/'web1/runner/web'
assert sha(apk.read_bytes())==signed['sha256']=='6a990be8405edff03d64217997953863407b9178d3220b8c54fb6941e0e1f723'
with zipfile.ZipFile(apk)as z:
 assets=[k[7:] for k in z.namelist() if k.startswith('assets/')]
 assert len(assets)==len(set(assets))==101 and all(z.read('assets/'+k)==(web/k).read_bytes() for k in assets)
checked={};refs=[];files={}
for f in sorted(src.rglob('*')):
 if f.is_file()and f.suffix in ('.ts','.tsx','.js','.mjs','.html','.css','.jsx'):
  k=f.relative_to(src).as_posix();files[k]=f.read_text()
  for i,t in enumerate(files[k].splitlines(),1):
   if re.search(r'm02LiftRide|m02-lift-ride\b',t):refs.append([k,i])
assert refs==[['cartography/m02-lift-through.ts',97],['preview/m04-tour/guide.ts',90]]
def find(k,**need):
 f=k+'.ts'
 if f not in files:f='cartography/'+f
 data=files[f]
 hit={}
 for tag,part in need.items():
  assert part in data,(k,tag)
  hit[tag]=data.count('\n',0,data.index(part))+1
 checked[f]={'sha256':sha(data.encode()),'lines':hit}
find('m02-lift-through',seatDistance='const rider=q.actor.distanceTo(q.seat)<.055',emptyDistance='q.seated===false&&q.actor.distanceTo(q.seat)>1.5',
 liveObservation='riderOnCart:q.seated&&rider',machine='o.lift.step(dt,observation)',eligible='deckFit&&q.seated&&rider',
 snapshot='o.canvas.dataset.m02LiftRide=JSON.stringify',field='deckFit,rider,station:q.s',start='if(!eligible||active)return false')
find('preview/m04-tour/guide',phase='view.m02RidePhase!=="ride"',read='JSON.parse(view.m02LiftRide',hint='lift.ready?')
guide=files['preview/m04-tour/guide.ts'].split('function railTip(')[1].split('function radius(')[0]
display=sorted(set(re.findall(r'\blift\.([a-zA-Z]+)',guide)))
assert display==['id','permit','phase','ready','side']
find('m02-world-ride',mount='const mounted=()=>phase==="ride"',busy='const busy=()=>phase!=="walk"',liveRetire='shaft?.bind(query,()=>vehicle,()=>busy())',
 turn='function turnReady()',call='function tideReady()',inspect='shaft.inspectEmpty(vehicle.view().s)',empty='seat:seat(),seated:false',departure='o.save();phase="board"',
 request='mounted()&&o.uiAvailable()&&lift?.request()',walk='if(turning)tickTurn(dt)',occupied='seat:seat(),seated:true',release='phase="walk";renderWeight=0',
 returnControl='o.clearFootInput();o.releasePhysics(foot)',save='o.save();return true',visibility='liftKey.hidden=!mounted()||!lift.available()')
find('m02-shaft-host',body='return ride.step(h,q)',retire='o.riderPresent()!==false')
find('m02-shaft-entry',mechanical='inspectEmpty:(s)=>',main='n.railProved')
find('m02-loaded-lift-device',forward='riderOnCart:car.riderOnCart')
find('rail-lift',occupied='o.cart.riderOnCart===true',empty='o.cart.riderOnCart===false',requestEmpty='function requestEmptyTide(')
find('m02-jade-mirror-entry',busy='const occupied=()=>',tick='(dispatcher()??occupied())?.tick(dt)??false',control='occupied()?.keyEvent')
find('m02-dual-entry',combined='busy:()=>dispatch.busy()||state.busy()',railPermission='perfTravelClear:()=>!state.calling()&&!state.busy()')
find('main',guard='rider:!!rail?.busy()||!!rail?.mounted()||!phys.capsule.isEnabled()',clear='railClear:rail?.perfTravelClear',persistence='if (!book.persist())',saveGround='!rail?.busy()&&',warp='if(block){travelMessage(block);return;}')
find('perf-travel',reject='if(state.rider||state.carrier)',rail='if(!state.railClear)',selectFromAbove='for(let top=highest;top>lowest;top-=4)')
find('core/save',write='this.store.setItem(SLOT, raw)')
find('physics',ground='this.grounded = k.computedGrounded()')
write('sources.json',dict(tree=source,count=len(tree),archive=signed['sha256'],assets=len(assets),scanned=len(files),fieldReferences=refs,hintFields=display,files=checked))
# Only hashes and a few operational observations are exported.
summary=json.loads((prev/'metrics.json').read_bytes())
assert sha((prev/'metrics.json').read_bytes())=='577de62f562d722070b4f80f8775b9ac626fec0154fb5c7d4ff8adbab8fd41a1'
ev={};h=hashlib.sha256();n=0
for f in sorted(prev.glob('steps-*.jsonl.xz')):
 for b in lzma.decompress(f.read_bytes()).splitlines(keepends=True):
  n+=1;h.update(b)
  if 75<=n<=86 or n in (10671,15776,15825,18843,18905,21115,21127,21159,21207,21239,21254,21286,21328):
   r=json.loads(b);assert n==r['n']==r['solve']
   ev[n]={k:r.get(k)for k in ('n','p','phase','vFoot','air','wall','ground','hp','anim','stick','s','v','gate','pins','permit','arm','rider','mounted','riding','busy','board','exit','cap','saves','barrierClear','shell')}
assert n==summary['solves']==21328 and h.hexdigest()==summary['sha256']=='a5443ddc2aa15a0e590ae1742b38fd9fe35486092103330bbfaab9b0233b6aad'
assert all(not r['wall']and r['hp']==100 and r['vFoot']>4 and r['ground']==(i!=81) for i,r in ev.items()if i<100)
for i in [21159,21207,21286,21328]:
 r=ev[i];assert r['rider']and not r['busy']and not r['mounted']and r['cap']and r['ground']and r['barrierClear']and r['board']
write('previous.json',dict(commit='113578980028c24b0a10e1214f1dd4f575d213e0',steps=n,hash=h.hexdigest(),samples=list(ev.values())))
print(len(files),'source files scanned, two direct references',display,n,'previous steps verified')
