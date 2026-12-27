"""Independent reconciliation of inputs, occupancy, emergency interlocks and physical lift witnesses."""
from math import dist,fsum
from itertools import groupby
assert __debug__

def runs(items):
 result=[]
 for name,seq in groupby(items,key=lambda x:x[0]):
  pair=list(seq);result.append([name,pair[0][1],pair[-1][1]])
 return result

def paired(rows):
 # Index the continuous empty trip by its two monotone coordinates. Rail and lift
 # remain separate outputs. Nearest observations only, never interpolated positions.
 from bisect import bisect_left
 def coordinates(q):return q['t']['train'][0],q['t']['l']['y']
 outbound=rows[7134:17405];order=[sum(coordinates(q))for q in outbound]
 assert all(0<=v-u<=.020001 for u,v in zip(order,order[1:]))
 series={'upper':[],'shaft':[],'lower':[]}
 previous=len(order);last=order[-1];deck=36.083307585810985
 for q in rows[17455:]:
  if not q['t']['mounted']:continue
  s,y=coordinates(q);x=s+y;k=bisect_left(order,x)
  idx=min((j for j in (k-1,k)if 0<=j<len(order)),key=lambda j:abs(order[j]-x))
  assert idx<=previous and x<=last+1e-10
  last,previous=x,idx
  u=outbound[idx];v,h=coordinates(u);ds,dy=abs(s-v),abs(y-h)
  assert u['link']['tideBody']==q['link']['tideBody'] and ds+dy<=.010001
  a=u['link']['shellXYZ'];b=q['post']['body'];delta=dist(a,b)
  assert delta<.015,(q['n'],u['n'],delta)
  series['upper' if s>deck else 'lower'if s<deck else 'shaft'].append((delta,q['n'],u['n'],ds,dy,a,b))
 def stats(items):
  d,i,j,ds,dy,a,b=max(items)
  return dict(count=len(items),maxM=d,meanM=fsum(z[0]for z in items)/len(items),loadedTick=i,emptyTick=j,railDifferenceM=ds,shaftDifferenceM=dy,
     emptyXYZ=a,loadedXYZ=b)
 return {name:stats(items)for name,items in {**series,'all':sum(series.values(),[])}.items()if items}

def rider(rows,m,e,full=False):
 N=len(rows);r=lambda n:rows[n-1];t=lambda n:r(n)['t']
 if N<=17405:return None
 first=17405;high=m['station']['high']['id'];low=m['station']['low']['id'];st=m['station']['st']
 highS=next(s for k,s in st['stop']if k==high)
 assert st['noPublicRouting'] and not st['oldTideWestInService'] and st['closedPort']=='m02.ridge-link.run.end'
 assert t(17404)['calling']and not t(first)['calling']
 assert all(t(n)['station']==high and t(n)['canBoard']and not t(n)['mounted'] and t(n)['train']==[highS,0,0] and r(n)['enabled']and r(n)['ground']for n in range(17405,min(17417,N)+1))
 if N<=17455:return dict(emptyStop=first)
 actual=m['controls'][12];assert actual['panel']=='rail'and actual['k']=='board'and actual['n']==17417
 assert [q['n']for q in rows if q['n']>=17405 and q['t']['phase']=='board']==list(range(17418,17449))
 assert all(not r(n)['enabled']and r(n)['busy']and not t(n)['canBoard']and t(n)['train']==[highS,0,0]for n in range(17418,17456))
 assert t(17449)['mounted']and not t(17448)['mounted'] and t(17450)['l']['rider']
 assert t(17455)['l']['pins']==[False,True] and t(17455)['l']['gate']==[False,True] and t(17455)['l']['side']=='high'
 assert t(17455)['l']['permit'] and t(17455)['z']['real']['locked']=='west'
 controls=m['downControls']
 buttons=[(u['n'],u['click'])for u in controls if 'click'in u]
 assert buttons==[tuple(v[:2])for v in m['clicks'][13:]]
 assert [b for _,b in buttons]==['lift','main','auto','low','exit'][:len(buttons)]
 for u in controls:
  if 'click'in u:
   assert not u['hidden'] and not u['disabled']
   assert t(u['n'])['mounted']and not t(u['n'])['calling']and t(u['n'])['train'][1]==0
   n=u['n'];name=u['click'];before=t(n);after=t(n+1)
   assert u['text']=={'lift':'启动升降机','main':'← 潮汐廊原线','auto':'手动停靠','low':'潮汐廊站','exit':None}[name]
   if name=='low':
    assert u['target']==low and r(n+1)['x']['target']==low and r(n+1)['x']['mode']=='MANUAL'
   if name=='lift':
    l=before['l'];assert l['ready'] and l['deckFit']and l['rider']and l['side']=='high'
    assert l['pins']==l['align']==l['gate']==[False,True] and before['call']['arm']=='brake' and before['train'][:2]==[st['deck'],0]
   if name=='exit':
    assert u['station']==before['station']==after['station']==low and before['call']['arm']=='brake'
    assert before['train'][:2]==after['train'][:2]==[st['home'],0]and not after['mounted'] and after['phase']=='exit'
    assert r(n+1)['busy'] and not r(n+1)['enabled'] and r(n+1)['input'][1]==[['rail','exit']]
    assert r(n+1)['x']['revision']==r(n)['x']['revision']+1
 # Compare the logged command edges with the exact input queue consumed by physics.
 keys=[(u['n'],u['down'])for u in controls if u.get('key')=='KeyS']
 edges=[];rail=[];held=False;state=[];errors=[];farthest=[];deckErrors=[]
 assert len(keys)<=6 and keys[0]==(17455,True)and [v for _,v in keys]==[True,False,True,False,True,False][:len(keys)]
 assert m['postSteps']==N-17455 and len(m['rawPostSha256'])==64
 assert m['fixtures']['kinds']==['landing-bar']*6+['landing-lock-pin']*2+['wheel-chock']*4+['deck']
 assert m['fixtures']['count']==m['fixtures']['pointQueries']==13 and len(set(m['fixtures']['handles']))==13
 assert not set(m['fixtures']['handles']).intersection([m['session']['crossbar']['id'],m['session']['tideFrom']['body']])
 for q in rows[17455:]:
  n=q['n'];a=q['t'];p=q['post'];l=a['l'];hw=q['x']['hardware'];j=q['link']
  for edge in q['input'][1]:
   if edge[0]=='keyboard':
    assert edge[1]=='KeyS' and type(edge[2]) is bool and edge[2]!=held
    held=edge[2];edges.append((n-1,held))
   else:
    assert edge[0]=='rail';rail.append((n-1,edge[1]))
  assert p['held']==held and p['live'] and p['n']==n
  assert len(hw['bars'])==6 and len(hw['bolt'])==2 and len(hw['chock'])==4 and hw['solid']
  assert j['coach']['id']=='m02.ridge-tide.exchange.car.passenger' and q['coach']['phase']=='docked' and q['coach']['v']==0
  assert j['crossbar'] and not q['coach']['door'] and not q['coach']['donor'] and q['coach']['shaft'] is None
  assert a['call']['id']==st['id'] and a['call']['body']==m['session']['tideFrom']['body']
  state.append((p['segment'],n));errors.append((hw['error'],n));deckErrors.append((abs(hw['deckM']-l['y']),n))
  if a['mounted']:farthest.append((p['seatError'],n))
  if held:assert a['mounted']and not l['dy']
  if l['dy']:
   assert l['dy']<0 and p['segment']=='down' and a['train'][0]==st['deck'] and a['train'][1]==0 and not held
   assert l['brake']==a['call']['arm']=='brake'and not any(l['pins']+l['gate']) and not l['permit'] and l['custody']=='deck'
  if a['train'][1]<0:assert held and not l['dy']and l['custody']=='rail'
 assert edges==keys and rail==buttons
 segments=runs(state)
 labels=['reverse-to-high-deck','high-ready','down','low-ready','reverse-to-switch','signal-braked','main-locked','picker','target-low','reverse-to-low','low-parked','exit-low','on-platform']
 assert [w[0]for w in segments]==labels[:len(segments)]
 marks={z['label']:z for z in e['descent']}
 assert list(marks)[:1]==['high-seat-confirmed'] and marks['high-seat-confirmed']['n']==17455
 for z in e['descent']:
  q=r(z['n']);a=q['t']
  assert z['train']==['m02.ridge-tide',*a['train']] and z['p']==q['p']and z['keys']==8
  assert z['body']==(q['post']['body']if q['post']else q['link']['shellXYZ'])
  assert z['seated']==a['mounted'] and z['busy']==q['busy'] and z['enabled']==q['enabled']
  assert not z['block'] and not z['hit']
 for label,begin,end in segments:
  if label in marks:assert end==marks[label]['n']
  if label.startswith('reverse-'):assert r(begin)['post']['held']
  elif label!='exit-low':assert not r(begin)['post']['held']
 # The speed reaches zero before a service transition. Directly check the original command predicates.
 if 'high-ready'in marks:
  n=marks['high-ready']['n'];l=t(n)['l']
  assert l['ready']and l['side']=='high'and l['deckFit']and l['brake']=='brake' and t(n)['train'][:2]==[st['deck'],0]
  if n<N:assert buttons[0]==(n,'lift')
 if 'down'in marks:
  n=marks['down']['n'];l=t(n)['l']
  assert l['phase']=='dock' and l['permit'] and l['align']==l['gate']==l['pins']==[True,False] and l['side']=='low'
  assert t(n)['train'][:2]==[st['deck'],0] and l['y']==0 and l['v']==0
 if 'signal-braked'in marks:
  n=marks['signal-braked']['n'];a=t(n)
  assert a['train'][:2]==[st['signal'],0] and a['l']['brake']==a['call']['arm']=='brake' and not a['z']['real']['occupied']
  assert marks['signal-braked']['reverse']['observations']==1 and marks['reverse-to-switch']['n']+12==n
 if 'main-locked'in marks:
  a=t(marks['main-locked']['n']);z=a['z'];assert z['authorized']and z['real']['proved'] and z['real']['locked']==z['real']['seated']=='main'
 if 'target-low'in marks:
  z=marks['target-low'];assert z['target']==low and z['stop']=='MANUAL' and z['train'][2]==0
 if 'low-parked'in marks:
  n=marks['low-parked']['n'];a=t(n)
  assert a['train'][:2]==[st['home'],0] and a['call']['arm']=='brake' and a['station']==low and a['mounted']
  assert marks['reverse-to-low']['n']+12==n and not marks['low-parked']['target']
 if full:
  assert len(keys)==6 and len(buttons)==5 and len(segments)==len(labels) and not held
  assert list(marks)==['high-seat-confirmed',*labels]
  z=marks['on-platform'];f=z['fullFoot']
  assert z['n']==N==marks['exit-low']['n']+48 and z['station']==low and z['ground'] and z['enabled'] and not z['busy']
  assert f['canStand'] and not f['capObstruction']and f['dry']and f['support']['enabled'] and not f['support']['sensor']
  assert all(q['ground']and q['enabled']and not q['busy']and q['t']['canBoard']and q['t']['train'][:2]==[st['home'],0] and q['post']['exit']['id']==low for q in rows[-48:])
 return dict(paired=paired(rows),emptyStop=first,board=actual['n'],mounted=17449,riderFlag=17450,seated=17455,postCount=len(state),keys=list(map(list,keys)),buttons=list(map(list,buttons)),
   segments=segments,maxSeat=list(max(farthest)),maxHardware=list(max(errors)),maxDeck=list(max(deckErrors)),
   descent=[[x['n'],x['label']]for x in e['descent']],complete=full)

