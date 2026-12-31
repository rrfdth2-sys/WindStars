"""Pre-flight estimate from the prior real Web route and the latest slower lodge window."""
import pathlib,json,sys,gzip,base64,hashlib
assert __debug__
old,tower=[pathlib.Path(s)for s in sys.argv[1:]]
sha=lambda b:hashlib.sha256(b).hexdigest()
raw=gzip.decompress(base64.b64decode((old/'web.jsonl.gz.b64.00').read_bytes()))
assert sha(raw)=='b0426f9ca60acbfd6620e372824960d11d7c6b7f210f9fe2831a4b3ea0358403'
frames={q['step']:q['wall']for q in map(json.loads,raw.splitlines())if q['kind']=='frame'}
s=json.loads((tower/'result.json').read_bytes())
q=s['doorInterruption'];now=q['current']
assert now['porchToClickStepCount']==78 and round(now['pageMsPerStepInThisWindow'])==1789
assert sha((tower/'receipt.json.xz').read_bytes())=='cf1c8f213d0a66a4aff447e009e39ce136806a2221899ff91185fcb17499cfd6'
rate=now['pageMsPerStepInThisWindow']
est=lambda step:round((now['porchMs']+(step-163)*rate)/1000,3)
# Prior full step counts assumed despite the shorter stick path in this test.
assert est(427)+135<1056
print(json.dumps(dict(source=sha(raw),previousObservedMs={k:frames[k] for k in (54,133,307,427,493,511)},towerRaw=sha((tower/'receipt.json.xz').read_bytes()),towerResult=sha((tower/'result.json').read_bytes()),towerRunS=s['elapsedS'],porchThroughStep=163,porchMs=now['porchMs'],towerApproximatePageMsPerStep=rate,towerWaitFailureMs=q['driverWaitMs'],towerLast12StepsOnly=True,estimatingWithPriorCountsS={k:est(k) for k in (307,427,493,511)},captureAndQueueAllowanceS=135,cleanupReserveS=79,maximumSessionS=1135,scope='One isolated high-quality world, real touch input through rise, return if time allows. Timing estimate only. No FPS.'),indent=1))
