"""Verify the published, redacted evidence. Standard library only. No private game needed."""
import hashlib,json,math,sys
from pathlib import Path
if not __debug__:raise RuntimeError("assertions required")
root=Path(__file__).resolve().parent
def get(name):return json.loads((root/name).read_bytes())
def sha(name):return hashlib.sha256((root/name).read_bytes()).hexdigest()
def distance(a,b):return math.hypot(a[0]-b[0],a[2]-b[2])
base=get("checked.json")
audit=get('audit.json')
assert base['base']==base['reverse']==audit['source']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert base['candidate']==audit['overlay']=='83e4489144042940a6828293a7f5b5898196a64a55bcdb65d4dffcc3ce588e91'
assert base['patchSHA256']==audit['patch']==sha('aerie.patch')
assert audit['checked']==sha('checked.json')
assert base['pins']==[87,90] and base['sameFlags']
one,two=get('entry-stock.json'),get('entry-candidate.json')
for key in ['main','transformed','compiled','hooks','plugin','scenery','licence','land','flora','typescript']:
 assert one[key]==two[key]
assert one['main']==base['sameMain']
assert [one['pins'],two['pins']]==base['pins']
assert all(x['watched'][k]==v[m]for k,v in base['changed'].items()if k.endswith('tea.ts')for x,m in [(one,'old'),(two,'new')])
assert all(two['watched'][k]==v['new'] for k,v in base['changed'].items()if k.startswith('src/'))
assert all(two['watched'][k]==v for k,v in one['watched'].items()if k not in base['changed'])
assert base['rejectedDuplicate'] and base['reapplied'] and base['reverseBytes']
assert audit['unchangedWeb']==100 and audit['assetChecks']==101
assert audit['linked']['factoryCallsReplaced']==1 and audit['linked']['reverseSame']
assert audit['verified']==['OK 101 '+s for s in [audit['compiledWeb'],audit['manifest']]]
prefix='src/preview/m04-tour/'
allowed={'tools/m04-69.mjs',prefix+'tea.ts'}|{prefix+'aerie'+e for e in ['.ts','-art.ts','-forge.json']}
diff=(root/'aerie.patch').read_text()
paths=[v.split(' b/')[-1]for v in diff.splitlines()if v.startswith('diff --git ')]
assert len(paths)==len(allowed) and set(paths)==set(base['changed'])==allowed
added='\n'.join(v for v in diff.splitlines()if v.startswith('+')and not v.startswith('+++'))
assert not any(k in added for k in ['.warp(','localStorage','sessionStorage','setTimeout(','requestAnimationFrame','new PointLight','new MeshLambertMaterial','ColliderDesc','setInterval(','new Texture'])
for block in diff.split('diff --git ')[1:]:
 path=block.splitlines()[0].split(' b/')[1]
 if 'new file mode 'not in block:continue
 body=''.join(v[1:]+'\n' for v in block.splitlines() if v.startswith('+') and not v.startswith('+++'))
 assert hashlib.sha256(body.encode()).hexdigest()==base['changed'][path]['new']
 if path.endswith('forge.json'):plan=json.loads(body)

assert [len(plan[k]) for k in ('lilies','scree')]==[8,5]
assert audit['sourceCounts']==[base['baseFiles'],base['candidateFiles']]==[861,864]
assert audit['originalReadback'] and audit['linked']['addedBytes']==10617
a,b=get('stock.json'),get('native.json')
for k in ['before','watch','setting','marker','support','entry','depart','keys','mounted','adapter','follow','scenery','field','flora']:
 assert a[k]==b[k],k
assert a['menus'][0]['tabs']==b['menus'][0]['tabs']
assert all('m04Aerie'not in q['tabs']for q in a['menus'])
assert b['menus'][1]['tabs']==dict(a['menus'][1]['tabs'],m04Aerie=plan['title'])
assert b['marker']['id']==plan['station']=='windstars.base.network.constellation-1'
assert b['watch']['place']=='浮光观星岛' and b['watch']['layer']=='L+2'
assert distance(b['watch']['p'],plan['watch'])<.005 and distance(b['watch']['origin'],plan['home'])<.005
assert len(b['support'])==93 and len({(v[0],v[2])for v in b['support']})==93
assert all(round(v[1],3) in (122,122.082) and v[3]==1 for v in b['support'])
assert b['entry']==b['depart']==dict(points=10,bodies=627,colliders=19629)
assert b['keys']==dict(start=[1,0],landing=[2,0],end=[2,0],sameDuringRoute=True)
for d,key,entry in [(a,'base',one),(b,'candidate',two)]:
 assert d['tree']==base[key] and d['pins']==entry['pins'] and d['mounted']==entry['transformed']
 assert d['final'] and d['beforeTour']==d['afterTour']==[627,19511]
 travel=[v for v in d['actions'] if v['action']=='travel']
 assert len(travel)==1 and travel[0]['id']==plan['station'] and not travel[0]['open'] and 'xz' not in travel[0]
 assert [q['action']for q in d['actions'][3:6]]==['map','layer','travel']
 last=d['before']['p'];steps=[];walk=0;jumps=[]
 for r in d['trace']:
  step,part,x,y,z,ground,keycode,layer,owner,buffers,fallback=r
  assert not fallback and buffers=='11' and keycode in ('','KeyW','KeyS')
  steps.append(step)
  if step>=63:assert ground and layer=='L+2' and abs(x-207)<.002 and -176.21<z<-170.54
  ds=distance(last,[x,y,z])
  if ds>=.14:jumps.append(step)
  else:walk+=ds
  last=[x,y,z]
 assert steps==list(range(11,31))+list(range(32,steps[-1]+1))
 assert jumps==[travel[0]['step']+1]==[32] and abs(walk-d['metres'])<1e-8
 assert abs(math.dist(d['watch']['origin'],last)-d['back'])<1e-8 and d['back']<.3
 assert [g['key']for g in d['legs']]==['KeyW','KeyS']
 for r in d['trace']:
  held=[l['key']for l in d['legs']if l['start']<r[0]<=l['end']]
  assert r[6]==''.join(held)
 for v in d['events']:
  assert v['ground'] and v['railClear'] and all(v['buffers']) and not any(v[k]for k in ('fallback','rider','carrier','block','swim'))
  assert v['layer']=='L+2' and v['angle']==[0,.115] and [v['bodies'],v['colliders']]==[627,19629]
assert [(q['words'],q['owner'])for q in b['actions'] if q['action']=='select']==[
 ('看金隼穿环','aerie'),('结束观隼指引',''),('看金隼穿环','aerie'),('转向岛上的亭子','aerie'),('转向外侧云海','aerie'),('重访云环','aerie')]
assert b['actions'][-2]['action']=='wayClear' and not b['actions'][-1]['open']
assert b['collected'] and b['clearedAfterRevisit']
assert [x['step']for x in b['toasts'] if x['text']=='已收录 · 云环逐隼']==[571]
assert [v['index']for v in b['events']]==[0,1,1,1,1,2,2,3,0,0]
assert [v['steps']for v in b['events']]==[63,158,167,230,266,325,492,492,587,587]
assert b['repeat']==dict(frames=144,maxCentreDelta=0)
assert all(v['material']=='m04d/indigo-enamel' and v['shared'] and not v['cast'] and v['receive'] and v['culled']for v in b['parts'])
sizes=[sum(x['bytes']for x in p['attrs'].values())for p in b['parts']]
assert sizes==[135720,23280,43680]
assert [(p['lod'],p['triangles']) for p in b['parts']]==[(0,1131),(0,194),(1,364)]
assert b['still']==[1131] and [v['parts']for v in b['events']if 'parts'in v]==[[1131,194]]*2
assert [g['triangles']for g in b['gates']]==[1131,1131,364,364,1131,364,0,1131,1131,364,0,0,1131]
assert all(len(g['lod'])<=1 for g in b['gates']) and b['gates'][-2]['below']

# The disconnection left the recorded sight summary, not the clearance series.
s=get('sight.json')
cam=b['watch']
assert s['background']==a['setting']['sha256'] and s['beforeFaces']==a['setting']['triangles']==90946
assert sum(a['setting']['groups'].values())==90946 and a['setting']['skipped']==0
assert s['suspendedTriangles']==731 and s['flowerAxisMin']>2.32 and s['suspendedRimGapLowerBound']>3.52
positions={r[0]:r[2:5] for r in b['trace']}
def project(q,step):
 eye=[c+x-y for c,x,y in zip(cam['eye'],positions[step],cam['p'])]
 m=cam['matrix'];p=cam['projection']
 delta=[x-y for x,y in zip(q['p'],eye)]
 assert abs(math.hypot(*delta)-q['range'])<1e-6
 x,y,z=[sum(m[j+i]*v for i,v in enumerate(delta))for j in [0,4,8]]
 assert z<0
 uv=[-x*p[0]/z,-y*p[5]/z,-p[10]-p[14]/z]
 assert math.dist(uv,q['uvz'])<1e-6
 return uv
assert s['obstructionCount']==0 and s['poseReconstructionError']<.00002
for name in ['window','cross','bank']:
 raw=b['aperture']if name=='window'else b['frames'][name]['rays']
 assert len(raw)==len(s['rays'][name])==3
 for r,q in zip(raw,s['rays'][name]):
  u,v,w=project(r,158 if name=='window'else b['frames'][name]['step'])
  assert max(abs(u),abs(v),abs(w))<1 and q['p']==r['p']
  assert q['solid']==r['solid']==q['range']==r['range'] and not (q['oldHits']or q['addedHits'])
  assert math.dist(q['px'],[(1+u)*496,(1-v)*300])<.001
assert b['aperture'][1]['p']==plan['centre']
assert len(b['flight'])==s['sampleCount']==144
assert s['minSeparation']>.078
assert [v['step']for v in b['flight']]==list(range(181,325))
hits=[0,0];centres=[0,0]
for f in b['flight']:
 r=f['centre'];assert f['matrix'][12:15]==r['p']
 u,v,w=project(r,f['step'])
 outside=int(max(abs(u),abs(v),abs(w))>1)
 centres[outside]+=1;hits[outside]+=int(r['solid']+.0001<r['range'])
assert centres==[s['visibleCentres'],s['outsideCentres']]==[128,16]
assert hits==[s['visiblePhysicsHits'],s['outsidePhysicsHits']]==[0,12]
assert all(abs(r[1])<1 for r in s['apertureCrossing'])
assert b['flight'][0]['local'][2]<0<b['flight'][-1]['local'][2]
assert b['flight'][-1]['centre']['uvz'][0]>1
render=get('renders.json')
assert render['resolution']==[992,600] and render['renderer']==sha('view.cpp')
assert all(render[k]==cam[k]for k in ('eye','matrix','projection'))
assert render['assets']=={k:r['sha256']for k,r in dict(island=b['setting'],crag=b['crag'],**b['frames']).items()}
for k,n,step in [('before',90946,None),('cross',92271,230),('bank',92271,266)]:
 image=k+'.jpg';item=render['frames'][image]
 assert item['sha256']==sha(image) and item['poseStep']==step and item['triangles']==n
 if step:assert b['frames'][k]['step']==step and b['frames'][k]['rays'][1]['p']==b['flight'][step-181]['centre']['p']
gate=get('web-gate.json')
assert gate['state']=='BUSY' and gate['attempts']==0 and gate['status']=='NOT RUN'
print(json.dumps(dict(scope='Check archived records, not a fresh run',base=a['tree'],candidate=b['tree'],patch=sha('aerie.patch'),
 rollback=base['reverseBytes'],pins=base['pins'],staticWebEntries=audit['assetChecks'],web=gate['status'],device='NOT RUN',
 station=plan['station'],site=plan['title'],walkMetres=b['metres'],returnErrorXYZ=b['back'],supportSamples=len(b['support']),
 landing=b['watch']['origin'],watch=b['watch']['p'],back=b['trace'][-1][2:5],stamp=571,exit=b['events'][-1]['steps'],
 commonCamera=True,originalLocalTriangles=s['beforeFaces'],raysClear=9,flightSamples=s['sampleCount'],inFrameCentres=centres[0],
 offscreenHits=hits[1],sampledSeparationLowerBound=s['minSeparation'],sharedMaterial=True,attributeBytes=sum(sizes),
 localMeshesTriangles=dict(far=[1,364],near=[1,1131],watchingFlight=[2,1325],out=[0,0])),
 ensure_ascii=False,indent=1))
