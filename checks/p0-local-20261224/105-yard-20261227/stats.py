"""Recompute per-step timings from raw local records. Nearest-rank P95, no trimming."""
import json,sys,hashlib,math,statistics as st
from pathlib import Path
if not __debug__:raise SystemExit('use assertions')
def read(p):return json.loads(Path(p).read_bytes())
def digest(x):return hashlib.sha256(json.dumps(x,separators=(',',':'),ensure_ascii=False,sort_keys=True).encode()).hexdigest()
def file(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def stats(v):
 assert v and all(math.isfinite(k) and k>=0 for k in v)
 return dict(total=round(sum(v),4),p50=round(st.median(v),4),p95=round(sorted(v)[math.ceil(.95*len(v))-1],4),peak=round(max(v),4))
def wall(rows):
 return {k:stats([r[k] for r in rows]) for k in rows[0]}
def web(p):
 r=read(p/'record.json')
 assert len(r['steps'])==216 and len(r['rows'])==36 and r['startSteps']==108
 assert r['init']['quality']==2 and r['init']['old']==8 and r['init']['ground'] and not r['init']['adaptive'] and r['init']['offline']
 assert len(r['errors'])==0 and r['init']['size']==[480,300] and 'SwiftShader' in r['init']['gpu']
 assert r['init']['clips']==28 and r['init']['bones']==65 and r['init']['vehicles']==5 and r['init']['lifts']==2
 assert all(e['frame']['steps']==e['frame']['fixed']==e['frame']['solverCalls']==6 and e['old']==8 and e['guard'] and e['receiver'] and e['alive'] and e['yardHidden'] and e['ground'] and e['quality']==2 and e['frame']['active']==106 for e in r['rows'])
 ts=[];y=[];cnt=[]
 for i,x in enumerate(r['steps']):
  a=x['yard'];q=x['ms']
  assert x['in'][-1]==1/60 and math.isclose(x['total'],sum(q.values()),abs_tol=1e-6)
  assert a['n']==304 and a['state']=={'phase':'idle','hold':None,'active':None}
  assert a['cmd']=={'kind':'wait','reason':'idle'} and not any(a['obstacle'].values())
  assert all(t['planted'] and t['brake'] and t['stopped'] and t['vMps']==0 for t in a['owners'].values())
  assert all(t['valid'] and not t['moving'] and t['runningHeadProved'] and t['set']==t['blade']==t['pin']=='through' and t['stage']=='dock' and not t['occupied'] for t in a['points'].values())
  if i:assert a['tick']==y[-1]['tick']+1
  y.append({k:v for k,v in a.items() if k not in ('tests','proof','detail')})
  cnt.append(a['tests'])
  ts.append(dict(step=x['total'],interlock=sum(q[k] for k in ['pointsBodies','obstacle','observers','dispatchLogic','interlock']),pointsBodies=q['pointsBodies'],obstacle=q['obstacle'],safety=q['safety'],native=q['native'],yardMechanism=q['yardMechanism'],yardUI=q['yardUI'],yardReadback=q['yardReadback']))
 summaries={k:wall([t for t,x in zip(ts,r['steps']) if k=='all' or x['label']==k]) for k in ['all','idle','walk','turn','stop']}
 matrix=[[t[k] for k in ('hero','camera','jewel','prop')] for t in r['frames']]
 assert len(matrix)==36 and all(len(m)==16 for row in matrix for m in row)
 images={k:file(p/(k+'.png')) for k in ['idle','walk','turn','stop']}
 assert images==dict(r['images'])
 return dict(raw=file(p/'record.json'),web=r['digest'],browser=r['browser'],quality=r['init']['quality'],fixed=216,solves=216,oldHash=r['oldHash'],old=8,entryStep=108,
    inputs=digest([x['in'] for x in r['steps']]),trajectory=digest([x['out'] for x in r['steps']]),interlockTrace=digest(y),matrices=digest(matrix),images=images,
    routeQueries=sum(cnt),distribution={str(n):cnt.count(n) for n in sorted(set(cnt))},pipelineReads=sum(x['frame']['reads'] for x in r['rows']),
    active=sorted(set(e['frame']['active'] for e in r['rows'])),cells=7784,render={k:stats([e['frame'][k] for e in r['rows']]) for k in ['draw','tri','render','sim','raf']},ms=summaries,survey={k:v for k,v in r.get('survey',{}).items() if k!='original'})
if __name__=='__main__':print(json.dumps(web(Path(sys.argv[1])),indent=2))
