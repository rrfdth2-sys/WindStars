"""Audit original software-Web frame meter and exclusive fixed-step timings. Export aggregate data only."""
import hashlib,json,sys,math,statistics
from pathlib import Path
if not __debug__:raise SystemExit("requires assertions")
DEFS="input dispatch yardMechanism interlock yardUI yardReadback railTail gameBegin enemy control stream props support controller contacts carriers kinematic stepEntry safety native movementAfter wakeAndEffects motion world tour school visits".split()
PHASES={'idle':8,'walk':12,'turn':8,'stop':8}
def encode(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def sha(x):return hashlib.sha256(x).hexdigest()
def digest(a):return sha(encode(a))
def stats(a):
 assert len(a) and all(math.isfinite(x) and x>=0 for x in a)
 s=sorted(a)
 return dict(n=len(a),sum=round(math.fsum(a),5),median=round(statistics.median(s),5),mean=round(statistics.mean(s),5),p95=round(s[math.ceil(len(s)*.95)-1],5))
def read(p):return json.loads(p.read_bytes())
def audit(r):
 assert r['entry']=='https://appassets.androidplatform.net/index.html' and r['errors']==[]
 a=r['init']
 assert a['offline'] and a['ground'] and a['quality']==2 and not a['adaptive'] and not a['debug'] and a['old']==8
 assert a['vehicles']==5 and a['lifts']==2 and a['total']==7784 and a['buffers']==[True,True] and a['cap']=='m02.ridge-link.run.end'
 assert a['prevented'] and not a['routable'] and a['switches']>=2 and a['clips']==28 and a['bones']==65 and 'L0' in a['layer']
 assert math.hypot(a['avatar'][0],a['avatar'][2]-115)<.25 and 'SwiftShader' in a['gpu'] and a['size']==[480,300]
 rows=r['rows']
 assert [z['label'] for z in rows]==[k for k,n in PHASES.items() for _ in range(n)]
 assert len(r['images'])==4 and [x[0] for x in r['images']]==list(PHASES)
 count=0
 for i,z in enumerate(rows,1):
  f=z['frame']
  assert z['quality']==2 and z['guard'] and z['receiver'] and z['old']==8 and z['yardHidden'] and z['ground'] and z['alive'] and z['scale']==a['size']
  assert f['serial']==r['startSerial']+i and f['steps']==f['fixed']==f['solverCalls'] and f['fixed']>0
  count+=f['steps']
  assert f['ownerSteps']==r['startSteps']+count and f['pins'] and not f['fallback'] and f['active']<7784
  # This walk crosses the x=0 chunk boundary at rest. Keep both original terrain inventories.
  assert f['colliders']==(21798 if z['pose'][0]<0 else 21792) and f['tri']>0 and f['draw']>0 and f['sim']<=f['frame']+.001
 assert math.dist(r['p0'],rows[-1]['pose'])>1.5
 return count
def report(r):
 count=audit(r); rows=r['rows']
 def part(sel):
  frames=[z['frame'] for z in rows if sel=='whole' or z['label']==sel]
  return {k:stats([x[k] for x in frames]) for k in ['sim','frame','raf','solver','rapier','queryStep','readMs','reads','draw','tri','render']}
 start=r['init']
 summary=dict(browser=r['browser'],software='SwiftShader',variant=r['variant'],web=r['digest'],oldHash=r['oldHash'],
  frames=len(rows),fixed=count,solves=sum(z['frame']['solverCalls'] for z in rows),distance=round(math.dist(r['p0'],rows[-1]['pose']),7),
  entry={k:start[k] for k in ['world','ground','bodies','colliders','size','quality','adaptive','bones','clips','old','active','total','buffers','vehicles','lifts','prevented','cap','routable','switches']},
  collisionHistory=[(j+1,z['frame']['colliders']) for j,z in enumerate(rows) if not j or z['frame']['colliders']!=rows[j-1]['frame']['colliders']],
  active=sorted(set(z['frame']['active'] for z in rows)),anims=sorted(set(z['anim'] for z in rows)),observedFrames={k:part(k) for k in ['whole',*PHASES]},
  framePath=digest([z['pose'] for z in rows]),images=dict(r['images']),rowCountOK=True,guardFailures=0,legacyChanges=0,pageErrors=0)
 if r['variant']=='stock':
  assert not start['probe'] and not r.get('steps')
  return summary
 steps=r['steps']; assert start['probe'] and len(steps)==count
 frames=r['frames'];assert len(frames)==len(rows)
 off=0
 for j,(z,f) in enumerate(zip(rows,frames)):
  a=off;off+=z['frame']['steps']
  assert f['flag']==z['label'] and f['lights'] and f['n']==off
  assert steps[off-1]['out'][:3]==z['pose']
  assert all(len(f[key])==16 and all(map(math.isfinite,f[key])) for key in ('camera','hero'))
  for s in steps[a:off]:
   assert s['label']==f['flag']
   expected=DEFS if 'skipped' not in s['ms'] else ['skipped' if k=='yardReadback' else k for k in DEFS]
   assert list(s['ms'])==expected and abs(math.fsum(s['ms'].values())-s['total'])<1e-5
   assert s['in'][-1]==1/60 and s['in'][-3]==int(f['flag']=='walk') and s['in'][-2]==0
   assert s['out'][9] and not s['out'][10] and s['out'][11]==100
   assert abs(s['total'])<5000 and all(x>=0 for x in s['ms'].values())
  assert abs(sum(s['total'] for s in steps[a:off])-z['frame']['sim'])<=max(5,z['frame']['sim']*.1)
 assert abs(steps[-1]['in'][4]-steps[0]['in'][4]-1.04)<1e-6
 assert all(abs(v['out'][8]-u['out'][8]-1/60)<1e-9 for u,v in zip(steps,steps[1:]))
 def timed(sel):
  q=[s for s in steps if sel=='whole' or s['label']==sel]
  total=stats([s['total'] for s in q]);groups={}
  for k in [*DEFS,'skipped']:
   values=[s['ms'][k] for s in q if k in s['ms']]
   if not values:continue
   x=stats(values);x['percent']=round(100*x['sum']/total['sum'],4);groups[k]=x
  return dict(total=total,segments=groups,readbackOver5=sum(s['ms'].get('yardReadback',0)>5 for s in q))
 summary.update(input=digest([s['in'] for s in steps]),trajectory=digest([s['out'] for s in steps]),
  stepPositions=digest([s['out'][:3] for s in steps]),stepTimes=[steps[0]['out'][8],steps[-1]['out'][8]],
  frameCounters=[r['startSteps'],rows[-1]['frame']['ownerSteps']],
  matrices={k:digest([f[k] for f in frames]) for k in ('hero','camera','prop','jewel') if all(k in f for f in frames)},
  population=frames[0]['counts'],fishActive=sorted(set(x['fish']['active'] for x in frames)),
  fixedTiming={k:timed(k) for k in ['whole',*PHASES]})
 return summary
if __name__=='__main__':
 p=Path(sys.argv[1]);raw=read(p/'record.json')
 for k,s in raw['images']:assert sha((p/(k+'.png')).read_bytes())==s
 summary=report(raw)
 summary['rawHash']=sha((p/'record.json').read_bytes())
 print(json.dumps(summary,ensure_ascii=False,indent=2))
