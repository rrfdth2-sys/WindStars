"""Only the 14 directions in the separately compiled ramp preview. No train test attributed here."""
from pathlib import Path
import json,hashlib,sys,lzma,math
from itertools import pairwise,groupby
if not __debug__:raise SystemExit('Python assertions must be enabled')
here=Path(__file__).resolve().parent
def sha(b):return hashlib.sha256(b).hexdigest()
def read(name):return (here/name).read_bytes()
def get(name):return json.loads(read(name))
def span(xs):return [min(xs),max(xs)]
def rows(blob):return list(map(json.loads,blob.splitlines()))
def stream(kind,prefix=''):
 v=get(prefix+'streams.json')[kind]
 parts=[]
 for c in v['chunks']:
  x=read(c['file'])
  assert len(x)==c['bytes']and sha(x)==c['sha']
  b=lzma.decompress(x)
  assert sha(b)==c['rawSHA'] and len(b)==c['size'] and len(b.splitlines())==c['rows']
  fi=b.splitlines()
  assert json.loads(fi[0])['n']==c['lo'] and json.loads(fi[-1])['n']==c['hi']
  parts.append(b)
 b=b''.join(parts)
 assert len(b)==v['bytes']and sha(b)==v['sha']and len(b.splitlines())==v['rows']
 return b
def rangeSteps(rr,start,end):return [r for r in rr if start<=r['n']<=end]
def transitions(seq,func):
 return [[next(g)['n'],k]for k,g in groupby(seq,func)]
def pose(q):return {k:q[k]for k in ('n','p','phase','ground','cap','busy','station','car','keys','out')}

assert not sys.flags.optimize
manifest=get('back-build.json')
source=get('back-source.json')
report=get('return-module.json')
assert manifest['source']==source['source']=='5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219'
assert sha(read('return.patch'))==source['patch']=='f9a8d1f8ea089c2dcdf8add7ba11c618519494d81bc1dcbe00c7ca68312c6f04'
assert source['reverted']==source['oldSource']==get('identity.json')['source']and source['duplicateRefused']and source['otherIdentical']==876
assert manifest['typecheck']and manifest['entries']==101 and manifest['identicalAssets']==70 and not manifest['flagsAdded']
assert manifest['manifest']=='781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62'
assert sha(read('run.py'))=='161a2337787e587c2adc008bc8f3a0290f1cb64143938ac4dc925e4b9e2a7788'
raw={}
if len(sys.argv)!=1:assert len(sys.argv)==3 and sys.argv[1]=='--raw'
for kind in ['trip','frames','physics']:
 raw[kind]=stream(kind,'ramp-')if len(sys.argv)==1 else (Path(sys.argv[2])/(kind+'.jsonl')).read_bytes()
 assert raw[kind].endswith(b'\n')
events,frames,steps=[rows(raw[k])for k in ['trip','frames','physics']]
end=len(steps)
def of(t):return [q for q in events if q['event']==t]
def one(t):
 q,=of(t)
 return q
a=one('new');finish=one('closed');p=a['pin']
assert events[0]==a and a['before']=={'keys':[]} and not a['n']
assert p['source']==manifest['source']and p['web']==manifest['manifest']and p['indexSHA']==manifest['indexSHA']
assert p['driver']=='ca579c7490eddd7ab57257dee29c993560707eb01967aacab191789fe206c07b'
assert p['launcher']=='d80771d1c5162fb889d9e0a7697550d57b5469fa93fca1988b1d77b53a1bf6ce'
assert events[-1]==finish and finish['steps']==sha(raw['physics']) and finish['samples']==sha(raw['frames'])
assert finish['checks']==1 and finish['retries']==len(of('retry')) and not finish['errors'] and finish['stepCount']==finish['n']==end
assert finish['frames']==len(frames) and end==len(frames)*6+1
saved=finish['storage']
assert not saved['stars'] and not saved['quests'] and not saved['items']
assert saved['visits']==['windstars.base.network.ore-lift-1']and saved['unlocked']==['windstars.base.site.meadow']
assert not of('failure') and not of('interruption')
assert [e['n']for e in steps]==list(range(1,end+1))
assert [v['n']for v in frames]==[n+(n>36)for n in range(6,end,6)]
assert all(r['n']<=s['n']for r,s in pairwise(events))
assert one('verified-settings')==dict(event='verified-settings',n=0,checks=1,q=2,adaptive=False)
assert all(not v['trusted']for v in events if 'trusted'in v)
assert not any(v['riding']or v['busy']or v['calling']or v['wet']or not v['cap']or v['coach']for v in steps)
assert all(v['step']==1/60 and v['hp']==100 and v['q']==2 and v['res']==1 and v['solver']==[v['n'],v['n'],0] and v['fallback']==['',0]and v['buffers']==[True,True] and v['guards']==[7784,5,2] for v in steps)
assert [(v['n'],v['origin'])for v in steps if v['origin']!='loop']==[(37,'map')]
assert all(math.dist(v['p'],u['p'])<.48 for u,v in pairwise(steps)if v['n']!=37)
for f in frames:
 n=f['n'];q=steps[n-1]
 assert math.dist(f['p'],q['p'])<.0001 and f['cap']and not f['busy']and not f['coach']and not f['driving']
 assert f['owner']=={k:q[k]for k in ('busy','riding','cap','calling')}
 assert f['q']==2 and not f['adaptive'] and f['bones']==65 and f['clips']==28
 assert f['phase']=='walk'and not f['board']and f['car'][0]=='m02.ridge-tide'and abs(f['car'][1]-1.8)<1e-6 and not f['car'][2]
 assert f['yard']['passenger']==frames[0]['yard']['passenger']and f['yard']['mine']==frames[0]['yard']['mine']and f['peers']==frames[0]['peers']
 assert f['port']==[True,'m02.ridge-link.run.end','m02.ridge-link.saddle.limit']
 assert f['buffers']==[True,True] and not f['yard']['routeGrant']and all(f['closed'])and len(f['closed'])==6
assert one('keydown')['code']==one('keyup')['code']=='KeyM'
assert [q['key']for q in of('press')]==['windstars.base.network.ore-lift-1','map','navigation','home']
cmd='\n'.join(v['line']for v in of('command'))+'\n'
assert cmd==read('route.txt').decode().split('\nrequest\n')[0].replace('directions slope','observe auto-ramp')+'\nfinish\n'
assert sha(cmd.encode())==p['commands']
assert all(w['remain']<=w['tol']+.075 and w['start']<w['n'] for w in of('walk'))
fingers=[]
for finger,seq in groupby(of('stick'),lambda v:v['id']):
 x=list(seq)
 assert x[0]['type']=='pointerdown' and x[-1]['type']=='pointerup' and all(v['type']=='pointermove'for v in x[1:-1])
 assert all(math.hypot(v['x'],v['z'])<=.96 for v in x)
 assert any(w['start']<=x[0]['n']<x[-1]['n']<=w['n']for w in of('walk'))
 fingers.append(finger)
assert len(fingers)==len(set(fingers))and fingers
menu=one('menu');guide=one('guide');k=menu['n']
assert k==2851 and menu['panel']and len(menu['choices'])==1 and '返回松岭南站'in menu['choices'][0]
assert guide['enabled']and guide['label']=='home'and guide['place']=='platform'and guide['before']=='返回松岭南站 · 地图 → 步行导航'
assert guide['toast']=='步行指引 · 返回松岭南站'
origin=next(f for f in frames if f['n']==k)
assert origin['layer']=='L+1'and origin['yard']['floor']and 'passenger'in origin['offers']and origin['hint']==guide['before']
assert all(q['ground']for q in steps[k-1:])
finishHint='已到松岭南站 · 请留在站台内'
arrive=next(f for f in frames if f['toast']==finishHint)
enabled=next(f for f in frames if 'call'in f['keys'])
disabled=next(f for f in frames if f['pad'])
assert disabled['n']<arrive['n']<enabled['n']<=end
walk=[f for f in frames if k<f['n']<arrive['n']]
assert all(f['hint'][:1]in '↑↗→↘↓↙←↖' and '偏离' not in f['hint']for f in walk)
directions=transitions(walk,lambda f:f['hint'].split(' · ')[0][2:])
assert [v[1]for v in directions]==[v['label']for v in report['hints']]and len(directions)==14
assert all(f['pad']==[['等候站稳',True,False]]and not f['keys'] for f in frames if disabled['n']<=f['n']<enabled['n'])
assert all(f['pad']==[['召唤潮汐矿车',False,True]]and f['keys']==['call']and f['service']=='m02.ridge-tide' for f in frames if f['n']>=enabled['n'])
assert frames[-1]['ground']and frames[-1]['t']['arm']=='brake' and frames[-1]['layer']=='L0'
xz=sum(math.dist(a['p'][::2],b['p'][::2])for a,b in pairwise(steps[k-1:]))
assert 119<xz<121
# Independent 878 data are read only for the A/B comparison below.
before=get('summary.json')
orig=rows(stream('physics'))[:3199]
assert before['web']==source['oldWeb'] and not before['walk']['silverMenu']['choices']
assert all(l['p']==r['p']and l['ground']==r['ground']for l,r in zip(orig,steps[:3199],strict=True))
assert len(orig)==3199 and '流灯茶棚'in before['walk']['startHint']
loss=[q['n'] for q in steps if not q['ground']]
print(json.dumps(dict(scope='independent native CPU only',walk='PASS',endToEndRail='NOT RUN',trustedBrowser='NOT RUN',phone='NOT RUN',fps='NOT RUN',
 source=p['source'],web=p['web'],pin=p,initial=a['before'],commands=len(of('command')),buttons=of('press'),pointers=len(fingers),stickEvents=len(of('stick')),
 steps=end,frames=len(frames),last=pose(frames[-1]),mapSolves=[37],menu=menu,guide=guide,segmentStarts=directions,fullGuidedFrames=len(walk),arrival=arrive['n'],toast=finishHint,
 firstDisabled=disabled['n'],firstAvailable=enabled['n'],distanceXZ=xz,comparison=dict(sameStepPositionsAndContact=len(orig),old=before['walk']['startHint'],candidate=guide['before']),
 awards={k:saved[k]for k in ['stars','quests','items','visits','unlocked']},contactLoss=loss,strictAllSteps='FAIL'if loss else'PASS',strictGuided='PASS',oldGuard=frames[-1]['port'],ended=True,sha256={k:sha(v)for k,v in raw.items()}),indent=1,ensure_ascii=False))
