"""Recompute each run and pooled nearest-rank rAF statistics from the numeric export."""
from pathlib import Path
import json,csv,math,statistics as st,sys,hashlib
assert not sys.flags.optimize
root=Path(__file__).resolve().parent
A='6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707'
B='d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406'
def stats(rows,elapsed):
    n=len(rows)
    us=sorted(x['rafUs'] for x in rows)
    mean=lambda k:round(st.mean(x[k] for x in rows)/(1000 if k.endswith('Us') else 1),4)
    bounds=lambda k:[min(x[k] for x in rows),max(x[k] for x in rows)]
    steps=sum(x['steps'] for x in rows)
    return dict(n=n,steps=steps,rafTotalMs=sum(us)/1000,fps=round(1e6*n/sum(us),6),elapsedFps=round(1e6*n/elapsed,6),
        p50=us[math.ceil(n*.5)-1]/1000,p95=us[math.ceil(n*.95)-1]/1000,max=us[-1]/1000,
        above200=sum(k>200000 for k in us),above250=sum(k>250000 for k in us),above500=sum(k>500000 for k in us),
        frame=mean('frameUs'),sim=mean('simUs'),rapier=mean('rapierUs'),solver=mean('solverUs'),readMs=mean('readMsUs'),
        render=mean('renderUs'),simStep=round(sum(x['simUs'] for x in rows)/steps/1000,4),
        draw=mean('draw'),tri=mean('tri'),active=bounds('active'),programs=bounds('programs'),colliders=bounds('colliders'))
def verify():
    checks=json.loads((root/'checks.json').read_bytes())
    prev=None; runs={}; groups={}; pool={}
    for tag,d in checks.items():
        assert tag in ['ma1','mb1','tb1','ta1','mb2','ma2','ta2','tb2']
        site,m=tag[:2]
        assert d['version']==(62 if m=='a' else 65)
        assert d['web']==(A if m=='a' else B) and d['warm']==(m=='b')
        assert (not prev or prev<=d['start']) and d['start']<d['end']
        prev=d['end']
        assert d['browser']=='159.0.4402.78'
        assert [d[k] for k in ('initialActive','bones','clips','bodies','owned','parts','regions')]==[106,65,28,1414,7784,52211,10]
        assert d['assetCount']>0
        with (root/(tag+'.csv')).open(newline='') as file:
            allrows=[{k:int(v) for k,v in r.items()} for r in csv.DictReader(file)]
        assert len(allrows)==d['idle']['frames']+d['walk']['frames']
        for w,k in enumerate(('idle','walk')):
            meta=d[k]; rows=[r for r in allrows if r['walk']==w]
            assert len(rows)==meta['frames']>20
            assert meta['keys']==[8,8] and meta['buffers']==[2,2] and not meta['canRoute']
            assert not meta['scopeFallbacks'] and not meta['faults'] and not meta['blocked'] and meta['dockReader']==1
            assert meta['scopeSteps']==meta['scopeChecks']==meta['scopeControllers']
            assert meta['scopeScans']==232*meta['scopeSteps'] and meta['scopeSteps']>=sum(x['steps'] for x in rows)
            if w:assert meta['left'] and meta['right'] and meta['xSpanMm']>300 and meta['walkSamples']>=meta['onGround']>0
            for i,r in enumerate(rows):
                assert r['steps']==r['solverCalls'] and r['pins'] and not r['fallback'] and r['active']<7784
                assert r['draw']>0 and r['tri']>0 and r['rafUs']>0 and r['frameUs']>=r['simUs']>=r['rapierUs']>=0
                if i:
                    p=rows[i-1]
                    assert r['serial']==p['serial']+1 and r['ownerSteps']==p['ownerSteps']+r['steps']
                    assert r['fullIndexes']==p['fullIndexes']+r['queryStepCalls']+r['queryOtherCalls']
            runs[tag+'-'+k]=s=stats(rows,meta['elapsedUs'])
            assert abs(s['fps']-meta['meanFps'])<.00001
            g=pool.setdefault(site+'-'+k+'-'+str(d['version']),[[],0])
            g[0].extend(rows);g[1]+=meta['elapsedUs']
    for k in ('host','driver','motion'): assert len({d[k] for d in checks.values()})==1
    for site in {tag[0] for tag in checks}:
        assert len({d['seedDigest'] for tag,d in checks.items() if site==tag[0]})==1
        assert {t[1] for t in checks if t[0]==site}=={'a','b'}
    for name in sorted(pool):
        groups[name]=stats(*pool[name])
    return dict(runs=runs,pooled=groups)
if __name__=='__main__':
    data=verify()
    out=root/'steady.json'
    if '--write' in sys.argv:
        with out.open('x',encoding='ascii',newline='\n') as f:json.dump(data,f,indent=1);f.write('\n')
    assert json.loads(out.read_bytes())==data
    for k,v in data['pooled'].items():print(k,*v.values())
