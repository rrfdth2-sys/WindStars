"""Recompute the archived claims from public tables, without private assets, game execution or network."""
import sys,csv,math,hashlib,json,re
from pathlib import Path
assert __debug__
p=Path(__file__).resolve().parent
def read(n):return json.loads((p/n).read_bytes())
def rows(n):
 with (p/(n+'.csv')).open(newline='')as f:return list(csv.DictReader(f))
def eq(x,y,tol=.00001):assert abs(float(x)-float(y))<=tol,(x,y)
def valid(h):return bool(re.fullmatch('[0-9a-f]{64}',h))
def digest(b):return hashlib.sha256(b).hexdigest()
def ids(n):return list(map(int,n))
def total(r,k):return sum(int(v[k])for v in r)
def group(r,**kw):return [v for v in r if all(v[k]==str(z)for k,z in kw.items())]
def one(r,**kw):
 a=group(r,**kw);assert len(a)==1;return a[0]
seen=set()
for item in (p/'SHA256SUMS').read_text().splitlines():
 h,n=item.split('  ')
 assert n==Path(n).name and n not in seen and valid(h)
 f=p/n
 assert f.is_file()and not f.is_symlink()and f.stat().st_size<40000 and digest(f.read_bytes())==h,n
 assert f.suffix in ('.mjs','.py','.sh','.json','.csv','.md')
 seen.add(n)
assert seen|{'SHA256SUMS'}=={x.name for x in p.iterdir()if x.is_file()}
e=read('evidence.json');b=e['bake'];check=read('check.json');s=read('storage.json')
cells=rows('cells');tiles=rows('tiles');frames=rows('batches');mem=rows('memory')
gc=rows('gc');stats=rows('statistics');pairs=rows('pairs')
assert e['base']=='437291b92faa19561ae6b32c5e95fe442f11acd1'
assert e['source']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert not e['forcedGC']and e['production']=='OFF'
assert e['fullWorld']==e['realWeb']==e['device']=='NOT RUN'
assert b['proof']['reversible']and b['proof']['unchangedSuffix']
assert b['proof']['vertexAndMeshSuffix']==check['vertexAndMeshSuffix']
assert b['material']=='2fca23dad8f4ebc4cbed0b6ab24865003eb06bf9ffac7190548a4530b941976f'
assert b['epoch']==digest(json.dumps(['WSRC/1',b['profile'],*b['host'][1:],'LE',1560,10,392],separators=(',',':')).encode())
assert b['oldGeometry']==b['oldRoots']==53 and b['n']==len(cells)==60
assert b['block']==2+1560*2//8==392 and b['maxPacket']==392+1560*8
assert b['head']==64 and b['slot']==48 and b['pinBytes']==32 and b['base']==64+60*48
for i,r in enumerate(cells):
 assert int(r['id'])==i
 aa,rr,yy,ff,v=ids(r[k]for k in ['early','road','accepted','flowers','vertices'])
 assert aa+rr+yy==1560 and ff<=yy and int(r['random'])==3120+rr+12*yy+ff
 assert v==12*yy+21*ff and int(r['expanded'])==160+32*yy+28*v
 assert int(r['packet'])==392+yy*8
 assert all(valid(r[k])for k in ['states','words','roots','geometry','digest'])
assert int(cells[56]['road'])==408 and int(cells[58]['early'])==571
assert total(cells,'packet')+b['base']==b['bytes']==742728
assert s['fixed']==96 and s['minimumPerCell']==440 and s['maximumPerCell']==12920
for k,part in s['groups'].items():
 u=[cells[i]for i in part['ids']]
 assert total(u,'accepted')==part['roots']and total(u,'expanded')==part['raw']
 assert total(u,'packet')==part['body']and part['singlePack']==96+440*len(u)+8*part['roots']
assert s['groups']['arrival']['singlePack']==608472 and s['groups']['arrival']['raw']==30391784
assert s['groups']['five']['singlePack']==56864 and s['groups']['wholeSample']['singlePack']==742760
assert sorted(s['existingIdsInSample']+s['additionalIds'])==list(range(60))
assert s['known']==s['existingCells']+len(s['additionalIds'])==147
assert s['knownAccepted']==s['existingRoots']+sum(int(cells[k]['accepted'])for k in s['additionalIds'])==211097
assert s['envelope']['cells']==s['oldSquare']+s['exteriorPositive']+s['contacts']==2704
assert [v['cells']for v in s['includingHalo'].values()]==[2937,3177,3425,3681]
for v in [s['envelope'],*s['includingHalo'].values()]:
 assert v['low']==96+v['cells']*440+8*s['knownAccepted']
 assert v['high']==v['low']+8*1560*(v['cells']-147)
assert check['exactRecords']==60 and check['priorDigests']==53 and check['disabledNoOpen']
assert check['watch']=={'installations':2,'reads':0,'writes':0}and check['landmarkDraws']==4
assert check['bare']['randomWords']==total(cells,'random')==1269022
assert check['bare']['archivedGroups']==total(cells,'accepted')==89533
assert check['bare']['rawBytes']==total(cells,'vertices')*28==34209672
for k in ('bare','coverage'):
 assert check[k]['prefixChecks']==check[k]['pairs']*sum((2*q+3)**2 for q in range(4))
assert check['coverage']['prefixChecks']==22468
masks=check['masks'];faults=check['faults']
assert masks['rollbackTests']==sum(int(x['threw'])for x in masks['events'])==2
assert masks['matchedOriginalDisposals']==sum(len(x['disposed'])for x in masks['events'])
assert sum(sum(x['calls'])for x in masks['events'])==check['coverage']['callbackEvents']==34923
bank=masks['realBank']
assert bank['removed']==1427 and bank['kept']==133 and bank['before']==21156 and bank['after']==1743
assert check['fallbacks']==check['misses']==1+len(faults['cases'])==16
assert all(t['originalOnce']for t in faults['cases'])and faults['noDuplicate']and faults['maskedCalls']==1152 and faults['badHeaders']==6
assert len(tiles)==272 and len(frames)==28 and len(mem)==64 and len(gc)==32 and len(pairs)==8 and len(stats)==16
assert list(e['arms'])==['A1','B1','B2','A2']
sequence=[list(range(49)),[],list(range(49,56)),[],list(range(6,49,7)),[],[24,56,57,58,59]]
scopes={'arrival':[16],'cross':[18,20],'route':list(range(16,22)),'five':[22]}
def samples(table,arm,scope):return [r for r in group(table,arm=arm) if int(r['tick']) in scopes[scope]]
def measured(table,k):return [float(r[k])for r in table]
for arm,v in e['arms'].items():
 enabled=arm.startswith('B')
 assert v['compact']==enabled and v['hits']==68*enabled and not v['misses']and v['openings']==int(enabled)
 assert v['io']==69*enabled and v['bytes']==829464*enabled and v['watch']==check['watch']
 assert v['calCalls']==129 and valid(v['sha'])and valid(v['gcLog'])
 assert ids(r['ordinal'] for r in group(tiles,arm=arm))==list(range(68))
 for tick,expect in enumerate(sequence,16):
  f=one(frames,arm=arm,tick=tick)
  g=group(gc,arm=arm,tick=tick)
  t=group(tiles,arm=arm,tick=tick)
  assert ids(x['id']for x in t)==expect and int(f['made'])==len(t)
  for row,cid in zip(t,expect):
   ref=cells[cid]
   assert int(row['vertices'])==(bank['after']if cid==59 else int(ref['vertices']))
   assert int(row['bytes'])==int(ref['packet'])*enabled and int(row['syscalls'])==int(enabled)
   for key in ('Cpu','Wall'):
    eq(row[key.lower()],sum(float(row[op+key])for op in ('io','verify','expand')))
  first=enabled and tick==16
  assert int(f['bytes'])==total(t,'bytes')+first*(b['base']+32)
  assert int(f['ranges'])==total(t,'syscalls')+first
  for key in ('Cpu','Wall'):
   assert (float(f['open'+key])>0)==first
   for op in ('io','verify','expand'):
    eq(f[op+key],sum(measured(t,op+key)))
  if tick<22:
   src=one(e['originalWindow'],i=tick)
   assert f['sorted']==src['sorted']and f['bytesInScene']==src['gbytes']and f['triangles']==src['gtriangles']
  else:
   assert f['sorted']==one(frames,arm='A1',tick=22)['sorted']
   assert int(f['bytesInScene'])==total(t,'vertices')*28
  m0,m1=[one(mem,arm=arm,tick=tick,point=k)for k in ('before','after')]
  assert int(m1['hwm'])>=int(m0['hwm'])
  assert len(g)==int(f['gc'])
  eq(sum(measured(g,'pauseMs')),f['gcPauseMs'])
  assert int(f['heapEstimate'])==int(m1['heap'])-int(m0['heap'])+total(g,'heap0')-total(g,'heap1')
  assert max(measured(t+[m0,m1],'heap'))==int(f['heapObserved'])
  assert max(measured(t+[m0,m1],'arrays'))==int(f['arraysObserved'])
  assert max([int(f['heapObserved'])]+measured(g,'heap0')+measured(g,'heap1'))==int(f['heapPeakSeen'])
 assert total(group(frames,arm=arm),'bytes')==v['bytes']
 for scope in scopes:
  u=one(stats,arm=arm,scope=scope)
  t=samples(tiles,arm,scope)
  rows0=samples(frames,arm,scope)
  assert len(t)==int(u['n']) and total(rows0,'bytes')==int(u['readBytes'])
  assert max(measured(rows0,'heapPeakSeen'))==int(u['heapPeakSeen'])
  assert total(rows0,'heapEstimate')==int(u['heapEstimate'])
  eq(u['gcPauseMs'],sum(measured(rows0,'gcPauseMs')))
  for key in ('cpu','wall'):
   eq(u[key+'Us'],sum(measured(rows0,key)))
   values=sorted(measured(t,key))
   for q,w in [(0.5,'50'),(0.95,'95'),(1,'Max')]:
    eq(u[key+w+'Us'],values[math.ceil(len(t)*q)-1])
for j in (1,2):
 aa,bb='A'+str(j),'B'+str(j)
 for scope in scopes:
  u=one(pairs,scope=scope,pair=j)
  a1,b1=[one(stats,arm=k,scope=scope)for k in (aa,bb)]
  assert a1['n']==b1['n']==u['n']
  for key in ('cpu','wall'):
   va,vb=[measured(samples(tiles,k,scope),key)for k in (aa,bb)]
   assert sum(y<x for x,y in zip(va,vb))==int(u[key+'Wins'])
   for w in ['','50','95','Max']:
    k=key+w+'Us'
    eq(u[k+'ChangePct'],100*(float(b1[k])/float(a1[k])-1))
   assert float(u[key+'UsChangePct'])<0
 assert float(one(pairs,pair=j,scope='cross')['wall95UsChangePct'])*(1 if j==1 else -1)>0
 assert int(one(mem,arm=bb,point='endRoute')['hwm'])>int(one(mem,arm=aa,point='endRoute')['hwm'])
assert int(one(frames,arm='A1',tick=21)['heapEstimate'])<0
print('Checked',len(seen),'digests, 60 cells, 137 comparisons, 22468 prefixes, 16 fallbacks, 28 calls, 272 tile measurements, 32 GC events.')
print('Both batch pairs faster. Cross wall max regression and both RSS peak increases retained. Offline only, production OFF.')
