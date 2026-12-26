"""Verify the short Q2 launcher/underground checks with Python standard library."""
import json,math,sys
from pathlib import Path
from verify import stats
root=Path(__file__).resolve().parent
d=json.loads((root/'q2.json').read_bytes())
keys=d['columns']
def unpack(table,extra=False):
    header=keys+(d['actionExtra'] if extra else [])
    assert all(len(t)==len(header) for t in table)
    rows=[dict(zip(header,t)) for t in table]
    assert all(t['pins']==1 and not t['fallback'] and t['active']<7784 and t['steps']==t['solverCalls'] and t['draw']>0 and t['tri']>0 for t in rows)
    assert all(b['serial']==a['serial']+1 and b['ownerSteps']-a['ownerSteps']==b['steps'] for a,b in zip(rows,rows[1:]))
    return rows
results={}
for scene in ('meadow','tide'):
    for v in ('61','62'):
        obj=d[scene][v]
        count=1414 if v=='61' else 232
        assert obj['scopeScans']==obj['scopeChecks']*count and obj['closed'] and not obj['errors']
        rows=unpack(obj['frames'])
        assert all(x['active']==106 for x in rows)
        assert obj['elapsedUs']>=10000000 and obj['scopeChecks']>=sum(t['steps'] for t in rows)
        results[scene+v]=stats(rows,obj['elapsedUs'])
        if scene=='tide':
            assert obj['keys']==[8,8]
            continue
        assert obj['fresh'] and obj['oldAbsent'] and obj['maxActive']==2119 and obj['finalActive']==106
        assert obj['scopeReused']==(None if v=='61' else obj['scopeChecks']*1182)
        for name,n in [('dash',20),('flight',12)]:
            samples=unpack(obj[name],True)
            assert len(samples)==n and all(t['checks']==t['steps']==6 and t['scans']==count*t['steps'] for t in samples)
            assert all(t['reuses']==(None if v=='61' else t['steps']*1182) for t in samples)
            assert all(t['followingUs']==u['rafUs'] for t,u in zip(samples,samples[1:]))
            last=samples[-1]
            if name=='dash':
                assert sum(t['lunge'] for t in samples)==6 and max(t['active'] for t in samples)==2119 and last['active']==106
            else:
                assert all(t['flight'] and not t['ground'] and t['active']==106 for t in samples)
            item=stats(samples)
            item.update(horizontalM=round(math.hypot(last['dxMm'],last['dzMm'])/1000,3),
                        riseM=last['dyMm']/1000,active2119=sum(t['active']==2119 for t in samples),
                        nextFps=round(n*1e6/sum(t['followingUs'] for t in samples),5))
            results[name+v]=item
for k,r in results.items():
    m=r['metrics']
    print(k,r['frames'],r['fps'],*m['raf'][1:3],*(m[j][0] for j in ('sim','rapier','readMs','render')),r.get('nextFps'),r.get('horizontalM'),r.get('active2119'))
target=root/'q2-results.json'
if '--write' in sys.argv:
    with target.open('x',encoding='ascii',newline='\n') as f:
        json.dump(results,f,indent=1);f.write('\n')
assert json.loads(target.read_bytes())==results
print('PASS 4 Q2 still windows and 4 short input segments')
