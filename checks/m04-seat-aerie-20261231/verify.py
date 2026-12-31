"""Offline, read-only audit of the recorded walk. Optionally supply 3e3a3cb's native.json."""
import hashlib,json,lzma,math,sys
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
root=Path(__file__).resolve().parent
def read(name):return json.loads((root/name).read_bytes())
def sha(name):return hashlib.sha256((root/name).read_bytes()).hexdigest()
def good(report,key):return next(e for e in report['events']if e['id']==key)
def xyz(a,b):return math.dist(a,b)
def plane(a,b):return math.hypot(a[2]-b[2],a[4]-b[4])
def path(q):
 ev=q['events']
 assert q['final']and q['mode']['size']==[992,600]and q['mode']['quality']==2 and not q['mode']['adaptive']
 assert all(v['buffers']==[True,True]and not v['fall']and v['railClear']for v in ev)
 assert all(v[10]=='11'and not v[11]for v in q['trace'])
 assert q['keys']['landing']==q['keys']['end']and q['keys']['unchanged']
 a=good(q,'arrive');b=good(q,'back')
 assert a['budget']==q['depart']==b['budget']==dict(points=10,bodies=627,colliders=19629)
 assert a['steps']==67 and a['layer']==b['layer']=='L+2'
 rows=[v for v in q['trace']if a['steps']<=v[0]<=b['steps']]
 assert all(v[5]and v[7]=='L+2'and v[6]in ('','KeyW','KeyS')for v in rows)
 assert not any(v['type']=='mapTarget'and a['steps']<=v['step']<=b['steps']for v in q['actions'])
 assert q['actions'][0]['id']=='windstars.base.network.constellation-1'
 assert rows[0][2:5]==a['p']and rows[-1][2:5]==b['p']
 run=sum(plane(v,w)for v,w in zip(rows,rows[1:]))
 back=xyz(a['p'],b['p'])
 assert abs(run-q['travel'])<1e-8 and 11.0<run<11.1
 assert abs(back-q['back'])<1e-8 and back<.30
 assert len(q['support'])==93 and all(121.999<y<122.083 and up==1 for x,y,z,up in q['support'])
 return dict(start=a['p'],watch=good(q,'watch')['p'],back=b['p'],metresXZ=run,missXYZ=back,groundedSamples=len(rows),
   fromStep=a['steps'],throughStep=b['steps'],maxGapSteps=max(w[0]-v[0]for v,w in zip(rows,rows[1:])))
i=read('integration.json');p=read('production.json');s=read('sight.json');r=read('renders.json')
q=json.loads(lzma.decompress((root/'aerie.json.xz').read_bytes()));b=read('seat.json')
kit=read('private-readback.json');rebuild=kit['readback']['rebuild']
assert kit['readback']['match']and kit['bytes']==kit['receiptSize']==99339970
assert rebuild['runnerMatched']and rebuild['runnerFiles']==120 and rebuild['metadataAndFlagsMatched']
assert i['base']==i['reversed']and i['overlay']==i['reapplied']==p['source']==rebuild['source']
assert i['counts']==[870,873]and i['pins']==[96,99]and i['rejectedDuplicate']
assert i['patch']==sha('seat-aerie.patch')and len(i['touched'])==5
assert i['upstream']==kit['upstream']['commit']
for section in (root/'seat-aerie.patch').read_text().split('diff --git ')[1:]:
 name=section.splitlines()[0].split(' b/')[1]
 previous,now=i['touched'][name]
 if not previous:
  blob=''.join(x[1:]+'\n'for x in section.splitlines()if x.startswith('+')and not x.startswith('+++')).encode()
  assert hashlib.sha256(blob).hexdigest()==now
  if name.endswith('/aerie.ts'):
   blob=blob.replace(b'prior:ReturnType<typeof import("./cascade").makeCascade>',b'prior:ReturnType<Base>')
  assert hashlib.sha256(blob).hexdigest()==i['original'][name]
assert p['manifest']==q['manifest']==rebuild['manifest'] and p['seatWeb']==b['manifest']
assert p['typecheck']and p['pins']==99 and p['entries']==101 and p['identicalAssets']==70 and p['sameSeatEntries']==86
assert p['storage']==30 and p['rejected']==6 and p['effective']==57 and p['flagsAdded']==[]
assert p['isolatedVerify']==['OK 101 '+q['manifest']]*2
assert q['driverHash']==b['driverHash']==sha('play.mjs')and b['hostHash']==q['hostHash']
assert b['support']==q['support']and b['watch']==q['watch']==r['stockCamera']and b['setting']==q['setting']==r['before']
assert q['setting']['sha256']==s['background']and q['setting']['triangles']==91090 and not q['setting']['skipped']
baseline=path(b);trial=path(q)
assert trial['groundedSamples']==509 and q['walkDone']and q['cleared']and q['afterOther']and q['collected']
assert [v['words']for v in q['actions']if v.get('tag')=='m04Aerie']==['看金隼穿环','结束观隼指引','看金隼穿环','转向岛上的亭子','转向外侧云海','重访云环']
assert [(v['code'],v['type'],v['step'])for v in q['actions']if v['step']<=591 and 'code'in v]==[
 ('KeyW','down',67),('KeyW','up',143),('KeyS','down',496),('KeyS','up',570)]
assert any(v['step']==162 and v['type']=='reviewMap'for v in q['actions'])
assert [good(q,t)['index']for t in ['watch','question','replay','correct','back','exit']]==[1,2,2,3,0,0]
assert [v['step']for v in q['toasts']if v['text']=='已收录 · 云环逐隼']==[575]
assert [v['step']for v in q['menus']if v['tabs'].get('m04Aerie')=='已收录 · 云环逐隼']==[591,1472]
tags=['m04Windward','m04Cascade','m04Roost']
assert [v['tag']for v in q['shared']]==tags
assert all(not v['active']and v['stamp']for v in q['shared'])
assert [v['added']for v in q['shared']]==[[364],[],[]]
assert all(len(m['tabs'])==2 and 'm04Tour'in m['tabs']for m in q['menus'])
for tag in tags:
 owner=tag[3:].lower()
 assert good(q,owner+'-on')['owner']==owner and good(q,owner+'-on')['ground']
 assert any(tag in m['tabs']and not m['clear']for m in q['menus'])
assert [(v['id'],v['step'])for v in q['actions']if v['type']=='mapTarget']==[
 ('windstars.base.network.constellation-1',31),('site-3',592),('windstars.base.network.cascade',630),
 ('site-4',843),('windstars.base.network.constellation-1',1436)]
air=[v[1]for v in q['trace']if not v[5]]
assert air==['grove']*36
assert [v['triangles']for v in q['gates']]==[1131,1131,364,364,1131,364,0,1131,1131,364,0,0,1131]
assert [v['triangles']for v in q['parts']]==[1131,194,364]
assert all(v['shared']and v['material']=='m04d/indigo-enamel'and not v['cast']for v in q['parts'])
attr=sum(attr['bytes']for v in q['parts']for attr in v['attrs'].values())
assert attr==202680 and good(q,'watch')['parts']==[1131]and good(q,'bank')['parts']==good(q,'cross')['parts']==[1131,194]
assert [v['step']for v in q['flight']]==list(range(185,329))
assert q['motion']['replayError']==0 and q['motion']['replay']==144
obs=kit['upstream'];assert obs['allThreePartsIdentical']and obs['peakMatrixDifference']==q['motion']['vsReference']<2e-12
if len(sys.argv)>1:
 raw=Path(sys.argv[1]).read_bytes()
 assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==obs['blob']
 original=json.loads(raw)
 assert original['parts']==q['parts']and len(original['flight'])==len(q['flight'])
 assert max(abs(a-b)for u,v in zip(original['flight'],q['flight'])for a,b in zip(u['matrix'],v['matrix']))==obs['peakMatrixDifference']
centre=[v['centre']for v in q['flight']];visible=[v for v in centre if max(map(abs,v['uvz'][:2]))<=1]
assert len(visible)==s['visibleCentres']==128 and not s['visiblePhysicsHits']
assert all(v['range']-v['solid']<=1e-4 for v in visible)
assert s['outsideCentres']==16 and s['outsidePhysicsHits']==12
assert len(s['clearanceByPose'])==144 and s['minSeparation']>.078 and not s['obstructionCount']
rays=sum(s['rays'].values(),[]);assert len(rays)==9 and not any(v['oldHits']or v['addedHits']for v in rays)
assert r['matrix']==q['watch']['matrix']and r['projection']==q['watch']['projection']and sha('view.cpp')==r['renderer']
for name,v in r['frames'].items():
 assert sha(name)==v['sha256']and v['triangles']==(91090 if name=='before.jpg'else 92415)
assert read('lock.json')['web']=='NOT RUN'
summary=dict(scope='CPU production entry and offline geometry only. No browser rendering or device measurement.',
 seat=baseline,candidate=trial,supportSamples=len(q['support']),markerTravelIncluded=False,watchStep=162,stampStep=575,
 backMenuStep=591,entryAndExit=tags,groveUngroundedSamples=len(air),retainedStep=1472,
 meshes=dict(attributeBytes=attr,far=[364],near=[1131],inFlight=[1131,194],below=[]),
 visibleCentres=len(visible),outsideCentres=16,selectedClearRays=len(rays),minDiscreteSeparation=s['minSeparation'],
 directReference=obs,runnerFilesRebuilt=rebuild['runnerFiles'],web='NOT RUN')
if (root/'SHA256SUMS').is_file():
 for line in (root/'SHA256SUMS').read_text().splitlines():
  expected,name=line.split('  ');assert name==Path(name).name and sha(name)==expected,name
 assert read('summary.json')==summary
print(json.dumps(summary,indent=1,ensure_ascii=False))
