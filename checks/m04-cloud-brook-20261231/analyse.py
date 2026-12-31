"""Recompute joint navigation / scenery invariants. Run with the sealed Stag source ZIP as argv[1]
and the archived ae73cb9 checks/m04-brook-20261230/native.json Git blob on stdin.
No game, browser, camera or save is opened."""
import sys,lzma,json,math,hashlib,zipfile
from pathlib import Path
assert __debug__
root=Path(__file__).resolve().parent
def h(b):return hashlib.sha256(b).hexdigest()
def read(k):return json.loads((root/k).read_bytes())
def log(tag):return json.loads(lzma.decompress((root/(tag+'.json.xz')).read_bytes()))
def trace(rows,lo,hi):
 r=[e for e in rows if lo<=e[0]<=hi]
 assert (r[0][0],r[-1][0])==(lo,hi)
 assert all(v[5]for v in r)
 gaps=[q[0]-p[0] for p,q in zip(r,r[1:])]
 assert min(gaps)>0
 metres=sum(math.hypot(q[2]-p[2],q[4]-p[4])for p,q in zip(r,r[1:]))
 return dict(steps=[lo,hi],samples=len(r),maxFixedGap=max(gaps),grounded=len(r),xz=metres)
i=read('integration.json');p=read('production.json');s=read('sight.json')
assert i['base']==i['reversed']and i['reapplied']==i['overlay']==p['source']and i['rejectedDuplicate']
assert i['patch']==h((root/'cloud-brook.patch').read_bytes())and len(i['touched'])==5
a,b=log('cloud'),log('brook')
assert a['final']and b['final']and b['collected']and b['walkDone']and b['cleared']and b['afterOther']
assert a['manifest']==p['cloudWeb']and b['manifest']==p['manifest']
assert a['mode']==b['mode']and b['mode']['quality']==2 and not b['mode']['adaptive']
assert a['keys']==b['keys']and b['keys']['unchanged']and b['keys']['landing']==b['keys']['end']
assert a['connection']==b['connection']and a['approach']==b['approach']
assert a['watch']==b['watch']and a['setting']==b['setting']==s['setting']
assert a['support']==b['support']and len(b['support'])==105 and max(v[-1]for v in b['support'])==0
A,B=[{v['id']:v for v in t['events']}for t in (a,b)]
for k in A:
 assert A[k]['budget']==B[k]['budget']
 if k not in ['back','exit']:assert A[k]['p']==B[k]['p']
assert A['watch']['budget']==a['depart']==b['depart']==dict(points=10,bodies=627,colliders=19597)
for t in (a,b):
 assert all(x[10]=='11'and not x[11] for x in t['trace'])
 assert all(x['buffers']==[True,True] and not x['fall']and x['total']==7784 and x['railClear']for x in t['events'])
assert all(x[2:8]==y[2:8] for x,y in zip(a['trace'],b['trace'])if x[0]<=1322 and x[0]==y[0])
assert [x[:1]+x[2:8]for x in a['trace']if x[0]<=1322]==[x[:1]+x[2:8]for x in b['trace']if x[0]<=1322]
leg=trace(b['trace'],1195,1569);sky=trace(b['trace'],1606,1947)
assert leg['maxFixedGap']==1 and math.isclose(leg['xz'],b['travel'],abs_tol=1e-8)
assert math.isclose(math.dist(B['arrive']['p'],B['back']['p']),b['back'])and b['back']<1.32
assert not a.get('collected')and not a['parts']and not a['records']['brook']
assert all(m['tabs'].get('m04Tour')for m in b['menus'])
local=['m04Brook','m04Aerie','m04Windward','m04Cascade','m04Roost']
assert all(len(set(m['tabs']).intersection(local))<=1 for m in b['menus'])
assert all(any(k in m['tabs'] and m['clear'] for m in b['menus'])for k in local)
assert all(not v['active'] and v['stamp'] and not v['added']for v in b['shared'])
assert [v['tag']for v in b['shared']]==local[1:]
assert [B[k]['owner'] for k in ['watch','cross','windward-on','cascade-on','roost-on']]==['brook','aerie','windward','cascade','roost']
assert [B[k]['stamps'] for k in ['ready','back','sky-back','stamp-retained']]==[[False,False],[True,False],[True,True],[True,True]]
assert B['watch']['index']==1 and B['ready']['index']==2 and B['back']['index']==0
assert [v['step'] for v in b['toasts']if v['text'].startswith('已收录')]==[1552,1931]
assert b['menus'][-1]['tabs']['m04Aerie']=='已收录 · 云环逐隼'and any(x['tabs'].get('m04Brook')=='已收录 · 芦汀见鹿'for x in b['menus'])
assert any(x.get('words')=='转向外侧云海'and x['owner']=='aerie'and x['stage']==3 for x in b['actions'])
assert [v['code'] for v in b['legs'][2:6]]==['KeyW','KeyS','KeyW','KeyS']
assert [v['level']for v in b['actions']if v['type']=='mapTarget']==['L0','L+2','L+1','L-2','L0','L+2']
assert not B['cascade-on']['parts']and not B['cascade-on']['regions']['aerie']
assert B['windward-on']['regions']['aerie']==[364]and B['windward-on']['regions']['windward']==[3544]
assert B['cross']['regions']['aerie']==[1131,194]and not B['cross']['parts']
assert all(not v[12]for v in b['trace']if v[0]>=1606)
assert all(v[12]==[1222,34,204]for v in b['trace']if 1195<=v[0]<=1569)
for tag in ['aerie','roost','windward','cascade']:assert a['records'][tag]==b['records'][tag]
for tag,near,far in [('brook',[1222,34,204],[379]),('aerie',[1131],[364])]:
 q=[v for v in b['gates']if v['tag']==tag]
 assert len(q)==13 and all(not v['brook'if tag=='aerie'else'aerie']for v in q)
 assert [v[tag]for v in q]==[near,near,far,far,near,far,[],near,near,far,[],[],near]
archive=sys.stdin.buffer.read()
blob=hashlib.sha1(b'blob '+str(len(archive)).encode()+b'\0'+archive).hexdigest()
assert blob=='1eab46744fcb18edae5c3cf16b959cbf1edc8540'
old=json.loads(archive)
assert old['parts']==b['parts']and len(b['parts'])==4
assert all(q['shared']and not q['cast']and q['receive']and q['culled']for q in b['parts'])
sizes=sum(x['bytes']for q in b['parts']for x in q['attrs'].values())
assert sizes==220680
assert all(old['poses'][k]['sha256']==b['poses'][k]['sha256']for k in ['drink','raised','rest'])
f=Path(sys.argv[1])
assert h(f.read_bytes())==i['forge']
with zipfile.ZipFile(f)as z:
 motion=json.loads(z.read('source/poses.json'))['motion']
 assert h(z.read('source/geometry.bin'))==i['mesh']
assert len(b['motion'])==115 and len(motion)==114
errors=[abs(u-v)for i0,r in enumerate(motion)for p0,p1 in zip(r,b['motion'][i0+1]['matrix'],strict=True)for u,v in zip(p0,p1,strict=True)]
assert len(errors)==114*2*16 and max(errors)<1e-10
assert all(v['clear']for g in s['final'].values()for v in g)
hits=[(t,n,x)for t,g in s['final'].items()for n,v in enumerate(g)for x in v['localTriangleHits']]
assert len(hits)==2 and all(t=='drink' and n==0 and x[1]>=11062+1932+9464 for t,n,x in hits)
for k,v in read('renders.json')['frames'].items():assert h((root/k).read_bytes())==v['sha256']
print(json.dumps(dict(scope='Production assets, CPU DOM and frame adapter. No trusted browser input or device claim in this report.',
build=p['manifest'],source=p['source'],sourceCount=p['sourceFiles'],sameBeforeObservation=True,
controlSamples=len(a['trace']),candidateSamples=len(b['trace']),allSampledBuffersOn=True,sampledFallbacks=0,mode=b['mode'],
leg=leg,legReturnErrorXYZ=b['back'],controlWalkXZ=a['travel'],connection=b['connection'],flightSamples=len(b['approach']),
supportDry=len(b['support']),minUp=min(x[3]for x in b['support']),anchor=B['watch']['p'],simultaneousMenus=0,checked=local,
menuChecks=len(b['menus']),sky=sky,stampSteps=[1552,1931],finalStamps=B['stamp-retained']['stamps'],groveUngroundedSamples=sum(v[1]=='grove'and not v[5]for v in b['trace']),
keysThroughBrook=b['keys'],budgetAtBrook=b['depart'],sameBudgetCheckpoints=len(A),sameExistingWingRecords=True,
cascadeScope='Guide and underground suppression tested. Existing shell lives outside the named wing list.',
lodProbes=len(b['gates']),brookNear=[3,1460],brookFar=[1,379],brookAddedAttributeBytes=sizes,skyNearInFlight=[2,1325],skyFarAtSummit=[1,364],
oldGitBlob=blob,oldPartsEqual=True,matchingPoses=['drink','raised','rest'],liftOffsets=[old['poses']['lift']['step']-old['poses']['drink']['step'],b['poses']['lift']['step']-b['poses']['drink']['step']],
matricesCompared=228,coefficients=len(errors),maxAbs=max(errors),staticClear=8,rayCount=9,blockedSample='drinking nose centre, 2 grass hits',sameSetting=s['setting']['sha256'],offlineFaces=sum(s['setting']['counts'].values())),indent=1,ensure_ascii=False))
