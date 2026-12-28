"""Offline checks for the K-only browser recordings. Never launches a game."""
import hashlib,json,math,datetime,sys,copy,collections,os,re
from pathlib import Path
import observe
assert __debug__
HERE=Path(__file__).resolve().parent
K=observe.KWEB
ID='m02.ridge-tide.loaded'
HI='m02.silver-ridge.a'
LO='m02.tide-ledge.b'
read=observe.load
sha=observe.sha
def gitblob(b):
 return hashlib.sha1(('blob '+str(len(b))+'\0').encode()+b).hexdigest()
def digest(v):
 return sha(json.dumps(v,sort_keys=True,separators=(',',':')).encode())
def setup(checks):
 meta=read(HERE/'origins.json')
 for name,h in meta['candidate']['files']:
  assert name.startswith('checks/')
  assert gitblob((checks.parent/name).read_bytes())==h,name
 c=checks/'p0-127-motion-20261228'
 sys.path.insert(0,str(c))
 import web_export as web
 import parts
 return c,web,parts
def archive(archive,checks,web):
 # The archived A recording is read-only. Never combine its states with K.
 b=read(checks/'p0-128-forge-20261228/full-baseline.json')
 base,report,rows=web.verify(archive/'fullA',web.BASE)
 assert base==b['run'] and digest(report['fixed'])==b['assets']
 assert len(rows)==1813 and base['endCounts']==[31100,9278524,61991]
 assert base['windowSteps']==10842 and base['windowDelta']==[31096,9261634,61991]
 assert report['seen']==89 and len(report['fixed'])==62
 assert report['browser']=='158.0.8127.0' and b['settings']==report['env']
 assert report['observer']=='f308c67941b87cb3540b45c630f4ad503358bcf3d0124412f57009d1ea01f1ba'
 rejected=read(checks/'p0-128-forge-20261228/rejected.json')
 old=archive/'fullK/frames.jsonl'
 assert sha(old.read_bytes())==rejected['record']
 prev=list(map(json.loads,old.read_bytes().splitlines()))
 assert len(prev)==117 and prev[-2]['n']==702 and prev[-1]['n']==707
 assert prev[-1]['fixed']==prev[-1]['solves']==5
 return base,report,rows,prev
def guard(prev,x,i,mode):
 c=x['clock']
 assert x['frame']==i and x['n']==prev['n']+6==6*(i+1)
 assert x['fixed']==x['solves']==6
 assert c['stamp']==c['input']==prev['clock']['stamp']+100
 assert c['delta']==100 and type(c['stamp'])is int
 assert c['raw']>prev['clock']['raw'] and c['elapsed']>prev['clock']['elapsed']
 # Same order of IEEE-754 operations as the production loop.
 acc=prev['clock']['acc']+0.1
 for _ in range(6):
  assert acc>=1/60
  acc-=1/60
 assert acc==c['acc'] and 0<=acc<1/60
 assert x['quality']==2 and not x['auto'] and x['shadow'] and x['weather']==0
 assert [x['width'],x['height']]==[844,390] and x['rig'][:2]==[65,28]
 assert x['tri']>0 and x['draw']>0 and len(x['cam'])==33
 assert x['body'][0]>0 and x['body'][1]==627 and (i!=1 or x['body'][0]==19640)
 assert not (x['lost']or x['fallback']or x['jade']['firstFault']or x['jade']['public']or x['jade']['authorized'])
 assert x['fleet']==[5,2] and x['buffers']==[True,True] and x['yard'][2:]==[True,True]
 assert x['active']==106 and x['total']==7784 and x['preserved']==8 and x['hp']==100
 assert x['storage']['count']>=8 and re.fullmatch('[0-9a-f]{64}',x['storage']['sha256'])
 assert x['tide']['live'] and x['tide']['id']==ID and not x['tide']['fault']
 assert x['owner']=='m02.ridge-tide' and x['stock'][2][0]==x['owner']
 assert all(math.isfinite(v)for v in [*x['xyz'],*x['tide']['position'].values(),*x['stock'][2][1:]])
 if mode=='full':
  assert x['rail']['offline'] and x['rail']['closed'] and x['rail']['noPublic']
 if x['n']>=156:assert x['lift']
 l=x['lift']
 if l:
  assert l['id']==ID and not l['movingWithPin'] and l['phase']!='fault'
  if abs(l['dy'])>1e-9:
   assert not any(l['pins']+l['gate']) and not l['permit'] and l['deckFit'] and l['owner']==ID
   if l['dy']<0:assert l['rider'] and x['phase']=='ride' and l['brake']=='brake'
   else:
    assert not l['rider'] and l['empty'] and l['emptyGrant']
    assert l['closed']==[True,True]and l['boltsClear']and l['clamped']and not l['free']
    assert l['brake']=='brake'and l['custody']=='deck' and x['stock'][2][2]==0
 if x['tide']['calling']:assert not x['controls']['board'] and not x['busy'] and x['capsule']
 if x['phase']=='ride':assert x['busy'] and not x['capsule']
 q=x['points']['real']
 if q['occupied']:assert q['locked']==q['seated']=='west' and q['proved'] and not q['moving']
 if i>1:
  assert x['full']>=prev['full'] and x['queries']>=prev['queries']
  assert x['full']-prev['full']==sum(x['local'][:2])-sum(prev['local'][:2])
def inspect(d,mode,ar,partial=False):
 r=read(d/'report.json')
 pin=read(d/'verified.json')
 assert r['web']==pin['web'][1]==K and r['boot']==pin['boot']
 assert pin['web'][0]==101 and pin['runtime']==[17,observe.RT] and pin['fixed'][0]==70
 assert pin['roots'][-1]['source']==observe.KROOT and pin['roots'][0]['source']==pin['reversed']
 generated=observe.make(mode).encode()
 assert generated==(d/'observer.mjs').read_bytes() and sha(generated)==r['observer']
 assert all(r[k]==ar[k] for k in ['env','browser','checkpoint','cpu'])
 if not partial:
  assert r['closed'] and r['errors']==0 and r['seen']==ar['seen'] and r['fixed']==ar['fixed']
  assert all(t[3]and t[4]in ['touch','keyboard']for t in r['touches'])
 raw=(d/'frames.jsonl').read_bytes()
 if partial and not raw.endswith(b'\n'):raw=raw[:raw.rindex(b'\n')+1]
 rows=list(map(json.loads,raw.splitlines()))
 assert rows and (partial or len(rows)==r['count'])
 origin=r['startup']
 start=math.floor(origin['raw']+.5)
 assert origin['n']==6 and origin['stamp']==origin['clock']['stamp']==(130700+start%100 if mode=='probe' else start+100000)
 assert origin['clock']['delta']>=100
 residual=.1
 for _ in range(6):residual-=1/60
 assert residual==origin['clock']['acc']
 prev=dict(n=origin['n'],clock=dict(origin['clock'],raw=origin['raw'],elapsed=0))
 passes=[]
 for i,x in enumerate(rows,1):
  guard(prev,x,i,mode)
  if prev['clock']['stamp']<131072<=x['clock']['stamp']:
   passes.append(dict(frame=i,n=x['n'],delta=x['clock']['delta'],solves=x['solves'],fixed=x['fixed'],acc=x['clock']['acc'],to=x['clock']['stamp'],**{'from':prev['clock']['stamp']}))
  prev=x
 if passes:assert passes==[r['boundary']]
 if mode=='probe':
  assert len(passes)==1 and passes[0]['frame']<=4 and len(rows)==14 and rows[-1]['n']==90
  assert r['status']=='CAPTURED' and not r['touches']
 if not partial:
  assert [(x['tag'],x['n'])for x in rows if x['tag']]==[(k,v['n'])for k,v in r['shots'].items()]
  for key,v in r['shots'].items():
   for ext in ('png','rgba'):assert sha((d/(key+'.'+ext)).read_bytes())==v[ext]
 return r,rows,raw
def negative(rows):
 bad=[]
 def should_fail(idx,keys,value):
  x=copy.deepcopy(rows[idx])
  node=x
  for key in keys[:-1]:node=node[key]
  node[keys[-1]]=value
  try:guard(rows[idx-1],x,idx+1,'full')
  except AssertionError:bad.append('.'.join(map(str,keys)));return
  raise AssertionError(('accepted fault',keys))
 for key,value in [('n',707),('fixed',5),('solves',5),('frame',118),('active',105),('total',5069),('preserved',7),('hp',99),('quality',1),('auto',True),('shadow',False),('fallback',True),('lost',True)]:
  should_fail(116,[key],value)
 for key,value in [('clock.delta',99.99999999998545),('clock.acc',0),('clock.stamp',0),('clock.input',0),('tide.fault','blocked'),('tide.live',False),('rail.noPublic',False),('rail.closed',False),('rail.offline',False),('jade.authorized',True)]:
  should_fail(116,key.split('.'),value)
 for k,i,v in [('fleet',0,4),('fleet',1,1),('buffers',0,False),('buffers',1,False),('yard',3,False)]:
  should_fail(116,[k,i],v)
 occ=next(i for i,x in enumerate(rows)if x['points']['real']['occupied'])
 for k,v in [('locked','main'),('proved',False),('moving',True)]:should_fail(occ,['points','real',k],v)
 rise=next((i for i,x in enumerate(rows)if x['lift']and x['lift']['dy']>0),None)
 if rise:
  for k in ['gate','pins']:should_fail(rise,['lift',k,0],True)
  for k,v in [('permit',True),('movingWithPin',1),('deckFit',False),('owner','wrong'),('boltsClear',False),('clamped',False),('free',True),('brake','power'),('emptyGrant',False),('rider',True)]:should_fail(rise,['lift',k],v)
 rider=next((i for i,x in enumerate(rows)if x['phase']=='ride'),None)
 if rider:should_fail(rider,['capsule'],True)
 return bad
