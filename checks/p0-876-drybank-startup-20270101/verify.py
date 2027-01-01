"""Read the small, de-identified raw records. No engine, network or private archive needed."""
import json, hashlib, base64, gzip
from pathlib import Path
from statistics import mean
from copy import deepcopy
assert __debug__
root=Path(__file__).resolve().parent
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(f):return (root/f).read_bytes()
raw=gzip.decompress(base64.b64decode(read('observations.json.gz.b64').strip(),validate=True))
index=json.loads(read('index.json'))
assert sha(raw)==index['sha256'] and len(raw)==index['bytes']
runs={}
for rec in raw.splitlines(keepends=True):
 name=index['order'][len(runs)]
 assert name not in runs and sha(rec)==index['files'][name]
 runs[name]=json.loads(rec)
assert len(runs)==len(index['order'])
pins=json.loads(read('pinned.json'))
assert pins['stock']=='34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145'
assert pins['verify']=='OK 101 574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee'
assert pins['candidateTree']=='a3e8823f1ceedbfb18cbd17aba02252ac1d7077bd3663a1f38ae3861f5c966c1'
assert pins['stockMain']==pins['undo']!=pins['candidateMain']
for k in ['compiledMain','compiledMeter']:
 assert pins[k]['stock']==pins[k]['removed']!=pins[k]['candidate']
assert pins['meterGuardLine']==84 and pins['insertedBeforeLine']==181
table=json.loads(read('offsets.json'))
modes={'A':'342c79d63bd5b159b7a62015d7393c65493eba5534c449d818d2acfa1cd6568e',
       'B':'4e6f3dc455922cf20afdf0a985dc23e6cef40b402965806bdd46ee339d329a23',
       'pilot':'d8b61be3ef707816137b25c09b5b8cd4a548da8bc3bc36d382c4c574425e1893'}
def r(v):return round(v,3)
def gaps(a):
 t=a['times'];p=a['pulse']
 prev=0;prevCPU=0;j=0;rows=[]
 for epoch,(now,cpu,i) in enumerate(p):
  assert prev<=now and prevCPU<=cpu and j<=i<=len(t)
  assert all(epoch==z and prev<=x<=now for name,x,y,z in t[j:i])
  rows.append([r(now-prev),r(cpu-prevCPU),t[j][0] if j<i else '-', t[i-1][0] if j<i else '-'])
  prev,prevCPU,j=now,cpu,i
 assert t[j-1][0]=='readyObserved'
 return sorted(rows,reverse=True)
def validate(a,mode,elapsed=False,exercise=False):
 assert a['mode']==mode and a['challenge']==exercise and a['stock']==pins['stock'] and a['raw']==pins['verify'].split()[-1]
 assert a['observer']=='42fb21e8c92f15e023248c3151ecbd667f4f5478672e839b62752490dc49158b'
 for f,k in [('probe.mjs','probe'),('candidate.mjs','overlay'),('guard.mjs','guard'),('offsets.json','table')]:assert sha(read(f))==a[k]
 assert a['loadedCount']==63 and a['probes']==1 and set(a['applied'])==set(table)
 for k,v in a['applied'].items():
  assert v['loaded']==v['trial' if mode=='B' else 'stock']
  if k.startswith('index-'):assert (v['stock'],v['trial'])==(modes['A'],modes['B'])
  else:assert v['trial']==v['stock']
 assert sum(v['stock']!=v['trial'] for v in a['applied'].values())==1
 t=a['times'];p=a['pulse']
 assert all(b[1]>=z[1] and b[2]>=z[2] for z,b in zip(t,t[1:]))
 seen={}
 for k,x,y,e in t:seen.setdefault(k,(x,y,e))
 order=('import boot request.packs landscape yardPrep bake webShaft renderer assets waitingPacks physics sky grade audit terrain '
  'terrainQuality peaks undergrowth meadow monuments banks valley world guide court scenery bloom falls optics expedition reef arts '
  'batch paint landmarks details player hero railImport jadeImport lake jade shaftImport shaft unified forge yardMount ridge afterRidge '
  'cottages settlement spawn armInitial terrain59 queued bootReturned firstRAF simEnd mirrorList mirrorEnd mainList mainEnd gradeList '
  'gradeEnd confirm firstReturn removeLoading ready readyObserved walk1 walk2 release end').split()
 assert all(seen[v][0]<=seen[w][0] for v,w in zip(order,order[1:]))
 for k in ('packs','liora.glb','strokes.ktx2','pavilion.glb','pavilion-far.glb','scenery.glb','initPhysics'):
  assert seen['request.'+k][0]<=seen['resolve.'+k][0]<=seen['physics'][0]
 x,y=a['timerEvents']
 assert (x['sent'],y['sent'])==('terrain','world')
 assert all(e['loading'] and not(e['input'] or e['ready'] or e['rafExposed']) for e in (x,y))
 assert x['queued']<x['received']<=y['received']<seen['batch'][0]
 assert y['last']=='arts' and seen['arts'][0]<y['received']
 if mode=='B':
  assert x['last']=='valley' and seen['valley'][0]<=x['received']<=y['queued']
  assert seen['terrain'][2]<seen['world'][2]
 else:
  assert x['last']=='arts' and x['received']>seen['arts'][0]
  assert seen['terrain'][2]==seen['world'][2]
 assert seen['terrain'][2]==seen['valley'][2] and seen['world'][2]==seen['arts'][2]
 if elapsed:
  assert a['firstTurn']['driver']==sha(read('first-turn.mjs')) and a['firstTurn']['gapMs']>100
 else:assert 'firstTurn' not in a
 fs=a['frames']
 assert [f['stage'] for f in fs]==['birth','walk1','walk2','release']+(['record1','record2'] if exercise else [])
 for i,f in enumerate(fs):
  assert f['steps']==f['restored']==6*(i+int(elapsed)) and f['buffers']==[True,True]
  assert f['receiver']==('safe' if f['steps'] else 'beforeFirstTick')
  assert f['quality']==2 and f['size']==[1280,720] and f['resolution']==1
  assert (f['bones'],f['clips'],f['vehicles'],f['lifts'])==(65,28,5,2)
  assert f['sealed']==7784 and f['bodies']==627 and f['colliders']>=19630 and f['active']>0
  assert [sum(q[z] for q in f['passes'].values()) for z in [0,1]]==[f['renderer']['calls'],f['renderer']['triangles']]
  assert set(f['passes'])=={'mirror','main','shadow','grade'}
  assert f['grounded']==(elapsed or i!=1)
  assert f['anim']==(('idle','start','run','brake') if elapsed else ('idle','air','run','brake','brake','idle'))[i]
 assert fs[0]['p'][2]-fs[2]['p'][2]>.05
 if exercise:
  assert [e['where'] for e in a['actions']]==['terrain','world','start','stop']
  assert not any(e['trusted'] for e in a['actions'])
  assert all(not e['ready'] and e['before']==e['after']=='性能记录 10秒' for e in a['actions'][:2])
  assert [e['after'] for e in a['actions'][2:] if e['ready']]==['停止记录','再测 10秒']
  assert a['post']['status']=='cancelled' and a['post']['steps']==[6] and a['post']['recorded']==1
 else:assert a['actions']==[] and a['post']=={}
 return seen,gaps(a)
def board_check():
 a=json.loads(read('boards.json'))
 assert a['script']==sha(read('boards.mjs')) and a['web']==pins['verify'].split()[-1]
 assert a['entry']==table['index-GP0WrtUG.js']['sha'] and a['observer']==runs['pre']['observer']
 assert a['before']==a['after']==[25,479]
 assert [s['triangles'] for s in a['shells']]==[16806,32046]
 assert [q['placed'] for q in a['signs']]==[False,True,True,True,True,True]
 assert [q['layer'] for q in a['signs']]==['L-1']*3+['L-2']*3
 assert all(not q['visible'] and q['spawnXZ']>240 for q in a['signs'] if q['placed'])
 rows=[]
 for q in a['signs']:
  i=q['index']
  entries=[x for x in a['calls'] if x[0]==i]
  rows.append([i,len(entries),sum(bool(x[1]) for x in entries),sum(x[1] for x in entries),r(sum(x[2] for x in entries))])
 assert [v[1] for v in rows]==[36,58,55,48,32,39]
 ms=r(sum(q[2] for q in a['calls']))
 assert len(a['calls'])==268 and all(0<=q[0]<6 and q[2]>=0 for q in a['calls'])
 assert 0<ms<a['wallMs']
 return {'worldAtGuide':a['before'],'columns':['index','calls','nonempty','hits','rayWallMs'],'rows':rows,'total':len(a['calls']),
    'wallMs':a['wallMs'],'cpuMs':a['cpuMs'],'rayWallMs':ms,'wallFractionPercent':r(100*ms/a['wallMs'])}
def analyse(data):
 result={}
 for key,mode in [('pre','A'),('guarded','B'),('post','A'),('elapsedA','A'),('elapsedB','B'),('gatedEvents','B')]:
  a=data[key];elapsed=key.startswith('elapsed')
  seen,gs=validate(a,mode,elapsed,key=='gatedEvents')
  def diff(first,end):return [r(seen[end][i]-seen[first][i])for i in range(2)]
  def m(k):return list(seen[k][:2])
  result[key]=dict(ready=m('readyObserved'),worstPulse=gs[0],nextPulse=gs[1],maxRSSKiB=a['maxRSSKiB'],
    terrainCallback=r(a['timerEvents'][0]['received']-a['timerEvents'][0]['queued']),
    worldCallback=r(a['timerEvents'][1]['received']-a['timerEvents'][1]['queued']),
    beforeTerrain=m('terrain'),terrainToArts=diff('terrain','arts'),afterArts=diff('arts','readyObserved'),
    clockDelta=a.get('firstTurn',{}).get('gapMs',0),firstBurst=a['frames'][0]['steps'],
    initialArm=diff('armInitial','terrain59'),terrain59=diff('terrain59','queued'),
    firstSim=diff('firstRAF','simEnd'),afterSimToMirrorList=diff('simEnd','mirrorList'),
    firstCallback=diff('firstRAF','firstReturn'),finishAfterFirstReturn=diff('firstReturn','readyObserved'))
 for k in ('guarded','post','gatedEvents'):
  assert data[k]['frames'][:4]==data['pre']['frames']
 assert data['elapsedA']['frames']==data['elapsedB']['frames']
 for name,point,world,letter in [('edgeA','arts',True,'R'),('edgeB','valley',False,'A')]:
  a=data[name]
  assert a['last']==point and a['worldStarted']==world and not (a['ready'] or a['playerStarted'] or a['hasKeyHandler'] or a['disabled'])
  assert a['loading'] and a['sourceProbe']==index['pastObserverSHA']['pilot.mjs']
  assert a['events']==[{'type':'click','trusted':False,'name':'ReferenceError','message':f"Cannot access '{letter}' before initialization"}]
 for k,mode in [('controlBefore','A'),('yieldOnce','pilot'),('controlAfter','A')]:
  a=data[k]
  assert a['probe']==index['pastObserverSHA']['pilot.mjs']
  assert a['applied']['index-GP0WrtUG.js']['loaded']==modes[mode]
 for k in index['groups']['excludedArmShadow']:
  assert data[k]['probe']==index['pastObserverSHA']['shadowed-probe.mjs'] and data[k]['timerEvents'][0]['last']=='arts'
 assert not data['initial']['frames'] and data['initial']['times'][-1][0]=='readyObserved'
 def pct(x,y):return r((y/x-1)*100)
 deltas={}
 for arg in ['worstPulse','ready','beforeTerrain','terrainToArts','afterArts']:
  refs=mean(result[k][arg][0] for k in ['pre','post'])
  deltas[arg]=dict(aMean=r(refs),bMinusA=r(result['guarded'][arg][0]-refs),percent=pct(refs,result['guarded'][arg][0]),
      elapsedDelta=r(result['elapsedB'][arg][0]-result['elapsedA'][arg][0]),elapsedPercent=pct(result['elapsedA'][arg][0],result['elapsedB'][arg][0]))
 return {'scope':'CPU and DOM only. Each [wall, thread CPU] pair in ms. Pulse rows add first and last marks, including partial boundary intervals.',
  'runs':result,'deltaMs':deltas,'timedRows':{k:[{v:f[v] for v in ('steps','anim','grounded','queries','colliders','active','renderer','p')}for f in data[k]['frames']] for k in ('pre','elapsedA')},
  'guardedStartStop':data['gatedEvents']['post'],'boardProbe':board_check()}
def stage_rows(data):
 import csv,sys
 writer=csv.writer(sys.stdout,lineterminator='\n')
 keys=['pre','guarded','post','elapsedA','elapsedB']
 pairs='import:boot boot:landscape landscape:renderer yardPrep:bake bake:webShaft renderer:assets assets:physics physics:sky sky:grade grade:terrain terrain:terrainQuality terrainQuality:peaks peaks:valley valley:world world:guide guide:court court:arts arts:batch batch:paint paint:player player:railImport railImport:ridge lake:jade jade:shaftImport shaftImport:unified forge:yardMount yardMount:ridge ridge:cottages cottages:spawn spawn:armInitial armInitial:terrain59 terrain59:queued queued:firstRAF firstRAF:simEnd simEnd:mirrorList mirrorList:mirrorEnd mirrorEnd:mainList mainList:mainEnd mainEnd:gradeEnd gradeEnd:confirm confirm:removeLoading removeLoading:readyObserved'.split()
 cache={}
 for k in keys:
  cache[k]={}
  for name,x,y,z in data[k]['times']:cache[k].setdefault(name,(x,y,z))
 writer.writerow(['start','end']+[k+'_'+stat for k in keys for stat in ['wallMs','cpuMs','pulses']])
 for name in ('liora.glb','pavilion.glb','strokes.ktx2','pavilion-far.glb','scenery.glb','initPhysics','packs'):pairs.append('request.'+name+':resolve.'+name)
 for label in pairs:
  start,end=label.split(':')
  writer.writerow([start,end]+[r(cache[k][end][i]-cache[k][start][i])for k in keys for i in range(3)])
def reject():
 tests=[
 ('mislabelled B',lambda a:a['guarded']['applied']['index-GP0WrtUG.js'].update(loaded=modes['A'])),
 ('early controls',lambda a:a['guarded']['timerEvents'][0].update(input=True)),
 ('premature record',lambda a:a['gatedEvents']['actions'][1].update(after='on')),
 ('lost step',lambda a:a['elapsedB']['frames'][0].update(steps=0)),
 ('no receiver after first tick',lambda a:a['elapsedB']['frames'][0].update(receiver='beforeFirstTick')),
 ('lost buffer',lambda a:a['post']['frames'][3]['buffers'].__setitem__(1,False)),
 ('changed position',lambda a:a['guarded']['frames'][1]['p'].__setitem__(0,21)),
 ('mixed host clocks',lambda a:a['elapsedB']['firstTurn'].update(gapMs=0)),
 ('early raw error erased',lambda a:a['edgeA']['events'].clear()),
 ('mismatched material counts',lambda a:a['pre']['frames'][1]['renderer'].update(calls=7))]
 for label,mutate in tests:
  d=deepcopy(runs);mutate(d)
  try:analyse(d)
  except AssertionError:print('REJECT',label)
  else:raise RuntimeError(label)
if __name__=='__main__':
 import sys
 x=analyse(runs)
 if sys.argv[1:]==['--csv']:stage_rows(runs)
 elif sys.argv[1:]==['--negative']:reject()
 elif len(sys.argv)==1:print(json.dumps(x,indent=2,ensure_ascii=False))
 else:raise SystemExit('use no option, --csv or --negative')
