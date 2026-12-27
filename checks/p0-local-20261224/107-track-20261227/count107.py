"""Read paired near-station proofs, not estimates from an input recipe."""
import json,sys,math,hashlib
from pathlib import Path
if not __debug__:raise SystemExit('use assertions')
L=Path(sys.argv[1]);H=Path(__file__).parent
def read(p):return json.loads(p.read_bytes())
def report(k,x):(H/k).write_text(json.dumps(x,indent=2,ensure_ascii=False)+'\n')
def near(v):
 p=L/('near-'+v)
 a=read(p/'census-platform.json')
 c=read(p/'census-ready.json')
 assert all(a[k]==c[k] for k in ['form','loaded','edges','groups','spans','regions','visual','other','forge'])
 assert a['forge']==106
 assert sum(n for k,n in a['groups'].items() if k.startswith('fixed.'))=={'A':2549,'B':1175}[v]
 rows=read(p/'readings.json')
 rec=read(p/'run.json')
 assert rec['ticks']==len(rows)==743 and rec['observations']==hashlib.sha256((p/'readings.json').read_bytes()).hexdigest()
 assert rec['variant']==v and rec['scene']=='near'
 assert all(r['solves']==r['n']==i+1 and not r['fallback'] and r['active']==106 and not r['g'] and r['pins']==[True,True] and r['keys']==8 and r['out'][5] for i,r in enumerate(rows))
 assert rows[667]['cmd']['kind']=='request-point' and rows[723]['status'][1]>0
 assert all(r['cmd']['kind']=='brake-both' and r['status'][1]==0 for r in rows[724:])
 assert rows[724]['h']['obstacle']['platform'] and not rows[733]['h']['obstacle']['platform']
 assert rows[724]['cmd']['reason']=='route-blocked-or-storage-full' and rows[738]['cmd']['reason']=='cancelled'
 return a,rows,rec
a,x,ar=near('A');b,y,br=near('B')
same=['spans','loaded','regions','visualMeshes','visual','other','forge']
assert all(a[k]==b[k] for k in same)
assert all(a['world'][k]-b['world'][k]==(0 if k in ['awakeBodies','bodies'] else 1374) for k in a['world'])
assert all(i[k]==j[k] for i,j in zip(x,y) for k in i if k not in ['ms','counts'])
assert all(i['counts'][0]-j['counts'][0]==1374 and i['counts'][1]==j['counts'][1] for i,j in zip(x,y))
lengths={q[0]:q[1] for lane in a['spans'] for q in lane}
changed=[]
for k,o in a['edges'].items():
 n=b['edges'][k]
 if n==o:continue
 assert n['steel']==2 and n['bed']==3 and 'tie' not in n and n.get('support')==o.get('support')
 changed.append(dict(edge=k.removeprefix('m02.ridge-tide.exchange.'),length=lengths[k],old=sum(o.get(i,0) for i in ['steel','tie','bed']),new=5))
assert len(changed)==6 and sum(v['old'] for v in changed)==1404
def select(a):return {k:a[k] for k in ['groups','form','world']}
report('census.json',dict(baseline='dca786730f968879a06f839a26b68c697d42f74e',segmentMetres=round(sum(v['length'] for v in changed),6),changed=changed,untouchedEdges=len(a['edges'])-len(changed),A=select(a),B=select(b),same={k:a[k] for k in same[1:]},activeReduction=1374))
report('near.json',dict(order="A then B, failed first B excluded",runs=[ar,br],ticks=len(x),grounded=sum(r['out'][5] for r in x),queries=sum(r['queries'] for r in x),same=[k for k in x[0] if k not in ['ms','counts']],control=[dict(tick=r['n'],event=r['label'],speed=r['status'][1],cmd=r['cmd']['kind'] if r['cmd'] else None,blocked=r['h']['obstacle']['platform'] if r['h'] else None,reason=(r['cmd'] or {}).get('reason')) for r in [x[i-1] for i in [667,668,724,725,734,739]]],active=106,noGuardFallback=True,goodBuffers=2,oldKeys=8))
