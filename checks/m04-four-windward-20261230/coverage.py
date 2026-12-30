"""Audit six local records. Pass the first five pinned JSON files in the order below.
Only the new Windward raw record ships here. Uses no network and never launches a game.
"""
import hashlib,json,math,statistics,sys
from pathlib import Path
if not __debug__:raise RuntimeError('assertions required')
d=Path(__file__).resolve().parent
refs=[
 ["solo","afcb6c253f4a732b90945cb4c970393e92ce93de","checks/m04-windward-20261230/windward.json","98dda3dc2dd1bedf74136bb0c8f66399f604b4de","8721fd2a2694c4a8e2747a52d271ea34c96dcede5ceb28d8d65fc53ef5f93f2c"],
 ["native","e37e8827227d66160aa8c371456c0f81b2f62a51","checks/m04-four-atlas-20261230/native.json","b10e18056ddb309edf750830f6bd0df331298a01","6fcc2359169ba1224ab675bbb76e3c0c01d4b02b6124b05b8311d3ae398dfe04"],
 ["owl","e37e8827227d66160aa8c371456c0f81b2f62a51","checks/m04-four-atlas-20261230/web.json","266cbb89e5d9330a9ec01ee244c3d2ef16cebfbc","a8f43f5171404ec4b365891388507ab3d6768e638375118ddc2a0ecdcf3122f8"],
 ["bower","81642c5766a745a6dbb7f625ded18d2b7402d369","checks/m04-four-bower-20261230/web.json","d179461539d141a3a9c2a3913c0ed481b39e53f5","d75ae3c82d9b9f61ede31bb043cba29fc6da40769ba884f5a254c7c4346ba7fa"],
 ["cascade","8bb211419f245a60a81589462c29102e3232ac9f","checks/m04-four-cascade-20261230/web.json","d777f3e4c99a6c9fd827bac728e97229b48be308","7946da7771c8da34ce8cc84ccb34071ee26280497972c7d6aa1f6300212fd8b4"],
 ["windward","this","checks/m04-four-windward-20261230/web.json","2abad23d63ba9ec46d821ed05c4df6e576d463a7","ba5fde6eaf39c237c008b3dc3d0e9ca28db1ed8281a72e8fc25e831f3f3d3793"]
]
if len(sys.argv)!=6:raise SystemExit('coverage.py SOLO NATIVE OWL BOWER CASCADE')
sources={}
records={}
for (key,commit,path,blob,sha),file in zip(refs,[*sys.argv[1:],d/'web.json']):
 data=Path(file).read_bytes()
 assert hashlib.sha256(data).hexdigest()==sha
 assert hashlib.sha1(('blob %d\0'%len(data)).encode()+data).hexdigest()==blob
 sources[key]=dict(commit=commit,path=path,blob=blob,sha256=sha)
 records[key]=json.loads(data)
solo=records['solo']
prior={r['id']:r for r in solo['events']}
assert all(r['railClear'] and r['ground'] and not r['fallback'] and all(r['buffers']) for r in prior.values())
assert [(r['step'],r['route'])for r in solo['history']if r['step']in [163,177,215,301]]==[
 (163,'打开地图 · 步行导航里答题'),(177,'再看看树梢向哪簇花偏'),(215,'打开地图 · 步行导航里答题'),(301,'已收录 · 风写在松梢')]
native=records['native']
entry=json.loads((d/'entry.json').read_bytes())
assert native['treeDigest']==entry['source'] and entry['native']==sources['native']['sha256']
assets=[r for r in native['resources'] if r['key']=='windward']
assert len(assets)==2 and solo['sharedMaterial'] and not solo['shadow']
for a,b in zip(assets,solo['assets']):
 assert a['name']==b['name'] and a['bytes']==b['vertexBytes'] and a['material']==b['material']=='m04d/indigo-enamel'
 assert a['faces']==b['triangles'] and a['instances']==1
lod={key:[r for r in native['lod'][key]if r['quality']==2]for key in ['roost','bower','windward']}
lod['cascade']={r['id']:r['mesh'] for r in native['gates'] if r['quality']==2}
assert [(r['metres'],r['underground'],r['batches'],r['triangles']) for r in lod['windward']]==[
 (0,False,1,3544),(38,False,1,3544),(41,False,1,187),(60,False,1,187),(118,False,0,0),(0,True,0,0)]
assert lod['cascade']['shelf']==[2,3996] and lod['cascade']['fork']==[1,304]
def value(r,name):return {k:r[k]for k in name.split()}
def span(values):return [min(values),statistics.median(values),max(values)]
def stat(w,first,stamp,stop,keys):
 assert w['entry']=='https://appassets.androidplatform.net/index.html' and w['manifest']==entry['manifest']
 assert w['viewport']==dict(width=800,height=450) and w['fresh'] and w['closed'] and not w['errors']
 assert all(e['trusted'] for e in w['events']) and [e['key']for e in w['events'] if e['type']=='keydown']==['Key'+k for k in keys]
 rows=w['path']
 assert all(r['quality']==2 and not r['auto'] and r['canvas']==[800,450] and r['locked'] and r['buffers']==[1,1] for r in rows)
 states={r['label']:r for r in w['states']}
 start=states[first]
 i=rows.index({k:v for k,v in start.items() if k!='label'})
 if stamp:
  assert w['status']=='COMPLETE' and states['returned']['route']=='已收录 · '+stamp and states['returned']['steps']==stop
 else:
  assert w['status']=='HOLD' and w['failure']['reason']=='No qualifying telemetry: takeoff' and rows[-1]['steps']==stop
  assert not any('已收录' in r['route'] for r in rows) and '站稳看花' in rows[-1]['route']
 walk=[r for r in rows[i:]if not r['paper'] and r['steps']<=stop]
 assert all(0<b['steps']-a['steps']<=6 for a,b in zip(walk,walk[1:]))
 metres=sum(math.dist(p['p'][::2],q['p'][::2]) for p,q in zip(walk,walk[1:]))
 return dict(status=w['status'],failure=w.get('failure'),driver=w['driver'],events=len(w['events']),keys=keys,
   first=start['steps'],last=stop,route=walk[-1]['route'],samples=len(walk),metresXZ=metres,
   wholeScene={k:span([r['renderer'][k]for r in walk])for k in ['calls','triangles']},
   lastRenderer=walk[-1]['renderer'],afterStampImage=w.get('frameError') or w['images'].get('return','NOT RUN'))
web={key:stat(records[key],*args) for key,args in {
 'owl':('approach','月耳菌上的夜哨',281,'MMWS'),
 'bower':('approach',None,184,'MW'),
 'cascade':('guide','一滴过双檐',446,'MMDDA'),
 'windward':('guide','风写在松梢',335,'MMWMMS')}.items()}
report=dict(manifest=entry['manifest'],sources=sources,
 scope='Four separate high-quality Web sessions. Travel excluded. Non-menu samples through first observed stamp or final HOLD sample. Scene counters in min, median, max order. LOD and solo checkpoints from archived CPU runs only.',
 web=web,localHigh=lod,resources=assets,bytes=sum(a['bytes'] for a in assets),
 solo=dict(stamp=301,metres=solo['moved'],checkpoints={k:value(prior[k],'steps p route')for k in ['guide','view','retry','solve','back','reopen']}))
print(json.dumps(report,ensure_ascii=False,indent=1))
