"""Offline check of the public receipts, or export from the isolated private runs."""
import json,csv,math,statistics as stat,hashlib,sys
from pathlib import Path
from attribute import read
assert __debug__
here=Path(__file__).resolve().parent
arms=['A1','B1','B2','A2']
spans=['fixed','coverage','guard','solver','yard','rail']
def pair(v):
 return [round(stat.median(v)/1000,4),round(sorted(v)[math.ceil(.95*len(v))-1]/1000,4)]
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(x):return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
def checked():
 def table(name):
  with (here/name).open() as f:return list(csv.DictReader(f))
 events=table('schedule.csv');triggers=table('triggers.csv')
 assert len(events)==22 and len(triggers)==29
 assert [int(e['tick'])for e in events if e['cause']=='retire']==[59,61,86,91,119]
 assert (events[0]['prior_tick'],[e['prior_tick']for e in events[1:]])==('48',[e['tick']for e in events[:-1]])
 assert sum(int(e['dense_per_pass'])for e in events)==304447
 assert {r['prop']for r in triggers}=={'0','1','2','4'}
 for e in events:
  tr=[r for r in triggers if r['tick']==e['tick']]
  assert '+'.join(r['prop']for r in tr)==e['props']
  assert [int(e[k])for k in ['changed_inputs','occupied_per_pass','selected','held','live','active']]==[7,30,47,29,14,106]
  for r in tr:
   assert r['cause']==e['cause']and r['prior_tick']==e['prior_tick']and r['prop_cells_hit']=='0'and float(r['player_min_margin_m'])>0
   assert (float(r['min_margin_m'])<0)==(e['cause']=='expand')
   assert (float(r['max_margin_m'])>4)==(e['cause']=='retire')
 plan={int(e['tick'])for e in events}
 rows=[{k:(v if k=='arm'else int(v))for k,v in x.items()}for x in table('timings.csv')]
 assert [r['arm']for r in rows]==[a for a in arms for _ in range(72)]
 result={}
 for tag in arms+['A','B']:
  r=[t for t in rows if t['arm'].startswith(tag)]
  assert [x['n']for x in r]==list(range(49,121))*(len(r)//72)
  assert all(x['queries']==122 and x['builds']==int(x['n']==66)for x in r)
  def metrics(v):
   return {k:pair([x[k]for x in v])for k in ['thread']+spans}
  res=dict(ticks=len(r),meanThreadMs=round(stat.mean(x['thread']for x in r)/1000,4),queries=sum(x['queries']for x in r),
     builds=sum(x['builds'] for x in r),ms=metrics(r))
  if len(tag)==1:
   for label,flag in [('replanned',True),('reused',False)]:
    v=[x for x in r if (x['n']in plan)==flag]
    res[label]={'count':len(v),'ms':metrics(v),'meanThreadMs':round(stat.mean(x['thread']for x in v)/1000,4)}
  result[tag]=res
 return result
def export(root):
 ref=read(root/'trace/source.json')
 safety=read(root/'s2/safety.json')
 assert safety['walk']['ground'] and safety['walk']['free']and safety['lockLoss']=='interlock'and safety['braked']
 assert safety['fallback']=='createRigidBody'and safety['enabled']==7784 and all(safety['buffers'])
 assert safety['motion']['moving']>0 and safety['motion']['end']=='fault'and safety['callEvidence']['proof']['liveHit']
 assert safety['callEvidence']['proof']['staleMiss'] and safety['callEvidence']['refused']and safety['callEvidence']['permitRestored']
 assert safety['livePlans']==28 and safety['scenarioChecks']==110
 records=[];receipts=[]
 for a in arms:
  f=root/a/'source.json';t=read(f)
  for k in ['states','marks','calls','carriers']:assert t[k]==ref[k],(a,k)
  assert len(t['ticks'])==len(t['states'])==120 and len(t['frames'])==20
  marks=t['marks'];assert [m['n']for m in marks]==[0,48,120]
  for m in marks:
   assert m['active']==106 and m['owned']==7784 and m['bodies']==627 and m['changes']==0 and m['protected']==[True,True]
   assert m['steps']==m['n']==m['solves']==m['controllers']==m['restored']
  b,e=marks[-2:]
  assert e['plans']-b['plans']==22 and e['covered']-b['covered']==50
  assert e['queries']-b['queries']==9240 and e['builds']-b['builds']==1
  for key in ['ticks','frames']:
   for x,y in zip(t[key],ref[key],strict=True):
    def counts(x):return {k:(v[:1]+v[2:] if isinstance(v,list)else v)for k,v in x['stages'].items()}
    assert counts(x)==counts(y) and x['n']==y['n']
  for n,(q,v)in enumerate(zip(t['ticks'],t['states']),1):
   s=q['stages']
   assert n==q['n']and all(s[k][0]==1 for k in ('fixed','controller','worldInner','solver','coverage'))
   if n<=48:continue
   assert v['ground']and v['asleep']==12 and v['props']==18 and not v['awake']and not v['moving']
   assert v['status']==[[False,False]]*3 and all(l[:6]==['dock',0,False,0,'low','low']for l in v['lifts'])
   assert all(c[1]==0 and c[2]=='brake'and not any(c[3:])for c in v['vehicles']+v['yard']['cars'])
   assert q['total']==19636 and q['masked']==6143 and q['forge']==106 and s['maskWrites']==12286
   assert s['vehicleCheck'][0]==5 and s['liftCheck'][0]==2 and s['coverage'][2:]==[18,0]
   records.append([a,n,*s['fixed'][2:],q['thread'],*[round(s[k][1]*1000)for k in spans]])
  receipts.append(dict(arm=a,rawSha256=sha(f.read_bytes()),sampleDigest=digest(t['states']),simSec=2,
    loopSeconds=round(t['elapsed']/1000,6),simPerWall=round(2000/t['elapsed'],5),peakRSSMiB=round(t['peakMiB'],2)))
 assert len({r['rawSha256']for r in receipts})==4
 with(here/'timings.csv').open('w')as f:
  w=csv.writer(f,lineterminator='\n')
  w.writerow(['arm','n','queries','builds','thread']+spans);w.writerows(records)
 return dict(method='Native no GPU. Fixed 60 Hz. CSV in us. Median and nearest rank P95 in ms. Subsets follow matched trace schedule.',
  traceSha256=sha((root/'trace/trace.json').read_bytes()),receipts=receipts,stats=checked(),safety=safety)
if __name__=='__main__':
 dest=here/'summary.json'
 if len(sys.argv)>1:
  m=export(Path(sys.argv[1]));dest.write_text(json.dumps(m,indent=2)+'\n')
 else:
  m=read(dest);assert checked()==m['stats']
  assert len({e['sampleDigest']for e in m['receipts']})==1
  assert all(abs(e['simSec']/e['loopSeconds']-e['simPerWall'])<.000006 for e in m['receipts'])
 for k,x in m['stats'].items():print(k,*[x['ms'][v]for v in ('fixed','coverage','solver','thread')],x['meanThreadMs'])
