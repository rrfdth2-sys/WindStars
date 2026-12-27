"""Read published build and rollback identities. No game, private archive or live browser required."""
from pathlib import Path
from hashlib import sha1,sha256
from math import dist,hypot,floor
import csv,json,sys
if not __debug__:raise RuntimeError('assertions required')
here=Path(__file__).resolve().parent
def j(path):return json.loads(path.read_bytes())
def h(path):return sha256(path.read_bytes()).hexdigest()
def blob(path):
    b=path.read_bytes()
    return sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def check(up,ui,history,observer):
    inputs=j(here/'upstream.json')
    static={v.name:v for v in [up,ui,history,observer]};count=0
    assert len(inputs)==25
    for pin in inputs:
        p=pin['path'].split('/')
        if len(p)>1 and p[1] in static:
            assert blob(static[p[1]]/p[-1])==pin['blob'],p[-1]
            count+=1
    assert count==19
    old=j(up/'build.json');package=j(ui/'zip.json');readback=j(ui/'readback.json')
    now=j(here/'build.json');back=j(here/'reverse.json');scope=j(here/'scope.json')
    assert now['sourceFiles']==back['sourceFiles']==854 and now['unmodified']==851
    assert old['source']==now['baseSource']==back['source']==back['baseSource']
    assert old['web']==now['baseWeb']==back['rawWeb']
    assert now['reference']==back['web']==package['changed']['web.manifest.json'][1]
    assert now['uiZip']==back['uiZip']==package['sha256']==readback['sha256']
    assert now['uiCSS']==back['uiCSS']==h(ui/'walk.css')==readback['CSS']
    assert now['uiBytes']==back['uiBytes']==435 and now['tsc']
    assert back['exactReverse'] and back['verified']==package['verified']
    assert back['launcher']==package['changed']['play.mjs'][1]
    assert back['changedSource']==back['contentDiff']=={} and back['unchangedByPath']==101 and not back['contentChanges']
    assert old['observed']==back['observed']==now['observed']
    assert old['runtimeSha256']==back['runtimeSha256']==now['runtimeSha256'] and old['model']==back['model']==now['model']
    assert back['patch']==now['patch']=='bd6cea48ce09b4021b3dc22a9d43df6843c96b402e7802f9f80d2210aae78030'
    assert now['delta']==back['delta'] and now['lockPatch']==back['lockPatch']
    assert now['unchanged96']==back['unchanged96']==j(up/'source.json')['archive96']
    assert len(scope['sameSource'])==35 and scope['normalizedStable']==100 and len(scope['unchangedSafety'])==4
    assert scope['tour']==j(up/'preserved.json')['tour']
    assert scope['previous57']['dryStep']==now['changedSource']['src/cartography/m02-dry-step.ts']
    assert scope['previous57']['ride']==now['changedSource']['src/cartography/m02-world-ride.ts']
    assert now['contentChanges']==[scope['onlyChangedAfterHUD']] and now['unchangedByPath']==86
    for name in ['stage1-readback.json','stage2-readback.json']:
        read=j(here/name)
        assert len(read['ref'])==40 and all(r['exact'] for r in read['files'])
        for record in read['files']:
            key=Path(record['path']).name
            if key not in ['README.zh-CN.md','DEVELOPMENT_PROGRESS.md']:
                assert blob(here/key)==record['blob'],key
    post=j(here/'postflight.json')
    assert post['status']=='PASS' and post['exactSource'] and post['sourceFilesReversed']==854
    assert post['original96']==now['unchanged96'] and post['original103']==j(up/'zip-receipt.json')['sha256']
    assert post['withDeliveredCSS']==now['uiZip'] and post['exactOriginalWeb']==old['web'] and post['exactDeliveredWeb']==back['web']
    assert post['archivedEntryFilesComparedPerVersion']==120 and post['archiveRuntimeFiles']==17 and post['archiveWebFiles']==101
    assert post['windowHunks']==9 and post['lockHunks']==2 and post['rejectedWrongPatchDirections']==2
    assert post['rejectedDisposableCopies']==['missing-delivered-CSS','stale-103-rail-entry']
    assert post['unmodifiedLaunchersVerified']==3 and post['rawFilesVerified']==3 and post['privateCaptureHashesVerified']==6
    assert now['observed']['mainVisits']==1 and now['observed']['chunks']==now['observed']['reachable']==29
    assert all(x==1 for group in ['hooks','mounts','owners'] for x in now['observed'][group].values())
    assert now['observed']['storageTests']==30 and now['observed']['rejectedBeforeRead']==6
    audit=j(here/'audit.json');touch=j(here/'touch.json');geometry=j(up/'geometry.json')
    assert post['observedHereM']==audit['station'] and len(touch['inputs'])==40
    assert abs(post['deltaTo56MM']-1000*abs(post['observedHereM']-post['old56RefusalM']))<1e-8
    assert abs(post['deltaToSurveyMM']-1000*abs(post['observedHereM']-post['nearestSurveyM']))<1e-8
    assert audit['status']==touch['status']=='PASS' and touch['web']==now['web']
    assert audit['frames']==touch['summary']['count'] and audit['fixed']==audit['solves']==touch['summary']['fixed']
    assert audit['prompts']['driverCue']<audit['prompts']['brake']<audit['prompts']['firstReady']<audit['prompts']['exitClick']
    assert 78.32<=audit['station']<80.76 and 77<audit['refusalAt']<78.32
    assert audit['reboardDistance']<.18 and audit['walkM']>=3 and touch['farHorizontal']>=3
    assert len(audit['rejected'])>=28 and audit['oldKeys']==6
    events={v['name']:v for v in touch['events']}
    seat=events['back-in-seat']['actor'];refused=events['adjacent-refused']['actor']
    tangent=[(x-y)/(audit['station']-audit['refusalAt']) for x,y in zip(seat,refused)]
    assert abs(hypot(*tangent)-1)<1e-7 and abs(tangent[1])<1e-7
    assert dist(seat,[v+(audit['station']-geometry['s'])*d for v,d in zip(geometry['seat'],tangent)])<1e-7
    left=[tangent[2],0,-tangent[0]]
    target=[v+.20*d+3.15*l for v,d,l in zip(seat,tangent,left)]
    foot=audit['out']['foot'];err=hypot(target[0]-foot[0],target[2]-foot[2])
    assert err<1e-7
    chunk=lambda point:[floor(point[i]/32) for i in (0,2)]
    assert chunk(foot)==chunk(seat)==[1,-3]
    assert events['stable0']['actor']==seat and events['final-park']['actor']==refused
    frames={}
    for name,digest in touch['frames'].items():
        assert h(here/name)==digest
        for row in csv.DictReader((here/name).read_text().splitlines(),delimiter='\t'):
            n=int(row['step']);assert n not in frames
            frames[n]=row
    assert len(frames)==audit['frames']
    def predict(n,delay):
        sample=frames[n];s,v=float(sample['s']),float(sample['v'])
        assert sample['command']=='DRIVE' and v>0 and sample['arm']=='power'
        for step in range(1,151):
            f=max(0,min(1,(step-delay)/60/.23))
            v=max(0,v-(.19+.072*v+2.35*f)/60)
            s+=v/60
            if v==0:return s
        raise AssertionError('no stop')
    cue=audit['prompts']['firstCue'];release=audit['prompts']['release']
    previous=cue-int(frames[cue]['fixed'])
    assert predict(previous,0)<78.62<=predict(cue,0)
    firstBrake=[e for e in touch['inputs'] if e[2]=='brake' and e[0]<events['stable0']['step']]
    assert [e[1] for e in firstBrake]==['pointerdown','pointerup','click']
    actual=firstBrake[-1][0]-release
    assert actual==12 and release-cue==12
    assert abs(predict(release,actual)-audit['station'])<1e-8
    grid=[dict(delaySteps=d,modelM=predict(release,d),measured=d==actual) for d in (0,6,12,18,24,30,36,37,42)]
    # Hold the observed release fixed and vary only its coast-to-click delay.
    assert 78.32<=predict(release,24)<80.76 and 80.76<=predict(release,36)<=81.04<predict(release,37)
    assert all(not (frames[q]['busy']=='1' or frames[q]['board']=='1') for q in frames if events['explore-rest']['step']<=q<=touch['walkHUD']['step'])
    result=dict(status='PASS',publishedAncestorBlobs=count,matchedSource=back['source'],matchedWeb=back['web'],
        unchangedAfterReverse=back['unchangedByPath'],observedSeatChunk=chunk(seat),observedLandingChunk=chunk(foot),
        refusedSeatChunk=chunk(refused),horizontalAnchorErrorM=err,belowOldLowerM=80.76-audit['station'],
        firstTouchDurationMS=firstBrake[1][8]-firstBrake[0][8],firstCueEstimate=predict(cue,0),precedingFrameEstimate=predict(previous,0),
        heldReleaseStep=release,coastSensitivity=grid,coastNote='Only 12 steps measured. Flat-track estimates beyond the measured click cannot authorize a transfer.',
        belowNewLowerAtRefusalM=78.32-audit['refusalAt'],safety='Chunk identifiers here are reconstructed from XYZ. No new world query or permission.')
    print(json.dumps(result,indent=2))
    return result
if __name__=='__main__':
    if len(sys.argv)==1:args=[here.parent/v for v in ['unified-101-stop55-20261227','unified-103-entry-20261227','unified-96-speed53-20261227','unified-69-8385-20261227']]
    else:args=[Path(x).resolve() for x in sys.argv[1:]]
    result=check(*args)
    if (here/'check.json').exists():assert result==j(here/'check.json')
