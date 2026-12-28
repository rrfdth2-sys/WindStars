"""Verify the reduced trace independently. No game, network, input save or model needed."""
from pathlib import Path
import csv,json,math,hashlib,sys,itertools
assert __debug__
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent
def read(name):return json.loads((root/name).read_text())
def csvrows(name):
 with (root/(name+'.csv')).open(newline='') as f:return list(csv.DictReader(f))
def pos(r):return [float(r[k]) for k in ('x','y','z')]
def spans(rows,f):return [[int(a[0]['n']),int(a[-1]['n'])] for flag,g in itertools.groupby(rows,f) if flag for a in [list(g)]]
def audit(j,lo,path,cells,lift,train,stops):
 m=j['meta'];end=j['end'];turn=j['turn'];second=j['dispatch']
 assert (end,turn,second)==(4195,4110,4145) and (j['body'],j['parent'])==(803158892473,337)
 assert j['comparison']['differences']==[] and len(j['comparison']['fields'])==16
 assert not j['floorMissing'] and j['wall']==[[3017,3027]] and len(j['air'])==5
 assert [d['steps']for d in j['air']]==[15,3,2,15,1]
 assert j['role']==[[295,309],[4053,4195]] and j['countNot106']==2505
 assert m['parent']=='3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
 assert m['patch']=='fb624e3c3414b4df9cb4b6298ad30508ddb3a79fb0c7b4997346ec844a45a07f'
 assert m['source']=='d928e3c7ab7f320a4376b0fabd5a0af739fa59a89026a059e4587c36f6ead333'
 assert m['count']==854 and m['effective']==57 and m['cpuCount']==1 and m['scheduler']=='SCHED_IDLE' and m['nice']==19
 assert m['code']==0 and m['rechecked'] and len(m['changed'])==3 and [j[k]for k in ('q','bones','clips')]==[2,65,28]
 assert j['sha256']['ticks.local.jsonl']=='f816187813a559148b2afea504257820fbb2c351812961b7909b736ba8950985'
 assert j['lowMatched']==294 and j['walkMatched']==452
 result=j['result'];s=result['solver'];a=result['sealed']
 assert end==result['solves']==s['steps']==s['restored']==a['steps'] and s['bypass']==0 and s['masked']==s['remaining']
 assert result['health']==100 and result['fleet']==[5,2] and result['keys']==8 and result['receiver']==[True]*3
 assert a['total']==7784 and a['buffers']==[True,True] and not a['fallback']
 assert len(lo)==294 and j['berth']==1.8000000000000007 and j['signal']==2.55
 for i,r in enumerate(lo,1):
  assert i==int(r['n']) and j['berth']<=float(r['s'])<j['signal'] and abs(float(r['v']))<=1.15
  if i>=4:assert r['lock']=='main' and r['occupied']=='0' and r['callHidden']==r['callDisabled']=='1'
  if i>=137:assert r['gear']=='-1'
  if i>=239:assert float(r['s'])==j['berth'] and float(r['v'])==0 and r['arm']=='brake'
 assert lo[23]['board']=='1' and lo[55]['mounted']=='1' and float(lo[106]['v'])>0
 assert float(lo[127]['v'])==0 and lo[135]['gear']=='1' and lo[237]['arm']=='power' and lo[249]['exit']=='1'
 assert lo[281]['ground']==lo[293]['ground']==lo[293]['board']==lo[293]['cap']=='1' and lo[293]['mounted']=='0'
 assert [x[:2]for x in j['inputs'][:6]]==[[24,'board'],[64,'KeyW'],[107,'KeyW'],[107,'KeyS'],[238,'KeyS'],[250,'exit']]
 assert [x for x in j['inputs'] if x[1]=='KeyF']==[[1930,'KeyF',True],[1930,'KeyF',False]]
 assert all(x[1] in ['board','exit','KeyW','KeyS','KeyA','ShiftLeft','KeyF','call','stop-tide'] for x in j['inputs'])
 assert len(path)==end-294 and pos(lo[-1])==j['start']['p']
 prev=pos(lo[-1]);total=0;peak=0;dist={294:0};changes={int(x['n']):x for x in cells};active=106
 assert len(changes)==len(cells) and int(cells[0]['n'])==1
 for k,r in changes.items():
  assert int(r['active'])==106+int(r['woken'])-int(r['retired']) and r['fallback']=='0' and r['buffers']=='2'
  assert [int(r[w])for w in ('vehicles','lifts','owned')]==[5,2,7784]
 assert changes[727]['last']=='guarded-approach' and changes[727]['woken']=='84' and changes[727]['active']=='190'
 for i,r in enumerate(path,295):
  if i in changes:active=int(changes[i]['active'])
  assert i==int(r['n']) and int(r['active'])==active and r['overlap']=='' and r['water']=='0'
  assert r['grounded'] in ('0','1') and r['air'] in ('0','1') and r['air']!=r['grounded']
  p=pos(r);delta=math.dist(prev,p);peak=max(peak,delta);total+=delta;dist[i]=total;prev=p
  assert math.isfinite(delta) and delta<.25 and float(r['floorGap'])<=.425
 assert abs(j['total']-total)<1.e-8 and abs(peak-j['maxStep'])<1.e-12
 assert not j['overlap'] and not j['water'] and j['wall']==spans(path,lambda r:r['wall']=='1')
 assert j['strict106Fail']==spans(path,lambda r:int(r['active'])!=106)
 assert j['countNot106']==sum(int(r['active'])!=106 for r in path)
 assert [[k['first'],k['last']] for k in j['air']]==spans(path,lambda r:r['grounded']=='0' or r['air']=='1')
 for e in j['air']:
  i,jj=e['first'],e['last'];assert e['regained']==jj+1 and path[jj-294]['grounded']=='1' and e['steps']==jj-i+1
  points=[pos(x)for x in path[i-296:jj-293]]
  assert abs(e['maxDropM']-max(max(q[1] for q in points[:k+1])-p[1]for k,p in enumerate(points)))<1.e-10
 assert len(lift)==425 and spans(lift,lambda r:r['moving']=='1')==j['moving']==[[1931,2213]]
 assert spans(path,lambda r:r['support']=='1')==j['carrier']==[[1895,2253]]
 for i,r in enumerate(lift,1865):
  assert int(r['n'])==i and float(r['y'])==pos(path[i-295])[1] and r['support']==path[i-295]['support']
  if 1931<=i<=2214:
   assert r['aboard']==r['support']=='1' and abs(float(r['y'])-float(r['deckY'])-.014)<2.e-6
   assert float(r['deckY'])>float(lift[i-1866]['deckY']) and r['destination']=='1'
   if i<2214:assert r['held']=='1' and r['station']=='0'
   else:assert r['station']=='1' and r['moving']=='0'
 assert float(lift[0]['deckY'])==-9.7 and float(lift[-1]['deckY'])==9.2
 z=294;known={}
 for h in stops:
  i=int(h['n']);assert z<=i<=end and h['layer']==path[i-295]['layer'] and pos(h)==pos(path[i-295]) and abs(float(h['total'])-dist[i])<1.e-8
  assert abs(float(h['metres'])-(dist[i]-dist[z]))<1.e-8
  assert sum(r['grounded']=='0' for r in path[z-294:i-294])==int(h['ungrounded'])
  known[h['label']]=h;z=i
 assert known['access']['E_remaining']=='162' and known['ore-upper']['E_state']=='arrived'
 assert known['ore-board']['prompt']=='青铜矿梯 → 银松林站' and known['ore-up']['prompt']=='青铜矿梯 → 矿脉下站'
 assert z==end
 rail={int(r['n']):r for r in train};assert list(rail)==[i for x,y in j['role'] for i in range(x,y+1)]
 for i,r in rail.items():
  assert r['side']=='low' and (r['hidden']=='1')==(i<4053)
  assert (r['stop']=='1')==(4111<=i<=4132 or 4146<=i<=4177)
  assert (r['call']=='1')==(4053<=i<=4110 or 4133<=i<=4145)
  assert (r['calling']=='1')==(4111<=i<=4132 or 4146<=i<=4182)
  assert r['lock']==r['selected']=='main' and r['proved']=='1' and r['occupied']=='0' and r['owner']==''
  assert abs(math.dist(pos(path[i-295]),j['start']['high'])-float(r['gap']))<1.e-10
  if not second or i<=second:
   assert float(r['s'])==j['berth'] and float(r['v'])==0 and r['arm']=='brake' and r['grant']!='1'
   assert [float(r[k])for k in ('bodyX','bodyY','bodyZ')]==j['observedCarPosition']
  assert int(r['gear'])==(1 if turn and i>=turn+23 else -1)
 if turn:
  assert [x for x in j['inputs']if x[1] in ['call','stop-tide']]==[[turn,'call'],[second,'call'],[second+32,'stop-tide']]
  assert second==turn+35 and end==second+50 and rail[turn]['button']=='原地换向'
  assert rail[turn]['call']==rail[second]['call']==rail[second+32]['stop']=='1'
  for i in range(turn,end+1):
   r=rail[i];assert r['hidden']=='0' and float(r['gap'])<.50 and path[i-295]['grounded']=='1'
   if turn<i<turn+23:assert r['stop']==r['calling']=='1' and r['call']=='0' and r['stage']=='turn'
   if turn+23<=i<=second:assert r['call']=='1' and r['calling']=='0' and r['button']=='召唤潮汐矿车'
   if i>second:
    d=i-second
    assert r['grant']==str(int(d<=32)) and r['fault']==('' if d<=32 else 'user-stop')
    assert float(r['s'])<j['signal'] and float(r['s'])>=float(rail[i-1]['s']) and 0<=float(r['v'])<=1.15
    assert (float(r['v'])>0)==(8<=d<=37)
    if d>=38:assert r['arm']=='brake' and r['calling']=='0' and r['s']==rail[end]['s']
  assert j['comparison']['rows']==50
 return dict(steps=end,metres=total,firstEngaged=turn,dispatched=second,maxStep=peak)
def crosscheck(j,lo,path,cells,lift,train,stops):
 v=read('validation.json');g=read('clearance.json');prior=read('prior-holds.json')
 assert [(f['failedTick'],f['lastTick'],f['equalCommonThrough']) for f in prior]==[(727,726,726),(2442,2441,2380)]
 assert v['trace']==j['sha256']['path.local.jsonl'] and v['airSteps']==36 and v['wallSteps']==11
 assert [x[4] for x in v['navAt452']]==[187,218,162]
 assert v['liveChecks']==dict(parked=3851,role=158,parkedPanel=108,offPanel=3743)
 assert v['whenVisible']==dict(ports=[True,True],gate=[True,False],pins=[True,False],side='low',owner=None,selected='main',locked='main',proved=True,pending=None,occupied=False,moving=False)
 rail={int(r['n']):r for r in train}
 for a,b,fields in v['panel']:
  for n in range(a,b+1):
   if fields==None:assert n not in rail
   else:
    for key,f in zip(v['panelFields'],fields):
     assert rail[n][key]==('' if f==None else str(int(f)) if type(f)==bool else str(f))
 p=[pos(lo[-1])]+[pos(r)for r in path];d=[0];h=0;stride=0
 for a,b in zip(p,p[1:]):
  dx=math.hypot(a[0]-b[0],a[2]-b[2])
  d.append(d[-1]+math.dist(a,b));h+=dx;stride=max(stride,dx)
 assert abs(h-v['horizontal'])<1.e-8 and abs(stride-g['maxHorizontalStep'])<1.e-10
 assert abs(v['onFoot3D']+v['lift']-j['total'])<1.e-8 and abs(v['lift']-18.9)<1.e-6
 last=294
 for a,b,span,total,pt in v['legs']:
  assert a==last and p[b-294]==pt and abs(d[b-294]-total)<1.e-8 and abs(d[b-294]-d[a-294]-span)<1.e-8
  last=b
 assert last==4086 and abs(d[last-294]-j['total'])<1.e-8
 for key in ('closed','port','bar'):
  m=g['nearest'][key];w=m['horizontal'];pt=w['xyz'];ref=w['ref']
  assert p[w['n']-294]==pt and abs(math.hypot(pt[0]-ref[0],pt[2]-ref[2])-w['distance'])<1.e-10
  assert abs(w['distance']-(stride+m['maxReferenceChord'])/2-m['lowerBoundXZOnPolylines'])<1.e-10
  assert m['lowerBoundXZOnPolylines']>12.86
 assert g['nearest']['closed']['count']==291
 assert len(g['projectedCrossings'])==1
 hit=g['projectedCrossings'][0];assert hit['steps']==[3770,3771] and hit['key']=='high' and 0<hit['fraction']<1
 assert all(abs(a+hit['fraction']*(b-a)-c)<1.e-10 for a,b,c in zip(p[3770-294],p[3771-294],hit['foot']))
 # Recheck all shared published fields against the previous commit, independent of raw files.
 base=Path(sys.argv[2]) if len(sys.argv)>2 else root.parent/'m02-73-k-recall-20261228'
 if not base.exists():
  print('NOT RUN: sibling 73 public tables absent')
  return
 for name,sha,trace,offset in [('low','d3f38885de8677ecb6e972dd816ae8ffe155fd6abc66de99c2ed785a9a6bd5f3',lo,0),
     ('high','3d812eb32f9c2458f43bb303bb5c43e7af4269cd33cd60a3eb637cbab2a3637a',train[-50:],4145-48)]:
  f=base/(name+'.csv')
  assert hashlib.sha256(f.read_bytes()).hexdigest()==sha
  with f.open(newline='')as src:old={int(r['n']):r for r in csv.DictReader(src)}
  keys=(trace[0].keys() & next(iter(old.values())).keys())-{'n'}
  for r in trace:
   prev=old[int(r['n'])-offset]
   assert all(r[k]==prev[k]for k in keys),(name,r['n'],[(k,r[k],prev[k]) for k in keys if r[k]!=prev[k]])
  print('73 published values',name,len(trace),'rows',len(keys),'fields')
def main():
 j=read('journey.json')
 data=[j,csvrows('low'),sum([csvrows(k)for k in ('deep','mine','surface')],[]),csvrows('cells'),csvrows('lift'),csvrows('train'),csvrows('waypoints')]
 ans=audit(*data);crosscheck(*data)
 assert hashlib.sha256((root/'commands.jsonl').read_bytes()).hexdigest()==j['sha256']['commands.jsonl']
 for fn,h in j['meta']['files'].items():assert hashlib.sha256((root/fn).read_bytes()).hexdigest()==h
 bad=[(1,23,'board','0'),(1,238,'arm','power'),(1,293,'gear','1'),(2,1,'overlap','2'),(2,10,'water','1'),
      (2,30,'air','0'),(2,200,'x','0'),(3,1,'buffers','1'),(3,1,'active','106'),(3,1,'fallback','1'),
      (4,100,'support','0'),(4,105,'deckY','0'),(5,0,'lock','siding'),(6,0,'metres','0')]
 if j['dispatch']:bad.extend([(5,-51,'call','0'),(5,-50,'grant','0'),(5,-18,'grant','1'),(5,-1,'v','1'),(5,-1,'arm','power'),(5,-1,'call','1'),(5,-62,'gear','-1'),(5,-60,'arm','power'),(5,-69,'stop','0'),(5,-52,'v','0.01'),(5,-67,'s','1.82'),(5,-75,'grant','1')])
 for ix,row,key,value in bad:
  old=data[ix][row][key];assert old!=value
  data[ix][row][key]=value
  try:audit(*data)
  except AssertionError:pass
  else:raise AssertionError(('accepted alteration',ix,row,key))
  finally:data[ix][row][key]=old
 print(json.dumps(ans|dict(rejectedAlterations=len(bad)),ensure_ascii=False))
if __name__=='__main__':main()
