from audit110 import H,read,digest,emit,metrics
import sys,json,hashlib
from pathlib import Path
L=Path(sys.argv[1])
assert read(L/'identity.json')==read(H/'web-identity.json')
out={'quality':2,'adaptive':False,'order':sys.argv[2:],'size':[480,300],'driver':digest(L/'entry.mjs'),'identity':digest(L/'identity.json'),'scope':'simulate(), physicsPipeline.step(), outermost monitored queries in simulate(). Not FPS.'}
pair={}
for v in sys.argv[2:]:
 path=L/('web-'+v)/'record.json'
 d=read(path);x=d['steps'];f=d['world']
 assert d['web']==read(H/'web-identity.json')['test'+v] and d['keys']==d['old']==8 and d['high']==2 and not d['adaptive']
 assert d['status']=='docked' and d['available'] and d['brake']=='brake' and not d['errors'] and d['offline']
 assert d['bones']==65 and d['clips']==28 and d['viewport']==[480,300] and 'SwiftShader' in d['renderer']
 assert [p[:2] for p in d['trust']]==[['pointerdown',True],['click',True]]
 assert len(x)==d['last']-d['first']==sum(r['steps'] for r in f)
 assert all(r['ok'] and r['solves']==1 and r['in'][-1]==1/60 and r['out'][9] and r['out'][11]==100 and r['active']==106 and r['tick']==i+1+d['first'] for i,r in enumerate(x))
 assert all(z['steps']==z['fixed']==z['solverCalls'] and z['pins'] and z['draw']>0 and z['tri']>0 and z['active']==106 and z['colliders']==21793 for z in f)
 assert len(f)==len(d['frames'])
 assert all(z['lights'] for z in d['frames'])
 assert d['travel']['motion83']['samples']==1042 and not d['travel']['motion83']['surveyMiss'] and not d['travel']['lastFault']
 call=[r for r in x if r.get('rail') and r['rail']['phase']=='calling']
 leg=[r for i,r in enumerate(call) if i and r['rail']['s']>call[i-1]['rail']['s']]
 assert len(leg)==680
 sub=[r for i,r in enumerate(leg) if i and all(3.46<=d['position']-leg[j]['rail']['s']<=4.32 for j in [i-1,i])]
 assert len(sub)==20
 assert (d['travel'].get('support110') or {}).get('groups',0)==(20 if v=='B' else 0)
 pair[v]=leg,sub
 out[v]=dict(source=d['web'],raw=digest(path),frames=len(f),browser=d['browser'],offline=True,keys=8,level=d['high'],bones=65,clips=28,trust=True,bufferCount=2,forgeActive=106,bodies='original',loadedColliders=21793,errors=0,platformButton=d['available'],distance=d['position'],brake=d['brake'],travel=d['travel'],all=metrics(x),moving=metrics(leg),window=metrics(sub))
 print(v,out[v]['all'],out[v]['window'],d['travel'])
if set(pair)=={'A','B'}:
 (a,u),(b,v)=pair['A'],pair['B']
 assert len(a)==len(b) and all(all(q['rail'][k]==r['rail'][k] for k in ('phase','s','v','brake','body','b','miss','door')) for q,r in zip(a,b))
 assert all(t['queries']-s['queries']==11 for t,s in zip(u,v))
 assert out['A']['travel']['headChecks']-out['B']['travel']['headChecks']==240
 assert out['A']['travel']['shapeChecks']==out['B']['travel']['shapeChecks']
 out['same']={'movingTrajectory':len(a),'segmentSamples':len(u),'windowReadsSaved':sum(t['queries']-s['queries'] for t,s in zip(u,v)),'wheelCallsSaved':240,'sameBodyChecks':True}
 assert all(r['in']==s['in'] and r['out'][3:6]==s['out'][3:6] and r['out'][7:]==s['out'][7:] for r,s in zip(a,b))
 import math
 peak=max(math.dist(r['out'][:3],s['out'][:3]) for r,s in zip(a,b))
 assert peak<.1
 out['same'].update({'sameMovingInput':True,'sameVelHealthStatus':True,'standingPlayerMaxDistanceM':peak,
   'movingInputDigest':hashlib.sha256(json.dumps([r['in'] for r in a],separators=(',',':')).encode()).hexdigest()})
 lines=['movingStep\tinside\t'+'\t'.join(k+'_'+c for k in 'AB' for c in ('tick','wheel','body','reads','stepMs','solverMs','queryMs'))]
 start=a.index(u[0]);end=a.index(u[-1])
 assert start==b.index(v[0]) and end==b.index(v[-1]) and end-start==19
 for j in range(start-1,end+2):
  inside=start<=j<=end
  fields=[j+1,int(inside)]
  for k,x in [('A',a),('B',b)]:
   t=x[j]
   dh,db=[t['rail'][f]-x[j-1]['rail'][f] for f in ('h','b')]
   assert dh==(0 if k=='B' and inside else 12) and db==2
   fields+=[t['tick'],dh,db,t['queries'],*[round(t[c],6) for c in ('total','solver','readMs')]]
  lines.append('\t'.join(map(str,fields)))
 (H/'web-window.tsv').write_text('\n'.join(lines)+'\n')
emit('web',out)

