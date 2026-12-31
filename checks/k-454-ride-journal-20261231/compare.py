"""Check the independent Web reference only at equal elapsed solver steps after the single call.
There is no interpolation, profile reuse or Web credit beyond the reference's final accepted sample."""
from pathlib import Path
import hashlib,json,sys,lzma,math
if not __debug__:raise RuntimeError('Assertions required')
base=Path(__file__).resolve().parent
ref=Path(sys.argv[1])
lookup=json.loads((base/'reference.json').read_bytes())
sha=lambda b:hashlib.sha256(b).hexdigest()
def check(n):
 b=(ref/n).read_bytes()
 assert sha(b)==lookup['sha256'][n]
 assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==lookup['blobs'][n]
 return b
goal=json.loads(check('second-end/summary.json'))
now=json.loads((base/'identity.json').read_bytes())
assert goal['source']==now['source'] and goal['web']==now['web'] and goal['quality']=='fixed high'
web={}
request=goal['dispatch']['tap']
accepted=goal['dispatch']['firstAccepted']
for path in lookup['sha256']:
 if not path.endswith('.xz'):continue
 for b in lzma.decompress(check(path)).splitlines():
  w=json.loads(b)
  if w['n']<accepted:continue
  t=w['n']-request
  assert t not in web
  web[t]=w
assert sorted(web)==list(range(6,9277,6))
first=json.loads((base/'station.json').read_bytes())['platform']
offset=first['n']-request
def cpu():
 digest=hashlib.sha256()
 for part in ['dispatch','empty','pickup']:
  root=base/part
  manifest=json.loads((root/'part.json').read_bytes())
  assert manifest['before']==digest.hexdigest()
  for chunk in manifest['chunks']['frames']:
   data=(root/chunk['file']).read_bytes()
   assert sha(data)==chunk['sha256']
   for b in lzma.decompress(data).splitlines(keepends=True):
    digest.update(b)
    yield json.loads(b)
  assert digest.hexdigest()==manifest['chain']
def rail(w):
 a=w['tide'];l=w['lift'];r=w['turnout']['real']
 return dict(s=w['car'][1],v=w['car'][2],load=w['car'][0],shell=a['body'],body=[a['position'][k]for k in 'xyz'],
  line=a['id'],travel=a['travel'],arm=a['arm'],reason=a['reason'],calling=a['calling'],gear=a['direction'],
  age=a['age'],fault=a['fault'],block=a['block'],live=a['live'],lift=l['phase'],side=l['side'],dy=l['dy'],level=l['y'],
  fit=l['deckFit'],brake=l['brake'],rider=l['rider'],rack=l['custody'],permit=l['permit'],ready=l['ready'],
  gate=l['gate'],aligned=l['align'],allGates=l['closed'],pins=l['pins'],ports=l['ports'],bolts=l['boltsClear'],clamp=l['clamped'],
  moveSteps=l['movingSteps'],withPin=l['movingWithPin'],lock=r.get('locked'),seated=r.get('seated'),proved=r['proved'],
  moving=r['moving'],occupied=r['occupied'],selected=w['turnout']['selected'],pending=w['turnout'].get('pending'))
count=0;maxGap=0;last=None;pickup=None
checksum=hashlib.sha256()
for q in cpu():
 t=q['n']-first['n']
 if t in web:
  w=web[t]
  assert q['n']==w['n']+offset and w['guard']==[7784,5,2] and q['guard']==[5,2]
  assert q['buffers']==[1,1] and all(w['buffers']) and not w['unsafe']
  assert w['ground'] and q['ground'] and w['cap'] and q['cap'] and not w['busy'] and not q['busy']
  left=rail(w);right={k:q.get(k) for k in left}
  assert left==right,(t,{k:[a,right[k]]for k,a in left.items()if a!=right[k]})
  maxGap=max(maxGap,math.dist(w['p'],q['p']))
  checksum.update((json.dumps([t,left],sort_keys=True,separators=(',',':'))+'\n').encode())
  count+=1;last=q
 if not pickup and q['board'] and q['station']=='m02.silver-ridge.a':pickup=q
assert count==len(web)==1546 and maxGap<.1 and pickup and pickup['n']>last['n']
assert pickup['v']==0 and abs(pickup['s']-goal['tideCart']['upper'])<.0001
result={'reference':lookup['head'],'independentSessions':True,'scope':'overlap only, not a Web completion or a continuation from a save',
 'anchor':'elapsed solves from corresponding accepted call-button action','webTap':request,'cpuTap':first['n'],
 'webSampleSteps':[accepted,goal['frameSteps'][-1]],'cpuSampleSteps':[accepted+offset,last['n']],'elapsedStride':6,
 'samples':count,'fields':list(left),'maxPlayerGap3DM':maxGap,'numberOfDifferentRailValues':0,'canonicalSha256':checksum.hexdigest(),
 'referenceEnd':{'s':last['s'],'v':last['v'],'travel':last['travel'],'remainingM':pickup['s']-last['s']},
 'cpuOnlyAfterOverlap':{'boardAvailableStep':pickup['n'],'additionalSolves':pickup['n']-last['n'],'s':pickup['s'],'v':pickup['v']}}
print(json.dumps(result,indent=2))
