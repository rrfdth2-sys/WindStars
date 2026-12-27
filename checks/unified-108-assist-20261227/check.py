"""Read-only recheck from a Git checkout, Python 3.10+, no game or network needed."""
from pathlib import Path
from hashlib import sha1
from copy import deepcopy
import sys,json
from native import h,j,save,audit as native
from web import audit as browser,one
from timing import sweep
if not __debug__:raise RuntimeError('enable assertions')
here=Path(__file__).resolve().parent
prev=here.parent/'unified-103-stop57-20261227'
geom=here.parent/'unified-101-stop55-20261227/geometry.json'
def blob(p):
    raw=p.read_bytes()
    return sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()

def verify():
    pins={
        "checks/unified-101-stop55-20261227/geometry.json": "6ee0e6e8ea1ef099eaed7a5f291eec9d8ce6b2a8",
        "checks/unified-103-stop57-20261227/build.json": "15a77046e00cd18e67e7da12ca879121156934b6",
        "checks/unified-103-stop57-20261227/touch.json": "d03737c9d62a606da01053f3368795569eb61550",
        "checks/unified-103-stop57-20261227/scope.json": "f05c6c317deeb129bc7382f25900f9b18c7ab8af",
        "checks/unified-103-stop57-20261227/touch-1.tsv": "3fb99af91b5f3678b5778a11bef32762c81838d8",
        "checks/unified-103-stop57-20261227/touch-2.tsv": "972f2d9f2f037cbc6583a0fa05ee0b9bdd8502b5",
        "checks/unified-103-stop57-20261227/touch-3.tsv": "beef1099483010738dae81849d5280d97bc09659",
        "checks/unified-103-stop57-20261227/touch-4.tsv": "523aef5db08ed489b6832c576907381fa4ec6100"
    }
    for path,hash_ in pins.items():assert blob(here.parent.parent/path)==hash_,path
    upstream=j(here/'upstream.json')
    assert len(upstream)==9 and all(q['ref']=='7310308a10c8249d77dec1e48e71d0f444754ebd' for q in upstream)
    receipts=[('2096e114f4bd8ea025e1ad9c7368600f1d507ae8',6),('d6594b91a9ac8ccb3090f1f010cf8d4f9cf6ee0f',15)]
    retained=0
    for i,(ref,count) in enumerate(receipts,1):
        receipt=j(here/f'stage{i}-readback.json')
        assert receipt['ref']==ref and len(receipt['files'])==count and receipt['branch']=='feature/unified-108-assist-20261227'
        for f in receipt['files']:
            assert f['exact']
            if Path(f['path']).name not in {'README.zh-CN.md','DEVELOPMENT_PROGRESS.md'}:
                assert blob(here.parent.parent/f['path'])==f['blob'],f
                retained+=1
    old=j(prev/'build.json');origin=j(prev/'scope.json')
    build,reverse,scope,drivers,moving=[j(here/(name+'.json')) for name in ['build','reverse','scope','drivers','moving']]
    assert build['tsc'] and scope['exact108'] and reverse['exactReverse'] and not build['exactReverse']
    assert build['patch']==reverse['patch']==h(here/'assist.patch')
    assert build['baseSource']==scope['original108']==old['source']==reverse['source']
    assert build['reference']==scope['originalWeb108']==old['web']==reverse['web']
    assert scope['original103']==old['baseSource'] and scope['originalWeb103']==old['baseWeb']
    assert old['launcher']==reverse['launcher'] and build['launcher']!=old['launcher']
    assert build['web']==scope['web'] and build['source']==scope['source']
    assert build['uiCSS']==scope['style105'] and scope['deliveredZip']==build['uiZip'] and build['uiBytes']==435
    assert build['model']==scope['preservedModel'] and build['observed']['hooks']==scope['observations']
    assert scope['tourHash']==origin['tour']['sha256'] and scope['unchangedBlocks']['guards']==origin['unchangedSafety']['ready']
    assert scope['style53']==origin['sameSource']['src/style.css'] and scope['unchangedChecks']==len(origin['sameSource'])==35
    assert scope['unchangedDryStep']==moving['source']==origin['previous57']['dryStep']
    assert len(moving['records'])==8
    for case in moving['records']:
        blocked=case['name'] in ['incoming','crosses-within-one-step','pending-target','near-edge']
        assert case['allowed']==case['reversed']==(not blocked)
    assert scope['addedTrackM']==0 and scope['wrongDirectionsRejected']==2 and scope['verifiedLaunchers']==3
    assert scope['exactFilesReversed']==854 and scope['identicalRuntime']==17 and scope['exactWebReversed']==101
    assert scope['unmodifiedGameSources']==852 and scope['normalizedUnchangedWeb']==100 and scope['lockUpdates']==1
    assert build['contentChanges']==['assets/m02-dual-entry.js'] and reverse['contentChanges']==[]
    assert set(build['sourceDiff'])=={'src/cartography/m02-world-ride.ts','tools/m04-69.mjs'}
    assert build['sourceDiff']=={k:v[::-1] for k,v in reverse['sourceDiff'].items()}
    for key in ['observed','flags','effective','model','runtime','runtimeSha256','uiCSS','uiBytes','uiZip','lockEntries','versions','privateGround']:
        assert build[key]==old[key]==reverse[key],key
    for out in [old,build,reverse]:
        assert out['status']=='PASS' and out['verified']=='OK 101 '+out['web']
    n=j(here/'native.json');w=j(here/'touch.json')
    assert n['adapter']==drivers['host.mjs'] and h(here/'native.mjs')==drivers['native.mjs']
    na=native(here,n);wa=browser(here,prev,geom,w);times=sweep(here)
    assert na==j(here/'native-audit.json') and wa==j(here/'web-audit.json') and times==j(here/'timing.json')
    assert n['stats']['web']==w['web']==build['web'] and n['stats']['source']==w['source']==build['source']
    assert len(na['runs'])==4 and len(na['aborts'])==5 and wa['touchEvents']==24 and wa['legacy']==6
    assert wa['stopM']==times['measuredStopM'] and wa['clickStep']-wa['releaseStep']==times['actualDelay']
    assert wa['leadSteps']==66 and wa['frames']==506 and wa['fixed']==wa['solves']==3036
    assert wa['manualMaxDifference']==0 and wa['legacyManualSamples']==268
    assert wa['distanceToTargetM']>5 and abs(wa['errorMM'])<20
    rejected=[]
    def reject(name,base,fn,edit):
        obj=deepcopy(base)
        edit(obj)
        assert obj!=base,name
        try:fn(obj)
        except AssertionError:rejected.append(name)
        else:raise AssertionError('mutation accepted: '+name)
    def event(case,field,value):
        reject(case+'-'+field,n,lambda o:native(here,o),lambda o:o['events'][case].__setitem__(o['sampleFields'].index(field),value))
    for c,f,v in [('fast-park','s',80.030182),('middle-click','chosen',.5),('slow-park','rev',2),
        ('reverse-park','exit',False),('cancel-next','trial','取消试停'),('brake-next','arm','power'),
        ('blur-stop','v',.1),('weather-refuse','exit',True),('obstacle-next','block',None),
        ('blocked-landing','exit',True),('late-weather','rev',2),('reverse-zero','v',.04),
        ('manual-too-late','trial','辅助试停'),('auto-start','target',None),('platform-exit','grounded',False)]:
        event(c,f,v)
    def bad(name,edit):reject(name,w,lambda o:browser(here,prev,geom,o),edit)
    def clicked(o):return one(o['inputs'],'click','trial')
    def evt(o,name):return next(q for q in o['events'] if q['name']==name)
    bad('other-web',lambda o:o.update(web=old['web']))
    bad('wrong-launcher',lambda o:o.update(launcher=old['launcher']))
    bad('second-start',lambda o:o['session'].update(starts=2))
    bad('synthetic-click',lambda o:clicked(o).__setitem__(3,False))
    bad('duplicate-click',lambda o:o['inputs'].insert(9,clicked(o)))
    bad('missed-button',lambda o:clicked(o).__setitem__(6,2))
    bad('late-click',lambda o:clicked(o).__setitem__(0,1896))
    bad('missing-exit',lambda o:o['inputs'].remove(one(o['inputs'],'click','exit')))
    bad('moved-seat',lambda o:evt(o,'back-in-seat')['actor'].__setitem__(0,0))
    bad('false-station',lambda o:evt(o,'stopped0').update(station='fake'))
    bad('unavailable-landing',lambda o:evt(o,'ground').update(board=False))
    bad('no-walk',lambda o:o.update(farHorizontal=0))
    bad('reboard-too-far',lambda o:o.update(returnError=1))
    bad('lost-cabin',lambda o:o['environment'].update(cabin85=False))
    bad('wrong-viewport',lambda o:o['environment'].update(viewport=[390,844]))
    bad('lost-solve',lambda o:o['summary'].update(solves=3035))
    bad('legacy-write',lambda o:o['closedLog'].update(legacyOverwrites=1))
    bad('wrong-hud',lambda o:o.update(labelHash='wrong'))
    bad('changed-trace',lambda o:o['frames'].update({'touch-3.tsv':'wrong'}))
    return dict(status='PASS',scope='One optional approach, one session. No general release.',
        source=build['source'],web=build['web'],inheritedBlobs=len(pins),unchangedStageBlobs=retained,
        nativeSteps=na['steps'],webFrames=wa['frames'],webSteps=wa['fixed'],realTrialClicks=1,
        measuredStop=wa['stopM'],exploreHorizontalM=wa['horizontalM'],returned=True,
        dryTimingOnly=times['modeledDelays'],rejectedMutations=len(rejected),mutations=rejected,
        android='NOT RUN',human='NOT RUN',arbitraryStops='HOLD',release='HOLD')
if __name__=='__main__':
    result=verify()
    if sys.argv[1:]==['record']:save(here/'check.json',result)
    else:assert result==j(here/'check.json')
    print(json.dumps(result,ensure_ascii=False,indent=2))
