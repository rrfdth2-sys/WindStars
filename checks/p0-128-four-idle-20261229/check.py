"""Verify captured worlds, export redacted integer-us samples and recompute ABBA."""
from pathlib import Path
import csv,sys,math,statistics,io,json,hashlib
assert __debug__
here=Path(__file__).resolve().parent
labels=['A1','B1','B2','A2']
tags='fixed yard snapshot guard coverage solver controller props carrier pointOccupancy pointObserve vehicleCheck liftCheck'.split()
columns=['run','n','queries','yardReads','builds','threadUs']+[s+'Us'for s in tags]
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(obj):return sha(json.dumps(obj,separators=(',',':'),sort_keys=True).encode())
def pair(v):
 return [round(statistics.median(v),4),round(sorted(v)[math.ceil(.95*len(v))-1],4)]
def calc(rows):
 result={}
 assert list(dict.fromkeys(x['run']for x in rows))==labels and len(rows)==288
 for group in labels+['A','B']:
  r=[x for x in rows if x['run'].startswith(group)]
  b=group.startswith('B')
  assert len(r)==(144 if len(group)==1 else 72)
  assert [x['n']for x in r]==list(range(49,121))*(len(r)//72)
  assert all(x['queries']==(43 if b else 122) and x['yardReads']==(25 if b else 104)
             and x['builds']==int(x['n']==66) for x in r)
  metric={k:pair([x[k+'Us']/1000 for x in r]) for k in (tags if len(group)==1 else tags[:3]+['solver'])}
  result[group]=dict(ticks=len(r),ms=metric,meanThreadMs=round(statistics.mean(x['threadUs']for x in r)/1000,4),
    queries=sum(x['queries']for x in r),yardReads=sum(x['yardReads']for x in r),builds=sum(x['builds']for x in r))
 return result
def export(y,dirs):
 assert len(dirs)==5
 rows=[];arms=[];meta={}
 for label,name in zip(labels,dirs):
  f=y/name/'source.json';q=json.loads(f.read_bytes())
  ticks=q['ticks'];frames=q['frames'];states=q['states'];count=q['marks']
  assert len(ticks)==len(states)==120 and len(frames)==20 and [m['n']for m in count]==[0,48,120]
  if not arms:ref=q
  assert q['calls']==ref['calls'] and states==ref['states']
  assert all(m['active']==106 and m['owned']==7784 and m['vehicles']==5 and m['lifts']==2 and m['protected']==[True,True]and m['bodies']==627 and m['changes']==0 for m in count)
  assert all(m['controllers']==m['steps']==m['n']==m['solves']==m['restored']for m in count)
  assert all({k:v for k,v in x.items() if k!='queries'}=={k:v for k,v in z.items() if k!='queries'}for x,z in zip(count,ref['marks']))
  assert all(m['total']==19636 and m['enabled']==11935 and m['unseen']==18 and m['masked']==6143 for m in count[1:])
  assert [count[2][k]-count[1][k] for k in ('plans','covered','scans','builds')]==[22,50,16776,1]
  loaded={item[2]for item in q['calls']}
  inactive={'service','tide','empty','turn','yardMotion','lift','through'}
  assert inactive<=loaded
  assert q['carriers']==6
  b=label[0]=='B'
  for n,(v,t)in enumerate(zip(states,ticks),1):
   s=t['stages'];j=v['yard']
   assert n==t['n']==j['tick'] and s['solver'][0]==s['worldInner'][0]==s['controller'][0]==s['fixed'][0]==1
   assert all(not j[k] for k in ('pending','authorized','coach','plate','passenger')) and j['state']==dict(phase='idle',hold=None,active=None)
   assert v['status']==[[False,False]]*3 and all(m[0]==0 for m in v['maps'])
   assert len(v['vehicles'])==3 and len(j['cars'])==2 and all(c[1]==0 and c[2]=='brake' and not any(c[3:]) for c in v['vehicles']+j['cars'])
   assert all(m[0]for m in j['parked'])and all(m[:6]==['dock',0,False,0,'low','low']for m in v['lifts'])
   assert v['through']==[[False,False,0,False]]*2 and not inactive.intersection(s)
   if n<=48:continue
   assert v['ground']and v['props']==18 and v['asleep']==12 and not v['awake'] and not v['moving']
   assert t['total']==19636 and t['forge']==106 and t['masked']==6143
   assert s.get('closed',0)==int(b) and s['parkedCarrierPose']==6 and s['doorOffset']==4 and s['maskWrites']==12286
   for k,num,reads in [('pointOccupancy',4,8),('pointUpdate',2,0),('pointObserve',5,30),('vehicleCheck',5,6),('liftCheck',2,0),('shaftMap',1,12),('guard',1,18),('snapshot',1,17 if b else 96),('yard',1,25 if b else 104)]:
    assert s[k][0]==num and s[k][2]==reads and s[k][3]==0
   rows.append(dict(zip(columns,[label,n,s['fixed'][2],s['yard'][2],s['fixed'][3],t['thread']]+[round(s[k][1]*1000)for k in tags])))
  for t in frames[8:]:
   s=t['stages'];assert s['stockDraw'][0]==3 and s['presentation'][2:]==[38,0] and s['ui'][2]==32 and s['draw'][2]==6
  assert sum(x['stages']['fixed'][2]for x in ticks[48:])+456==count[-1]['queries']-count[1]['queries']
  assert sum(x['stages']['fixed'][2]for x in ticks)+sum(x['stages']['presentation'][2]for x in frames)==count[-1]['queries']
  arms.append(dict(arm=label,receipt=sha(f.read_bytes()),trace=digest(states),simSec=2,wallSec=round(q['elapsed']/1000,6),
   simPerWall=round(2000/q['elapsed'],5),rssMiB=round(q['peakMiB'],2),allQueries=count[-1]['queries'],
   closedIdleSurveys=sum(t['stages'].get('closed',0)for t in ticks),frameRailMs={k:pair([x['stages'][k][1] for x in frames[8:]])for k in ('draw','ui')}))
 assert len(set(a['receipt']for a in arms))==4
 def distances(v):return [math.dist(v['p'],x[-1]) for x in v['maps']+v['yard']['parked']+v['lifts']]
 meta['nearestMeters']=[round(min(f),3)for f in zip(*map(distances,states[48:]))]
 assert min(meta['nearestMeters'])>160
 meta['maxFromTick49Meters']=round(max(math.dist(v['p'],states[48]['p'])for v in states[48:]),6)
 meta['refMarks']=ref['marks']
 fault=json.loads((y/dirs[4]/'fault.json').read_bytes())
 assert fault['steps']==27 and fault['solves']==26 and not fault['before']and fault['publicHit'] and fault['stopped']==2
 assert all(not e['grant']for e in fault['events'])and fault['protected']==[True,True]and fault['receiverSolid']
 assert [e['n']for e in fault['events']if e['asleep']]==[12,14,15]
 assert fault['events'][-2]['hold']=='route-blocked-or-storage-full'
 stream=io.StringIO()
 w=csv.DictWriter(stream,fieldnames=columns,lineterminator='\n');w.writeheader();w.writerows(rows)
 return stream.getvalue(),dict(method='Native fixed spans only. ms are median and nearest-rank P95 of rounded us. Independent 120-step processes, last 72 measured. No FPS.',
     inputs=meta,arms=arms,stats=calc(rows),diagnostic=fault)
if __name__=='__main__':
 if len(sys.argv)==1:
  result=json.loads((here/'summary.json').read_text())
  with (here/'timings.csv').open() as f:
   rows=[{k:v if k=='run'else int(v)for k,v in r.items()}for r in csv.DictReader(f)]
  assert calc(rows)==result['stats']
 else:
  raw,result=export(Path(sys.argv[1]),sys.argv[2:])
  for name,txt in [('timings.csv',raw),('summary.json',json.dumps(result,indent=2)+'\n')]:
   f=here/name
   if f.exists():assert f.read_text()==txt
   else:f.write_text(txt)
 for arm,r in result['stats'].items():print(arm,r['ms']['fixed'],r['ms']['yard'],r['meanThreadMs'])
