"""Rebuild all summaries from the ordinal CSVs. No renderer or private source is required."""
import csv,json,sys,math,hashlib
from pathlib import Path
from collections import Counter
assert __debug__
here=Path(__file__).resolve().parent
emit=sys.argv[1:]==['--emit']
assert not sys.argv[1:] or emit
def load(p):return json.loads((here/p).read_bytes())
def value(x):
 try:return int(x)
 except ValueError:
  try:return float(x)
  except ValueError:return x
def table(p):
 with (here/(p+'.csv')).open()as f:return [{k:value(x)for k,x in r.items()}for r in csv.DictReader(f)]
def quant(v,p):return sorted(v)[math.ceil(len(v)*p)-1]
def stat(v,d=1000):
 v=list(v)
 return {'n':len(v),'p50':round(quant(v,.50)/d,3),'p95':round(quant(v,.95)/d,3),'max':round(max(v)/d,3)}
def mstat(v):return stat(v,1048576)
def find(rows,**q):return [r for r in rows if all(r[k]==v for k,v in q.items())]
def select(rows,kind,side):return [r for r in rows if r['process'][0]==kind and r['side']==side]
def summary(rows,k='cpu'):return stat(r[k]for r in rows)
def counts(rows):
 res={k:sum(r[k]for r in rows)for k in ('gc','compile','compiled','osr','bailout','minor','major','vol','invol')}
 res['gcPauseMs']=round(sum(r['pauseMs']for r in rows),3)
 res['maxWaitMs']=round(max(r['wait']for r in rows)/1000,3)
 return res
def timing(rows):return {k:summary(rows,k) for k in ('cpu','wall')}
def check_manifest():
 files=(here/'SHA256SUMS').read_text().splitlines()
 assert len(files)==len(set(files))
 for line in files:
  h,name=line.split('  ')
  assert Path(name).name==name and hashlib.sha256((here/name).read_bytes()).hexdigest()==h,name
 assert {l.split('  ')[1]for l in files}=={p.name for p in here.iterdir()if p.is_file() and p.name!='SHA256SUMS'}
 return len(files)
if not emit:checks=check_manifest()
T,S,G,W,M=(table(k)for k in ['tiles','segments','groups','windows','markers'])
C,H,I,L=map(load,['controls.json','history.json','manifest.json','location.json'])
assert len(T)==420 and len(W)==20 and len(G)==60 and len(S)==168 and len(C)==8
assert H['sameOrderRows']==[114] and H['parent']=='e7999c886a87a3f28a755b05dec79f1fb83e5a70'
assert H['isolated']['u3B']['gridUs'][5]==320912.951
assert H['p95AndMaximum'][0]['slowestIndex']==48 and H['p95AndMaximum'][1]['slowestIndex']==54
for g in H['isolated'].values():
 assert g['memDelta'][2:]==[5533164,5533164] and g['memDelta'][0]==0
 assert g['gc2EndUpperMs']<g['startLowerMs']<g['endUpperMs']<g['gc3StartLowerMs']
assert I['order']=={'P1':'ABBAAB','P2':'BAABBA','D1':'ABBA','D2':'BAAB'}
assert I['bytesByIndex']['54']==599424 and I['checks']['allMatched']
fix=' globalThis.__bins=detail?blank():null // Isolate later controls from the final sample.\n'
frozen=(here/'window.mjs').read_text()
assert frozen.count(fix)==1 and frozen.index(fix)>frozen.index("flag('measured')")
measured=hashlib.sha256(frozen.replace(fix,'').encode()).hexdigest()
assert measured=='42bbca19e864b238f80d7d6e9a297fa1399e04163a64367d298ad992e1771101'
assert all(m['measuredWindow']==measured for m in I['rawDigests'].values())
assert {p['family']:p['offset']for p in L}=={'P':148,'D':176}
assert all(p['operand']=='work.data' and not p['executeGame'] for p in L)
expected={};deopt=[]
for process,order in I['order'].items():
 for w,side in enumerate(order,1):
  key=dict(process=process,window=w,side=side,first=int(w<=2))
  window,=find(W,**key)
  gc=find(M,process=process,window=w,kind='gc')
  assert len(gc)==window['natural']+1 and sum(e['after'] for e in gc)==1 and gc[-1]['after']
  assert sum(e['allocated'] for e in gc)==window['allocated']
  assert round(sum(e['pauseMs'] for e in gc[:-1]),3)==window['pauseMs']
  for group in (6,7,8):
   g,=find(G,**key,group=group);rows=find(T,**key,group=group)
   assert [r['j']for r in rows]==list(range(group*7,group*7+7))
   for metric in ('cpu','wall'):
    assert round(sum(r[metric]for r in rows),3)==g[metric]
   assert g['byteCount']==sum(I['bytesByIndex'][str(r['j'])]for r in rows)
   if group==7:assert g['byteCount']==4091724
   for r in rows:
    j=r['j'];event=r['event']
    assert event==(w-1)*21+j-41
    assert r['startCPU']in (1,2) and r['endCPU']in (1,2)
    marks=find(M,process=process,window=w,event=event)
    cnt=Counter(x['kind']for x in marks)
    for a in ('gc','compile','compiled','osr','bailout','invalidate'):assert r[a]==cnt[a]
    for x in marks:
     if x['kind']=='bailout' and x['op']=='tile'and x['reason']=='map':
      assert side=='B' and w<=2 and j==49 and x['offset']==(148 if process[0]=='P'else 176)
      deopt.append([process,w,j,x['offset']])
    if process.startswith('D'):
     s,=find(S,**key,event=event,j=j,group=group)
     assert s['includesControls']==int(j==62 and w==4)
     if s['includesControls']:
      assert s['samples']==15*1560 and s['attrs']==45 and s['vertices']*28==I['bytesByIndex']['62']+8183448
     else:
      assert s['samples']==1560 and s['attrs']==3 and s['vertices']*28==I['bytesByIndex'][str(j)]
      assert s['allocs']==int(side=='B' and j%7==0)
      assert s['expand']>=s['write'] and sum(s[k]for k in ('height','rule','expand','scratch','attr'))<=r['cpu']+.01
      expected.setdefault(j,(s['vertices'],s['accepted']))
      assert expected[j]==(s['vertices'],s['accepted'])
assert expected[54]==(21408,1560)and len(expected)==21
assert len(deopt)==4 and len(set(d[0]for d in deopt))==4
for c in C:
 b=c['side']=='B'
 assert c['positive']==b and not c['stillAlive'] and c['stable']
 assert c['held'][3]-c['dropped'][3]==(1441440 if b else 0)
 assert c['held'][2]-c['dropped'][2]==(1441440 if b else 0)
def report(kind,side):
 tiles,groups,windows=[select(x,kind,side)for x in [T,G,W]]
 s54=find(tiles,j=54);g7=find(groups,group=7)
 def phase(first):
  a=find(tiles,first=first);b=find(groups,first=first)
  return dict(tile54=timing(find(a,j=54)),seven=timing(find(b,group=7)),tile48=summary(find(a,j=48)),before=summary(find(b,group=6)),after=summary(find(b,group=8)))
 def peak(w,k):
  return max([w['start'+k],w['end'+k]]+[r['end'+k]for r in find(groups,process=w['process'],window=w['window'])])
 worst=max(tiles,key=lambda v:v['cpu'])
 res=dict(first=phase(1),warm=phase(0),tile54=timing(s54),seven=timing(g7),
   allTiles=summary(tiles),peakTile={k:worst[k]for k in ('process','window','event','j','cpu','wall','wait','gc','osr','bailout')},
   tile54Events=counts(s54),sevenEvents=counts(find(tiles,group=7)),allEvents=counts(tiles),
   referenceUs=stat([n for r in tiles for n in [r['refL'],r['refR']]],1),
   memoryMiB={k:mstat(peak(w,k)for w in windows)for k in ('RSS','Heap','Arrays','External')})
 mem=res['memoryMiB']
 for k in ('RSS','Heap','Arrays'):
  mem[k+'Rise']=mstat(peak(w,k)-w['start'+k]for w in windows)
  mem[k+'Post']=mstat(w['post'+k]for w in windows)
 mem['allocated']=mstat(w['allocated']for w in windows)
 res['windowNaturalGC']=sum(w['natural']for w in windows)
 res['windowPauseMs']=round(sum(w['pauseMs']for w in windows),3)
 if kind=='D':
  s=select(S,kind,side)
  out={}
  for section in ['height','rule','expand','write','attr','scratch']:
   whole=[sum(r[section] for r in find(s,process=v['process'],window=v['window'],group=7))for v in g7]
   out[section]=dict(tile54=summary(find(s,j=54),section),seven=stat(whole))
  res['segments']=out
 return res
pairs=[]
for process,order in I['order'].items():
 def lookup(window,rows,k,**extra):
  sample,=find(rows,process=process,window=window,**extra)
  return sample[k]
 for index in range(1,len(order)+1,2):
  pair=dict(process=process,first=int(index==1),sequence=order[index-1:index+1],pair=(index+1)//2)
  for w in [index,index+1]:
   side=order[w-1]
   for col,table_,item in [('tile54',T,dict(j=54)),('tile48',T,dict(j=48)),('group7',G,dict(group=7)),('group6',G,dict(group=6)),('group8',G,dict(group=8))]:
    pair[side+'_'+col]=round(lookup(w,table_,'cpu',**item)/1000,3)
  pairs.append(pair)
result=dict(status='HOLD_OFF',reason='Historical CPU spike remains unattributed',changeToAlgorithm=False,
 deployment=False,browser=False,hardware=False,apk=False,newRailMetres=0,
 priorSingleMs=320.913,priorSevenMs=454.536,priorP95Ms=153.135,
 includesAllTileTotals=True,postControlBins=[['D1',4,62],['D2',4,62]],
 firstGuardBailout=deopt,pairsCPUms=pairs,
 summary={p:{s:report(p,s)for s in ['A','B']}for p in ['P','D']})
if emit:
 (here/'results.json').write_text(json.dumps(result,indent=2,allow_nan=False)+'\n')
 print('Summarized 420 totals, 60 batches, 166 clean segments and 2 marked accumulators.')
else:
 assert result==load('results.json')
 print('PASS',checks,'files, 20 windows, 420 totals, 60 batches, 168 segment rows, 8 controls,',len(M),'runtime markers. HOLD_OFF')
