"""Independent paired timing re-read. Times are fixed-step costs, never rendered frame rates."""
from stage import *
from statistics import median
from math import isfinite
def retained(work):
    c=j(Path(__file__).resolve().parent/'comparison.json')
    def dataset(r):
        raw=b''.join(f.read_bytes() for f in sorted((work/r['name']).glob('steps-*.local.jsonl')))
        assert sha(raw)==r['raw']
        rr=[json.loads(row) for row in raw.splitlines()]
        assert len(rr)==5063 and all(v['n']==v['steps']==v['solves']==i+1 for i,v in enumerate(rr))
        assert all(len(v['time'])==3 and all(isfinite(m) and m>0 for m in v['time']) for v in rr)
        return rr
    rows=[dataset(r) for r in c['runs'][:2]]
    assert all(a['input']==b['input'] for a,b in zip(*rows))
    result={}
    for k,v in c['times'].items():
        n=v['n']
        assert v['first']+n-1==v['last']
        part=[d[v['first']-1:v['last']] for d in rows]
        for column,metric in enumerate(['fixedWallMs','fixedThreadMs','worldStepWallMs']):
            t=[[q['time'][column] for q in group] for group in part]
            for side,values in zip('AB',t):
                x=sorted(values)
                assert len(x)==n
                ref=v[side][metric]
                observed=dict(mean=sum(x)/n,median=median(x),p95=x[(n*95-1)//100],p99=x[(n*99-1)//100],max=x[-1])
                assert all(abs(ref[key]-m)<.000051 for key,m in observed.items())
            paired=[b-a for a,b in zip(*t)]
            if not column:assert sum(value<0 for value in paired)==v['lowerWallSteps']
            if k not in ['locked','call','stand','all']:continue
            result.setdefault(k,dict(n=n))[metric]=dict(
                medianPairedDeltaMs=round(median(paired),5),
                lower=sum(value<0 for value in paired),same=sum(value==0 for value in paired),higher=sum(value>0 for value in paired),
                above1000over60ms=[sum(m>1000/60 for m in group) for group in t],
                above1000over30ms=[sum(m>1000/30 for m in group) for group in t],
                above50ms=[sum(m>50 for m in group) for group in t],
                maxAtTick=[group.index(max(group))+v['first'] for group in t])
    print(json.dumps(dict(status='PASS_CLOCK_RECHECK',controlsPaired=len(rows[0]),intervals=len(c['times']),
        scope='A and B columns in that order. B minus A inside each step pair. Thresholds are fixed-step costs only. Single pair on shared Linux, B first. No pose rendering or GPU in the clocks. No frame-rate conversion.',
        records=result),indent=2))
if __name__=='__main__':retained(Path(sys.argv[1]).resolve())
