"""Validate the public receipts offline. This does not run or impersonate the game."""
from pathlib import Path
import hashlib, json, math, os, re
if not __debug__: raise RuntimeError('Assertions required')
here=Path(__file__).resolve().parent
prior=Path(os.getenv("WS_PRIOR_CHECKS",str(here.parent)))
sha=lambda b:hashlib.sha256(b).hexdigest()
read=lambda s:json.loads((here/s).read_bytes())
if (here/'SHA256SUMS').exists():
 for row in (here/'SHA256SUMS').read_text().splitlines():
  h,name=row.split('  ')
  assert Path(name).name==name and sha((here/name).read_bytes())==h,name
j,c,a,n,b,w=map(read,['joins.json','checked.json','audit.json','native.json','bounds.json','web.json'])
assert sha((here/'native.json').read_bytes())=='3d632469669b3e013fec18f1bf041090e398d0093ec22bd6343fb8a1db14176b'
assert sha((here/'bounds.json').read_bytes())=='1297cb368a7a5130345c8adcac3f765d34a2751c07b0a4c5d94aa509a40391a8'
patch=(here/'joined.patch').read_bytes()
assert sha(patch)==j['patch']==c['patch']==a['patch']=='97989a01ed98b8f4a164bd3845a805cda9727b452e0a3f70890f5e6c9c1b4f90'
old,now=c['clean'],c['candidate']
assert old['tree']==a['source']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert now['tree']==a['overlay']==n['treeDigest']==b['treeDigest']=='1067aba789e637a45d32c47c3ba5d7a1769d56b0acdff7049c43f80d3b5b7a53'
assert old['transformed']==n['mounted']==b['mounted']
assert [old['files'],now['files']]==a['sourceCounts']==[861,870]
assert [old['pins'],now['pins']]==j['guardFiles']==a['sourceChecks']==[87,96] and n['pins']==b['pins']==96
assert old['tsc']==now['tsc']==0 and c['reverseExact']
for k in ('main','transformed','compiled','hooks','scenery','licence','land','flora','typescript'):
 assert old[k]==now[k]
prefix='src/preview/m04-tour/'
tea=prefix+'tea.ts'
assert {k for k in old['watched'] if old['watched'][k]!=now['watched'][k]}=={tea}
assert a['changed']==j['sites']==[tea,'tools/m04-69.mjs']
assert set(now['watched'])-set(old['watched'])==set(a['added']) and len(a['added'])==9
assert all(a[k] for k in ('duplicateRejected','reverseExact','reapplyExact','originalReadback'))
assert a['linked']['reverseSame'] and a['linked']['factoryCallsReplaced']==1
assert a['linked']['sources']==a['added'] and a['linked']['addedBytes']==27438
assert a['linked']['chain']=='\n'.join(j['routeFactory'].splitlines()[1:])
assert [a['assetChecks'],a['unchangedWeb']]==[101,100]
assert a['verified']==['OK 101 '+a[k] for k in ('compiledWeb','manifest')]
assert w['manifest']==a['manifest'] and w['visitSHA256']==sha((here/'visit.mjs').read_bytes())
assert w['rawExit']=='73\n' and w['exit']==73 and w['attempts']==1 and w['logBytes']==0 and not w['webDirCreated']
assert w['status']==w['handset']=='NOT RUN' and w['owlReturn']==w['butterflyLowAngle']=='HOLD'
files={}
for section in patch.decode().split('diff --git a/')[1:]:
 header,rest=section.split('\n',1)
 name,name2=header.split(' b/')
 assert name==name2 and name not in files
 files[name]=''.join(s[1:] for s in rest.splitlines(True) if s.startswith('+') and not s.startswith('+++'))
assert sorted(files)==sorted(c['outputs'])==j['sharedOutputs']==sorted(a['changed']+a['added'])
assert j['routeFactory'] in files[tea]
assert not re.search(r'localStorage|sessionStorage|setItem\(|requestAnimationFrame|setInterval\(|setTimeout\(|PointLight|addCollider|\.warp\(',''.join(files.values()))
for name,receipt in j['previews'].items():
 assert receipt['reverseExact'] and receipt['runtimePreserved']
 for k,digest in receipt['original'].items():
  raw=files[k]
  assert sha(raw.encode())==c['outputs'][k]==now['watched'][k]
  if receipt['onlyTypeChange'] and k==prefix+name+'.ts':
   prev=receipt['predecessor']
   spec='type Prior=ReturnType<typeof import("./'+prev+'").make'+prev.capitalize()+'>'
   assert raw.count(spec)==1
   raw=raw.replace(spec,'type Prior=ReturnType<typeof import("./lake").makeLake>')
  assert sha(raw.encode())==digest
# Reconstruct the sequence from primary step rows, not from the three prior tests.
assert n['final'] and n['phase']=='joined' and n['open']==[0] and not n['unavailable'] and 'failure' not in n
assert n['beforeTour']==n['afterTour']==[627,19511]
t=n['trace']
assert n['before']['steps']==10 and t[0][0]==11 and t[-1][0]==1702 and len(t)==1684
assert all(len(v)==11 and v[9:] == ['11',''] and v[6] in ('','KeyW','KeyS') for v in t)
pos={r[0]:r for r in t}
events={e['id']:e for e in n['events']}
assert len(events)==len(n['events'])==35
for e in events.values():
 assert not any(e[k] for k in ('swim','fallback','block','carrier','rider'))
 assert e['railClear'] and e['buffers']==[True,True] and e['ground']
 assert e['p']==pos[e['steps']][2:5] and e['activeTour']==bool(e['owner'])
 assert sum(v[0]>0 for v in e['gated'].values())<=1
moves=[r for r in n['actions'] if r['action']=='travel']
assert [r['part'] for r in moves]==['roost','windward','bower','lake','prism','revisit-roost','revisit-windward','revisit-bower']
assert [r['id'] for r in moves]==['ws-land','site-3','site-0','ws-land','ws-land','ws-land','site-3','site-0']
assert moves[0]['prior']=='bower' and not any(r['prior'] for r in moves[1:])
assert [v[0] for u,v in zip(t,t[1:]) if v[0]!=u[0]+1]==[r['step']+1 for r in moves]
assert sorted(pos.keys()|{r['step'] for r in moves})==list(range(11,1703))
for m in moves:
 assert not m['owner'] and not m['open']
 e=events['arrive-'+m['part']]
 assert e['steps']==m['step']+32 and e['layer']==m['layer'] and not e['owner']
 assert math.dist(m['p'],e['p'])<.15
dxz=lambda p,q:math.hypot(q[2]-p[2],q[4]-p[4])
def walked(lo,hi):
 return sum(dxz(pos[i-1],pos[i]) for i in range(lo+1,hi+1))
largest=max(dxz(u,v) for u,v in zip(t,t[1:]) if v[0]==u[0]+1)
assert largest<.078
keys={}
for l in n['legs']:
 assert pos[l['start']][2:5]==l['from'] and pos[l['end']][2:5]==l['to']
 assert abs(walked(l['start'],l['end'])-l['metres'])<1e-8
 for i in range(l['start']+1,l['end']+1):
  assert i not in keys and pos[i][1]==l['part']
  keys[i]=l['key']
assert keys=={r[0]:r[6] for r in t if r[6]}
assert [(e['step'],e['key']) for e in n['actions'] if e['action'] in ('down','up')]==[(e[x],e['key']) for e in n['legs'] for x in ('start','end')]
names=['roost','windward','bower']
tags={k:'m04'+k.capitalize() for k in names}
assert [v['name'] for v in n['trips']]==names
assert len(n['menus'])==31 and not n['menus'][1]['tabs']
assert all(len(set(m['tabs']).intersection(tags.values()))<=1 for m in n['menus'])
selected=[x for x in n['actions'] if x['action']=='select']
assert [v['owner'] for v in selected[:6]]==['tea','bower','','bower','meadow','bower']
assert {v['tag'] for v in selected if not v['owner']}==set(tags.values())
assert all(events['legacy-'+k]['owner']==k for k in ['lake','prism','tea','meadow'])
assert not any(events['clear-'+k]['owner'] for k in ('lake','prism'))
assert not events['outside']['owner'] and events['outside']['p'][2]>-13.7
assert list(next(m['tabs'] for m in n['menus'] if m['part']=='exit-corridor'))==['m04Tour']
assert n['focus']['recovered']-n['focus']['breakAt']==59
assert -.78<n['focus']['partial']<.35 and abs(n['focus']['final']-.35)<.00001
assert n['suppressedSaves']==1 and [q['step'] for q in n['actions'] if q['action']=='visibilitychange']==[165]
assert [(x['step'],x['words']) for x in selected if 624<x['step']<=702]==[(663,'金色长穗'),(702,'冰蓝星花')]
assert '再看看' in events['try-again']['hint'] and events['try-again']['index']==1
assert [r['step'] for r in n['transitions'] if '导航里答题' in r['hint']]==[663,702]
assert any('蓝蝶起飞' in x['hint'] and x['step']==1110 for x in n['transitions'])
assert n['persistedKeys']['extraKeys']==[1,0] and not n['persistedKeys']['addedTourKey']
assert b['final'] and b['immobileProbes'] and b['addedCount']==1
assert b['keyDigest']==sha(b'windstars.u01-g-copy-v2.wayfinding.1')
assert [x['level'] for x in b['layers']]==['L0','L+1']
assert len(b['tests'])==len({v['id'] for v in b['tests']})==39
for v in b['tests']:
 wanted=tags[v['id'].split('-')[0]] if v['id'].endswith('-in') else None
 assert wanted==v['wanted']
 assert [x for x in v['all'] if x in tags.values()]==([wanted] if wanted else [])
for k in names:
 assert sum(v['wanted']==tags[k] for v in b['tests'])==6
# Only these LOD and inventory comparisons need the predecessor files.
presets={'roost':('silver-step','roost','0d72750728438e3b8f5bea6e976fba95e9242a1e2428f70409fd30d5f902b550'),
 'windward':('windward','windward','8721fd2a2694c4a8e2747a52d271ea34c96dcede5ceb28d8d65fc53ef5f93f2c'),
 'bower':('silver-step','perch','6d830153c99a8da8de1c09ac66fe55e04ea783f6b97f566b21a093943d7fe19a')}
assert len(n['resources'])==10 and sum(q['bytes'] for q in n['resources'])==1934460
assert len(n['gates'])==2 and all(v==[0,0] for r in n['gates'] for v in r['visible'].values())
metrics=[]
for trip in n['trips']:
 k=trip['name']
 tag=tags[k]
 start,turn,back,done=[events[v+'-'+k] for v in ('arrive','observed','returned','retained')]
 assert start['steps']==trip['startStep'] and start['p']==trip['start']
 assert events['watch-'+k]['p']==trip['view'] and turn['steps']==trip['turn']
 assert back['p']==trip['finish'] and back['hint']==trip['stamp'] and back['steps']==trip['collected']+22
 assert events['readback-'+k]['steps']==trip['readback']<done['steps']
 assert any(x['step']==trip['collected'] and x['hint']==trip['stamp'] for x in n['transitions'])
 for at in [trip['readback'],done['steps']]:
  assert any(m['tabs'].get(tag)==trip['stamp'] and m['step']==at for m in n['menus'])
 legs=[q for q in n['legs'] if q['part']==k]
 assert [q['key'] for q in legs]==['KeyW','KeyS'] and legs[1]['start']==trip['turn']
 assert all(pos[i][5] and pos[i][8]==k for i in range(start['steps']+1,back['steps']+1))
 length=walked(start['steps'],back['steps'])
 assert abs(length-trip['metres'])<1e-8
 err=math.dist(start['p'],back['p'])
 assert err<.56
 label,prev,h=presets[k]
 raw=(prior/('m04-'+label+'-20261230')/(prev+'.json')).read_bytes()
 assert sha(raw)==h
 oldCase=json.loads(raw)
 lod=[dict(metres=v.pop('range'),**v) for v in oldCase['lod']]
 assert n['lod'][k]==lod and len(lod)==9
 ref=[dict(key=k,name=v['name'],material=v['material'],faces=v['triangles'],instances=v['instances'],
  bytes=v['vertexBytes']+v['instanceBytes']) for v in oldCase['assets']]
 assert ref==[v for v in n['resources'] if v['key']==k]
 near=[lod[0]['batches'],lod[0]['triangles']]
 assert turn['inView'][k]==turn['gated'][k]==near
 metrics.append((k,round(length,4),round(err,4),trip['collected'],done['steps'],near,sum(v['bytes'] for v in ref)))
print('Native steps',len(t),'transfers',len(moves),'largest planar step',round(largest,6),'bounds',len(b['tests']))
for q in metrics: print(*q)
print('Evidence consistent. No Web, device, visual or FPS conclusion.')
