"""Keep the failed browser assertion separate from the CPU timing control and offline predicate replay."""
from pathlib import Path
import json,hashlib,math,subprocess,tempfile,lzma
if not __debug__:raise SystemExit('assertions required')
d=Path(__file__).resolve().parent
def read(k):return (d/k).read_bytes()
def sha(b):return hashlib.sha256(b).hexdigest()
def rows(k):return list(map(json.loads,read(k).splitlines()))
def single(seq):assert len(seq)==1;return seq[0]
def val(k):return json.loads(read(k))
web=rows('smoke.jsonl')
def pick(t):return [r for r in web if r['tag']==t]
def only(t):return single(pick(t))
lease=val('lease.json')
id='windstars.base.network.constellation-1'
launcher=val('launcher.json')
assert lease['attempts']==1 and lease['exclusive'] and lease['started'] and lease['exit']==2 and 'HOLD'in lease['result']
assert lease['driver']==sha(read('smoke.mjs')) and lease['build']==sha(read('launcher.json'))
assert lease['candidate']==launcher['web']==only('boot')['web']
assert only('boot')['empty']and only('boot')['source']==launcher['source']and only('boot')['launcher']==launcher['launcher']
assert only('boot')['main']==val('build.json')['indexSHA']
assert only('opened')['fresh']and only('opened')['entry']and only('opened')['onlyExpected']
assert only('config')['coarse']and only('config')['loadedScript']=='./'+launcher['index']and 'SwiftShader'in only('config')['renderer']
assert only('closed')['closed']and only('closed')['disconnected'] and not any(only('closed')[k] for k in ('loadedErrors','observerFailure','exportsMade','nav','download','filePicker'))
assert not any(pick(k)for k in ('earned','complete','leg','closeIssue','observerFailure'))
assert only('hold')['call']=='smoke.mjs:211:9' and 'deep-equal'in only('hold')['reason']
assert read('smoke.mjs').decode().splitlines()[210].strip()=="assert.deepEqual(initial.visits,['windstars.base.network.constellation-1'])"
inputs=pick('input')
assert all(r['trusted'] and r['hit'] for r in inputs)
assert [r['event'] for r in inputs]==['keydown','keyup']+['pointerdown','pointerup','click']*2+['keydown','keyup','pointerdown','pointerup','click']
taps=[r['control']for r in inputs if r['event']=='click']
assert taps==['L+2',id,'wayNavigate']
assert all(r['device']=='touch' for r in inputs if r['event'].startswith('pointer')or r['event']=='click')
assert [e['control']for e in inputs if e['event']=='keydown']==['KeyM']*2
assert all(e['p']and not e['disabled']for e in pick('target'))and len(pick('target'))==3
assert only('panel')['expanded']and only('panel')['heading']=='浮光观星岛 · 云环逐隼'and '看金隼穿环'in only('panel')['buttons'][0]
q=only('save')
assert q['stage']=='landed'and q['layer']=='L+2'and q['region']=='windstars.base.network.spire'and q['schema']==2
assert q['visits']==q['items']==q['quests']==q['stars']==[] and q['unlocked']==['windstars.base.site.meadow']
f=pick('frame')
assert f[0]['level'].startswith('L0')and math.dist(f[0]['p'],[0,18.298,115])<.13
assert all(r['webgl']and r['ready']and r['ground']and not r['busy']and r['capsule']=='true'and r['health']=='100%'for r in f)
assert all(r['guard']==[7784,5,2]and r['buffers']==[True,True]and r['closeBoth']and r['solver']==[r['n'],r['n'],0] and not r['unsafe']for r in f)
assert all(r['quality']==2 and not r['adaptive']and r['actor']==[65,28] and r['viewport']==[844,390,844,390,1]and min(r['drawn'])>0 for r in f)
prior,after,opened=f[-3:]
assert (prior['n'],after['n'],opened['n'])==(60,61,61)and prior['open']and not after['open']and opened['open']
assert after['toast']=='浮光港 · L+2'and after['anim']=='idle'and after['p']==opened['p']and after['level'].startswith('L+2')
assert math.dist(after['p'],[207,122.14,-170.55])<.001

control=rows('order.jsonl')
assert control[0]['event']=='startup'and control[0]['storage']=={'keys':[]}and control[-1]['event']=='exit'
assert control[0]['pin']['manifest']==launcher['web']and control[0]['pin']['source']==launcher['source']
text=read('four.mjs').split(b'async function play(){')[0]+read('marker-tail.mjs')
assert sha(text)==control[0]['pin']['driver']
collect=list(map(json.loads,lzma.decompress(read('collect.jsonl.xz')).splitlines()))
assert control[0]['entryObserved']==collect[0]['entryObserved']
ph=[r for r in control if r['event']=='phase']
assert [x['name']for x in ph]==['immediate','map-open','map-held','after-fixed-steps','cancel']
assert [x['steps']for x in ph]==[19,19,19,25,31]
assert [r['open']for r in ph]==[False,True,True,False,False]
assert ph[0]['storage']==ph[1]['storage']==ph[2]['storage']
assert all(r['storage']['visits']==[]for r in ph[:3])
assert all(r['storage']['visits']==[id]for r in ph[3:])
assert control[-1]['storage']['visits']==[id]
for r in ph:
 assert all(q[k]==r['storage'][k]for k in ('keys','mirror','stars','quests','items','unlocked','region','layer'))
cs=[r for r in control if r['event']=='sample']
assert all(r['restored']==r['n']and not r['fallback'] and not r['bypass']and r['locked'] and r['buffers']==[True,True]and r['q']==2 and r['ground'] for r in cs)
assert [r['n']for r in cs if r['label']=='paused-atlas']==[19,19]
assert all(math.dist(r['p'],after['p'])<.001 for r in cs if r['label']=='paused-atlas')
resume=single([r for r in cs if r['label']=='resume-gameplay'])
assert resume['toast']=='已点亮 · 浮光港  L+2'and '白花穗'in resume['hint']
buttons=[r['control']for r in control if r['event']=='button']
assert buttons.count(id)==buttons.count('看金隼穿环')==buttons.count('结束观隼指引')==1
# Check the corrected predicate against existing records only. Never open a browser or execute the rest of the test.
with tempfile.TemporaryDirectory() as folder:
 p=Path(folder)/'future.mjs'
 orig=d/'smoke.mjs'
 subprocess.run(['patch','--batch','--fuzz=0','-s','-o',p,orig],input=read('wait-for-port.patch'),check=True)
 js=p.read_text()
 fixedHash=sha(p.read_bytes())
 assert fixedHash=='d1862eb1cf2f1930af888e3adc60c58d76c0da4f52db70d3b372f01788625a80'
 assert [r for r in js.splitlines()if 'assert'in r]==[r for r in orig.read_text().splitlines()if 'assert'in r]
 subprocess.run(['node','--check',p],check=True)
 assert subprocess.check_output(['patch','--batch','--fuzz=0','-R','-s','-o','-',p],input=read('wait-for-port.patch'))==orig.read_bytes()
 fn=js[js.index('const home='):js.index('const uid=')]
 sample=[(after,prior['n']),(opened,prior['n']),(dict(resume,open=False),18)]
 fn+='\nconsole.log(JSON.stringify('+json.dumps(sample)+'.map(([f,n])=>litPort(f,n))))'
 tested=json.loads(subprocess.check_output(['node','--input-type=module'],input=fn.encode()))
 assert tested==[False,False,True]
report=dict(Chromium=dict(status='HOLD',oneAttempt=True,web=launcher['web'],actualEntry=only('opened')['entry'],renderer=only('config')['renderer'],frameSteps=[r['n']for r in f],taps=taps,trustedEvents=len(inputs),panel=only('panel')['heading'],savedRegion=q['region'],visits=q['visits'],openedMapAfterMs=inputs[8]['ms']-after['ms'],heldUntil=only('hold'),closed=True,walkQuizAndNote='NOT RUN'),
 independentCPU=dict(steps=[r['steps']for r in ph],visits=[r['storage']['visits']for r in ph],markerAfterResume=resume['toast'],gameplayRouteRepeated=False),
 nextDriver=dict(sha=fixedHash,syntax='OK',allAssertionsRetained=True,predicateOnOldWebLandingThenOpenThenIndependentCpuResume=tested,web='NOT RUN'))
print(json.dumps(report,indent=1,ensure_ascii=False))
