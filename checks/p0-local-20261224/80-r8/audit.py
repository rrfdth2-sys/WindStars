"""Recompute counter deltas and nearest-rank P95 from sanitized integer microseconds."""
import csv,hashlib,json,math,sys
from pathlib import Path
from statistics import mean
assert __debug__
D=Path(__file__).resolve().parent
def obj(p):return json.loads((D/p).read_bytes())
def rows(p):
 with (D/p).open() as fp:
  return [{k:(v if k=='phase' else float(v) if k in ('metres','speed') else int(v)) for k,v in r.items()} for r in csv.DictReader(fp)]
def tail(a):return sorted(a)[math.ceil(.95*len(a))-1]
def timing(r,k):
 a=[x[k+'_us'] for x in r]
 return [round(mean(a)/1000,4),tail(a)/1000]
def measure(r):
 out={k:timing(r,k) for k in ['wall','cpu','query','inner','tree']}
 for k in ['reads','normals','trees','supports','bodies','analytic']:out[k]=sum(x[k] for x in r)
 return dict(n=len(r),**out,perStep=round(out['reads']/len(r),4))
def window(f,l,h):
 segment=[x for x in f if l<=x['relative_step']<=h]
 assert segment[0]['relative_step']==l and segment[-1]['relative_step']==h
 q=segment[1:];assert all(x['steps']==6 for x in q) and len(q)*6==h-l
 delta=lambda k: q[-1]['cumulative_'+k]-segment[0]['cumulative_'+k]
 return dict(steps=h-l,frames=len(q),distance=round(q[-1]['metres']-segment[0]['metres'],7),
   wallS=round(sum(x['raf_us'] for x in q)/1e6,5),reads=sum(x['reads'] for x in q),
   trees=delta('trees'),supports=delta('supports'),bodies=delta('bodies'),analytic=delta('analytic'),
   simPerStep=round(sum(x['sim_us'] for x in q)/1000/(h-l),4),raf=timing(q,'raf'),callback=timing(q,'callback'))
on,off,obj80=obj('on.json'),obj('off.json'),obj('observations.json')
assert on['baseCommit']==off['baseCommit']=='f9ce431b961a466cb44cfa655973a391966fcc55'
assert on['sameFixed']==off['sameFixed']==70 and off['completeRollback'] and off['sameWebBytesByName']==100
assert hashlib.sha256((D/'head-on-69.patch').read_bytes()).hexdigest()==on['patch']==off['patch']
assert off['buildSource']=='87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f'
assert off['manifest']['sha256']=='809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a'
names=['A1','B1','B2','A2'];n={d:rows(d+'.csv') for d in names}
for d,s in n.items():
 assert len(s)==1270 and [x['step'] for x in s]==list(range(1,1271))
 for x,a in zip(s,n['A1']):
  assert x['analytic']>=0 and x['analytic']==a['reads']-x['reads']==a['normals']-x['normals']
  assert x['analytic']<=x['supports'] and all(a[k]==x[k] for k in ['bodies','supports','trees'])
  assert all(x[k]>=0 for k in ['wall_us','cpu_us','query_us','inner_us','tree_us'])
  if x['analytic']:assert d.startswith('B') and (528<=x['step']<=635 or 1013<=x['step']<=1167)
 assert sum(a['analytic'] for a in s)==(14704 if d.startswith('B') else 0)
 info=obj80['native'][d]
 assert info['source']==(off if d.startswith('A') else on)['buildSource']
 assert info['audit67']==obj80['native']['A1']['audit67'] and info['audit67']['penetrations']==info['audit67']['ungrounded']==0
 assert all(info[k]==obj80['native']['A1'][k] for k in ['routeHash','state67','metres','firstFull','gapMax','stopNext','stopSpeed'])
 assert info['stopNext']==info['gapMax']==0 and info['legacy']==8 and info['holdSteps']==30
spans={'call':[25,716],'boarding':[717,982],'depart':[983,1240],'ride':[1013,1204],'first96':[1013,1108],'hold':[1241,1270],'total':[1,1270]}
out={'units':'milliseconds [mean, nearest rank P95]. A and B pool both repetitions.','native':{},'web':{}}
for label,(lo,hi) in spans.items():
 m={d:x[lo-1:hi] for d,x in n.items()}
 for arm in 'AB':m[arm]=m[arm+'1']+m[arm+'2']
 out['native'][label]={'steps':[lo,hi],**{k:measure(x) for k,x in m.items()}}
for d in names:
 r=out['native']['ride'][d]
 assert (r['n'],r['trees'],r['supports'],r['bodies'])==(192,192,27732,4622)
 assert r['reads']==(173678 if d.startswith('A') else 165418)
q={}
for arm in 'AB':
 f=rows('web'+arm+'.csv');meta=obj80['web'][arm]
 assert meta['web']==(off if arm=='A' else on)['manifest']['sha256'] and meta['quality']==0 and meta['fresh'] and meta['protectedKeys']==8
 assert not meta['errors'] and all(c['trusted'] for c in meta['clicks'])
 assert all(x['frame']==y['frame']+1 and x['relative_step']==y['relative_step']+x['steps'] for x,y in zip(f[1:],f))
 assert len(f)==meta['totalFrames'] and f[-1]['speed']==0 and f[-1]['metres']==f[-7]['metres']
 assert len([x for x in f if x['phase']=='hold'])==6
 start=meta['clicks'][0]['step']-meta['clicks'][-2]['step']
 ride=window(f,30,222);call=window(f,start+30,start+660)
 assert (ride['trees'],ride['supports'],ride['bodies'])==(192,27732,4622)
 assert ride['reads']+ride['analytic']==172878 and call['reads']+call['analytic']==487085 and call['trees']==631
 q[arm]=[x for x in f if 30<x['relative_step']<=222]
 out['web'][arm]={'call':call,'ride':ride}
assert all(x[k]==y[k] for x,y in zip(q['A'],q['B']) for k in ['relative_step','metres','speed','draw','cumulative_trees','cumulative_supports','cumulative_bodies'])
assert [[i,y['triangles']-x['triangles']] for i,(x,y) in enumerate(zip(q['A'],q['B']),1) if x['triangles']!=y['triangles']]==obj80['triangleDifferences']
e=obj80['exit'];assert e['audit67']['checks']==8544 and e['audit67']['penetrations']==e['audit67']['ungrounded']==0 and e['finalParts']==21793
assert e['end72']['ground'] and e['end72']['keys']==8 and {'plate-refused','safe-exit','inside-refused'}<=set(e['phases'])
if '--compute' in sys.argv:
 print(json.dumps(out,ensure_ascii=False,indent=1));sys.exit()
assert out==obj('results.json')
safety=obj('safety.json')
for kind in ['missing','resize','obstacle','shadow','identity']:
 v=safety[kind];r=v['safety80'];assert r['kind']==kind and v['source']==on['buildSource']
 assert r['errors']==0 and r['refused'] and r['occupied']==2 and r['atPoint']==348
 if kind=='shadow':
  assert r['verified']==r['sameCollider']==14704 and r['after']==5460 and r['seam']>0 and r['misses']==0
  assert v['state67']==obj80['native']['B1']['state67']
 else:
  assert r['changed']==1045 and r['prior']==r['verified'] and r['prior']>0
  if kind=='identity':assert r['revoked'] and r['replaced'] and r['legacy']>0 and r['beforeCount']==r['afterCount'] and r['misses']==0
  else:
   assert r['reason']=='seated-motion' and r['distance']==r['stopped']==r['next']==0 and r['locked'] and not r['door']
   if kind=='obstacle':assert r['blocker']=='unknown-physical-blocker' and r['realContact']
   else:
    assert r['revoked'] and r['legacy']>0 and r['blocker']=='unsupported-wheel' and r['misses']>0
    if kind=='missing':assert r['removed']==r['beforeCount']-r['afterCount']==3
    else:assert r['raised']>.054 and r['beforeCount']==r['afterCount']
print('Verified 5,080 native steps, 429 Web frames, exit and five safety replays. HOLD.')

