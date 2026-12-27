"""Evidence for a HOLD decision. Aggregate only, with no additional game runs."""
from compare import *
from prepare import source,inventory,manifest,file,SOURCE,WEB
from negative import run as negative
def source_checks(base,local):
 orig=source(base);cand=inventory(local/'on'/'coach')
 main='src/main.ts';yard='src/cartography/m02-unified-yard.local.ts';build='tools/m04-69.mjs'
 assert list(sorted(k for k in orig if orig[k]!=cand[k]))==sorted([main,yard,build])
 assert inventory(local/'rollback'/'coach')==orig
 assert inventory(local/'rollback'/'web')==inventory(local/'stock'/'web')
 assert inventory(local/'rollback'/'runtime')==inventory(local/'stock'/'runtime')
 assert (local/'rollback'/'play.mjs').read_bytes()==(local/'stock'/'play.mjs').read_bytes()
 for k,doc in [('on','candidate'),('off','off'),('rollback','rollback')]:
  receipt=read(ROOT/(doc+'.json'))
  assert read(local/k/'candidate.json')==receipt
  assert manifest(local/k/'web')==receipt['web']
  assert file(local/k/'candidate.patch')==receipt['patch'] and receipt['reverseVerified']
  assert receipt['tsc'] and receipt['fixed']==70 and receipt['storage']==30 and receipt['rejected']==6
 assert file(ROOT/'candidate.patch')==file(local/'on'/'candidate.patch')
 # Named DOM references in game code, not test readers or an inference about other projects.
 refs=[(k,i) for k,t in orig.items() if k.startswith('src/') for i,line in enumerate(t.splitlines(),1)
   if b'm02UnifiedYard' in line or b'data-m02-unified-yard' in line]
 assert refs==[(yard,236),(yard,309)]
 old=orig[main].decode();new=cand[main].decode()
 assert old[old.index('  function simulate(dt: number)'):]==new[new.index('  function simulate(dt: number)'):]
 old=orig[yard].decode();new=cand[yard].decode()
 for key in ['host.canvas.dataset.m02UnifiedYard=JSON.stringify','const mineView=offerCoach?']:
  assert old[old.index(key):]==new[new.index(key):]
 assert old[old.index('  if(!works||mounted'):old.index('   host.canvas.dataset.m02UnifiedYard=')]==new[new.index('  if(!works||mounted'):new.index('   // The diagnostic snapshot below')]
 assert b'moreYardSteps:' in b''.join(inventory(local/'on'/'web'/'assets').values())
 assert b'moreYardSteps:' not in b''.join(inventory(local/'off'/'web'/'assets').values())
 return dict(originalNamedReferences=len(refs),changedSourceFiles=3,unchangedSourceFiles=len(orig)-3,
  simulationAndRenderLoopUnchanged=True,priorDispatchUnchanged=True,offOmitsHookProvider=True,
  identicalRestoredSource=True,identicalRestoredWeb=True,identicalRestoredLauncher=True,identicalRestoredRuntime=True)
def centers(r):
 # Conservative field of view bound in this normal route. In-frustum centers do not prove occlusion.
 t=math.tan(math.radians(53/2));aspect=r['viewport']['width']/r['viewport']['height']
 result={}
 for k in ['hero','jewel','prop']:
  tests=[]
  for f in r['frames']:
   mat=np.array(f['camera']).reshape((4,4),order='F')
   x,y,z,w=np.linalg.inv(mat)@np.array(f[k][-4:])
   assert abs(w-1)<1e-8
   tests.append(bool(.07<=-z<=950 and abs(y)<=-z*t and abs(x)<=-z*t*aspect))
  result[k]=dict(inFrustum=sum(tests),atFourSamples=[tests[i] for i in [7,19,27,35]])
 return result
def compare_time(a,b):
 def take(r,key):
  if key=='fixed':return [math.fsum(s['total'] for s in r['steps'][j:j+6]) for j in range(0,216,6)]
  if key=='yard':return [math.fsum(s['ms'].get('yardReadback',s['ms'].get('skipped')) for s in r['steps'][j:j+6]) for j in range(0,216,6)]
  return [z['frame'][key] for z in r['rows']]
 out={}
 for k in ['yard','fixed','sim','frame','render','solver','readMs','raf']:
  x,y=take(a,k),take(b,k)
  deltas=[round(v-u,5) for u,v in zip(x,y)]
  total=math.fsum(deltas);less=[round(total-d,5) for d in deltas]
  out[k]=dict(pairCount=len(deltas),lower=sum(d<0 for d in deltas),higher=sum(d>0 for d in deltas),
     same=deltas.count(0),medianDelta=round(statistics.median(deltas),5),totalDelta=round(total,5),
     totalPercent=round(total/math.fsum(x)*100,4),leaveOnePairOutTotalRange=[min(less),max(less)],
     originalMax=round(max(x),5),candidateMax=round(max(y),5))
 return out
def counters(r):
 prev=None;increased=aligned=slow=0
 for i,z in enumerate(r['rows']):
  now=z['frame']['fullIndexes']
  d=now-prev if prev is not None else 0
  assert d>=0
  prev=now
  count=sum(s['ms'].get('yardReadback',0)>5 for s in r['steps'][i*6:i*6+6])
  increased+=d;aligned+=min(d,count);slow+=count
 return dict(indexCountFirstToLast=increased,readbackOver5=slow,matchedWithinSameFrame=aligned)
def decision(base,local):
 static=source_checks(base,local)
 for folder,k in [('profile1','profile'),('control1','control'),('candidate1','after')]:
  assert encode(small(local/folder))==encode(read(ROOT/(k+'.json')))
 c=compare(local);assert encode(c)==encode(read(ROOT/'comparison.json'))
 assert encode(negative(local))==encode(read(ROOT/'negative.json'))
 a,b=[read(local/q/'record.json') for q in ('profile1','candidate1')]
 assert centers(a)==centers(b)
 assert all(s['in'][-1]==1/60 for r in [a,b] for s in r['steps'])
 t=compare_time(a,b)
 e=c['additionalCandidateOnly']
 p=sum(x['changed'] for x in c['shots'].values())
 flags=dict(alignedState=not c['failed'],pixelExact=p==0,lowerFixedTotal=t['fixed']['totalDelta']<0,
  lowerSimulationTotal=t['sim']['totalDelta']<0,moreFasterFrames=t['frame']['lower']>t['frame']['higher'],
  extraWalkAndLayers=e['safe'] and e['steps']==e['solves']==48 and e['legacyIntact']==8 and e['layerMatch']==6 and 'walk' in e['animations'])
 hold=[k for k,v in flags.items() if not v]
 return dict(verdict='HOLD' if hold else 'MANUAL_REVIEW',failed=hold,checks=flags,
   framesEach=len(a['rows']),stepsEach=len(a['steps']),totalPixelsCompared=sum(x['total'] for x in c['shots'].values()),
   differingPixels=p,matricesCompared=len(MATS)*len(a['frames']),centersAt53Degrees=centers(a),namedSourceChecks=static,
   pairedDeltaCandidateMinusOriginal=t,coincidenceOnly=[counters(r) for r in [a,b]],
   limitations=['single instrumented pair','unpaired original control','no hardware FPS','diagnostic read timing changes',
   'origin inside frustum is not a visibility query','layer classification and locate only','no live boarding or reload in this run'])
if __name__=='__main__':print(json.dumps(decision(*(Path(k) for k in sys.argv[1:])),ensure_ascii=False,indent=1))
