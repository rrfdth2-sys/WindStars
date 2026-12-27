"""Read redacted production traces and independently compute matching windows."""
from pathlib import Path
import json, math, sys, statistics
here=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_text())
def save(p,x):p.write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
arms=['A1','B1','B2','A2']
def clean(src,k):
 a=read(src/('web'+k)/'run/station.json')
 assert a['protectedKeys']==8 and a['fresh'] and not a['errors'] and a['start']['offline']
 c,=a['trace']['clicks']
 assert c['name']=='passenger' and c['trusted']
 base=read(here/('rollback.json' if k[0]=='A' else 'build.json'))
 assert a['web']==base['manifest']['sha256']
 assert a['viewport']=={'width':1280,'height':720} and a['start']['quality']==a['arrive']['dpr']==1
 assert 'swiftshader' in a['start']['engine'].lower()
 raw=a['trace']['frames']
 assert len(raw)>=18
 prev=c['tree']
 rows=[]
 for i,f in enumerate(raw[:18]):
  assert f['safe'] and f['solves']==f['steps'] and f['active']==106 and f['deck'] and not f['door'] and not f['fallback'] and not f['hold']
  assert f['bypass']==0 and f['parts']==21793 and f['point']=='through'
  assert f['phase']=='calling' and f['draw']>0 and f['tri']>0 and f['quality']==1
  assert f['full']>=prev and (not i or f['i']==raw[i-1]['i']+1 and f['t']==raw[i-1]['t']+f['steps'])
  v={s:f[s] for s in ['i','step','steps','solves','active','safe','parts','bypass','point','reads','draw','tri','quality','width','height','dist','v','sim','solve','cpu','render']}
  v.update(rapierMs=v.pop('solve'),frameMs=v.pop('cpu'),t=f['t']-c['at'],trees=f['full']-prev,gapAfterMs=round(raw[i+1]['ms'],4) if i<17 else None)
  rows.append(v);prev=f['full']
 a17=raw[16]
 if k[0]=='B':assert a17['r83']['run'] and a17['route83']['groups']>0
 return dict(web=a['web'],launcher=a['launcher'],browser=a['browser'],engine=a['start']['engine'],viewport=a['viewport'],
  quality=a['start']['quality'],dpr=a['arrive']['dpr'],legacy=a['protectedKeys'],fallback=sum(bool(f['fallback']) for f in raw[:18]),assets=a['assets'],
  clickStep=c['at'],buttonMs=round(c['end']-c['begin'],3),buttonToRafMs=round(c['raf']-c['time'],3),buttonTrees=c['tree']-c['full'],
  layer=a17.get('r83'),travel=a17.get('route83'),rows=rows)
def stat(a):
 return [round(statistics.mean(a),3),round(sorted(a)[math.ceil(.95*len(a))-1],3)]
def summary(a):
 n=sum(r['steps'] for r in a)
 assert all(x['steps']==x['solves']==6 for x in a)
 return dict(frames=len(a),steps=n,trees=sum(r['trees'] for r in a),queries=sum(r['reads'] for r in a),
  queriesPerStep=round(sum(r['reads'] for r in a)/n,3),
  simPerStepMs=stat([r['sim']/r['steps'] for r in a]),rapierPerStepMs=stat([r['rapierMs']/r['steps'] for r in a]),
  frameWorkMs=stat([r['frameMs'] for r in a]),renderMs=stat([r['render'] for r in a]),
  draws=[min(r['draw'] for r in a),max(r['draw'] for r in a)],triangles=[min(r['tri'] for r in a),max(r['tri'] for r in a)],
  gapAfterMs=stat([r['gapAfterMs'] for r in a]))
def verify(data):
 assert list(data)==arms[:len(data)] and len(data)>=1
 report={}
 ref=None
 for k,d in data.items():
  assert d['legacy']==8 and d['fallback']==0 and d['quality']==d['dpr']==1
  assert len(d['rows'])==18 and all(r['safe'] and r['parts']==21793 and r['point']=='through' and r['bypass']==0 for r in d['rows'])
  rows=d['rows'][5:17]
  assert all(r['t']==6*(i+1) and r['step']==d['clickStep']+r['t'] and r['width']==1280 and r['height']==720 for i,r in enumerate(d['rows']))
  physical=[(r['t'],r['dist'],r['v'],r['steps'],r['active'],r['width'],r['height'],r['quality']) for r in rows]
  assert all(r['dist']>=d['rows'][i-1]['dist'] for i,r in enumerate(d['rows']) if i)
  assert d['web']==read(here/('rollback.json' if k[0]=='A' else 'build.json'))['manifest']['sha256']
  if ref is None:ref=physical
  else:assert ref==physical,(k,physical[0],ref[0])
  assert len(rows)==12 and d['rows'][4]['dist']<rows[-1]['dist']
  assert all(r['steps']==r['solves']==6 and r['active']==106 and r['quality']==1 and r['trees']>=0 and r['reads']>0 for r in rows)
  assert (d['layer'] and d['layer']['run'] and not d['layer']['revokes'] and d['travel']['samples']==1042 and d['travel']['surveyMiss']==0) if k[0]=='B' else d['layer'] is None
  report[k]=dict(**summary(rows),metres=round(rows[-1]['dist']-d['rows'][4]['dist'],6),buttonMs=d['buttonMs'],buttonToRafMs=d['buttonToRafMs'],clickStep=d['clickStep'],fallback=d['fallback'])
  print(k,report[k])
 for arm in 'AB':
  rows=[r for k,d in data.items() if k.startswith(arm) for r in d['rows'][5:17]]
  if rows:report['pooled'+arm]=summary(rows)
 return report
if __name__=='__main__':
 target=here/'web.json'
 if len(sys.argv)>1:
  src=Path(sys.argv[1])
  runs={k:clean(src,k) for k in arms if (src/('web'+k)/'run/station.json').exists()}
  assert runs
  save(target,runs)
 report=verify(read(target))
 summaryPath=here/'web-summary.json'
 if len(sys.argv)>1:save(summaryPath,report)
 assert read(summaryPath)==report
