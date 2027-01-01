"""Verify only public W02 receipts, plus optional user-supplied copies of both immutable ZIPs."""
from common import *
from package import verify,NAMES
from statistics import median
if len(sys.argv)not in(1,3):raise SystemExit('python3 -B verify.py [FULL_877_ZIP W02_DELTA_ZIP]')
def get(k):return load(HERE/(k+'.json'))
d,e,o,m,r,f,w,c,p,b=map(get,['derived','entry','ordering','mock','refusal','dom','windows','costs','package','readback'])
assert d['source']==e['source']==w['source']==p['source']==f['record']['source']==b['source']==SOURCE
assert d['raw']==f['exitChecks']['playerSHA']==e['player']==p['requiredPlayer']==RAW
assert d['observerBase']==b['independentObserver']==d['observerReversed']==A06
assert d['output']==e['web']==m['web']==r['restoredVerify']['web']==w['web']==p['web']==b['trace']==o['expected']==f['exitChecks']['web']
assert d['output']=='df0ae8ce603bb15ffccc67c020e5bd297dabf13fe4c8e64f4c6ae43341c0bd66'
assert d['actualPlayerFiles']==121 and d['playerZIP']==PZIP==b['player'] and d['oldZIP']==W01
assert d['sourceFiles']==877 and d['runtime']==RT and d['art']==ART and d['artIdentical']==70 and d['CSSUnchanged']
assert d['webFiles']==101==m['accepted'] and d['changed']==16 and d['identicalToPlayer']==85 and d['identicalToObserver']==99
assert d['version']==e['version']==f['record']['recorder']==REC and not d['recorderDefault'] and not d['gpuRequestedDefault']
assert not d['spansInstalled']and not d['gameplaySourceChanged'] and d['androidPortRemoved']
assert d['profile']==m['profile']==e['profile']==PROFILE and d['namespace']==PREFIX
assert o['initialExit']==1 and o['observed']!=o['expected'] and e['ok']and m['opened']==m['quit']==m['closed']==1
assert m['refused']==6 and m['offline']and m['chromiumSandbox']and m['high']==2 and not m['adaptive']
assert r['previousRejectedNew']and r['originalPlayerUnchanged']and len(r['rejected'])==12 and r['noProfileDuringRejections']
assert all(x['code']==1 for x in r['rejected'])
assert f['errors']==f['unexpectedRequests']==f['storage']['oldValueAccess']==0
assert f['storage']['untouched']and f['storage']['references']==26 and f['storage']['writes']==1
assert f['untrustedStartRejected']and not f['defaultRecording']and not f['defaultGPU']
assert f['settings']['closed']and f['settings']['index']==2 and not f['settings']['adaptive']
assert f['timer']['status']=='complete'and f['timer']['elapsedMs']>=10000 and f['timer']['observations']==2
assert f['download']['protectedDuplicate']and f['download']['failedDestinationPreserved']and f['download']['fallbackRevealed']
assert f['download']['written']==2 and f['download']['denied']==1 and f['afterBrowserCloseIdentical']
assert f['landing']['cancel']and f['landing']['manualStop']=='manual'
assert f['record']['rawSha256']==b['actualDOMRecord']and f['exitChecks']['measuredFPS']is None and b['actualDOMStatus']=='HOLD'
assert 'draw-buffer-unverified'in f['exitChecks']['issueList'] and 'test-fixture'in f['exitChecks']['issueList']
assert f['runtimeFragments']['recorder']==w['slice']==c['recorderSegments']['W02']
assert len(w['heldTests'])==10 and len(w['rejectTests'])==15 and w['exportedDeviceFPS']is None
assert w['heldCLI']==2 and w['wrongVersionCLI']==1 and w['issues']==['test-fixture'] and w['noResume']
q=w['window']
assert q['synthetic'] and q['callbacks']==125 and q['intervals']==124 and q['fixedSteps']==450 and q['meanFormulaMatched']
assert q['p95Ms']==q['longestMs']==200 and q['p50Ms']==50 and q['previousIndex']==3
assert q['sim']['p95']==1.5 and q['submission']['p95']==2 and q['gpu']['p95']is None and q['syntheticSimulationPerElapsedSecond']==.75
assert len(c['blocks'])==16
for k in ('W01','W02'):
 seq=[x for x in c['blocks']if x['kind']==k]
 assert len(seq)==8 and all(x['added']==([2,3,1] if k=='W02' else [0,1,0]) for x in seq)
 for which,n in [('active',400),('idle',2000),('start',1),('finish',1)]:
  for field in ('us','threadUs'):
   r0=median(t[which][field]/n for t in seq)
   assert abs(c['summary'][k][which][field]['median']-r0)<.000051
assert b['sameBytes'] and b['versionAttributesAgree'] and b['version']==0 and b['separateArchiveInodes']
assert b['independentSourceRebuildMatchesDelta']and b['originalsUnmodified']and b['inputInodesDistinct']
assert b['verifiedOriginalAndSidecar']and b['nonAsciiAndSpaces'] and b['archiveInFreshFolder'] and b['playerMemberFilesCompared']==123
assert b['actualWindows']==b['fullGame']=='NOT RUN' and b['hardwareFPS']is None and not b['apk']
assert b['bytes']==p['bytes']==96220 and b['body']==p['body'] and b['sha256']==p['sha256']=='e4f13621c08c1b26c3420956e1de42e6b1ee0f8f548a484a3b559603808838b5'
assert b['members']==p['members']==7 and set(p['files'])==NAMES and not p['fullGameIncluded']
assert p['files']['web.delta']==d['delta'] and p['files']['read-trace.mjs']==b['readerSHA']
assert all(p['files'][k]==dg for k,dg in e['locks'].items())
graph=p['cleanAndTrace']['graph']
assert graph['source']['normalizedGraph']==graph['trace']['normalizedGraph']and graph['trace']['linked']==graph['trace']['reachable']==29
assert graph['trace']['static']==114 and graph['trace']['dynamic']==25
print('OK: exact W02 identity, protected loading and isolated DOM. Synthetic reports excluded. Windows and hardware FPS NOT RUN.')
if len(sys.argv)==3:
 original,side=map(Path,sys.argv[1:])
 clean=prod(original)
 assert manifest(sub(clean,'web/'))==RAW and manifest(sub(clean,'runtime/'))==RT and h(side)==p['sha256']
 result=verify(side,p['files']['SHA256SUMS'])
 assert inv(result)==p['files']and manifest(result)==p['body']
 assert sha(compact(json.loads(result['identity.json'])['target']))==o['observed']
 canonical=[dict(name=v['name'],bytes=v['bytes'],sha256=v['sha256'])for v in json.loads(result['identity.json'])['target']]
 assert sha(compact(canonical))==o['expected']
 print('OK: sealed 877 + 7 W02 files, exact canonical manifest. No extraction or profile access.')
