"""Recompute 61/62 desktop comparisons from the published numeric observations.
Python 3.9+ stdlib. Run from any directory. This does not launch a browser.
"""
from pathlib import Path
from collections import Counter
import csv,json,math,sys
root=Path(__file__).resolve().parent
def read(name):
    return json.loads((root/name).read_bytes())
def pct(rows,k,p):
    return sorted(r[k] for r in rows)[math.ceil(len(rows)*p/100)-1]
def stats(rows,elapsed=None):
    n=len(rows)
    su=lambda k:sum(r[k] for r in rows)
    q=lambda k,p:pct(rows,k,p)
    for r in rows:
        r['residualUs']=r['simUs']-r['rapierUs']
        r['refreshUs']=r['queryStepUs']+r['queryOtherUs']
    ms='raf frame sim rapier residual solver readMs queryStep queryOther refresh render'.split()
    metrics={k:[round(su(k+'Us')/(1000*n),4),q(k+'Us',50)/1000,q(k+'Us',95)/1000,q(k+'Us',100)/1000] for k in ms}
    counts={k:[min(r[k] for r in rows),q(k,50),q(k,95),q(k,100)] for k in ('draw','tri','programs','active','colliders','reads')}
    result=dict(frames=n,intervalMs=su('rafUs')/1000,fps=round(n*1e6/su('rafUs'),5),
        steps=su('steps'),stepHistogram=dict(sorted(Counter(str(r['steps']) for r in rows).items())),
        simMsPerStep=round(su('simUs')/1000/su('steps'),5),reads=su('reads'),
        trees=su('queryStepCalls')+su('queryOtherCalls'),fullFrames=sum(r['active']==7784 for r in rows),
        over250=sum(r['rafUs']>250000 for r in rows),over400=sum(r['rafUs']>400000 for r in rows),
        metrics=metrics,counts=counts)
    if elapsed:
        result.update(elapsedMs=elapsed/1000,wallFps=round(n*1e6/elapsed,5))
    return result

def load(tag,meta):
    with (root/(tag+'.csv')).open(encoding='ascii') as stream:
        rows=[{k:int(v) for k,v in row.items()} for row in csv.DictReader(stream)]
    assert len(rows)==sum(j['frames'] for j in meta.values())
    windows={}
    for w,name in enumerate(['idle','walk']):
        r=[t for t in rows if t['walk']==w]
        x=meta[name]
        assert len(r)==x['frames'] and x['elapsedUs']>=10000000
        assert x['scopeChecks']==x['scopeSteps']==x['scopeControllers']>=sum(t['steps'] for t in r)
        assert x['scopeScans']==x['scopeSteps']*(1414 if tag[1]=='a' else 232)
        assert x['dockReader']==int(tag[1]=='b') and x['scopeQueries']>0
        assert x['keys']==[8,8] and x['buffers']==[2,2] and not (x['canRoute'] or x['faults'] or x['blocked'])
        if w:assert x['xSpanMm']>300 and min(x['left'],x['right'])>0
        for i,t in enumerate(r):
            assert t['pins']==1 and t['fallback']==0 and 0<t['active']<7784
            assert 0<t['steps']==t['solverCalls']<=6
            assert all(t[k]>0 for k in ('rafUs','frameUs','simUs','rapierUs','readMsUs','draw','tri','reads','renderUs'))
            if i:
                prev=r[i-1]
                assert t['serial']==prev['serial']+1
                assert t['ownerSteps']-prev['ownerSteps']==t['steps']
                assert t['fullIndexes']-prev['fullIndexes']==t['queryStepCalls']+t['queryOtherCalls']
        windows[name]=r
    return windows

def main():
    checks=read('checks.json')
    assert list(checks)==[s+v for s in 'mt' for v in ('a1','b1','b2','a2')]
    observations={tag:load(tag,checks[tag]) for tag in checks}
    windows={tag:{k:stats(r,checks[tag][k]['elapsedUs']) for k,r in obs.items()} for tag,obs in observations.items()}
    pooled={}
    print('Q1 61 -> 62  FPS  /  frame P50,P95 ms  /  sim, Rapier, read, submit means ms')
    for s,scene in [('m','meadow'),('t','tide')]:
        pooled[scene]={}
        for name in ['idle','walk']:
            pair={}
            for v,rev in [('a','61'),('b','62')]:
                tags=[s+v+c for c in '12']
                rows=[r for tag in tags for r in observations[tag][name]]
                pair[rev]=stats(rows,sum(checks[tag][name]['elapsedUs'] for tag in tags))
            pooled[scene][name]=pair
            for rev,r in pair.items():
                tm=r['metrics']
                print(scene,name,rev,r['frames'],r['fps'],*tm['raf'][1:3],
                      *(tm[k][0] for k in ('sim','rapier','readMs','render')),r['stepHistogram'])
    data={'timeOrder':['mean','p50','p95','max'],'countOrder':['min','p50','p95','max'],'windows':windows,'pooled':pooled}
    if '--write' in sys.argv:
        with (root/'results.json').open('x',encoding='utf-8',newline='\n') as stream:
            json.dump(data,stream,ensure_ascii=True,indent=1);stream.write('\n')
    assert read('results.json')==data
    print('PASS',len(checks)*2,'diagnostic windows',sum(len(r) for obs in observations.values() for r in obs.values()),'frames')
if __name__=='__main__':
    main()
