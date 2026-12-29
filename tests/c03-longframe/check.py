"""Read-only, standard-library audit of the archived Four D scheduling tests."""
import gzip
import hashlib
import json
import math
from pathlib import Path

if not __debug__:
    raise RuntimeError('Run without -O')
t = Path(__file__).resolve().parent
root = t.parents[1]
p = root/'checks/c03-longframe-20261229'
def obj(name):
    return json.loads((p/(name+'.json')).read_bytes())
def sha(b):
    return hashlib.sha256(b).hexdigest()
def rows(d,label):
    return [r for r in d['rows'] if r['phase']==label]
def stage(d,label):
    return next(s for s in d['stages'] if s['label']==label)
def inputs(d):
    return [(e['phase'],e['args']) for e in d['events']]
def strike_steps(d):
    return [b['n'] for a,b in zip(d['rows'],d['rows'][1:]) if a['strike']>0>=b['strike']]

index, src, build, proof = [obj(k) for k in ['index','source','receipt','entry-diff']]
assert index['prior']['rates']==[[10,25,0],[15,38,0],[20,51,0],[30,77,0],[60,155,0],[120,310,0]]
assert index['prior']['contacts']==[14,37,64,101]
assert src['reverse']==src['parent']=='701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
assert src['source']==build['source']=='4b4d6c91aa8a58e07e40954b98c419afa43ede81d619cbd92213dd57706e30c1'
assert (src['files'],src['unchanged'],src['pins'])==(857,854,83)
assert src['rejectedDoubleApply'] and set(src['updatedPins'])=={'src/main.ts','src/game.ts'}
patch=(root/'forge/c03-longframe/TapAim.patch').read_bytes()
assert sha(patch)==src['patch']=='6156632da1daa0205ac38e5668f0db414022c72ebd588a54d36cdfed07903f5e'
assert set(src['changed'])=={line[6:] for line in patch.decode().splitlines() if line.startswith('+++ b/')}=={'src/main.ts','src/game.ts','tools/m04-69.mjs'}
assert proof['stock']['hash']=='bf383c5cfcbd12ac3dd0f2dbbd9b0dbdcc51cd4c96ea43790ea5467bacfa6105'
assert proof['modified']['hash']=='bddde18ad93b764c3e08cdd99c6e3e1746dcbbc0c162200c135bc29c407fde16'
assert proof['modified']['scrubbed']==proof['stock']['scrubbed']
assert build['verified']=='OK 101 '+build['web'] and build['typecheck']
assert (build['static'],build['webByteDelta'],build['storage'],build['rejected'],build['chunks'],build['reachable'])==(70,529,30,6,29,29)
assert len(build['mounts'])==7 and set(build['mounts'].values())=={1}
assert build['staticDigest']=='b2997732e85a4262860b20f54244222073d1f97d52fcbb3eb4178c9ba604e091'
assert (p/'render-status.log').read_text().strip()=='HOLD shared renderer busy. Web NOT RUN.'
prior=gzip.decompress((p.parent/'c03-input-20261229/web-D.json.gz').read_bytes())
assert sha(prior)=='91368b336efd3c10adc6f6996612ad16327af1ed52cfc2143488592b4d22d17d'
web=json.loads(prior)
assert web['variant']=='D' and not web['failure'] and not web['errors'] and web['start']['quality']==2
assert len(web['events'])==31 and all(e['trusted'] and e['source']=='touch' for e in web['events'])
for k,n in [('attack',978),('Q',1098)]:
    hits=[e for e in web['events'] if e['step']==n and e['control']==k]
    assert [e['type'] for e in hits]==['pointerdown','pointerup','lostpointercapture']
    assert all(e['anim']=='swim' for e in hits)
assert all(b['step']-a['step']==6 for a,b in zip(web['rows'],web['rows'][1:]))
samples={}
for case,desc in index['native'].items():
    variant,profile=case.split('-',1)
    raw=gzip.decompress((p/(case+'.json.gz')).read_bytes())
    assert sha(raw)==desc['raw']
    d=samples[case]=json.loads(raw)
    c=d['config']
    assert c['profile']==profile and d['initial']==19630
    assert c['block']=='c140dc80df6cbcd83a4411decf8f45b9d78f7246dcb82ce5b169a6a3cbb86f48'
    assert c['main']==src['changed']['src/main.ts'][int(variant=='TapAim')]
    assert c['game']==src['changed']['src/game.ts'][int(variant=='TapAim')]
    # Include the final line separator used in the original assembled host.
    code=(t/'timeline.mjs').read_text()+'\n'
    assert sha(code.encode())==c['timeline']
    if profile.startswith('q-') or profile=='steer':
        marker=" if(config.profile==='limits'){"
        inc='steer.inc' if profile=='steer' else 'first-q.inc'
        code=code.replace(marker,(t/inc).read_text().rstrip()+marker)
    assert sha(code.encode())==desc['schedule']
    assert len(d['rows'])==desc['steps'] and len(d['events'])==desc['events'] and len(d['frames'])==desc['displays']
    for i,r in enumerate(d['rows'],1):
        assert i==r['solver']==r['n'] and r['buffers']==[True,True]
    n=ms=0
    acc=0.0
    for f in d['frames']:
        assert f['from']==n and f['now']==ms+f['ms']
        ms=f['now']
        assert f['dt']==min(0.1,f['ms']/1000) and f['ms']>0
        acc+=f['dt']
        while acc>=1/60:
            acc-=1/60
            n+=1
        assert n==f['n']==f['fixed'] and acc==f['acc'] and n-f['from']<=6
    assert n==len(d['rows'])
    for ev in d['events']:
        assert ev['at']==stage(d,ev['phase'])['origin']+ev['args'][0]
        assert ev['n']==max([0]+[f['n'] for f in d['frames'] if f['now']<ev['at']])
    for s in d['stages']:
        a,b=s['initial'],s['endStep']
        assert a['p']==d['rows'][a['n']-1]['p'] and b['p']==d['rows'][b['n']-1]['p']
        assert [y-x for x,y in zip(a['p'],b['p'])]==s['delta']
    if profile!='steer':
        assert all(not e['headingActive'] for e in d['events'] if e['args'][1] in ('Q','dodge') and e['args'][3]=='down')
assert sum(len(d['events']) for d in samples.values())==373
assert len(samples)==11 and sum(len(d['rows']) for d in samples.values())==2648
for profile in ('split','limits','stall','steer','q-stall'):
    base,trial=[samples[v+'-'+profile] for v in ('D','TapAim')]
    assert base['frames']==trial['frames'] and inputs(base)==inputs(trial)
    if profile in ('split','limits'):
        for key in ('events','rows','stages'):
            assert base[key]==trial[key]
    else:
        changes={k for k in base['rows'][0] if any(a[k]!=b[k] for a,b in zip(base['rows'],trial['rows']))}
        assert changes==({'p','v','look'} if profile=='steer' else {'p','v','facing','look'})
        assert all(a['at']==b['at'] and a['n']==b['n'] for a,b in zip(base['events'],trial['events']))
split,old,new=[samples[k] for k in ('D-split','D-stall','TapAim-stall')]
assert inputs(split)==inputs(old)==inputs(new)
assert [f['ms'] for f in old['frames'] if f['ms']>100]==[350,600,200,511,245,405,290]
assert len(split['rows'])==306 and len(samples['D-limits']['rows'])==423
assert samples['D-limits']['rows'][-1]['hp']==89
for k in ('sideDodge','sideQ'):
    assert stage(split,k)['delta']==stage(new,k)['delta']
    assert [r['p'] for r in rows(split,k)]==[r['p'] for r in rows(new,k)]
assert rows(old,'sideDodge')[0]['look']==[0,0,-1] and rows(new,'sideDodge')[0]['look']==[1,0,0]
assert stage(new,'sideDodge')['endStep']['facing']==stage(old,'sideDodge')['endStep']['facing']==0
assert stage(split,'sideDodge')['endStep']['facing']!=0
for d in (split,old,new):
    assert strike_steps(d)==[124,212]
    assert rows(d,'tapJump')[0]['anim']=='jump' and rows(d,'tapSword')[0]['anim']=='slash1'
    after=stage(d,'release')['endStep']
    assert after['hold']==-1 and after['attackOwner'] is None and after['stickId']==-1
    assert not (after['up'] or after['down'] or after['pointers'] or after['queue'])
    assert after['yaw']==-.425 and after['pitch']==.115
    cam=stage(d,'camera')['endStep']
    assert (cam['yaw'],cam['distance'],cam['pointers'])==(0,5.49,0)
assert rows(split,'nudge')[0]['stickX']==1 and all(r['stickX']==0 for d in (old,new) for r in rows(d,'nudge'))
q0,q1,q2=[samples[k] for k in ('D-q-split','D-q-stall','TapAim-q-stall')]
assert inputs(q0)==inputs(q1)==inputs(q2)
assert q0['rows'][:60]==q1['rows'][:60]==q2['rows'][:60]
assert rows(q1,'firstQ')[0]['look']==[0,0,-1] and rows(q2,'firstQ')[0]['look']==rows(q0,'firstQ')[0]['look']
assert rows(q2,'firstQ')[0]['look'][0]==-1 and rows(q2,'firstQ')[0]['facing']==math.pi/2
assert [r['p'] for r in q0['rows']]==[r['p'] for r in q2['rows']]
assert all(strike_steps(d)==[82] for d in (q0,q1,q2))
a,b=samples['D-steer'],samples['TapAim-steer']
assert a['rows'][:76]==b['rows'][:76]
assert all(rows(d,'panDodge')[0]['heading']==-.15 for d in (a,b))
x,y=[rows(d,'panDodge')[0]['look'] for d in (a,b)]
assert math.isclose(sum(i*j for i,j in zip(x,y)),0,abs_tol=1e-14)
assert x[2]<0<y[0]
for k,ds in [('sideDodge',[split,old,new]),('firstQ',[q0,q1,q2]),('panDodge',[a,b])]:
    print(k,[[round(v,6) for v in stage(d,k)['delta'][::2]] for d in ds])
print('Verified 11 native traces, 2648 fixed steps and 373 scheduled events. Web NOT RUN. HOLD.')
