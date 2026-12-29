"""Match a newly traced prefix to the archived full run. No later stack is inferred."""
import collections,hashlib,json,sys
from pathlib import Path
assert __debug__
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p):return json.loads(p.read_bytes())
def run(p,log):
 source=p/'Four/coach'
 rapier=source/'node_modules/@dimforge/rapier3d-compat'
 package=read(rapier/'package.json')
 assert package['version']=='0.17.3'
 m=read(rapier/'rapier.cjs.js.map')
 bodies={k.split('/')[-1]:v.splitlines()for k,v in zip(m['sources'],m['sourcesContent']) if k.endswith(('pipeline/world.ts','pipeline/query_pipeline.ts'))}
 for name,idx,code in [('world.ts',289,'this.queryPipeline.update(this.colliders);'),('world.ts',311,'this.propagateModifiedBodyPositionsToColliders();'),
   ('world.ts',312,'this.queryPipeline.update(this.colliders);'),('query_pipeline.ts',87,'this.raw.update(colliders.raw);')]:
  assert bodies[name][idx-1].strip()==code
 x=read(log/'samples.json')
 assert x['course']=='6ae9c449a1bb54f91883fb8d9b84a305529579e0c06a32e99abadf74b83e976d'
 assert x['n']==len(x['builds129'])==312
 longpath=p/'upperA/samples.json'
 assert sha(longpath)=='4ba1789435bdb7f561e080fe0bb7d1673d1ef62d2053c8874d4b1bff79a7fbd4'
 y=read(longpath)
 old=read(p/'nA-tide6/samples.json')
 assert y['n']==11063 and sum(r[12]for r in y['measurements'])==22569
 for a,b,c,stack in zip(x['measurements'],y['measurements'],old['measurements'],x['builds129']):
  assert a[0]==b[0]==c[0] and a[10:]==b[10:]==c[10:]
  assert a[10]==a[12]==len(stack)
 names=[]
 for s in x['sites129']:
  assert not any(q in s for q in ['/workspace','file:','/home/'])
  if 'syncShell (' in s:name='shell'
  elif 'Physics.canStand (' in s:name='standing'
  elif 'Object.step (cartography/m02-lift-through.ts' in s:name='lift'
  elif 'Physics.stream (' in s:name='stream'
  elif 'castRay]' in s and 'm02-s43-carrier' in s:name='turnout'
  else:raise ValueError(s)
  names.append(name)
 grouping=collections.Counter(tuple(names[i] for i in r)for r in x['builds129'][48:])
 hist=collections.Counter(names[i] for r in x['builds129'][48:]for i in r)
 assert hist==dict(standing=262,lift=264,turnout=1,stream=6)
 assert x['local']['deferred']==312 and x['local']['stepBuilds']==0
 def split(rows):
  return dict(steps=len(rows),updates=sum(r[12]for r in rows),histogram=dict(sorted(collections.Counter(r[12]for r in rows).items())))
 return dict(method='Raw native adapter call stacks in the 312-step prefix only. No new long run. Line numbers in stacks refer to transformed modules.',
  version=package['version'],engine={n:sha(rapier/n)for n in ('rapier.cjs.js','rapier.cjs.js.map','rapier_wasm3d_bg.wasm','rapier.es.js')},
  source=read(p/'webA/proof.json')['source'],prefixLog=sha(log/'samples.json'),prefixDigest=x['course'],
  samePrefixFields=['step','nativeUpdates','queries','fullIndexes','colliders','activeForge','masked'],
  wholeArchive=dict(log=sha(longpath),**split(y['measurements'])),prefix=split(x['measurements']),remainingWithoutStacks=split(y['measurements'][312:]),
  stepsBeforeCall=48,preCallShellUpdates=sum(len(r)for r in x['builds129'][:48]),afterCall=hist,afterCallPatterns=[dict(sequence=k,steps=v)for k,v in grouping.items()],
  sites=[dict(label=names[i],stack=s)for i,s in enumerate(x['sites129'])],autoDeferred=x['local']['deferred'],autoRebuilt=x['local']['stepBuilds'])
if __name__=='__main__':print(json.dumps(run(Path(sys.argv[1]),Path(sys.argv[2])),indent=2))
