"""Recompute independently from the public, sanitized measurement streams, using bytes for every memory value."""
from pathlib import Path
import sys,json,lzma,hashlib,math
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
def read(n):return(here/n).read_bytes()
def sha(b):return hashlib.sha256(b).hexdigest()
def get(n):return json.loads(read(n))
def sub(a,b):return {k:b[k]-v for k,v in a.items()}
def slim(r):
 m=r['mem']
 return dict(**m,anonymous=r['smaps']['anonymous'],anonMappings=r['layout']['anonOther']['anonymous'],
  fileBackedPrivate=r['layout']['file']['anonymous'],brkHeap=r['layout']['libcHeap']['anonymous'],physicalV8=r['v8']['physical'],
  rapier=dict(r['wasm'])['Rapier:2'],meshopt=dict(r['wasm'])['Meshopt:1'],domCount=r['dom'])
def roll(a,b):
 assert b['n']-a['n'] in [504,1008]
 assert (b['n']-a['n'])//6==b['frame']-a['frame']==b['counters']['square510']-a['counters']['square510']
 d=sub(slim(a),slim(b));f=b['frame']-a['frame']
 return dict(start=a['n'],end=b['n'],solves=b['n']-a['n'],frames=f,delta=d,
  nominalSourceBytes=f*510*510*4,anonymousPerBlit=d['anonymous']/f,rssPerBlit=d['rss']/f)
def verify(run,mode):
 a=run[:-1];f=run[-1]
 assert f['mode']==mode and len(a)==19 and f['n']==1399 and f['frames']==233
 assert f['process']=='v24.24.0' and f['checks']==1 and f['errors']==f['retries']==0
 assert f['observed']=='65b6e819c340438e2acd2260791d90dc79104c073b7297d1960f3eb65c369409'
 assert f['source']=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
 assert f['build']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
 assert f['index']=='c0f1a7c54941e50e114d43eb2f0f7a4a810fd8a4ac8e5cd7aac59f895236d1c7'
 assert f['logging']==(mode!='quiet')and f['drains']==(19 if mode=='drain'else 0)
 assert f['air']==[1,2,3,38,39,40]and (f['activeMin'],f['activeMax'])==(106,196)
 assert f['save']['visits']==['windstars.base.network.ore-lift-1']and f['save']['quality']==2
 assert [q['n']for q in a]==[6,67,199,355,*range(391,1400,72)]
 anchors=[q for q in a if q['postGC']]
 assert [t['n'] for t in anchors]==[391,895,1399]
 for t in a:
  assert t['event']=='memory'and t['q']==2 and t['ground']and t['capsule']and t['body']=='walk'
  assert t['car'][0]=='m02.ridge-tide'and abs(t['car'][1]-1.8)<1e-6 and not t['car'][2]
  assert t['instantiations']==2 and t['frame']==t['counters']['fills']==t['counters']['blits']==t['counters']['square510']
  assert t['counters']['srcBytes']==510*510*4*t['frame']
  if t['n']>=391:
   assert t['wasm']==[['Meshopt:1',2490368],['Rapier:2',93782016]]
   assert t['dom']==631
 assert math.dist(anchors[0]['p'],anchors[-1]['p'])<.05
 return dict(windows=[roll(*t)for t in zip(anchors,anchors[1:])],whole=roll(anchors[0],anchors[-1]),
  settledAt=[slim(t)for t in anchors],cleanup=f['drains'],walkingXZFromMarker=math.dist(a[1]['p'][::2],a[3]['p'][::2]))
def recover(name,entry):
 p=entry.get('archive',name)
 raw=read(p)
 if p.endswith('.xz'):raw=lzma.decompress(raw)
 assert len(raw)==entry['bytes']and sha(raw)==entry['sha']and raw.count(b'\n')==entry['rows']
 return list(map(json.loads,raw.splitlines()))
manifest=get('manifest.json');runs={};stats={};events={}
for mode in ['baseline','quiet','drain','baseline2']:
 a=runs[mode]=list(map(json.loads,read(mode+'.jsonl').splitlines()))
 stats[mode]=verify(a,mode)
 f=a[-1];m=manifest[mode]
 assert m['route.txt']==f['commands']==sha(read('short-route.txt')) and f['driver']==m['trip.mjs']
 for file in ['probe.mjs','radar-drain.mjs']:assert m[file]==sha(read(file))
 if mode=='quiet':
  assert all(m[k]==dict(bytes=0,rows=0,sha=sha(b''))for k in ['trip','physics','frames'])
  assert f['stepLog']==f['frameLog']==None
  continue
 assert m['physics']['sha']==f['stepLog'] and m['frames']['sha']==f['frameLog']
 q=recover('',m['physics']);v=recover('',m['frames']);cmd=recover(mode+'-input.jsonl',m['trip'])
 assert len(q)==1399 and len(v)==233
 assert cmd[0]['before']=={'keys':[]} and cmd[0]['pin']['driver']==f['driver']
 assert [e['line']for e in cmd if e['event']=='command']==read('short-route.txt').decode().splitlines()
 assert not any(e.get('trusted')for e in cmd)
 assert [e['key']for e in cmd if e['event']=='press']==['windstars.base.network.ore-lift-1','map','navigation','home']
 assert [e['n']for e in cmd if e['event']=='walk']==[199,355]
 events[mode]=[e for e in cmd if e['event'] in ['press','keydown','keyup','stick','walk','guide']]
 for i,o in enumerate(q,1):
  assert o['n']==i and o['origin']==('map'if i==37 else'loop')
  assert o['solver']==[i,i,0]and o['guards']==[7784,5,2]and o['buffers']==[True,True]and o['fallback']==['',0]
  assert o['cap']and not any(o[k] for k in ['coach','wet','riding','calling','busy'])
  assert o['ground']==(i not in f['air'])and o['hp']==100 and o['q']==2 and o['res']==1 and o['step']==1/60
 for i,r in enumerate(v,1):
  assert r['n']==6*i+int(i>6)
  assert r['port']==[True,'m02.ridge-link.run.end','m02.ridge-link.saddle.limit']and r['closed']==[True]*6
  assert r['buffers']==[True,True]and r['bones']==65 and r['clips']==28 and r['q']==2 and not r['adaptive']
  assert r['yard']==v[0]['yard'] or all(r['yard'][k]==v[0]['yard'][k]for k in ['passenger','mine','receiver','routeGrant'])
  assert r['car']==v[0]['car']and r['peers']==v[0]['peers']and r['active']==q[r['n']-1]['active']
 stats[mode]['walkXZ']=sum(math.dist(q[j-1]['p'][::2],q[j]['p'][::2])for j in range(79,355))

def allEqual(L):return all(t==L[0]for t in L)
assert allEqual(list(events.values()))
for name in ['physics','frames']:assert allEqual([manifest[k][name]for k in events])
for name in ['motionSHA','radarStreamSHA','save','assets','counts','observed','air','activeMin','activeMax','source','build','index','commands']:
 assert allEqual([r[-1][name]for r in runs.values()]),name
for j in range(19):
 assert allEqual([{k:v for k,v in r[j].items() if k not in {'v8','mem','smaps','maxRss','layout'}}for r in runs.values()]),j
a=runs['baseline'][-1]
unit={}
for name in ['retained','drained']:
 d=get('canvas-'+name+'.json')
 assert d['variant']==name and d['drains']==(9 if name=='drained'else 0)
 assert [r['n']for r in d['rows']]==list(range(0,109,12))
 rr=d['rows']
 unit[name]=dict(delta=sub(rr[0],rr[-1]),sha=d['sha'],observedDrains=d['drains'])
assert unit['retained']['sha']==unit['drained']['sha']
matched=get('canvas-pixels.json')
assert matched['variant']=='pixels'and matched['drains']==3 and len(matched['frames'])==36
assert all(n==i and b==c for i,(n,b,c)in enumerate(matched['frames'],1))
assert len(set(b for n,b,c in matched['frames']))>=30
unit['matchingFrames']=len(matched['frames'])
unit['distinctImages']=len(set(b for n,b,c in matched['frames']))
rss=lambda k:stats[k]['whole']['delta']['rss']
anon=lambda k:stats[k]['whole']['delta']['anonymous']
norecord=stats['quiet']['whole']['delta']
assert all(stats[k]['whole']['delta']['rapier']==0 for k in runs)
assert all(anon(k)>120*2**20 and rss(k)>120*2**20 for k in ['baseline','quiet','baseline2'])
assert 0<rss('drain')<min(rss(k)for k in ['baseline','quiet','baseline2'])*.25
assert 0<anon('drain')<min(anon(k)for k in ['baseline','quiet','baseline2'])*.25
assert unit['retained']['delta']['rss']>90*2**20 and unit['drained']['delta']['rss']<15*2**20
result=dict(units='bytes unless explicitly marked otherwise; delta = final - initial',source=a['source'],web=a['build'],index=a['index'],
 executionOrder=list(runs),controllers='CPU B2 normal callbacks, isTrusted=false; high quality, no GPU rendering',windows=stats,
 evidence=dict(gameStepsPerRun=a['n'],framesPerRun=a['frames'],matchingRadarSamplesPerRun=19,
  radarPixelDigest=a['radarStreamSHA'],motionDigest=a['motionSHA'],stepDigest=a['stepLog'],frameDigest=a['frameLog'],sameSaveFields=True,
  completeLogs=['baseline','drain','baseline2'],quiet='rolling game-state digest and memory observations only; no original trip/frame/solver stream',
  strictGround='FAIL',air=a['air'],active=[a['activeMin'],a['activeMax']],collidersAtEnd=a['total'],buffers=2,newRailM=0),
 nativeCanvas=unit,findings=dict(
  rssGrowthReductionComparedWithEachLoggedA={k:1-rss('drain')/rss(k)for k in ['baseline','baseline2']},
  rssGrowthAvoidedComparedWithEachLoggedA={k:rss(k)-rss('drain')for k in ['baseline','baseline2']},
  anonymousGrowthAvoidedComparedWithEachLoggedA={k:anon(k)-anon('drain')for k in ['baseline','baseline2']},
  localized='Retained memory specific to the native B2 2D radar canvas in these short windows; consumer-side periodic data() confines growth.',
  causeOfEitherEarlier137='UNKNOWN',realDeviceFPS='NOT RUN',webGL='NOT RUN',android='NOT RUN',longRailRun='NOT RUN',
  limits='No inference about genuine browser or phone allocator behaviour, no attribution to a specific allocator inside the native binary.'),
 productionChanged=False)
print(json.dumps(result,ensure_ascii=False,indent=1))
