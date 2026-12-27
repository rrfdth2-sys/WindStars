"""Re-read local native transcripts and verify paired inputs, driver evidence and clocks."""
from pathlib import Path
from collections import Counter
import sys,hashlib,json,math
H=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(p):return sha(p.read_bytes())
def emit(n,o):(H/(n+'.json')).write_text(json.dumps(o,indent=2,ensure_ascii=False)+'\n')
def stats(v):
 assert v and all(math.isfinite(t) and t>=0 for t in v)
 x=sorted(v)
 return {'p50':round(x[math.ceil(len(x)*.50)-1],4),'p95':round(x[math.ceil(len(x)*.95)-1],4),'sum':round(sum(x),3)}
def metrics(x):
 return dict(steps=len(x),solveCalls=sum(t['solves'] for t in x),queries=sum(t['queries'] for t in x),**{k:stats([t[k] for t in x]) for k in ('total','solver','readMs')})
def timing(x):
 return metrics([dict(solves=1,queries=r['qp']['count'],total=r['ms']['step'],solver=r['ms']['solver'],readMs=r['qp']['ms']) for r in x])|dict(cpu=stats([r['ms']['cpu'] for r in x]),heads=sum(r['h110'][0] for r in x),bodies=sum(r['h110'][1] for r in x),surveys=sum(r['h110'][2] for r in x),e1=sum(r['h110'][3] for r in x),bridged=sum(r['h110'][4] for r in x),desk=sum(r['queries'] for r in x))
def reread(L,name):
 d=L/name
 r=read(d/'run.json');s=read(d/'complete.local.json');x=read(d/'readings.json')
 assert r['driver']==digest(d/'yard.mjs') and r['observations']==digest(d/'readings.json')
 assert r['ticks']==s['ticks']==s['solves']==len(x)==s['reads']['checked']
 assert s['state']==r['status']=='MEASURED' and r['variant']==name.split('-')[-1] and s['probe']['quality']==2
 expected=read(H/('off.json' if r['variant']=='off' else 'on.json'))
 assert r['source']==expected['base' if r['variant']=='A' else 'candidate']
 assert (s['flags'].get('VITE_WS_PRIVATE_P0_SUPPORT_110')=='1')==(r['variant']=='B')
 assert all(t['dt']==1/60 and t['solves']==t['n']==i+1 and t['pins']==[True,True] and t['keys']==8 and t['ms']['solver']>0 and t['qp']['count']>0 for i,t in enumerate(x))
 raw=b''.join(p.read_bytes() for p in sorted(d.glob('steps-*.local.jsonl')))
 assert sha(raw)==s['reads']['rawHash'] and len(raw.splitlines())==len(x)
 for i,line in enumerate(raw.splitlines()):
  a=json.loads(line)
  assert a['n']==a['steps']==a['solves']==i+1 and a['legacyCount']==8 and a['buffers']==[True,True]
  assert a['vehicles']==5 and a['lifts']==2 and a['time'][:2]==[x[i]['ms']['step'],x[i]['ms']['cpu']]
  if a['coach']:assert a['coach']['receiver'] and not a['coach']['donor'] and a['coach']['shaft'] is None and a['coach']['same']
 assert not s['contacts'] and s['details110']['axles']==6
 return x,s,dict(steps=len(x),source=r['source'],driver=r['driver'],readings=r['observations'],ledger=sha(raw),parts=s['reads']['parts'],complete=digest(d/'complete.local.json'),test=r['test'],synthetic=r['legacy'],variant=r['variant'])
def pair(L,name):
 out={'order':'AB' if name=='ride' else 'BA','edge':'m02.ridge-tide.exchange.platform.e1','metres':8,'sideOffsetM':.53,'axleOffsetsM':[-3.38,-1.38,3.6,3.16,.8,.36],'guardM':.08}
 a,sa,ra=reread(L,name+'-A');b,sb,rb=reread(L,name+'-B')
 assert len(a)==len(b) and sa['details110']==sb['details110'] and sa['path']==sb['path']
 assert sa['reads']['clicks']==sb['reads']['clicks'] and sa['evidence']['motion83']==sb['evidence']['motion83']
 assert all(all(x[k]==y[k] for k in x if k not in ('reads','ms','qp','support','h110')) for x,y in zip(a,b))
 assert all(q['active']==106 and not q['fallback'] and not q['g'] and q['h110'][5]==0 for q in a+b)
 assert all(x['h110'][1:3]==y['h110'][1:3] and x['h110'][4:]==y['h110'][4:] for x,y in zip(a,b))
 indices=[i for i,x in enumerate(a) if i and x['edge']=='platform.e1' and x['label'] in ('calling','inbound','outbound') and
          all(.08<=a[j]['station']+off<=7.92 for j in (i-1,i) for off in out['axleOffsetsM'])]
 assert [i for i,(x,y) in enumerate(zip(a,b)) if x['h110']!=y['h110']]==indices
 assert len(indices)==107
 turns=[i for i in range(len(a)) if a[i]['h110'][2]]
 assert len(turns)==3
 assert all(a[i]['h110']==[12,2,0,12,0,0] and b[i]['h110']==[0,2,0,0,0,0] for i in indices)
 assert all((x['qp']['count']-y['qp']['count'])==(11 if i in indices else -1 if i==turns[0] else 0) for i,(x,y) in enumerate(zip(a,b)))
 assert sb['evidence']['support110']==dict(epoch=3,warm=3,reject=0,proxies=44,inside=107,blocked=0,revoked=0,groups=107,omitted=1284)
 assert sa['evidence']['shapeChecks']==sb['evidence']['shapeChecks']==13204
 assert sa['evidence']['headChecks']==79224 and sb['evidence']['headChecks']==77940
 out['equal']={'wheelAndInput':sa['details110'],'path':sa['path'],'clicks':len(sa['reads']['clicks']),'survey':sa['evidence']['motion83'],'allBodyAndRiderSteps':True}
 if name=='ride':
  assert len(a)==5063 and sa['trips']==sb['trips'] and sa['trips']['same'] and sa['trips']['unchangedMine']
  events={q['s']:q for q in sb['events']}
  assert all(events[k]['refused']==1 and not events[k]['closed'] for k in ['inside-refused','plate-refused'])
  assert events['plate-clear']['closed'] and events['ordinary-reload']['canStand'] and events['jump-landed']['backToGround']
  assert all(events[k]['live']['v']==0 and events[k]['live']['brake']=='brake' for k in ['called','east-end','back-same-train'])
  assert all(t['lock'] and not t['door'] and t['seat']=='seated' for t in a if t['label'] in ('outbound','east','inbound'))
  out['equal']['trip']=sa['trips']
  out['milestones']={k:events[k]['tick'] for k in ('choose','called','opened','inside-refused','seated','east-end','back-same-train','stand-40','plate-refused','plate-clear','same-car-reentry','world-out','ordinary-reload','jump-landed')}
 out['certificate']=sb['evidence']['support110']
 out['warmupTicks']=[i+1 for i in turns]
 out['boundaries']={}
 edge=set(indices)
 for label in ('calling','outbound','inbound'):
  sub=[i for i in indices if a[i]['label']==label]
  left=min(sub)-1;right=max(sub)+1;edge.update((left,right))
  assert sub==list(range(left+1,right)) and all(a[k]['h110']==b[k]['h110'] and b[k]['h110'][0]>=12 for k in (left,right))
  out['boundaries'][label]=dict(first=left+2,last=right,count=len(sub),before=b[left]['h110'][0],after=b[right]['h110'][0])
 for v,x,r in [('A',a,ra),('B',b,rb)]:
  out[v]={'readback':r,'ownerQueriesAtEnd':x[-1]['reads'],'all':timing(x),'window':timing([x[i] for i in indices]),'loaded':timing([t for t in x if t['label'] in ('outbound','inbound','east')]),'byPhase':{k:timing([x[i] for i in indices if x[i]['label']==k]) for k in out['boundaries']}}
 assert out['A']['ownerQueriesAtEnd']-out['B']['ownerQueriesAtEnd']==1174
 def row(t):return [t['h110'][0],t['h110'][1],t['qp']['count'],round(t['ms']['step'],6),round(t['ms']['solver'],6),round(t['qp']['ms'],6)]
 lines=['tick\tphase\tinside\t'+'\t'.join(v+'_'+k for v in 'AB' for k in ('wheel','body','reads','stepMs','solverMs','queryMs'))]
 for i in sorted(edge):lines.append('\t'.join(map(str,[i+1,a[i]['label'],int(i in indices),*row(a[i]),*row(b[i])])))
 (H/(name+'-window.tsv')).write_text('\n'.join(lines)+'\n')
 emit(name,out)
 print(name,'verified',len(a),out['boundaries'],out['A']['all']['total'],out['B']['all']['total'])
if __name__=='__main__':
 for name in sys.argv[2:]:pair(Path(sys.argv[1]),name)

