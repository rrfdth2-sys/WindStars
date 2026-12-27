"""Verify the published native and post-run summaries against the frozen B1 evidence, without running a game."""
from pathlib import Path
from hashlib import sha256
import json,sys
if not __debug__:raise RuntimeError('requires assertions')
root=Path(__file__).resolve().parent
def read(name):return json.loads((root/name).read_bytes())
def digest(path):return sha256(path.read_bytes()).hexdigest()
file=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'unified-69-8385-20261227/comparison.json'
assert digest(file)=='cb7b6db4c5c090bf750189d537576e1968c9aa1075dda906f1f683a908e65a9e'
comparison=json.loads(file.read_bytes())
[prior]=[x for x in comparison['runs'] if x['name']=='B1']
build=read('build.json');n=read('native.json');post=read('postflight.json')
assert n['status']=='PASS_NATIVE_SAME_SOURCE' and post['status']=='PASS_PRIVATE_INPUT_AND_OUTPUT_RECHECK'
assert post['nativeDigest']==digest(root/'native.json')
assert n['originalSource']==comparison['stage']==prior['pins']['source']==read('reverse.json')['source']
assert n['source']==build['source']==post['builds']['candidate']['source']
assert n['web']==build['web'] and n['defines']==build['effective']==54
assert n['originalRaw']==prior['raw'] and n['verifiedOriginalSummary']==prior['summarySHA']
assert n['originalDriver']==prior['pins']['driver'] and n['quality']==2 and n['manifestVerified']
assert n['parts']==prior['parts']==112 and len(n['clicks'])==13
assert n['inputCount']==prior['requests']==95 and prior['controlSteps']==n['steps']==n['solves']==post['nativeSteps']==5063
assert n['allOtherFieldsSame'] and n['excludedComparisonFields']==['time']
assert n['motion']==prior['player'] and n['coach']==prior['coach']
assert n['walkingSteps']==prior['walk']==n['ground']==prior['ground']==n['computed']==prior['controller']==1919
assert n['legacyEveryStep']==post['nativeLegacy']==8 and n['newKeysOnly']==2
assert n['integrity']==prior['integrity'] and n['stepProbes']==prior['perf']
assert n['integrity']['active']==[106,106] and not n['integrity']['full'] and not n['integrity']['guardFallbacks']
assert n['trips']['lockedTicks']==n['integrity']['locked']==2194
assert abs(n['trips']['occupiedM']-37.4785797)<1e-6 and n['trips']['same'] and n['trips']['unchangedMine']
assert n['stepProbes']['cabin']['checks']==2197 and not n['stepProbes']['cabin']['failure']
assert n['stepProbes']['motion']['starts']==n['stepProbes']['motion']['ends']==3
assert sum(x['probes'] for x in n['support'].values())==prior['probes']==26
for k,start in [('outside-ramp',466),('ramp-out',4712)]:
    skin=n['support'][k]['top']
    assert [a['n'] for a in skin]==list(range(start,start+4))
    assert all(a['skin'] and a['face'] and a['edgeMargin']>.009 and abs(a['gap']-.012)<.0005 for a in skin)
phases=post['nativePhases']
assert [1589,'outbound','seated',False] in phases and [2685,'east','seated',False] in phases
assert [3783,'docked','seated',True] in phases and [3813,'docked','walk',True] in phases
assert len(post['nativeMarkers'])==prior['identicalEvents']==34 and post['nativeMarkers']['ordinary-reload']==4981
assert post['nativeMarkers']['jump-landed']==5063 and post['stationChecks']['eastExitBlocked']
assert post['stationChecks']['reloadHorizontalErrorM']<.01 and n['exitPanelHidden'] and n['finalGround'] and not n['publicRoute']
assert post['rawReportsRecomputed'] and len(n['mutationsRejected'])==post['nativeRejections']==11
assert post['originalZip']==read('source.json')['archive'] and post['retainedModel']==build['model']
for name,proof in post['webSessions'].items():
    assert proof['digest']==digest(root/(name+'.json')) and proof['framesDigest']==digest(root/(name+'.tsv'))
    summary=read(name+'.json')
    assert summary['source']==n['source'] and summary['metrics']['web']==n['web']
    assert len(summary['negativeChecks'])==proof['denied'] and proof['legacy']==6
for key,path in [('candidate','build.json'),('reverse','reverse.json')]:
    rec=read(path)
    assert post['builds'][key]['verified']=='OK 101 '+rec['web']
    assert post['builds'][key]['files']==853 and post['builds'][key]['runtime']==17
print('PASS',n['steps'],'native steps,',n['trips']['lockedTicks'],'sealed,',len(post['webSessions']),'Web summaries')
