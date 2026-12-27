"""Verify redacted observations from the walking experiment. No external packages."""
from pathlib import Path
import csv,hashlib,json,math,statistics
assert __debug__
here=Path(__file__).resolve().parent
u=json.loads((here/'result.json').read_bytes())
t=json.loads((here/'timeline.json').read_bytes())
assert u['decision']=='HOLD' and not u['accepted'] and not u['candidateInstalled']
s=u['rollback']
assert s['sha256']==s['stock']==u['receipt'][0]['source']=='df70ea270ad09bda48cb0c152b67d7cffeb610029268c16fbeee299f8c40ed7b'
assert s['web']=='c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a'
assert (s['items'],s['webItems'],s['runtime'],s['installed'])==(853,101,17,False)
assert u['receipt'][1]['source']==s['candidate']!=s['stock']
def expand(tag,k):
 a=[v for n,v in t[tag][k] for _ in range(n)]
 assert len(a)==1260
 return a
def p95(a):return sorted(a)[math.ceil(.95*len(a))-1]
def close(a,b,tol=.001):assert abs(a-b)<tol,(a,b)
def check(data,expected):
 for f,name in [(statistics.mean,'mean'),(p95,'p95')]:
  close(f(data)/1000,expected[name])
for k in ['ground','wall','active','chunk','anim','phases','legacy','dual','receiver','ctrl','lock','cmd','nonposition']:
 assert t['A'][k]==t['B'][k]
for k,name in [('ctrl','inputs'),('lock','interlock'),('cmd','commands'),('nonposition','identicalNonPositionState')]:
 assert t['A'][k]==u['same'][name]
assert t['A']['legacy']==[[1260,8]] and t['A']['dual']==[[1260,True]]
for m in t['bootstrap']:
 assert m['vehicles']==5 and m['lifts']==2 and m['closedPort']=='m02.ridge-link.run.end'
 assert m['empty'] and not m['restored'] and not m['publicRoute'] and m['buffers']==[True,True]
def transitions(k):
 x=expand('B',k)
 return [[i+1,v] for i,v in enumerate(x) if not i or x[i-1]!=v]
for k,n in [('active','active'),('ground','ground'),('wall','wall'),('chunk','tiles')]:
 assert transitions(k)==u['events'][n]
assert t['B']['active']==[[1218,106],[3,1181],[39,1414]]
dt=expand('B','dt60Units')
assert expand('A','dt60Units')==[[1]]*1260
ticks=0
for i,a in enumerate(dt):
 assert a in ([[1],[]] if ticks==i else [[2],[1,1]])
 ticks+=sum(a)
 if (i+1)%6==0:assert ticks==i+1
assert [i+1 for i,a in enumerate(dt) if a==[1,1]]==u['events']['two60']==[640,772]
assert all(dt[i-1]==[1] for i in [7,676,932,1014,1095,1123,1171,1207])
assert sum(len(a) for a in dt)==u['all'][1]['solves']==1205
assert sum(a==[2] for a in dt)==55 and ticks==1260
ground=expand('B','ground')
phases=expand('B','phases')
assert expand('B','anim')[931]=='jump' and expand('B','anim')[1013]=='land'
assert expand('B','anim')[1206]=='lunge' and expand('B','anim').count('lunge')==41
ids=[i for i,v in enumerate(phases) if v in ('down','up')]
assert len(ids)==408 and all(ground[i] for i in ids)
assert all(i in ids or d==[1] for i,d in enumerate(dt))
assert sum(p!=q for p,q in zip(expand('A','rockAsleep'),expand('B','rockAsleep')))==29
assert len(t['epochs'])==210 and [r[0] for r in t['epochs']]==list(range(6,1261,6))
for j,tag in enumerate('AB'):
 assert min(expand(tag,'groundActors')[i] for i in ids)==3
 for cut,scope in [(0,'all'),(72,'postWarmup')]:
  for col,key in [(1+j,'cpuSixMs'),(3+j,'stepSixMs')]:
   check([r[col] for r in t['epochs'][cut:]],u[scope][j][key])
close(max(r[5] for r in t['epochs'])/1e6,u['position']['maxPlayerErrorM'][0],.000001)
close(max(r[8] for r in t['epochs'])/1e6,u['position']['maxUncommittedGapM'][0],.000001)
rock=next(x for x in u['props']['drift'] if x['index']==5)
close(max(r[6] for r in t['epochs'])/1e6,rock['peakM'],.000001)
close(t['epochs'][-1][7]/1e6,rock['endM'],.000001)
assert rock['sleepMismatches']==29 and rock['endM']>.61
tab=here/'walking.tsv'
assert hashlib.sha256(tab.read_bytes()).hexdigest()==u['walkingTable']
rows=list(csv.DictReader(tab.open(),delimiter='\t'))
assert [int(r['tick'])-1 for r in rows]==ids
for i,r in zip(ids,rows):
 assert r['side']==phases[i]
 assert int(r['dtB'])=={():0,(1,):1,(2,):2,(1,1):11}[tuple(dt[i])]
for j,tag in enumerate('AB'):
 for label,pred in [('walk',lambda r:True),('ascending',lambda r:r['side']=='up'),('descending',lambda r:r['side']=='down'),('selectedPostHoc',lambda r:r['dtB']!='1')]:
  data=[r for r in rows if pred(r)]
  m=u[label][j]
  calls=sum(len(dt[int(r['tick'])-1]) for r in data) if j else len(data)
  assert len(data)==m['ticks']==m['integratedTicks']==m['grounded']
  assert calls==m['solves']==m['dt30']+m['dt60'] and 2*m['dt30']+m['dt60']==len(data)
  close(calls*60/len(data),m['hz'])
  close(sum(int(r['d'+tag+'_um']) for r in data)/1e6,m['metres3d'],.00025)
  for k,n in [('cpu','cpu'),('wall','step'),('solver','solver'),('kcc','kcc')]:
   a=[int(r[k+tag+'_us']) for r in data]
   check(a,m[n+'Ms'])
   if n+'SixMs' in m:
    close(p95([sum(a[i:i+6]) for i in range(0,len(a),6)])/1000,m[n+'SixMs']['p95'],.0031)
assert u['walk'][1]['solves']==353 and u['walk'][1]['cpuMs']['p95']>u['walk'][0]['cpuMs']['p95']
print('HOLD confirmed. 21 seconds each, 408 walk inputs, 408/353 solves, 55 real 1/30s steps. Reverted.')
