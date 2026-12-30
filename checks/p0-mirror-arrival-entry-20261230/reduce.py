"""Reduce only the single cloud run. Never touch a renderer or publish a raw capture."""
from pathlib import Path
import hashlib,json,runpy,sys
assert __debug__
job,prior,pairs,overlay,mobile=[Path(p).resolve()for p in sys.argv[1:6]]
w=job/'web'
def digest(file):return hashlib.sha256(file.read_bytes()).hexdigest()
def read(file):return json.loads(file.read_bytes())
assert (w/'attempt').is_dir()
assert digest(job/'entry.mjs')=='b5866575fb8a628150fe1c224fd10d27007b69b02a8eac4e6aeaf6cf662132cb'
assert digest(prior/'arrival.py')=='5a5e6bce250b72738adf5430a00920f8c6423cbaa09c8e21b4080952d1af9aee'
assert digest(prior/'web.mjs')=='04d09f6de55f8d96102b3c516943f902b8411eb0b2d44b92ab2e6bb2517aa208'
assert digest(prior/'evidence.json')=='678c39e6ae6aa0747a34210ef7fa731c6aa83f0c982d7ceb06075853bdc8f9f6'
p=read(prior/'evidence.json')
assert digest(mobile/'verify-download/WindStars-127K-Mirror-Perf-1.apk')==p['input']['apkSHA256']
assert all(digest(overlay/name)==v for name,v in read(prior/'overlay.json')['patched'].items())
assert all(digest(mobile/'coach'/name)==v for name,v in read(prior/'overlay.json')['pins'].items())
candidate=p['web']['inMemoryEntrySHA256']
assert (job/'preflight.log').read_text().strip().split()[-1]==candidate
new=runpy.run_path(str(prior/'arrival.py'));old=new['legacy'](pairs/'pairs.py')
code=int((w/'exit').read_text())
o=read(w/'observed.json')if(w/'observed.json').exists()else {}
result={'attempts':1,'exit':code,'startUTC':(w/'start').read_text().strip(),'endUTC':(w/'end').read_text().strip(),
 'driver':digest(job/'entry.mjs'),'candidate':candidate,'apk':p['input']['apkSHA256'],'device':False,'hardware':False,
 'terminalStage':o.get('stage'),'browserVersion':o.get('version'),'entryLoads':o.get('entryLoads',0),
 'assetsRead':o.get('assets',0),'unknownRequests':o.get('unknown'),'pageErrors':o.get('errors'),
 'web':('HOLD_BUSY'if code==73 else 'HOLD_TIMEOUT'if code in (124,137)or b'Timeout' in (w/'test.log').read_bytes()else 'HOLD_FAILED'),
 'packageCreated':False,'worldChanges':False,'candidateChanges':False,'syncReadback':False}
if o:
    assert o['candidate']==candidate and o['original']==p['input']['entrySHA256'] and o['apk']==result['apk']
    assert not o['clockChanged'] and not o['resolutionChanged']
    if o.get('before'):
        b=o['before'];result['before']={k:b[k]for k in ('swift','offline','fresh','quality','adaptive','size','dpr','history','pins','steps')}
        result['before']['fallback']=bool(b['fallback'])
    for k in ('control','after','noPort','ordinary'):
        if k in o:result[k]=o[k]
    clicks=o.get('events',[])
    keys={'map':'map','ws-arrival':'arm','L-1':'layer','windstars.base.strata.crystal':'target','ws-perf-export':'export','ws-perf-hide':'collapse','ws-full-perf-run':'ordinary'}
    result['trusted']=bool(clicks) and all(e['trusted'] for e in clicks)
    result['touchOrder']=[keys[e['id']]for e in clicks if e['phase']=='before']
    target=[e for e in clicks if e['id']=='windstars.base.strata.crystal']
    if len(target)==2:
        result['targetStepDelta']=target[1]['steps']-target[0]['steps']
        result['targetOuterUs']=round((target[1]['at']-target[0]['at'])*1000)
if code==73:
    assert not o and not (w/'test.log').stat().st_size
def parse(name):
    raw=new['sized'](w/name)
    v=old['analyze'](raw);a=new['analyze'](raw,old);r=json.loads(raw)
    assert v['n']==a['n']==len(r['frames']) and a['status']==v['status']
    assert a['gpu']==v['gpu']=='unknown'
    return dict(bytes=len(raw),sha256=digest(w/name),mode=a['mode'],status=a['status'],n=a['n'],
        bothReaders=True,quality=a['quality'],scale=a['finalScale'],dpr=a['finalDPR'],canvas=a['finalCanvas']),a,r
if (w/'selected.json').exists():
    assert (w/'web-arrival.json').read_bytes()==(w/'selected.json').read_bytes()
    safe,a,r=parse('selected.json');t=r['arrival']
    safe.update(reason=a['reason'],prior=len(t['priorWorld']),paused=len(t['paused']),unpaired=a['unpaired'],
        firstIndex=t.get('firstRAF',{}).get('index'),confirmSteps=t['confirm']['steps'],accepted=t['confirm']['outcome']=='accepted',
        originExpected=r['first']['region']=='风语草原',destinationExpected=r['last']['region']=='辉晶洞窟'and r['last']['layer']=='L-1',
        standingMarked='settled'in a,firstRecorded='first'in a,frameSteps=a['steps'],fixed=a['fixed'],solverCalls=a['solverCalls'],
        allDrawn=all(f['draw']>0 and f['tri']>0 for f in r['frames']),windowMs=round(a['durationMs'],3))
    if safe['n']>0:
        f=r['frames'][0]
        safe['first']={'intervalPositive':f['raf']>0,'usesAnchor':f['rafAt']-t['anchorRaf']==f['raf'],'draw':f['draw'],'tri':f['tri'],
                       'fixed':f['fixed'],'steps':f['steps'],'solverCalls':f['solverCalls'],'allFields':all(k in f for k in
                       ('xyz','rafAt','enteredAt','frameAt','renderAt','frame','sim','rapier','solver','queryStep','queryOther','render','standing'))}
    safe['stampPredatesConfirmEnd']=bool(t.get('firstRAF'))and t['firstRAF']['rafAt']<t['confirm']['end']
    safe['entryAfterConfirmEnd']=bool(t.get('firstRAF'))and t['firstRAF']['enteredAt']>=t['confirm']['end']
    safe['fixedByRow']=[f['fixed']for f in r['frames']]
    safe['standingRows']=[t['settled']['from'],t['settled']['through']]if 'settled' in t else None
    safe['keptHigh']=all(x['quality']==2 and not x['adaptive']for x in [r['first'],r['last']]+[x['place']for x in t['changes']])
    safe['keptView']=all(x['dpr']==x['renderScale']==1 and x['resolution']==[800,400]for x in [t['view']]+[x['view']for x in t['changes']])
    result['selected']=safe
if (w/'ordinary.json').exists():
    safe,a,r=parse('ordinary.json');result['legacy']=safe
# Retain the observed failure, including the exact expectation in the unmodified trial driver.
assert code==1 and not o['done']and o['stage']=='ordinary'
log=(w/'test.log').read_text()
assert "assert(old.status===(o.ordinary.manualStop?'cancelled':'complete'))" in log and 'ERR_ASSERTION' in log
assert o['errors']==0 and o['entryLoads']==1 and result['targetStepDelta']==1 and result['trusted']
assert result['touchOrder']==['map','arm','layer','target','export','collapse','ordinary','ordinary']
assert all(result['before'][k]for k in ('swift','fresh','offline','pins'))and not result['before']['fallback']
assert o['control']['initial']=='false' and o['after']['mapClosed']and o['after']['stopped']
assert o['after']['pins']and not o['after']['fallback']and o['after']['grounded']
assert all(o['noPort'][k]for k in ('noPort','revealed','selected','equal','parsed'))
z=result['selected'];assert z['firstIndex']==0 and z['n']>=1 and z['firstRecorded']and z['first']['usesAnchor']
assert z['frameSteps']==z['fixed']==z['solverCalls'] and z['accepted']and z['confirmSteps']==1 and z['originExpected']and z['destinationExpected']
assert z['allDrawn']and z['first']['allFields']and z['mode']=='arrival'and z['status']=='complete' and z['standingMarked']
assert z['sha256']==result['noPort']['sha']and result['legacy']['sha256']==result['ordinary']['sha']
assert result['legacy']['mode']=='legacy' and result['legacy']['status']=='complete'and o['ordinary']['manualStop']
for k in ('selected','legacy'):
    assert result[k]['quality']==[2,2]and result[k]['dpr']==result[k]['scale']==1 and result[k]['canvas']==[800,400]
runs=[e for e in clicks if e['id']=='ws-full-perf-run']
assert [e['phase'] for e in runs]==['before','after','before','after']
def dt(i,j):return round(1000*(runs[j]['at']-runs[i]['at']))
ordinary=read(w/'ordinary.json')
assert dt(1,2)>ordinary['captureMs']*1000
assert ordinary['status']=='complete' and 'mode'not in ordinary and 'arrival' not in ordinary
result['manualStopCheck']={'driverExpected':'cancelled','observed':ordinary['status'],'assertionPassed':False,
  'nominalUs':ordinary['captureMs']*1000,'capturedTapGapUs':dt(0,2),'firstHandlerEndToNextTapUs':dt(1,2),
  'reportedWindowUs':round(1000*ordinary['stats']['elapsedMs']),'whichRunCompleted':'not identifiable',
  'stepCounterAtTaps':[runs[0]['steps'],runs[2]['steps']],'reportedSteps':sum(f['steps']for f in ordinary['frames']),
  'reason':'Second trusted click reached the handler outside the original nominal window. No proof of in-window manual stop.'}
result['web']='HOLD_ORDINARY_STOP_UNVERIFIED'
result['arrivalEntry']='VERIFIED_ONCE_SOFTWARE_ONLY'
result['release']='HOLD'
result['nativeExportVerified']=False
result['secondAttempt']=False
print(json.dumps(result,indent=2,allow_nan=False))
