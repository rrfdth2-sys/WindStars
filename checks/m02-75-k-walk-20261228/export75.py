"""Offline reduction only. Unfiltered logs, game tree and fixtures stay local."""
import sys,json,hashlib,csv,itertools,math,shutil
from pathlib import Path
assert __debug__
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
read=lambda p:json.loads(p.read_text())
lines=lambda p:[json.loads(l) for l in p.read_text().splitlines()]
def intervals(seq,pred):
 return [[q[0]['n'],q[-1]['n']] for yes,group in itertools.groupby(seq,pred) if yes for q in [list(group)]]
def val(x):return int(x) if type(x)==bool else x
def export(work,old,run,dest,partial=False,repeat=False):
 raw=work/run
 dest.mkdir(exist_ok=True)
 def dump(name,x):(dest/name).write_text(json.dumps(x,ensure_ascii=False,indent=1,allow_nan=False)+'\n')
 def table(name,head,rows):
  with (dest/name).open('w',newline='') as f:
   c=csv.writer(f,lineterminator='\n');c.writerow(head.split());c.writerows([[val(q)for q in row]for row in rows])
 meta=read(raw/'meta.json'); rep=read(raw/('partial.local.json' if partial else 'complete.local.json'))
 t=rep['trip'];n=rep['ticks'];turn=t.get('turn',0);dispatch=t.get('dispatch',0)
 low=lines(raw/'ticks.local.jsonl'); lp=lines(raw/'lowpos.local.jsonl')
 assert sha(raw/'ticks.local.jsonl')==sha(old/'walk1/ticks.local.jsonl')=='f816187813a559148b2afea504257820fbb2c351812961b7909b736ba8950985'
 assert sha(old/'high3/ticks.local.jsonl')=='3a9a4c9106d4c4dca7b161d2745adf1b919d8489c572a448cbb251120da0b826'
 assert len(lp)==len(low)==294 and t['walk']==read(old/'walk1/complete.local.json')['trip']['walk']
 assert meta['cpuCount']==1 and meta['nice']==19 and meta['scheduler']=='SCHED_IDLE'
 assert rep['source']==meta['source']=='d928e3c7ab7f320a4376b0fabd5a0af739fa59a89026a059e4587c36f6ead333'
 assert rep['probe']['quality']==2 and len(rep['flags'])==57 and rep['probe']['rig']==65 and rep['probe']['clips']==28
 if not partial:
  assert rep['state']=='JOURNEY_RECORDED' and meta['code']==0 and meta['rechecked']
  assert n==t['solves']==t['solver']['steps']==t['solver']['restored']==t['sealed']['steps']
  assert t['solver']['bypass']==0 and t['solver']['masked']==t['solver']['remaining'] and t['receiver']==[True]*3
  assert t['keys']==8 and t['fleet']==[5,2] and t['sealed']['buffers']==[True,True] and not t['sealed']['fallback']
 assert all(i==r['n']==r['solves']==r['restored']==p[0] and r['ground']==p[2] for i,(r,p) in enumerate(zip(low,lp),1))
 p=lines(raw/'path.local.jsonl')[:n-294];assert len(p)==n-294
 table('low.csv','n x y z s v gear arm reason visible mounted busy cap ground board exit lock occupied callHidden callDisabled seat',
   ([r['n'],*l[1],*[r.get(k) for k in 's v gear arm reason visible mounted busy cap ground board exit lock occupied callHidden callDisabled seat'.split()]] for r,l in zip(low,lp)))
 start=lp[-1][1];assert start==t['start75']['p']
 prev=start;dist=0;ground0=low[-1];body=p[0]['body'];parent=p[0]['parent']
 for i,r in enumerate(p,295):
  assert r['n']==i and r['sg']==[i,i,0,106+r['wake']-r['retire'],True,True]
  assert r['cap'] and not r['mounted'] and not r['busy'] and r['health']==100
  assert r['car'][0]=='m02.ridge-tide' and r['body']==body and r['parent']==parent
  if not dispatch or i<=dispatch:
   assert r['car'][1:]==[ground0['s'],0] and r['carPos']==ground0['body']
  if not turn or i<=turn:assert not r['calling']
  if r['role']:
   assert r['lock']=='main' and r['proved'] and not r['occupied'] and not r['pending'] and not r['moving']
   if not dispatch or i<=dispatch:assert r['gear']==(1 if turn and i>=turn+23 else -1) and r['arm']=='brake'
  delta=math.dist(prev,r['p']);dist+=delta
  assert abs(delta-r['ds'])<1.e-12 and abs(dist-r['total'])<1.e-8;prev=r['p']
 if not partial:assert t['body']==body and t['parent']==parent and abs(dist-t['total'])<1.e-8
 # Preserve all recorded XYZ numbers. Compression by plain rows and sections only.
 groups={'deep':('L-2',),'mine':('L-1',),'surface':('L0','L+1')}
 for key,levels in groups.items():
  rows=[r for r in p if r['layer'] in levels]
  table(key+'.csv','n layer x y z grounded air wall overlap water support floorGap floorNy active',
    ([r['n'],r['layer'],*r['p'],r['ground'],r['air'],r['wall'],r['overlap'],r['water'],*r['ore'][5:6],*((r['floor'] or [None]*3)[1:]),r['sg'][3]]for r in rows))
 table('lift.csv','n y station destination moving aboard held support deckY',
   ([r['n'],r['p'][1],*r['ore']]for r in p if 1865<=r['n']<=2289))
 table('train.csv','n s v bodyX bodyY bodyZ gear arm reason call stop calling age grant fault stage button hidden lock selected proved occupied side owner gap',
   ([r['n'],*r['car'][1:],*r['carPos'],*[r.get(k)for k in 'gear arm reason call stop calling age grant fault stage button hidden lock selected proved occupied side owner gap'.split()]]
     for r in p if r['role']))
 sealed=[s for s in lines(raw/'sealed.local.jsonl') if s['n']<=n]
 for r in sealed:
  a=r['a'];g=r['g']
  assert g['owned']==a['total']==7784 and g['vehicles']==5 and g['lifts']==2
  assert a['active']==106+a['wokenHandles']-a['retiredHandles'] and a['buffers']==[True]*2 and not a['fallback'] and not g['fallbacks']
 table('cells.csv','n active woken retired last groups selected vehicles lifts owned buffers fallback',
  ([r['n'],r['a']['active'],r['a']['wokenHandles'],r['a']['retiredHandles'],r['a']['last'],r['g']['groups'],r['g']['selected'],r['g']['vehicles'],r['g']['lifts'],r['g']['owned'],sum(r['a']['buffers']),r['g']['fallbacks']]for r in sealed))
 stops=[];prev=294;length=0
 for h in t['segments']:
  i=h['n'];r=p[i-295];assert r['p']==h['p'] and h['walk']==r['total']
  q=p[prev-294:i-294];nav=h['nav'][-1] if h['nav'] else None
  stops.append([i,h['label'],h['evt'],h['layer'],*h['p'],h['walk']-length,h['walk'],sum(not a['ground'] for a in q),h['near'],*(nav[2:5] if nav else [None]*3),h['gap']])
  prev=i;length=h['walk']
 table('waypoints.csv','n label event layer x y z metres total ungrounded prompt E_state E_next E_remaining highGap',stops)
 hits=intervals(p,lambda r:not r['ground'] or r['air'])
 air=[]
 for i,j in hits:
  pts=([start] if i==295 else [p[i-296]['p']])+[r['p']for r in p[i-295:j-293]]
  air.append(dict(first=i,last=j,steps=j-i+1,regained=j+1 if j<n else None,at=pts[1],lastPoint=pts[-1],maxDropM=max(max(w[1] for w in pts[:a+1])-v[1] for a,v in enumerate(pts))))
 checks=[]
 for num,k,why in [] if repeat else [(1,726,'original fixed active count'),(2,2441,'avatar state assertion after wall contact')]:
  case=work/('run'+str(num));rr=read(case/'complete.local.json');oldrows=lines(case/'path.local.jsonl')
  assert rr['state']=='HOLD' and rr['ticks']==k+1 and oldrows[-1]['n']==k and sha(case/'ticks.local.jsonl')==sha(raw/'ticks.local.jsonl')
  prefix=294
  for a,b in zip(oldrows,p):
   if not all(x==b[key] for key,x in a.items()):break
   prefix+=1
  checks.append(dict(case=num,reason=why,failedTick=k+1,lastTick=k,point=oldrows[-1]['p'],distance=oldrows[-1]['total'],wall=oldrows[-1]['wall'],
    error=rr['error'].strip(),equalCommonThrough=prefix,host=sha(case/'yard.mjs'),log=sha(case/'path.local.jsonl'),low=sha(case/'ticks.local.jsonl')))
 if not repeat:dump('prior-holds.json',checks)
 compare={}
 if dispatch:
  oldhi=lines(old/'high3/ticks.local.jsonl');h=[r for r in oldhi if r['n']>48];w=p[dispatch-294:]
  assert len(w)==len(h)==50
  fields='s v gear arm reason call stop calling age grant fault locked selected occupied frame body'.split()
  diffs=[]
  for a,b in zip(h,w):
   b=b|dict(s=b['car'][1],v=b['car'][2],body=b['carPos'],frame=b['button'],locked=b['lock'])
   for key in fields:
    if a[key]!=b[key]:diffs.append([a['n'],b['n'],key,a[key],b[key]])
  compare=dict(rows=len(h),fields=fields,differences=diffs)
 dump('journey.json',dict(meta=meta,start=t['start75'],end=n,lowMatched=294,walkMatched=452,lowMarks=t['marks'],inputs=t['inputs'],
   actions=t['actions'],turn=turn,dispatch=dispatch,comparison=compare,body=body,parent=parent,berth=ground0['s'],signal=2.55,
   observedCarPosition=ground0['body'],maxStep=max(r['ds']for r in p),total=dist,air=air,wall=intervals(p,lambda r:r['wall']),
   water=intervals(p,lambda r:r['water']),overlap=intervals(p,lambda r:r['overlap']!=None),floorMissing=intervals(p,lambda r:r['floor']==None),
   visited=[p[0]['visits'],p[-1]['visits']],role=intervals(p,lambda r:r['role']),moving=intervals(p,lambda r:r['ore'][2]),carrier=intervals(p,lambda r:r['ore'][5]),
   strict106Fail=intervals(p,lambda r:r['sg'][3]!=106),rangeActive=[min(r['sg'][3]for r in p),max(r['sg'][3]for r in p)],
   countNot106=sum(r['sg'][3]!=106 for r in p),q=rep['probe']['quality'],bones=rep['probe']['rig'],clips=rep['probe']['clips'],
   result={k:t.get(k)for k in ['fleet','keys','saves','solves','health','contacts','receiver','solver','sealed','highFloor','strictEvents','messages']},
   sha256={k:sha(raw/k)for k in ['lowpos.local.jsonl','path.local.jsonl','ticks.local.jsonl','sealed.local.jsonl','stick.local.jsonl','commands.jsonl']}))
 if not partial:shutil.copyfile(raw/'commands.jsonl',dest/'commands.jsonl')
 print('Exported',run,n,dist,'air',hits,'comparison',compare.get('rows'),len(compare.get('differences',[])),flush=True)
if __name__=='__main__':export(Path(sys.argv[1]),Path(sys.argv[2]),sys.argv[3],Path(sys.argv[4]),'--partial' in sys.argv,'--repeat' in sys.argv)
