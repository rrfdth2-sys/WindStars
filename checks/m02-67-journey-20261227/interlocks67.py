"""Prove the physical order of movements from the live step stream alone."""
from math import dist
assert __debug__

def interlocks(rows,m,complete=False):
 st=m['station']['st'];deck=st['deck'];high=m['station']['high']['id'];low=m['station']['low']['id']
 a={};edges=[];previous=None;seams={};counters=None;reverse=None;empty=None
 def remember(name,predicate):
  if predicate and name not in a:a[name]=n
 for n in range(7135,len(rows)+1):
  q=rows[n-1];t=q['t'];l=t['l'];s,v,_=t['train'];x=q['x'];z=t['z'];c=t['call'];hw=x['hardware'];p=q['post'];ps=rows[n-2]['t']['train'][0];proof=t['proof']
  assert not x['receiver'][3] and not x['receiver'][4]
  assert all(proof['ports']) and proof['fixed']['samples']>=0
  current=[proof[k]for k in ('portRays','headRays')]+[proof['fixed'][k]for k in ('samples','witnesses','forward','reverse')]
  if counters:assert all(i<=j for i,j in zip(counters,current))
  counters=current
  for name,limit in [('lowPort',st['lowPort']),('highPort',st['highPort']),('ridgeJoin',st['seams'][0][1])]:
   if ps<limit<=s or ps>limit>=s:
    direction='empty' if s>ps else 'loaded'
    key=direction+'-'+name;assert key not in seams and t['mounted']==(direction=='loaded')
    assert c['live']and not c['fault'] and l['permit'] and l['custody']=='rail' and z['authorized']
    assert z['selected']==z['real']['locked']=='west'and z['real']['proved']
    seams[key]=dict(n=n,limit=limit,previous=ps,s=s,speed=v,body=(p or{}).get('body',q['link']['shellXYZ']),
     actor=q['p'],layer=(p or{}).get('layer',q['link']['layer']),side=l['side'],forward=proof['fixed']['forward'],reverse=proof['fixed']['reverse'])
  remember('firstEmptyMotion',s>ps)
  remember('westLocked',z['selected']=='west' and z['authorized'])
  remember('lowDeck',s==deck)
  remember('emptyClamped',l.get('clamped'))
  remember('emptyGateClosure',l.get('closed')==[True,True])
  remember('emptyPinsClear',l.get('boltsClear'))
  remember('riseStart',l['dy']>0)
  remember('riseEnd',l['y']==st['rise'] and l['dy']>0)
  remember('upperPin',l['pins']==[False,True])
  remember('upperGate',l['gate']==[False,True])
  remember('upperPermit',l['side']=='high'and l['permit'])
  remember('upperMove',s>deck)
  remember('upperStation',t['station']==high and t['canBoard'] and not t['calling'])
  remember('boardStart',t['phase']=='board')
  remember('mounted',t['mounted']);remember('rider',l['rider'])
  remember('reverseDirection',c['direction']==-1)
  remember('reverseMotion',s<ps)
  if p:
   remember('highDeck',s==deck and v==0 and l['side']=='high')
   remember('highReady',l['ready'] and l['side']=='high')
   remember('deckCustody',l['custody']=='deck')
   remember('stopClamped',all(abs(val-.31)<.004 for val in hw['chock']))
   remember('gatesClosed',all(abs(val)<.004 for val in hw['bars']))
   remember('pinsRetracted',all(abs(val)<.004 for val in hw['bolt']))
   remember('downStart',l['dy']<0)
   remember('downEnd',l['y']==0 and l['dy']<0)
   remember('lowerPin',l['pins']==[True,False])
   remember('lowerGate',l['gate']==[True,False])
   remember('lowerPermit',l['side']=='low' and l['permit'])
   remember('lowerMove',s<deck)
   remember('reverseBrake',bool(x['reverse']))
   remember('signalStop',s==st['signal'] and v==0)
   remember('mainLocked',z['selected']=='main' and z['authorized'])
   remember('lowTarget',x['target']==low and x['mode']=='MANUAL')
   remember('lowPark',t['station']==low and v==0)
   remember('exit',t['phase']=='exit')
   remember('walkAgain',not q['busy']and q['enabled'])
   if x['reverse'] and reverse is None:reverse=x['reverse']
  state=[l['phase'],l['side'],l['custody'],l['pins'],l['gate'],l['permit'],l['rider'],z['selected'],z['stage'],z['real']['occupied'],c['direction'],t['phase'],t['calling']]
  if state!=previous:edges.append([n,*state]);previous=state
 def order(names,strict=True):
  found=[(k,a[k])for k in names.split() if k in a]
  assert [n for n,_ in found]==names.split()[:len(found)],found
  assert all(x<y if strict else x<=y for (_,x),(_,y)in zip(found,found[1:])),found
  if complete:assert len(found)==len(names.split()),found
 order('firstEmptyMotion westLocked lowDeck emptyClamped emptyGateClosure emptyPinsClear riseStart riseEnd upperPin upperGate upperPermit upperMove upperStation boardStart mounted rider reverseDirection reverseMotion',False)
 order('reverseMotion highDeck highReady deckCustody',False)
 order('deckCustody stopClamped gatesClosed pinsRetracted downStart')
 order('downStart downEnd lowerPin lowerGate lowerPermit lowerMove')
 order('lowerMove reverseBrake signalStop mainLocked lowTarget lowPark exit walkAgain')
 if 'reverseBrake' in a:
  u=rows[a['reverseBrake']-1]['t'];assert u['train'][:2]==[st['reverseSignal'],0] and u['call']['arm']=='brake' and reverse['observations']==1
 if 'downStart'in a:
  assert 'loaded-highPort'in seams and seams['loaded-highPort']['reverse']>0
  assert sum(1 for u in m['downControls'] if u.get('click')=='lift'and u['n']<a['downStart'])==1
 if 'lowerPermit'in a:
  assert a['downEnd']-a['downStart']+1==3019 and a['riseEnd']-a['riseStart']+1==3019
 if complete:
  assert list(seams)==['empty-lowPort','empty-highPort','empty-ridgeJoin','loaded-ridgeJoin','loaded-highPort','loaded-lowPort']
  assert len(rows)==a['walkAgain']+48
  assert rows[-1]['t']['canBoard'] and rows[-1]['t']['station']==low
 return dict(changes=edges,milestones=a,ports=seams,reverseBrake=reverse,lastProof=rows[-1]['t']['proof'])

