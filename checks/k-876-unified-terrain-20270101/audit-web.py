"""Read back the real integrated Chromium event trace. Keep the first non-grounded arrival as a strict failure."""
import json,math,hashlib,sys
from pathlib import Path
if not __debug__:raise SystemExit('assertions required')
here=Path(__file__).resolve().parent
def j(k):return json.loads((here/k).read_bytes())
def h(k):return hashlib.sha256((here/k).read_bytes()).hexdigest()
m=j('build.json');l=j('launcher.json');lease=j('lease.json')
assert lease['started'] and lease['exclusive'] and lease['attempts']==1 and lease['exit']==0
assert lease['elapsedS']<365 and lease['driver']==h('smoke.mjs') and lease['build']==h('launcher.json')and lease['candidate']==m['manifest']==l['web']
log=[json.loads(q)for q in (here/'smoke.jsonl').read_bytes().splitlines()]
assert len(log)==25 and [v['ms']for v in log]==sorted(v['ms']for v in log)
def only(tag):
 r,=[v for v in log if v['tag']==tag];return r
boot=only('boot');cap=only('opened');config=only('config');closed=only('closed')
assert log[0]==boot and log[-1]==closed and boot['empty'] and cap['entry']and cap['fresh']
assert boot['launcher']==l['launcher'] and boot['profile']==l['profile'] and boot['main']==m['indexSHA'] and boot['web']==m['manifest'] and boot['source']==m['source']
assert all(v['onlyExpected']and v['freshPath']and not v['exportsMade']for v in (cap,closed))
assert closed['closed']and closed['disconnected']and cap['seen']>=1
assert config['loadedScript']=='./'+m['index'] and config['coarse'] and config['screen']==[844,390,1]and 'SwiftShader'in config['renderer']
assert not any(v['tag'] in ('hold','releaseIssue','observerFailure','walkNotRun')for v in log)
inputs=[v for v in log if v['tag']=='input']
frames=[f for f in log if f['tag']=='frame']
assert len(inputs)==7 and all(v['trusted']and v['control']==v['hit']for v in inputs)
assert [(v['control'],v['event'])for v in inputs]==[('KeyM','keydown'),('KeyM','keyup'),('site-6','pointerdown'),('site-6','pointerup'),('site-6','click'),('KeyW','keydown'),('KeyW','keyup')]
assert all(t['device']=='keyboard'for t in inputs[:2]+inputs[-2:])
panel=only('map')
assert panel['layers']==['L-2','L-1','L0','L+1','L+2'] and panel['dialog']and '碧峡栈道'in panel['title']and not panel['disabled']
assert len({t['id']for t in inputs[2:5]})==1 and all(t['device']=='touch'and t['x']==panel['p']['x']and t['y']==panel['p']['y']for t in inputs[2:5])
assert [f['n']for f in frames]==[54,60,60,62,68,74,80,86]
assert [f['open']for f in frames]==[False,False,True,False,False,False,False,False]
assert [f['ground']for f in frames]==[True,True,True,False,True,True,True,True]
for f in frames:
 assert f['level'].startswith('L0')and f['ready']and f['quality']==2 and not f['adaptive']and f['webgl']
 assert f['viewport']==[844,390,844,390,1]and all(n>0 for n in f['drawn'])
 assert f['health']=='100%'and not f['busy']and f['capsule']=='true'and f['guard']==[7784,5,2]and f['actor']==[65,28] and f['bodies']==627
 assert f['solver']==[f['n'],f['n'],0] and not f['unsafe']and f['closeBoth'] and f['buffers']==[True,True]and f['active']==106
 assert f['colliders']==(19625 if f['n']>=62 else 19636)
spawn=only('grass');land=only('landed');walk=only('walked')
assert spawn['n']==54 and spawn['p']==frames[0]['p']and math.hypot(spawn['p'][0],spawn['p'][2]-115)<.12
assert spawn['ms']<=inputs[0]['ms']<=panel['ms']<=inputs[2]['ms']<=inputs[4]['ms']<frames[3]['ms']
air,ground,idle,moving,stop=frames[3:]
assert air['anim']=='air'and ground['anim']==idle['anim']=='idle'
assert land['arrival']==ground['n']==68 and land['settled']==idle['n']==74 and land['committed']
assert all(math.hypot(v['p'][0]-107,v['p'][2]-34.974)<.35 for v in (air,ground,idle))
assert ground['p'][0::2]==air['p'][0::2] and ground['p'][0::2]==idle['p'][0::2]
height=air['p'][1]-ground['p'][1]
assert .07<height<.08
assert land['ms']<=inputs[5]['ms']<=moving['ms']<=inputs[6]['ms']<stop['ms']
assert walk['moving']==moving['n']==80 and walk['stopped']==stop['n']==86 and moving['anim']=='start'and stop['anim']=='idle'
assert all(v['ground'] for v in (idle,moving,stop))
assert walk['p']==stop['p'] and abs(math.dist(idle['p'][0::2],stop['p'][0::2])-walk['distance'])<1e-12 and .08<walk['distance']<5
done=only('complete')
assert done['seen']==89 and done['nav']==done['download']==done['filePicker']==done['errors']==0
assert only('released')['ms']>=moving['ms']
result=dict(sha256=h('smoke.jsonl'),source=m['source'],web=m['manifest'],launcher=l['launcher'],compiledMain=m['indexSHA'],browser=cap['browser'],engine=config['renderer'],actualDriver='Linux Chromium production openWorld with isolated test browser and real user input. No script response replacements.',fresh=cap['fresh'],requestedFiles=done['seen'],quality=2,adaptive=False,screen=config['screen'],samples=len(frames),steps=[f['n']for f in frames],keyEvents=4,touchEvents=3,screenPoint=panel['p'],menu=panel['layers'],target=panel['title'],playerEntryAndMove='PASS',firstObservedPostMapFrameGrounded='FAIL',firstAirStep=air['n'],firstGroundedStep=ground['n'],sampleDeltaY=height,settledStep=idle['n'],settledXYZ=idle['p'],movingStep=moving['n'],endStep=stop['n'],endXYZ=stop['p'],walkNetXZ=walk['distance'],bumperBothOnAtSamples=True,receiverClosedAtSamples=True,solverRestoredAtSamples=True,activeInSealed=106,profileClosed=True,assetsUnchanged=True,errors=done['errors'],screenshot='NOT RUN',hardwareFPS='NOT RUN',Android='NOT RUN',Windows='NOT RUN')
print(json.dumps(result,ensure_ascii=False,indent=1))
