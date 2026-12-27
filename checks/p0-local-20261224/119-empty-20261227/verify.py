"""Recompute scope, counters and raw deltas. Never subtract A/A from A/B."""
import sys,math,json,hashlib
from pathlib import Path
assert __debug__
H=Path(__file__).resolve().parent
def read(k):return json.loads((H/(k+'.json')).read_bytes())
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def digest(s):return isinstance(s,str) and len(s)==64 and set(s)<=set('0123456789abcdef')
def extract(p):
 x=json.loads(p.read_bytes())
 x['recordSha256']=sha(p)
 del x['init']['avatar']
 if 'timing' in x:
  trace=p.with_name('trace.json')
  events=json.loads(trace.read_bytes());x['traceSha256']=sha(trace)
  for f in x['timing']:
   i=str(f['index'])
   a,=[e for e in events if e['name']=='ws119-in-'+i]
   b,=[e for e in events if e['name']=='ws119-out-'+i]
   z,=[e for e in events if e['name']=='FireAnimationFrame' and e['tid']==a['tid']==b['tid'] and e['ts']<=a['ts']<=b['ts']<=e['ts']+e['dur']]
   f['us']=[a['ts']-z['ts'],b['ts']-z['ts'],z['dur'],a['tts']-z['tts'],b['tts']-z['tts'],z['tdur']]
 return x
def baseline():
 src,on,off,reverse,probe,guards,stock=map(read,'source on off rollback probe guards survey'.split())
 assert src['commit']=='dca786730f968879a06f839a26b68c697d42f74e' and stock['digest']==src['web']
 assert stock['records'][0]['casts']==1 and len(stock['records'][0]['readers'])==2 and not stock['records'][1]['readers']
 assert [x['samples'] for x in stock['frames']]==[1,0,0,0,0,0,1]
 assert [x['mirror'][0] for x in stock['frames'][2:5]]==[651]*3
 assert src['files']==853 and src['webCount']==101 and src['runtimeCount']==17
 assert reverse['identicalWeb'] and not off['identicalWeb'] and not on['identicalWeb']
 assert not reverse['changed'] and reverse['files']==853
 for k in ['web','runtime','source','launcher']:assert src[k]==reverse[k]
 for b in [on,off,reverse]:
  assert b['tsc'] and b['reverse'] and b['base']==src['source'] and b['runtime']==src['runtime'] and b['webCount']==101
  assert [b[k] for k in ['storage','rejected','reachable','fixed96']]==[30,6,29,70]
  assert b['patch']==sha(H/'candidate.patch')
 assert on['flags']==37 and on['effective']==54 and off['flags']==reverse['flags']==36 and off['effective']==reverse['effective']==53
 assert set(on['changed'])==set(off['changed'])=={'src/world/empty119.ts','src/main.ts','src/sky.ts','tools/m04-69.mjs'}
 assert probe['parent']==on['web'] and probe['reversed'] and probe['runtime']==src['runtime'] and probe['web']!=on['web']
 assert guards['rows']==[[key,int(key not in ['away','sky'])] for key in ['grass','water','lift','edge','away','sky','east','south','back']]
 assert len(guards['guards'])==len(set(guards['guards']))==45 and len(guards['weather'])==8
 assert guards['contextLost'] and guards['disabled']
 assert len(guards['snapshots'])==16
 for j,(tag,t,rain,calls,h) in enumerate(guards['snapshots']):
  assert [t,rain]==guards['weather'][j//2] and digest(h)
  assert (tag,calls)==(('return',[1,1,1]) if j%2 else ('away',[1,0,1]))
 q=guards['sweep']
 assert q['skip']+q['full']==q['tested']==641 and q['smallestLake']>.49 and q['smallestReach']>.49 and q['nearEdgeFull']>0
 a,b=map(read,['round1','round2'])
 assert a['base']==src['commit'] and a['commit']==b['base'] and a['equal'] and b['equal'] and b['ahead']==2 and not b['behind']
 return dict(sha=src['commit'],checked=[src['files'],src['webCount'],src['runtimeCount']],reverse=True,guards=len(guards['guards']),sweep=q,probe=probe['web'])
def common(d):
 assert d['alive'] and not d['error'] and not d['errors'] and d['digest']==read('probe')['web']
 assert d['oldHash']==read('survey')['oldHash'] and digest(d['recordSha256'])
 a=d['init']
 assert a['offline'] and 'SwiftShader' in a['gpu'] and a['size']==[480,300] and a['quality']==2 and not a['adaptive'] and not a['debug']
 assert a['ground'] and a['old']==8 and a['bones']==65 and a['clips']==28 and a['total']==7784
 assert a['buffers']==[True,True] and a['prevented'] and a['vehicles']==5 and a['lifts']==2 and not a['routable'] and a['switches']>=2
def stat(xs):
 assert xs and all(math.isfinite(x) and x>=0 for x in xs)
 return [round(sorted(xs)[math.ceil(len(xs)*p)-1],3) for p in (.5,.95)]
def group(rows):
 out={}
 for k in 'AB':
  fs=[f for f in rows if f['path']==k]
  out[k]=dict(n=len(fs),skips=sum(f['skipped'] for f in fs),mirrorCalls=sum('mirror' in f['order'] for f in fs),
    mirrorDraws=sum(f['draws']['mirror'][0] for f in fs),mirrorTriangles=sum(f['draws']['mirror'][1] for f in fs),
    **{key:stat([f[key] for f in fs]) for key in ['pass','render','frame','sim','raf','draw','tri']},
    **{key:stat([f['trace'][key] for f in fs]) for key in ['renderCPU','callbackCPU','callbackWall']})
 assert out['A']['n']==out['B']['n']
 return out
def timing(d):
 common(d)
 assert digest(d['traceSha256']) and d['warm'] in ['complete','none']
 rows=d['timing'];away=[f for f in rows if f['group']=='away'];arc=[f for f in rows if f['group']=='arc']
 assert ''.join(f['path'] for f in away) in ['ABBA','ABBABAAB','ABBABAABABBABAAB']
 paths=[]
 for i,k in enumerate('ABBA'):
  block=[f for f in arc if f['block']==i]
  assert all(f['path']==k for f in block)
  paths.append([f['y'] for f in block])
 assert paths.count(paths[0])==4 and paths[0][0]==paths[0][-1]==174
 for i,f in enumerate(rows):
  assert f['index']==i and f['old']==8 and f['ground'] and f['safe'] and f['atSpawn'] and f['q']==2 and not f['adaptive']
  assert f['active']==106 and f['fixed']==f['steps']==f['solverCalls']==6 and f['ownerSteps']>0 and f['pins'] and not f['fallback']
  assert f['ok'] and f['rain'] in [0,1] and math.isfinite(f['time']) and math.isfinite(f['day'])
  if i and rows[i-1]['group']==f['group']:assert rows[i-1]['serial']+1==f['serial']
  assert f['skipped']==(f['order']==['main','grade'])
  assert f['skipped']==(f['targets']==[])==(f['draws']['mirror']==[0,0])
  if f['skipped']:assert f['path']=='B' and f['pitch']>.40
  else:assert f['order']==['mirror','main','grade'] and f['targets']==[[768,480],None] and f['draws']['mirror'][0]>0
  assert f['draw']==sum(x[0] for x in f['draws'].values()) and f['tri']==sum(x[1] for x in f['draws'].values())
  assert f['draws']['grade']==[1,2]
  a,b,c,x,y,z=f['us']
  assert 0<=a<b<=c and 0<=x<y<=z and (b-a)/1000<=f['render']+.25 and f['render']<=f['frame']
  assert f['trace']==dict(renderCPU=(y-x)/1000,callbackCPU=z/1000,callbackWall=c/1000)
  assert abs(f['pitch']-(-.115+.004*(174-f['y'])))<1e-6
 def paired(rows):
  return [[f['block'],f['path'],f['y'],f['draws']['mirror'][0],f['draws']['mirror'][1]] for f in rows]
 turns={str(i):group([f for f in arc if f['block'] in pair]) for i,pair in enumerate([(0,1),(2,3)])}
 for i,j in [(0,1),(2,3)]:
  a=[f for f in arc if f['block']==i];b=[f for f in arc if f['block']==j]
  for x,y in zip(a,b):assert abs(x['pitch']-y['pitch'])<1e-6 and abs(x['yaw']-y['yaw'])<1e-6
 groups={k:group(v) for k,v in [('away',away),('arc',arc),('all',rows)]}
 misses=[]
 for name,grp in {**groups,**turns}.items():
  for metric in ['renderCPU','render','frame']:
   for j,p in enumerate(['p50','p95']):
    if grp['B'][metric][j]>=grp['A'][metric][j]:misses.append([name,metric,p])
 return dict(n=len(rows),order='P50 and nearest-rank P95 in ms, except counters',groups=groups,arcPairs=turns,
  arcY=paths[0],observedMirror=paired(rows),nonImproved=misses,stable=not misses)
def pixels(d):
 common(d)
 assert d['paths']==['A','B','A'] and d['lanes']==['mirror','main','shadow','grade']
 assert d['dimensions']==[[768,480],[480,300],[1536,1536],[480,300]]
 out=[];failures=[];prev=None
 assert [t['label'] for t in d['trips']][:5]==['water','away1','away2','away3','return']
 for t in d['trips']:
  s=t['sides'];v=t['label'];diff=t['compare'];empty=v.startswith('away')
  assert not t['error'] and t['stable'] and len(s)==3 and [o['path'] for o in s]==d['paths']
  assert t['step']==t['after']['owner'] and t['after']['serial']==t['before']['serial']+1
  assert t['after']['safe'] and t['after']['old']==8 and t['after']['active']==106 and t['after']['steps']==t['after']['solver']==6
  assert len({o['vp'] for o in s})==1 and digest(t['pose']) and digest(t['priorMirror']) and digest(t['priorSun'])
  assert all(o['ok'] and not o['sunDrift']['n'] for o in s)
  if any(o['state']!=t['state'] for o in s):failures.append([v,'offscreen state'])
  if prev:
   assert t['priorMirror']==prev['sides'][1]['mirror']['pixels']
   assert t['step']==prev['step']+6
  prev=t
  assert [o['mirror']['render'] for o in s]==[1,int(not empty),1]
  assert t['retained']['n']==0 if empty else t['retained']['n']>0
  assert all(x['main']['gaps'][2]==9150 and x['main']['water']==1 for x in s)
  if empty:
   assert all(min(x['main']['gaps'][:2])>.49 and x['main']['samples']==0 for x in s)
  if v=='return':assert all(x['main']['samples']==1 for x in s)
  total=[sum(o[k]['calls'] for k in d['lanes']) for o in s]
  tri=[sum(o[k]['tri'] for k in d['lanes']) for o in s]
  assert sum(total)+t['extra'][0]==t['after']['draw'] and sum(tri)+t['extra'][1]==t['after']['tri']
  assert total[0]==total[2] and tri[0]==tri[2]
  for lane,size in zip(d['lanes'],d['dimensions']):
   cards=[o[lane] for o in s]
   for a in cards:
    assert a['calls']==sum(a['gl']) and digest(a['pixels']) and digest(a['order'])
    if lane=='mirror':
     assert a['render']==a['frames']==a['world']==a['binds']==a['clears']==a['frameDelta']
     assert bool(a['render'])==bool(a['calls'])==bool(a['tri'])
   assert cards[0]['order']==cards[2]['order']
   if lane!='mirror' or not empty:
    if len({a['order'] for a in cards})!=1:failures.append([v,lane,'order'])
    assert len({a.get('camera') for a in cards})==1
   for (i,j),delta in zip([(0,1),(0,2),(1,2)],diff[lane]):
    assert (delta['n']==0)==(cards[i]['pixels']==cards[j]['pixels'])==(delta['peak']==0)
    assert 0<=delta['n']<=math.prod(size) and delta['n']<=delta['components']<=4*delta['n']
    if lane!='mirror' and delta['n']:failures.append([v,lane,i,j,delta['n']])
    if lane=='mirror' and (not empty or (i,j)==(0,2)):
     assert len(delta['raw'])==delta['n']
     for pix in delta['raw']:assert len(pix)==9 and pix[1:5]!=pix[5:9]
  z=t.get('witness')
  if not empty and any(x['n'] for x in diff['mirror']):
   if not z or z['hit']!=0 or z['control']!=1:failures.append([v,'readable texels unresolved',z])
   if z:assert set(z['indices'])=={p[0] for x in diff['mirror'] for p in x['raw']}
  out.append(dict(view=v,step=t['step'],draw=total,tri=tri,mirror=[a['mirror']['calls'] for a in s],mirrorTri=[a['mirror']['tri'] for a in s],
   differences={k:[x['n'] for x in d0] for k,d0 in diff.items()},samples=[x['main']['samples'] for x in s],gaps=s[1]['main']['gaps'][:2],
   changedSincePrior=t['retained']['n'],witness=[len(z['indices']),z['hit'],z['control']] if z else None))
 return dict(comparisons=['A1B','A1A2','BA2'],trips=out,failures=failures,confirmed=not failures)
if __name__=='__main__':
 if len(sys.argv)>1:
  print(json.dumps(extract(Path(sys.argv[1])),ensure_ascii=False,allow_nan=False,separators=(',',':')))
 else:
  result={'base':baseline(),'status':'HOLD'}
  if (H/'availability.json').exists():
   avail=read('availability')
   assert avail['stoppedOnlyOwnBrowser'] and avail['observedBrowserMarkers']==2
   assert [v['secondsLimit'] for v in avail['waits']]==[450,140,40]
   assert all(not v['launched'] and v['outcome']=='other browser active' and digest(v['log']) for v in avail['waits'])
   assert avail['correctedTimingFrames']==avail['correctedPixelTriplets']==0
   result['archivedRun']={'timedFrames':0,'pixelTriplets':0,'waitLimitsSeconds':630,'actualSavings':None,'visibleEquivalence':None}
  if (H/'timing.json').exists():result['timing']=timing(read('timing'))
  if (H/'pixels.json').exists():result['pixels']=pixels(read('pixels'))
  print(json.dumps(result,ensure_ascii=False,allow_nan=False,indent=2))
