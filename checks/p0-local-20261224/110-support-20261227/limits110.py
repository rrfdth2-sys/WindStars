"""Retain the first strict loss-of-top assertion and its incomplete ledger, separately from the later controlled pair."""
from audit110 import read,sha,digest,emit
from pathlib import Path
import sys
d=Path(sys.argv[1])/'initial-top-only'
a=read(d/'complete.local.json')
q=a['fault110'];first=q['events'][0]
assert a['state']=='HOLD' and 'first.phase' in a['error'] and q['tick']==1142
assert first['support']['revoked']==1 and first['support']['omitted']==q['priorOmitted']
assert first['heads'][0]==288 and first['v']>0 and first['s']>q['beforeS']
assert len(q['events'])==7 and all(t['support']['omitted']==q['priorOmitted'] and not t['door'] for t in q['events'])
raw=b''.join(p.read_bytes() for p in sorted(d.glob('steps-*.local.jsonl')))
n=len(raw.splitlines())
assert n==1140 and a['ticks']==1148
emit('limits',dict(status=a['state'],assertion="single disabled top alone must trigger hold",assertionMet=False,
    originalLabel=q['mode'],retainedLabel='initial-top-only',disabled=1,first=q['tick'],beforeOmitted=q['priorOmitted'],
    afterOmitted=first['support']['omitted'],revoked=first['support']['revoked'],checks=first['heads'],
    firstDeltaM=first['s']-q['beforeS'],firstSpeed=first['v'],after7M=q['events'][-1]['s']-q['beforeS'],events=len(q['events']),
    readback=dict(driver=digest(d/'yard.mjs'),scenario=digest(d/'scenarios-original.py'),partialLedger=sha(raw),complete=digest(d/'complete.local.json'),
                  partialRows=n,ticks=a['ticks'],finalCheckpoint=False),
    use="Diagnostic only. Excluded from timing. Controlled head-A/B test checks the real steel hit separately."))

