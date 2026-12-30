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
assert base['candidate']==audit['overlay']=='40a7f021577cfe10764fdd59b91c759f61d19d590e287f5f3eae671be81dfe49'
assert base['patchSHA256']==audit['patch']==sha('brook.patch')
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
allowed={'tools/m04-69.mjs',prefix+'tea.ts'}|{prefix+'brook'+e for e in ['.ts','-art.ts','-forge.json']}
diff=(root/'brook.patch').read_text()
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
assert [len(plan[k]) for k in ('bank','rock','iris')]==[9,6,6]
survey=get('survey.json')
assert survey['body']==plan['body']and survey['total']==7469 and survey['points']['watch']==plan['watch']
dry=[v for v in survey['samples'] if distance(v,plan['watch'])<1.22]
assert len(dry)==survey['drySamples']==73 and not any(v[3]for v in dry)
a=get('stock.json');b=get('native.json')
assert a['tree']==base['base'] and b['tree']==base['candidate']
for k in ('mounted','scenery','field','flora','adapter','bodySha','beforeTour','afterTour'):
 assert a[k]==b[k]
assert a['pins']==87 and b['pins']==90
for s in (a,b):
 assert s['final'] and s['continuous'] and s['beforeTour']==s['afterTour']==[627,19511]
 assert not s['sameKeys'] # same pre-landing behaviour in both unseeded sessions
 assert [v['id']for v in s['actions']if v['action']=='travel']==['ws-land']
 assert [v['key']for v in s['legs']]==['KeyW','KeyS']
 assert [v['end']-v['start']for v in s['legs']]==[105,111]
 assert all(v['railClear'] and v['buffers']==[True,True] and not any(v[k]for k in ('block','fallback','carrier','rider','swim')) and v['ground']and v['bodies']==627 and v['colliders']==19597 for v in s['events'])
 rows=s['trace']
 assert [v['step']for v in s['actions']if v['action']=='travel']==[31]
 assert [r[0]for r in rows]==[i for i in range(11,rows[-1][0]+1) if i!=31]
 assert all(r[7]=='L0'and r[9]=='11' and not r[-1] and (r[0]<63 or r[5])for r in rows)
 start=s['bank']['origin'];assert distance(start,plan['home'])<.001
 assert distance(s['bank']['point'],plan['watch'])<.001
 assert s['back']<.45 and distance(start,rows[-1][2:5])<.45
 path=[s['before']['p']]+[r[2:5]for r in rows]
 delta=[distance(x,y)for x,y in zip(path,path[1:])]
 assert [i+11 for i,m in enumerate(delta)if m>.14]==[31]
 assert abs(sum(x for x in delta if x<=.14)-s['metres'])<1e-7
assert a['bank']==b['bank']
assert all(r[:8]==q[:8]for r,q in zip(a['trace'][:179],b['trace'][:179]))
assert all('m04Brook' not in k['tabs']for k in a['menus'])
assert a['menus'][0]==b['menus'][0] and 'm04Quay'in b['menus'][0]['tabs']
assert all('m04Tour'in m['tabs']for m in b['menus'])
assert b['collected']and b['clearedAfterRevisit']and b['keys']['sameDuringRoute']
assert b['keys']['entry']==b['keys']['finish']==[2,0]
assert [m['step']for m in b['toasts']if m['text'].startswith('已收录')]==[420]
assert any(m['tabs'].get('m04Brook')=='已收录 · 芦汀见鹿'for m in b['menus'])
assert any(m['words']=='结束观鹿指引'for m in b['actions']if m['action']=='select')
assert any(m['action']=='visibilitychange' for m in b['actions'])
assert not b['events'][-1]['activeTour']
assert [e['index']for e in b['events']]==[0,1,1,1,2,0,0]
parts=b['parts']
assert all(x['shared'] and x['material']=='m04d/indigo-enamel'and not x['cast']and x['receive'] and x['culled'] and x['box']==parts[0]['box']for x in parts)
assert [v['triangles']for v in parts]==[1222,34,204,379]
total=sum(attr['bytes']for obj in parts for attr in obj['attrs'].values())
assert total==220680
assert [v['triangles']for v in b['gates']]==[1460,1460,379,379,1460,379,0,1460,1460,379,0,0,1460]
assert all((len(v['lod']),v['triangles'])in [(3,1460),(1,379),(0,0)]for v in b['gates'])
assert b['poses']['rest']['sha256']==b['poses']['drink']['sha256']
assert len({b['poses'][k]['sha256'] for k in ['drink','lift','raised']})==3
sight=get('sight.json')
assert sight['setting']==b['setting']==get('initial.json')['setting']
assert not sight['first'][0]['clear']
assert sum(sight['setting']['counts'].values())==50881
for key in ['drink','lift','raised']:
 rays=sight['final'][key]
 assert len(rays)==3
 assert all(v['clear'] and not v['localTriangleHits'] and v['p']==r['p'] and abs(r['range']-r['solid'])<1e-5 for v,r in zip(rays,b['poses'][key]['rays']))
assert abs(sight['tipMinusSurfaceMetres'])<.002

web=get('web.json')
assert web['manifest']==audit['manifest']and web['driver']==sha('visit.mjs')
assert web['fresh'] and web['closed'] and not web['errors'] and not web['images']
assert int((root/'web.exit').read_text())==1 and web['failure']['phase']=='outbound' and web['status']=='HOLD'
assert all(e['trusted']for e in web['events'])
assert any(e['type']=='click' and e.get('brook')==plan['body']for e in web['events'])
assert any(e['type']=='click' and e.get('id')=='ws-land' for e in web['events'])
assert [e['key'] for e in web['events']if e['type']=='keydown']==['KeyM','KeyM','KeyW']
assert [e['key'] for e in web['events']if e['type']=='keyup']==['KeyM','KeyM','KeyW']
assert all(v['quality']==2 and not(v['auto']or v['busy']or v['lost']or v['fallback']or v['bypass'])and v['locked']and v['buffers']==[1,1] for v in web['path'])
r=[v for v in web['path']if v['steps']>=66]
assert r[0]['steps']==66 and r[-1]['steps']==154 and not any(not v['ground']for v in r)
assert all(v['title']=='溪风村'for v in r)
dist=sum(distance(v['p'],u['p'])for v,u in zip(r[1:],r))
remain=distance(r[-1]['p'],plan['watch'])
assert remain>1.22 and all(distance(q['p'],plan['watch'])>1.22 for q in r)
interval={k:[min(s),max(s)]for k in ['calls','triangles']for s in [[v['renderer'][k]for v in r]]}
assert (root/'renders.json').is_file()
if (root/'renders.json').is_file():
 report=get('renders.json')
 assert report['eye']==a['bank']['eye'] and report['aim']==a['bank']['aim']
 assert report['backdrop']==b['setting']
 for name,record in report['images'].items():
  assert record['sha256']==sha(name)
  images=report['images']
  if name!='before.jpg':
   assert record['visibleTriangles']-images['before.jpg']['visibleTriangles']==1460
   assert record['additionalPose']==b['poses'][name[:-4]]['sha256']
print(json.dumps(dict(overlay='CHECKED',near=[3,1460],far=[1,379],attributeBytes=total,metres=b['metres'],
 returnError=b['back'],stampStep=420,localRays=9,native='PASS short menu walk only',
 web='HOLD outbound',realInputs=len(web['events']),outSamples=len(r),lastMeasuredXZ=dist,toCentre=remain,
 outsideRadius=remain-1.22,wholeFrame=interval,images=(root/'renders.json').is_file(),android='NOT RUN'),indent=1))
