"""Check the isolated entry evidence and recompute the archived intervals, with no engine or browser."""
import hashlib,json,runpy,sys
from pathlib import Path
assert __debug__
here=Path(__file__).resolve().parent
source=Path(sys.argv[1]).resolve()if len(sys.argv)>1 else here.parent/'p0-mirror-arrival-20261230'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def get(name):return json.loads((here/name).read_bytes())
names=set()
for line in (here/'SHA256SUMS').read_text().splitlines():
    digest,name=line.split('  ')
    assert name not in names and Path(name).name==name and sha(here/name)==digest
    names.add(name)
assert names==set('README.zh-CN.md boundaries.json entry.json reconcile.py prepare.py touch.mjs.in once.sh reduce.py verify.py'.split())
assert sha(source/'web.mjs')=='04d09f6de55f8d96102b3c516943f902b8411eb0b2d44b92ab2e6bb2517aa208'
assert sha(source/'arrival.py')=='5a5e6bce250b72738adf5430a00920f8c6423cbaa09c8e21b4080952d1af9aee'
r=runpy.run_path(str(here/'reconcile.py'))['reconstruct'](source)
assert get('boundaries.json')==r
a,b=r['workRows'];assert a['workUs']==1359177 and a['nextIntervalUs']==1360495 and a['nextIntervalMinusWorkUs']==1318
assert a['outsideSimAndSubmitUs']==1109914 and a['workPartsUs']['untimedBeforeSubmit']==1109910
assert b['workUs']==99332 and b['nextIntervalUs']==99577
assert r['firstMinusSecondWorkUs']==1259845 and r['firstMinusSecondPartsUs']['untimedBeforeSubmit']==1104287
o=get('entry.json');old=json.loads((source/'evidence.json').read_bytes())
assert o['attempts']==1 and o['candidate']==old['web']['inMemoryEntrySHA256'] and o['apk']==old['input']['apkSHA256']
assert not any(o[k]for k in ('device','hardware','packageCreated','worldChanges','candidateChanges','syncReadback'))
assert o['driver']=='b5866575fb8a628150fe1c224fd10d27007b69b02a8eac4e6aeaf6cf662132cb'
runner=(here/'once.sh').read_text()
assert runner.count('flock -n -E 73 ')==runner.count('timeout --kill-after=15s 250s')==1
assert (here/'touch.mjs.in').read_text().count("await tap('#destinations ")==1
assert o['web']=='HOLD_ORDINARY_STOP_UNVERIFIED' and o['release']=='HOLD'
assert not o['secondAttempt'] and not o['nativeExportVerified']
if o['arrivalEntry']=='VERIFIED_ONCE_SOFTWARE_ONLY':
    assert o['exit']==1 and o['entryLoads']==1 and o['pageErrors']==0 and o['terminalStage']=='ordinary'
    assert o['before']['swift'] and o['before']['fresh'] and o['before']['offline'] and o['before']['pins']
    assert not o['before']['fallback']and o['before']['quality']==2 and not o['before']['adaptive']
    assert o['after']['pins']and not o['after']['fallback'] and o['after']['grounded'] and o['after']['mapClosed']and o['after']['stopped']
    assert o['trusted']and o['targetStepDelta']==1 and o['touchOrder'].count('target')==1
    assert o['touchOrder'][:6]==['map','arm','layer','target','export','collapse']
    assert o['touchOrder'][6:]==['ordinary']*(1+int(o['ordinary']['manualStop']))
    assert o['control']['initial']=='false' and o['control']['height']>=44
    s=o['selected'];l=o['legacy']
    for e in (s,l):
        assert e['bothReaders'] and e['quality']==[2,2]and e['canvas']==[800,400]and e['scale']==e['dpr']==1 and e['bytes']<=2097152
    assert s['mode']=='arrival'and s['status']=='complete'and s['reason']=='window-complete'
    assert s['firstIndex']==0 and s['firstRecorded'] and s['n']>0 and s['first']['usesAnchor']and s['first']['allFields']
    assert s['frameSteps']==s['fixed']==s['solverCalls'] and s['accepted']
    assert s['confirmSteps']==1 and s['originExpected']and s['destinationExpected'] and s['standingMarked']
    assert s['fixedByRow']==[0,6,6,6] and sum(s['fixedByRow'])==s['frameSteps']==18
    assert s['standingRows']==[1,3] and s['stampPredatesConfirmEnd']and s['entryAfterConfirmEnd']and s['keptHigh']and s['keptView']
    assert s['allDrawn']and s['first']['draw']>0 and s['first']['tri']>0
    assert all(o['noPort'][k]for k in ('revealed','selected','noPort','equal','parsed'))
    assert s['sha256']==o['noPort']['sha']and l['sha256']==o['ordinary']['sha']and l['mode']=='legacy'
    fault=o['manualStopCheck']
    assert o['ordinary']['manualStop'] and not fault['assertionPassed']
    assert fault['driverExpected']=='cancelled' and l['status']==fault['observed']=='complete' and l['n']==5
    assert fault['capturedTapGapUs']==11156500 and fault['firstHandlerEndToNextTapUs']>fault['nominalUs']==10000000
    assert fault['reportedWindowUs']==10944300 and fault['reportedSteps']==30
else:
    raise AssertionError('missing isolated arrival evidence')
print('OK',len(names),'digests, recomputed',a['workUs'],'us of',a['nextIntervalUs'],'us;',o['web'],'one attempt, no device.')
