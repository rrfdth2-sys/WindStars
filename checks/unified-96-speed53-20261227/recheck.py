"""Offline recheck of the public summaries only. No game, saved data, network or private logs needed."""
from pathlib import Path
import csv,hashlib,json,sys
from collections import Counter
from math import isclose
if not __debug__:raise RuntimeError('requires assertions')
root=Path(__file__).resolve().parent
def read(k):return json.loads((root/k).read_bytes())
def sha(k):return hashlib.sha256((root/k).read_bytes()).hexdigest()
src=read('source.json');build=read('build.json');reverse=read('reverse.json');gates=read('gates.json')
base='c16f9b67457dad59685f276dfc8d808086eacafcf01af9d2230f3d2b188ce83a'
assert build['web']=='f9a8542d362e46d64a28b9d1697fc024514d508d6a348353eda0964a1748e525'
assert build['source']==src['source']==gates['candidate']
assert build['files']==reverse['files']==reverse['unchangedByPath']==101
assert build['reference']==reverse['web']==base and reverse['exactReverse']
assert src['reference']==src['reverse']==reverse['source'] and src['sourceFiles']==853
assert len(src['merge'])==5 and src['unchanged']==848 and src['lockEntries']==71 and len(src['updatedPins'])==2
assert set(src['source52vs849']).isdisjoint(src['source96vs849'])
assert set(src['source53vs52'])=={'src/style.css'} and not src['intersect']
assert set(src['merge'])==set(src['source52vs849'])|set(src['source53vs52'])|{'tools/m04-69.mjs'}
for k,v in (src['source52vs849']|src['source53vs52']).items():assert src['merge'][k]==v
assert set(src['merge']).isdisjoint(gates['unchanged'])
assert build['model']==reverse['model']==src['model'] and build['static']==reverse['static']==70
assert build['runtime']==reverse['runtime']==17 and build['runtimeSha256']==reverse['runtimeSha256']
assert build['webBytes']-reverse['webBytes']==sum(gates['changedBytes'].values())==4468
assert build['contentChanges']==sorted(gates['changedBytes']) and not reverse['contentChanges']
assert build['unchangedByPath']+build['referencesOnly']+len(build['contentChanges'])==101
assert len(gates['wrapperDenials'])==3 and len(gates['buildLockDenials'])==5
a=reverse['observed'];b=build['observed']
assert b==a|{'flags':a['flags']|{src['addedFlag']:'1'},'effective':a['effective']|{'VITE_'+src['addedFlag']:'1'}}
assert len(b['flags'])==37 and len(b['effective'])==54
assert all(n==1 for values in [b['mounts'],b['owners'],b['hooks']] for n in values.values())
assert b['mainVisits']==b['m04Plugins']==1 and b['reachable']==b['chunks']==29
reg=read('regression.json');p=read('predicates.json')
assert reg['valid']==reg['deniedWhenLocked']==27 and len(p['excluded'])==12 and len(p['locked'])==14
def verify(name):
    doc=read(name+'.json');m=doc['metrics'];tab=name+'.tsv'
    assert doc['status']=='PASS' and doc['source']==src['source'] and sha(tab)==doc['framesSHA']
    assert m['web']==build['web'] and m['launcher']==build['launcher'] and m['fresh']
    assert m['environment']['offline'] and m['environment']['motion83'] and m['environment']['cabin85']
    assert m['environment']['controls']==[['m02-rail-controls',1],['',0],['',0]]
    assert not any(m[k] for k in ['pageErrors','blockers','fullFallbacks','lost','motion83OrCabin85Faults'])
    assert m['objects']==7784 and m['vehicles']==5 and m['lifts']==m['retainedBuffers']==2
    with (root/tab).open(encoding='utf8') as f:r=list(csv.DictReader(f,delimiter='\t'))
    assert len(r)==m['frames'] and sum(int(q['fixed']) for q in r)==m['fixed']==m['solves']
    assert all(q['fixed']==q['solves'] and int(q['active'])<7784 for q in r)
    assert Counter(q['active'] for q in r)==doc['activeHistogram']
    assert [min(int(q['active']) for q in r),max(int(q['active']) for q in r)]==m['active']
    gaps=[]
    for x,y in zip(r,r[1:]):
        seq,after,t,u,n=map(int,[x['serial'],y['serial'],x['step'],y['step'],y['fixed']])
        assert u>=t
        if after!=seq+1 or u-t!=n:gaps.append([seq,after,t,u,n])
    assert gaps==m['gaps']
    a={k['name']:k for k in doc['events']}
    assert all(g[2]>a['on-foot']['step'] for g in gaps)
    assert a['seated']['s']==a['low-set']['s']==3.6 and a['low-set']['v']==0
    assert a['coast']['command']=='COAST' and a['braking']['v']>0
    assert a['stopped']['s']==a['held']['s']==a['exit-refused']['s'] and a['stopped']['v']==0
    assert a['held']['step']-a['stopped']['step']>=24 and a['exit-refused']['revision']==1
    assert a['on-foot']['phase']=='walk' and a['on-foot']['revision']==2
    assert a['on-foot']['viewport']==a['seated']['viewport']==m['environment']['viewport']
    assert m['landing']['layer']=='L0' and m['landing']['sameRegion'] and m['landing']['savedError']<.09
    assert any(int(x['step'])==a['on-foot']['step'] and x['collider']==x['foot']=='1' for x in r)
    assert sum(q['phase']=='ride' for q in r)==m['rides']
    assert all(x['collider']=='0' for x in r if x['phase']=='ride')
    assert all(x['enabled']=='0' and x['value']=='0.5' for x in r if x['mode']=='AUTO' or x['trip'] in ['pause','run'])
    assert sum(q['mode']=='AUTO' for q in r)==m['auto']==m['homeAuto']+m['northAuto']
    assert sum(q['trip']=='pause' for q in r)==m['paused']
    drives=[q for q in r if q['enabled']=='1' and q['command']=='DRIVE']
    assert len(drives)==m['driveSamples'] and all(abs(float(q['v']))<=float(q['effective'])+.00001 for q in drives)
    assert [level['target'] for level in m['levels']]==[.5,1.8,3.1]
    for level in m['levels']:
        q=next(q for q in drives if int(q['step'])==level['at'])
        assert float(q['value'])==level['target'] and float(q['v'])==level['actual']
        assert isclose(float(q['limit']),level['limit'],abs_tol=1e-8)
        cap=min(level['limit'],level['target'])
        assert cap-.028<=level['actual']<=cap+.00001
    assert m['levels'][-1]['limit']==2.6
    inputs=doc['inputs']
    def clicks(label):return [q for q in inputs if q[1:5]==['click',label,True,'touch']]
    assert len(clicks('board'))==len(clicks('brake'))==1 and len(clicks('exit'))==2
    assert [q[5] for q in inputs if q[1:4]==['change','speed',True]]==[.5,1.8,3.1,.5]
    assert all(q[0]>a['on-foot']['step'] for q in clicks('ws-full-perf-run'))
    home='m02.silver-foothills.foot'
    assert len(clicks(home))==len(doc['returnByTouch'])==1+int(name=='narrow')
    for k,c in zip(doc['returnByTouch'],clicks(home)):
        assert c[-2:]==k['point'] and k['hits']==5 and k['press']<=c[0]==k['click']<k['arrival']
        segment=[q for q in r if k['click']<=int(q['step'])<=k['arrival'] and q['mode']=='AUTO' and q['target']==home]
        assert len(segment)==k['autoFrames'] and min(float(q['v']) for q in segment)==k['minSpeed']<-.55
        assert abs(k['endS']-3.6)<=.04 and k['endS']<k['startS']
    assert sum(k['autoFrames'] for k in doc['returnByTouch'])==m['homeAuto']
    if name=='narrow':
        assert doc['priorMiss']['hits']==1 and doc['priorMiss']['top']=='ws-full-perf-run'
        assert doc['hitsOfFive']['select-end']['map']==1 and doc['hitsOfFive']['manual-picker']['map']==5
        assert a['paused']['s']==a['pause-holds']['s'] and a['pause-holds']['step']-a['paused']['step']>=24
        assert a['cruise-run']['v']>0 and a['resumed']['v']>0 and a['cancelled']['v']==0 and a['cancelled']['enabled']
        assert len(clicks('确认巡航'))==2 and len(clicks('取消巡航'))==len(clicks('ws-full-perf-run'))==1
        assert all(x['fixed']=='0' for x in r if int(x['serial']) in m.get('settingsFreezeSerials',[]))
    else:
        assert all(x[3] for x in inputs) and m['settingsAtStart']==m['settingsAtEnd']
        assert m['settingsAtEnd']==dict(quality=0,adaptive=True,flow=True)
    old=doc['closedProfile']
    assert old['status']=='PASS' and old['originals']==len(old['unchanged'])==6 and old['candidateKeys']==2
    assert old['legacyOverwrites']==old['deletions']==0
    print(name,'PASS',len(r),'samples',m['fixed'],'observed solves',len(gaps),'sampling gaps')
    return old['unchanged']
if __name__=='__main__':
    names=sys.argv[1:] or ['narrow','wide']
    assert names and set(names)<={'narrow','wide'}
    assert len({tuple(verify(name)) for name in names})==1

