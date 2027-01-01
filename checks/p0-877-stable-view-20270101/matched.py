"""Compare historical slot and disjoint costs, then split paired turns by actual reuse.
This only reads archived data. The timing split never invents a per-step query cost.
"""
from verify import D,sha,json,canonical,profile,spans,ds,tracked,order,stats,dump,table,wgc,rnd,pct
from statistics import mean
path=D.parent/'p0-877-solver-writes-20270101'/'walk-B2.json'
assert sha(path.read_bytes())=='d5f96a27e84999608653d46e1454a3255ab9aec44b404ddd732545717acf40a2'
prior=json.loads(path.read_bytes())
assert prior['plan']==profile['plan']and canonical(prior)==canonical(profile)
assert prior['actions']==profile['actions']and len(prior['steps'])==len(spans)==108
assert [x[:3]for x in prior['solves']]==[x[:3]for x in profile['solves']]
assert [x[0]for x in prior['steps']]==[x['stage']for x in spans]
i=next(i for i,r in enumerate(spans)if r['solveNo']==71)
assert prior['steps'][i][2]==206.489 and prior['solves'][70][4]==16.027
census={'prior71':{'stepCPU':prior['steps'][i][2],'nativeCPU':prior['solves'][70][4]},
        'sameSlotNow':spans[i],'sameFrames':len(profile['frames']),'profileMs':rnd(sum(x['cpuMs']for x in spans)),
        'gcOverlapWall':rnd(sum(x['gcOverlapWallMs']for x in spans)),'profileMax':max(spans,key=lambda x:x['cpuMs'])}
c=[]
first={x[0]:x[1]for x in order['order']}
frames=[t for t in tracked if t['test']=='pair']
def parts(q,t):
 tag=t['stage'];b=next(x for x in q['callbacks']if x[0]==tag)
 steps=[x for x in q['steps']if x[0]==tag]
 sol=[x for x in q['solves']if x[1]==tag]
 loops=[x for x in q['stages']if x[1]==tag]
 assert len(sol)==len(steps)==t['steps']
 assert sum(x[2]for x in sol)*2==t['base']
 hit=next(i for i,z in enumerate(q['frames'])if z['stage']==tag)
 v=q['frames'][hit];p=q['frames'][hit-1]
 assert t['queries']==v['queries']-p['queries']and t['indexes']==v['fullIndexes']-p['fullIndexes']
 cpuFixed=sum(x[2] for x in steps)
 cpuNative=sum(x[4] for x in sol)
 cpuLoop=sum(x[4] for x in loops)
 return dict(callback=rnd(b[2]),sim=rnd(cpuFixed),native=rnd(cpuNative),loops=rnd(cpuLoop),
   restOfStep=rnd(cpuFixed-cpuNative-cpuLoop),outsideSim=rnd(b[2]-cpuFixed),
   callbackWall=rnd(b[1]),nativeWall=rnd(sum(x[3] for x in sol)),loopWall=rnd(sum(x[3]for x in loops)),
   reportedGcOverlapWall=wgc(q['gc'],b[3],b[1]))
for t in frames:
 tag=t['stage']
 if not('-turn'in tag or '-walk'in tag or '-still'in tag):continue
 for mode,q in zip(('A','B'),ds):
  c.append(dict(tag=tag,mode=mode,order=first[tag][0],solves=t['steps'],queries=t['queries'],indexes=t['indexes'],reusedB=t['reused'],writes=t['base'] if mode=='A'else t['writes'],**parts(q,t)))
table('disjoint',c)
census['walk']=[x for x in c if x['tag']=='surface-walk-2']
census['interrupt']=[x for x in c if x['tag']=='surface-turn3-10']
census['pairedTurns']={}
for name,fn in [('ever',lambda x:x['reusedB']>0),('none',lambda x:x['reusedB']==0),
 ('single',lambda x:x['solves']==1),('multipleNoReuse',lambda x:x['solves']>1 and x['reusedB']==0),
 ('Afirst',lambda x:x['order']=='A'),('Bfirst',lambda x:x['order']=='B')]:
 out=census['pairedTurns'][name]={}
 for key in ['callback','sim','native','loops','restOfStep','outsideSim','loopWall']:
  a,b=[[r[key]for r in c if r['mode']==k and '-turn'in r['tag']and fn(r)]for k in 'AB']
  assert len(a)==len(b)>0
  out[key]=dict(n=len(a),meanA=rnd(mean(a)),meanB=rnd(mean(b)),meanPct=pct(mean(b),mean(a)),sumDelta=rnd(sum(b)-sum(a)),wins=sum(x>y for x,y in zip(a,b)))
dump('contrasts',census)
print('The two measurements of previous U at slot 71 have identical game inputs and no historical sub-step breakdown. Paired turn/step records checked.')
