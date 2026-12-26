"""Offline cross-version comparisons. No launch, storage or game access."""
from pathlib import Path
import json, math, sys
root=Path(__file__).resolve().parent
assert not sys.flags.optimize
def load(k):return json.loads((root/(k+'.json')).read_bytes())
def paired(a,b):return list(zip(a,b,strict=True))
a,b=[load('dash'+x) for x in ['62','65']]
assert a['segments']==b['segments'] and len(a['rows'])==len(b['rows'])==70
cols='label i steps owner active scan reused full reads draw tri ground anim action metres rise'.split()
assert all(u[k]==v[k] for u,v in paired(a['rows'],b['rows']) for k in cols)
assert set(v['serial']-u['serial'] for u,v in paired(a['rows'],b['rows']))=={1}
assert a['compare']==b['compare'] and a['compare']['samePrefix']
for x in [a,b]:
    assert x['betweenSteps']==246 and x['repeatOffset']==.165 and x['repeatHeight']==-.04
    assert sum(r['steps'] for r in x['rows'])==420
    for label in ['first','repeat']:
        rr=[r for r in x['rows'] if r['label']==label]
        assert all(r['ground'] and r['anim']=='lunge' and r['steps']==6 for r in rr[:3])
        assert [r['active'] for r in rr[:3]]==[106,1181,2119]
        delta=3 if x['version']=='62' else 1
        assert [r['added'] for r in rr]==[0,0,(delta if label=='first' else 0)]+[0]*17
        gaps=[r['nextRAF'] for r in rr]
        print(x['version'],label,'third (sim, Rapier, submit, CPU, following interval)',*[rr[2][k] for k in ['sim','rapier','render','cpu','nextRAF']])
        print('sum, P95, max, above 250ms, above 500ms',round(sum(gaps),1),sorted(gaps)[18],max(gaps),sum(g>250 for g in gaps),sum(g>500 for g in gaps))
for v in ['62','65']:
    x=load('turn'+v);f=x['frames'];m=x['moves'];t=x['timing']
    pre=[r[6] for r in f[:m[0][2]] if r[6] is not None]
    print(v,'pre, first frame previous interval, ready>issued, ready>cold end',max(pre),pre[-1],round(t['inputIssued']-t['ready'],1),round(t['firstLapNext']-t['ready'],1))
    for i in (0,1,2,6):
        row=m[i]
        programs=[k for k in x['programs'] if k[7]==row[2]]
        done=[k for k in programs if k[6] is not None and k[6]<k[8]-k[9]]
        print(v,row[1],'first uses, before issued, before first read, draw, tri',len(programs),sum(k[6]<t['inputIssued'] for k in done),len(done),row[12],row[13])
print('Cross-version checks passed for this sample.')
