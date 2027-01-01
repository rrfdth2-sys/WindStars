"""Read-only source, route and delivery checks. Does not run a game or replay earlier controls."""
from pathlib import Path
import re,hashlib,sys,io,json,math,zipfile,subprocess
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
ref=json.loads((here/'reference.json').read_bytes())
identity=json.loads((here/'identity.json').read_bytes())
dry,app=map(Path,sys.argv[1:3])
cpu=ref['priorCpu']
assert cpu['source']!=identity['qaSource'] and cpu['web']!=identity['web']
def sha(x):return hashlib.sha256(x).hexdigest()
if len(sys.argv)>3:
 b=Path(sys.argv[3]).read_bytes()
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==ref['refs']['south']['blob']
 r=json.loads(b)
 for k in ['from','to','pos0','pos1','xzM','spatialM','air','indices','waypoints','call']:assert cpu[k]==r['eastWalk'][k]
 assert cpu['firstEnabled']==r['eastWalk']['firstCallEnabled'] and cpu['coachM']==r['coach']['passengerRailM']
 assert cpu['plateWidth']==r['coach']['crossOut']['edgeToSill']
 assert all(r[k]==cpu[k]for k in ['source','web'])
with dry.open('rb')as f:assert hashlib.file_digest(f,'sha256').hexdigest()=='45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef'
with zipfile.ZipFile(dry)as z:
 with zipfile.ZipFile(io.BytesIO(z.read(next(n for n in z.namelist() if n.endswith('/Recovery/DryBank-Inputs.zip')))))as a:
  src={p[16:]:a.read(p)for p in a.namelist()if p.startswith('candidate/coach/')}
h=hashlib.sha256()
for p in sorted(src):h.update(p.encode()+b'\0'+src[p]+b'\0')
assert len(src)==876 and h.hexdigest()==identity['drySource']
files={}
def check(k,*keys):
 p='src/'+k+'.ts';b=src[p];lines=b.decode().splitlines()
 def line(s):
  n=next((i for i,t in enumerate(lines,1)if s in t),None)
  assert n,(k,s)
  return n
 files[p]=dict(sha256=sha(b),lines=[line(s)for s in keys])
 return lines
check('cartography/m02-coach-service.local','东端停稳 · 此处不开门，乘原车返回','已回银岭 · 请起身，沿原踏板下车')
check('cartography/m02-unified-yard.local','choose.dataset.yard="passenger"','ui.inert=true;ui.remove()','coach=mountCoachService','if(coach)return;','clearForTide:()=>closedReceiver','!rig.receiverBuffer.isSensor()&&!rig.points.donor')
check('cartography/m02-world-ride','p.id==="m02.silver-ridge.a"','dryDeckBelow(callSite)&&phys.canStand','game.p.distanceTo(new V(...callSite.center))<=1.36','if(!waiting())revoke("platform")','block="points"','block="lower"','block="upper"','b.dataset.m02="stop-tide"','召唤潮汐矿车')
check('perf-travel','if(state.rider||state.carrier)','if(!state.railClear)','if(!withinWorld(cx,cz))')
check('cartography/surface-chart','ox: 0, oz: 0, zoom: 1')
guide=check('preview/m04-tour/guide','松岭南站 · 东坡绕行','切勿穿轨','沿站坪中线缓行','在站台中部站稳')
p=[list(map(float,x))for x in re.findall(r'^\s*\[\[([-.\d]+),([-.\d]+)\],[-.\d]+,"', '\n'.join(guide[28:51]),re.MULTILINE)]
assert len(p)==22 and cpu['indices']==list(range(11,23)) and p[-1]==[-94.56,-194.12]
js="""import{desktopAssets,expected}from './P1-Driving-QA/driving.mjs'
import{createHash}from'node:crypto'
import assert from 'node:assert/strict'
const {files,patched}=desktopAssets()
const entry='assets/index-2uXUINsJ.js',data=patched.get(entry),src=data.toString()
const hash=b=>createHash('sha256').update(b).digest('hex')
assert.equal(files.length,101);assert.equal(hash(JSON.stringify(files)),expected)
assert.equal(hash(data),files.find(f=>f.name===entry).sha256)
const terms=['东端停稳 · 此处不开门，乘原车返回','已回银岭 · 请起身，沿原踏板下车','松岭南站 · 东坡绕行','沿站坪中线缓行','在站台中部站稳','召唤潮汐矿车','m02.silver-ridge.a','m02.ridge-tide','stop-tide','空车升井中','m02.ridge-link.saddle.limit']
const hits={}
for(const [name,bytes]of patched){
 if(!name.endsWith('.js'))continue
 assert.equal(hash(bytes),files.find(f=>f.name===name).sha256)
 const text=bytes.toString()
 for(const term of terms)if(text.includes(term))(hits[term]??=[]).push(name)
}
for(const term of terms)assert(hits[term]?.length,term)
console.log(JSON.stringify({web:expected,entryHash:hash(data),hits}))"""
v=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],cwd=app))
assert v['web']==identity['web'] and v['entryHash']==identity['entryHash']
distance=math.dist(cpu['pos0'][::2],cpu['pos1'][::2])
g=p[10:]
way=cpu['waypoints']
assert len(way)==len(g)+3
assert all(math.dist(a[2][::2],b)<.28 for a,b in zip(way[2:-2]+way[-1:],g))
def length(q):return sum(math.dist(a,b) for a,b in zip(q,q[1:]))
pre=[cpu['pos0'][::2]]+[x[2][::2]for x in way[:2]]
new=[-88.50,-187.02]
assert abs(math.dist(g[-3],new)+math.dist(new,g[-2])-math.dist(g[-3],g[-2]))<.02
print(json.dumps(dict(source=identity['drySource'],inputs=len(src),privateSourceChecks=files,release=v,
 readOnlyPlan=dict(previousStops=[cpu['pos0'],cpu['pos1']],chordNotRouteM=distance,
 previousCpuWalkM=cpu['xzM'],previousCpuTotalStepGap=cpu['to']-cpu['from'],referencePolylineM=length(pre+g),
 guideFrom11to22=g,localMapRequestXZ=new,localToPlatformChordM=math.dist(new,g[-1]),
 singlePortal='initial L0 only, no subsequent map or navigation',notShortestPathProof=True)),ensure_ascii=False,indent=1))
