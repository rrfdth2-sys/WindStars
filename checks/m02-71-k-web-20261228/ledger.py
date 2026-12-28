"""Verify published K callback records with Python's standard library.
No game, save, dependencies, network or browser are needed for verification.
"""
import csv,datetime,hashlib,io,json,math,sys
from pathlib import Path
assert __debug__
def get(p):return json.loads(p.read_bytes())
def sha(b):return hashlib.sha256(b).hexdigest()
def digest(x):return sha(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
COLUMNS='frame n raw_ms host_ms input_ms last_ms delta_ms acc_seconds fixed solves full scene train'.split()
def tables(rows,stem):
 """Whitelist measured numbers. No save data, file paths, objects or camera matrices."""
 data={}
 for offset in range(0,len(rows),400):
  part=rows[offset:offset+400]
  buf=io.StringIO()
  writer=csv.writer(buf,lineterminator='\n')
  writer.writerow(COLUMNS+(['masked'] if stem=='full'else []))
  for x in part:
   c=x['clock']
   v=[x['frame'],x['n'],c['raw'],c['elapsed'],c['input'],c['stamp'],c['delta'],c['acc'],x['fixed'],x['solves'],x['full'],x['queries'],x['shape']]
   if stem=='full':v.append(x['masked'])
   assert all(type(a)in (float,int)and math.isfinite(a)and a>=0 for a in v)
   writer.writerow(v)
  data['clock/'+stem+'-%04d.csv'%(offset+1)]=buf.getvalue()
 return data
def verifyClock(folder,name,info):
 source=info['startup'];initial=source['clock']
 assert source['stamp']==initial['stamp']and initial['delta']>=100 and source['n']==6
 rounded=math.floor(source['raw']+.5)
 assert source['stamp']==(130700+rounded%100 if name=='probe'else rounded+100000)
 t=initial['stamp'];a=.1;raw0=source['raw'];elapsed0=0
 for _ in range(6):a-=1/60
 assert a==initial['acc']
 count=0;values=[];cross=[];totals={};extrema=[]
 masks={}
 if name=='full':
  m=get(folder/'mask.json')
  for span in m['maskIntervals']:
   assert span['through']==span['start']+6*(span['frames']-1)
   for idx in range(span['start'],span['through']+1,6):
    assert idx not in masks
    masks[idx]=span['masked']
  assert m['differentCallbacks']==sum(a!=k for a,k in masks.values())
 for f in sorted((folder/'clock').glob(name+'-*.csv')):
  assert f.name==name+'-%04d.csv'%(count+1)
  with f.open()as h:
   lines=csv.reader(h);assert next(lines)==COLUMNS+(['masked']if name=='full'else [])
   for row in lines:
    if name=='full':
     masked=json.loads(row.pop());assert type(masked)is int and masked>=0
    i,n,raw,elapsed,stamp,last,ms,acc,fixed,solves,full,scene,train=map(json.loads,row)
    if name=='full'and n<=10884:assert masked==masks[n][1]
    assert all(math.isfinite(v)and v>=0 for v in (raw,elapsed,acc,full,scene,train))
    assert all(type(v)is int for v in (i,n,stamp,last,ms,fixed,solves,full,scene,train))
    count+=1
    assert i==count and n==6*(i+1) and fixed==solves==6
    assert raw>raw0 and elapsed>elapsed0
    assert last==stamp and last-t==ms==100
    a+=ms/1000
    for _ in range(6):
     assert a>=1/60
     a-=1/60
    assert 0<=a==acc<1/60
    if t<131072<=last:cross.append([i,n,t,last,ms,acc])
    t=last;elapsed0=elapsed;raw0=raw;extrema.append(acc)
    values.append([i,n,fixed,solves,dict(raw=raw,elapsed=elapsed,input=stamp,stamp=last,delta=ms,acc=acc)])
    totals[n]=[full,scene,train]
    if i>1:assert full>=totals[n-6][0]and scene>=totals[n-6][1]
 assert info['frames']==count and info['fixed']==info['solves']==count*6
 assert info['bounds']==[12,count*6+6]and info['simulatedSec']==count/10
 assert info['accRangeSeconds']==[min(extrema),max(extrema)]
 assert digest(values)==info['clockAndStepDigest']
 b=info['boundary']
 assert cross==[[b[k]for k in ['frame','n','from','to','delta','acc']]]
 for x in info['samples']:
  i=x['frame']
  assert values[i-1]==[i,x['n'],x['fixed'],x['solves'],{k:x[k] for k in values[i-1][4]}]
 return totals
def check(d):
 e=get(d/'evidence.json');p=get(d/'comparison.json');marks=get(d/'milestones.json')
 assert e['probe']['closed']and e['probe']['status']=='CAPTURED'and e['probe']['errors']==0
 assert e['probe']['end']<=e['clock']['start']
 assert len(verifyClock(d,'probe',e['probe']['clock']))==14
 totals=verifyClock(d,'full',e['clock'])
 assert len(totals)>=117 and 708 in totals and 707 not in totals
 assert e['closed']and e['errors']==0
 assert e['storage']['preserved']==8 and e['mechanical']['movingWithPin']==0
 assert e['mechanical']['active']==[106] and e['mechanical']['owned']==[7784]
 assert e['mechanical']['buffers']==[True,True] and e['mechanical']['fleet']==[5,2]
 assert e['profile']['viewport']==[844,390,1]and e['profile']['offline']and e['profile']['quality']=='高'
 assert e['source']['web'][0]==101 and e['source']['runtime'][0]==17 and e['source']['fixed'][0]==70
 assert e['fixedSeen']==62 and e['seen']==89
 assert all(x['counts']==totals[x['n']] for x in marks)
 assert p['K']['at42']==totals[42]and p['K']['endCounts']==totals[e['ascentSteps']]
 assert p['KRecord']==e['ascentTrace']and e['ascentSteps']==min(10884,max(totals))
 for label in ['A','K']:
  m=p[label]
  assert m['windowSteps']==m['windowSolves']==m['windowFrames']*6==e['ascentSteps']-42
  assert [a-b for a,b in zip(m['endCounts'],m['at42'])]==m['increment']
  assert sum(v[label]['frames'] for v in p['groups'].values())==m['windowFrames']
  assert [sum(v[label]['counts'][i]for v in p['groups'].values())for i in range(3)]==m['increment']
 assert p['reducedBy']==[a-b for a,b in zip(p['A']['increment'],p['K']['increment'])]
 assert e['recoveredAscent']==p['matchedAscent']
 m=get(d/'mask.json')
 assert p['compare']['countByField'].get('masked',0)==m['differentCallbacks']
 if m['differentCallbacks']:
  assert not p['compare']['exactState'] and e['recoveredAscent']=='HOLD'
 assert e['ascentShaft']['movingPhysicalSteps']==3019 and e['ascentShaft']['landing']==5286
 assert e['ascentShaft']['upperPermit']==5346 and e['ascentShaft']['staticOtherFour']
 assert e['mechanical']['occupied']==[[450,846]] and not any(e['mechanical']['controlsDuringOccupancy'].values())
 assert all(x['lock']==['west','west',False,True,True]for x in marks if 450<=x['n']<=846)
 assert e['host']['K']['elapsedSec']==e['elapsedSec']>=e['clock']['elapsedToLastReadSec']>0
 assert e['host']['A']['end']<=e['probe']['clock']['start'] and e['route']['bodyIds']==1
 assert e['route']['startM']==marks[0]['m'] and e['route']['endM']==marks[-1]['m']
 assert not e['route']['driftM']or e['route']['driftM']==[0,0]
 assert p['webglEqual']==sum(v['webGL']['changed']==0 for v in p['shots'].values())
 assert p['screenEqual']==sum(v['screen']['changed']==0 for v in p['shots'].values())
 assert all(len(row)==7 and row[3:5]==[True,'touch'] for row in e['inputs'])
 assert [x[1] for x in e['inputs']]==['pointerdown','pointerup','click']*(len(e['inputs'])//3)
 assert [x[:3] for x in e['inputs'] if x[1]=='click']==[[n,'click',tag]for n,tag in [(150,'call'),(10530,'board'),(10704,'exit')]if n<e['ascentSteps']]
 if e['routeCaptured']:
  assert e['route']['firstAtHigh']==e['route']['firstBoardEnabled']==10422
  assert e['route']['firstRide']==10566 and e['route']['firstDismount']==10740 and not e['route']['walkOffGround']
  assert e['ascentSteps']==10884 and [v[0:3]for v in e['inputs']if v[1]=='click']==[[150,'click','call'],[10530,'click','board'],[10704,'click','exit']]
  assert all(v[3]and v[4]=='touch'for v in e['inputs'])
  assert p['A']['endCounts']==[31100,9278524,61991]
  assert p['K']['windowFrames']==1807 and p['K']['windowSolves']==10842
 if e['recoveredAscent']=='PASS':
  assert p['compare']['exactState']and len(set(p['compare']['stateDigest']))==1
  assert p['webglEqual']==len(p['shots'])==15 and all(x['webGL']['changed']==0 for x in p['shots'].values())
 if e['routeCaptured']:
  last=marks[-1]
  assert last['n']==10884 and last['phase']=='walk'and last['ground']and last['capsule']and last['canBoard']and not last['busy']
 if e['outcome']['status']=='CAPTURED':
  assert e['allStatus']=='CAPTURED' and e['outcome']['steps'][-1]==['stable',max(totals)]
 print('checked',len(totals),'controlled callbacks, last step',max(totals),'route captured',e['routeCaptured'],'strict A/K',e['recoveredAscent'],'return',e['outcome']['status'])
if __name__=='__main__':check(Path(sys.argv[1])if len(sys.argv)>1 else Path(__file__).resolve().parent)
