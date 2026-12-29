"""Extract only measurements and hashes, never original states or geometry."""
import sys,json,csv,hashlib,statistics as stat,math
from pathlib import Path
assert __debug__
D=Path(__file__).resolve().parent
Z,P=[Path(s).resolve()for s in sys.argv[1:3]]
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def save(name,value):(D/name).write_text(json.dumps(value,indent=2,ensure_ascii=False)+'\n')
def table(name,columns,data):
 with (D/name).open('w',newline='')as f:
  out=csv.writer(f,lineterminator='\n')
  out.writerow(columns);out.writerows(data)
def quant(vec):
 n=len(vec)
 return [stat.median(vec),sorted(vec)[math.ceil(n*.95)-1]]
folders={'A':'control','B':'probe2'}
d={arm:read(Z/name/'cycle.json')for arm,name in folders.items()}
runs={arm:read(Z/name/'run.json')for arm,name in folders.items()}
a,b=d.values()
assert all(v['cpu']==[7]and not v['exit']and v['hostSha']==sha(Z/folders[k]/'host.mjs')for k,v in runs.items())
assert a['finish']==b['finish']and a['finish']['n']==a['finish']['solves']==682
assert a['events']==b['events']and a['walk']==b['walk']and a['second']==b['second']and a['wheelSamples']==b['wheelSamples']==4
phases=[v['phase']for v in b['legs']]
assert len(set(phases))==len(phases)==17
same='n phase position ground air body busy total forge queries builds world'.split()
counters=[];timings=[]
for x,y in zip(a['rows'],b['rows'],strict=True):
 assert all(x[k]==y[k]for k in same)and x['body']and not x['busy']and x['forge']==106
 assert x['temp']==2*x['masked']and y['temp']==2*(y['masked']-y['off'])
 assert y['off']in (0,550)and not(y['near']and y['off'])
 counters.append([x['n'],phases.index(x['phase']),int(x['ground']),x['total'],x['forge'],x['queries'],x['builds'],x['world'],x['masked'],y['masked'],y['off'],y['near'],y['writes'],y['tree']])
 timings.append([x['n'],x['wall'],y['wall'],x['thread'],y['thread'],x['solver'],y['solver'],x['temp'],y['temp']])
table('counts.csv','n phase ground total forge queries full world maskA maskB sleepB coveredB groupWritesB treeWritesB'.split(),counters)
table('times.csv','n wallA wallB cpuA cpuB solverA solverB tempA tempB'.split(),timings)
marker=[];common='n label ground queries builds steps checks bodies protected active fallback'.split()
for x,y in zip(a['marks'],b['marks'],strict=True):
 assert all(x[k]==y[k]for k in common)and x['off']==0 and y['off']==y['f']['sleeping']
 f=y['f'];assert f['plans']==y['plans'] and f['reuses']==y['covered']
 marker.append([*[x[k]for k in common],x['masked'],y['masked'],x['plans'],y['plans'],x['covered'],y['covered'],
   *[f[k]for k in 'sleeping ownersNear latest entries retirements visits memberChecks queries reads approaches writes treeWrites releaseAt stopped'.split()]])
table('markers.csv',common+'maskA maskB plansA plansB reuseA reuseB sleepB ownersB trigger entries retirements visits memberChecks touches direct motions writes treeWrites releaseAt stopped'.split(),marker)
def times(arm,leg):
 batch=[v for v in d[arm]['rows']if leg is None or v['phase']==leg['phase']]
 windows=d[arm]['legs']if leg is None else [leg]
 wall=sum(x['wall']for x in windows);thread=sum(x['cpu']for x in windows)
 temp=sum(t['temp']for t in batch)
 assert temp==sum(e['maskedWrites']for e in windows)
 last=d[arm]['marks'][-1]
 f=last['f']or dict(writes=0,treeWrites=0,memberChecks=0)
 if leg:
  start,end=leg['first'],leg['last'];delta=lambda k:end[k]-start[k]
  writes,tree,checks,q,builds=map(delta,('writes','tree','memberChecks','queries','builds'))
  asleep=start['off'],end['off']
 else:
  writes,tree,checks=f['writes'],f['treeWrites'],f['memberChecks']
  q,builds=last['queries'],last['builds']
  asleep=0,last['off']
 sim=len(batch)/60
 return [arm,leg['phase']if leg else 'all',len(batch),*asleep,temp,writes,tree,temp+writes+tree,checks,q,builds,
    *[v for k in ('wall','thread','solver')for v in quant([r[k]for r in batch])],sum(r['thread']for r in batch),
    round(wall,6),thread,round(sim,6),round(1000*sim/wall,6)]
perleg=[]
for x,y in zip(a['legs'],b['legs'],strict=True):
 assert all(x[k]==y[k]for k in ['phase','n','count','ground'])
 for k in ('first','last'):assert x[k]['queries']==y[k]['queries']and x[k]['builds']==y[k]['builds']
 perleg.extend([times('A',x),times('B',y)])
perleg.extend(times(k,None)for k in 'AB')
table('legs.csv','arm phase n sleepStart sleepEnd temp group tree totalWrites checks queries full wall50 wall95 cpu50 cpu95 solver50 solver95 fixedCpuUs loopMs loopCpuUs simSeconds simPerWall'.split(),perleg)
print('totals',perleg[-2:])
binding=read(Z/'bind1.json')
assert binding['sha']==sha(P/'webA/runner/web/v01f/return-closed.json')
assert len(binding['tests'])==9
save('binding.json',binding)
src=read(P/'webA/proof.json')
assert src['sourceDelta']==[]and src['sourceFiles']==857
original=read(D/'reversal.json')
for name,hashes in original.items():assert sha(P/'Four/coach'/name)==hashes['original']==hashes['reversed']
excluded=None
if (Z/'probe/run.json').exists():
 partial=read(Z/'probe/run.json')
 assert partial['exit']==1 and read(Z/'probe/cycle.json')['marks'][-1]['label']=='stay'
 assert 'AssertionError [ERR_ASSERTION]: leave' in (Z/'probe/native.log').read_text()
 excluded=dict(reason='Initial harness compared local save xyz to a global position. Switched to original world position, same 0.42 m tolerance.',
    lastStep=192,partial=sha(Z/'probe/cycle.json'),code=partial['exit'])
out=dict(source=src['source'],sourceFiles=src['sourceFiles'],baselineWeb=src['manifest'],
 geometry=binding['sha'],generator=sha(P/'Four/coach/src/cartography/m02-return-shared-mesh.ts'),
 order=['B','A'],process=runs,raw={k:sha(Z/v/'cycle.json')for k,v in folders.items()},
 excluded=excluded,
 statics=6439,protected=1568,section=554,members=550,
 priorCheck='Guarded solver and query pipeline unchanged except for the four files in reversal.json.',
 same=same,finish=b['finish'],events=b['events'],wheelSamples=b['wheelSamples'],walk=b['walk'],second=b['second'],
 legIndex=phases,nonGround={u['phase']:u['ground']for u in b['legs']if u['ground']},
 active=106,markerFieldsEqual=common,
 scope='Native main simulation and ordinary movement keys. Synthetic save placements and a diagnostic obstacle. No WebGL, browser, FPS or continuous transit.')
save('summary.json',out)
