"""Compare the two real 876 air windows against a separate, one-file CPU candidate."""
import json,math
from audit import audit,read,streams,existing,root,sha,xz
assert __debug__
base,new=root/'cpu',root/'candidate'
old=streams(base,'deep');regression=streams(new)
a=audit(base,old,True);b=audit(new,regression)
assert a==read(root/'deep.json') and b==read(root/'candidate.json')
assert a['source']!=b['source'] and b['web'] is None and a['web']
assert [a['through'],b['through']]==[2518,610]
assert b['wetOrLayerOrHP']==b['airOnWalk']==0 and not b['unknownChanges']
def group(raw):
 f=list(map(json.loads,raw['frames']))
 return {e['id']:(e,f[e['first']['n']:e['through']])for e in map(json.loads,raw['events']) if e['accepted']}
u,v=group(old),group(regression)
keys=['marker:L-2:windstars.base.water.'+s for s in ('night-recess','east-channel')]
assert [x['id']for x in map(json.loads,regression['events'])]==['danger:L-2:no-tunnel',*keys,'blank:L-2:old-roof','marker:L-2:windstars.base.network.tide','marker:L0:windstars.base.water.shallows','marker:L0:site-0']
assert b['refused']==1 and b['blankPass']==1
assert all(x['outcome']=='PASS'for x,rows in v.values())
def summary(event,rows):
 first=event['first'];steady=event['settle']['q']
 return dict(id=event['key'],status=event['outcome'],start=first['n'],end=event['through'],picked=first['p'],settled=steady['p'],region=steady['region'],
             airborne=sum(x['air'] and not x['ground']for x in rows),observedAfterConfirm=len(rows),label=event['message'],progressUnchanged=event['start']['slot']==event['end']['slot'])
diff=[]
for i,key in enumerate(keys):
 o,ff=u[key];m,rr=v[key]
 assert o['item']['id']==m['item']['id'] and o['item']['title']==m['item']['title']
 assert o['outcome']=='HOLD_LANDING' and not o['landing'] and not o['walk']
 assert len(ff)==80 and all(x['air'] and not x['ground'] and x['phase']=='settle/landing'for x in ff)
 assert all(x['layer']=='L-2' and not x['wet'] and not x['swim'] and x['cap'] and x['hp']==100 and not x['busy']for x in ff+rr)
 assert o['start']['slot']==o['end']['slot'] and m['start']['slot']==m['end']['slot']
 assert m['landing'] and m['walked'] and m['returned'] and m['end']['layer']=='L-2'
 assert m['walk'][0]['d']>.3 and m['walk'][-1]['returnGap']<.25
 assert all(x['ground']and not x['air']for x in rr if x['n']>=m['settle']['p']['n'])
 assert abs(m['settle']['q']['p'][1]+26)<.12
 target=next(x for x in b['byPoint']if x['id']==m['key'])
 assert abs(target['offsetXZ']-[20,15][i])<.01
 diff.append(dict(old=summary(o,ff),candidate=summary(m,rr),measuredOffset=target['offsetXZ'],moveXZ=target['outXZ'],returnGap=target['returnGap'],supportFirst=next(x['n'] for x in rr if x['ground'] and not x['air'])))
for key in ['blank:L-2:old-roof','marker:L-2:windstars.base.network.tide']:
 assert math.dist(u[key][0]['first']['p'],v[key][0]['first']['p'])<.02
assert all(x['historicalDelta']<.01 for x in b['byPoint']if x['layer']=='L0')
proof=read(new/'identity.json')
result=dict(base=a['source'],candidate=b['source'],patch=proof['patch'],diff=diff,steps=b['through'],sha256=b['sha256'],
 originalPrefixSHA=a['sha256'],sameButtons=True,heldOnOriginal=2,regressedOnCPU=2,unchangedControls=['L-2 no floor refusal','L-2 blank vault','L-2 tide','L0 shallows','L0 meadow'],
 untouched=['original 876, browser package','physical world','save keys and format','rails and buffers'],notRun=['browser and Android for modified code','all 44 on candidate','dive completion','restart at corrected bank'])
existing('difference.json',result);print(json.dumps(result,ensure_ascii=False))
