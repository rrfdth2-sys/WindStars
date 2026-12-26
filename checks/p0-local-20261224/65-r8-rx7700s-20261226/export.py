"""Local-only input verifier. Exports numeric tables and aggregate counters only."""
from pathlib import Path
import csv,json,hashlib,sys
read=lambda f:json.loads(Path(f).read_bytes())
digest=lambda f:hashlib.sha256(Path(f).read_bytes()).hexdigest()
methods={'driver':'testAB.mjs','host':'hostAB.mjs','motion':'motion2.mjs'}
expected={65:'d310977ee054925ca7608f2a5bbb91c2ad0ceac30c3ae60be991dc331221b406',62:'6f2223615d19f01edcb743856b0f5e839c0a575d4c82ff1b991b9e7346570707'}
seeds={'m':'ebe5202700b8582e34a4d22e62bed1a2edef00103b1879b2dda26346f715222d','t':'a93169c096ca1c4078e343dbde557d6b113828608496245d37119a365d5d4b63'}
def state(v,m):
    assert v['ready']=='1' and not v['hidden'] and not v['lost'] and 'RX 7700S' in v['gpu'] and 'D3D11' in v['gpu']
    assert v['quality']==v['prefs']['quality']==1 and v['res']==[1280,720] and v['dpr']==1
    assert not (v['adaptive'] or v['prefs']['adaptive'] or v['prefs']['blur'] or v['prefs']['shake'])
    assert v['clock']==dict(hour=10.35,elapsed=0,seed=73491,mode=0,wet=0,snow=0,flow=False)
    assert v['oldKeysOk']==8 and v['buffers']==2 and v['cells']['buffers']==[True,True]
    assert v['native'] and v['owners']==3 and not v['legacy'] and v['parts']==52211 and v['regions']==10
    r=v['receiver']
    assert r['closed'] and r['bufferSolid'] and r['bufferEnabled'] and not any([r['authority'],r['donorMounted'],v['routable'],v['grant']])
    assert v['cells']['total']==v['guard']['owned']==7784 and v['guard']['bodies']==1414 and not v['guard']['fallbacks'] and not v['cells']['fallback']
    assert v['cells']['retirement'] and v['cells']['dockMode'] and v['has56'] and v['guard']['lifts']==2 and v['guard']['vehicles']==5
    assert ('__p0DockSweepRead' in v['counters']['readers'])
    assert v['phase']=='walk' and v['bones']==65 and v['clips']==28
timecols='raf frame sim rapier solver readMs queryStep queryOther render'.split()
counts='serial steps solverCalls reads queryStepCalls queryOtherCalls draw tri colliders active programs fullIndexes ownerSteps'.split()
header=['walk']+[k+'Us' for k in timecols]+counts+['pins','fallback']
def dump(tag,root,prev):
    m=62 if tag[1]=='a' else 65
    d=read(tag+'/run.json')
    assert d['tag']==tag and d['mode']==m and d['status']=='PASS'
    assert d['start']['utc']<d['end']['utc'] and (not prev or prev<=d['start']['utc'])
    assert '7735H' in d['cpu'] and d['threads']==16
    assert d['tests']==['idle','walk'] and d['seed']==d['log']['seed']==seeds[tag[0]]
    log=d['log']
    assert log['manifest']['sha256']==expected[m] and not log['faults'] and not log['blocked'] and log['browser']=='159.0.4402.78'
    assert all(any(s in p for p in log['seen']) for s in ('p0-owner53-','p0-terrain59-','sealed-cells-','p0-query56-','/liora.glb','/index.html'))
    assert any('dock-sweep-' in p for p in log['seen'])
    warm=any('p0-warm59-' in p for p in log['seen'])
    assert warm==(m==65) and '/scenery.glb' in log['seen'] and not any('supports64' in p for p in log['seen'])
    assert d['entry']['gpu']==d['initial']['gpu']==d['exit']['gpu']
    for k,f in methods.items(): assert digest(f)==d[k]
    for k in ['initial','exit']: state(d[k],m)
    out=[]
    meta=dict(version=m,start=d['start']['utc'],end=d['end']['utc'],assetCount=len(log['seen']),warm=warm,web=expected[m],browser=log['browser'],host=d['host'],driver=d['driver'],motion=d['motion'],initialActive=d['initial']['cells']['active'],bones=d['initial']['bones'],clips=d['initial']['clips'],bodies=d['initial']['guard']['bodies'],owned=d['initial']['guard']['owned'],parts=d['initial']['parts'],regions=d['initial']['regions'],seedDigest=d['seed'])
    for w,name in enumerate(d['tests']):
        info=d['results'][name]
        sample=read(tag+'/'+name+'.json')
        raw=sample['raw']
        pre,post=sample['pre'],sample['post']
        state(pre,m);state(post,m)
        assert raw['status']=='complete' and raw['renderScale']==raw['dpr']==1 and raw['resolution']==[1280,720] and raw['captureMs']==10000
        rows=[r for r in sample['window'] if info['from']<=r['serial']<=info['to']]
        assert len(rows)==len(raw['frames'])==raw['stats']['n']==info['n']
        assert all(all(r[k]==v for k,v in f.items()) for r,f in zip(rows,raw['frames']))
        assert abs(1000*len(rows)/sum(r['raf'] for r in rows)-raw['stats']['fps'])<1e-8
        assert info['steps']==sum(r['steps'] for r in rows)
        for r in rows:
            assert r['steps']==r['fixed']==r['solverCalls'] and r['pins'] and not r['fallback'] and not r['cameraMoves']
            out.append([w]+[round(r[k]*1000) for k in timecols]+[r[k] for k in counts]+[int(r['pins']),int(bool(r['fallback']))])
        a,b=pre['counters'],post['counters']
        inc=lambda key:b['q'][key]-a['q'][key]
        checks=b['g']['checks']-a['g']['checks']
        assert checks==inc('steps')>=info['steps'] and inc('scans')==checks*232
        saved=dict(frames=len(rows),elapsedUs=round(raw['stats']['elapsedMs']*1000),scopeSteps=inc('steps'),scopeChecks=checks,scopeScans=inc('scans'),scopeQueries=inc('queries'),scopeControllers=inc('controllers'),keys=[pre['oldKeysOk'],post['oldKeysOk']],buffers=[pre['buffers'],post['buffers']],canRoute=int(pre['routable'] or post['routable']),faults=len(log['faults']),blocked=len(log['blocked']),dockReader=int('__p0DockSweepRead' in a['readers']),nextOutsideUs=round(info['nextRafOutsideWindow']*1000) if info['nextRafOutsideWindow'] else None)
        saved.update(cpuPct=round(info['cpuPct'],3),freeMiB=round(1024*info['freeGiB']),meanFps=round(info['fps'],6),scopeFallbacks=post['guard']['fallbacks'])
        if w:
            tr=sample['action']['trail'];events=sample['action']['input']
            assert all(not row[5] and row[6] and row[7]=='walk' for row in tr)
            downs=[k[2] for k in events if k[1]=='keydown']
            assert 'ControlLeft' in downs and 'KeyA' in downs and 'KeyD' in downs
            span=round((max(r[1] for r in tr)-min(r[1] for r in tr))*1000)
            saved.update(xSpanMm=span,left=downs.count('KeyA'),right=downs.count('KeyD'),walkSamples=len(tr),onGround=sum(s[4] for s in tr))
        meta[name]=saved
    with (root/(tag+'.csv')).open('x',encoding='ascii',newline='') as stream:
        wr=csv.writer(stream,lineterminator='\n')
        wr.writerow(header);wr.writerows(out)
    print(tag,len(out),[meta[k]['scopeScans']//meta[k]['scopeSteps'] for k in d['tests']],meta['walk']['xSpanMm'])
    return meta,d['end']['utc']
if __name__=='__main__':
    assert not sys.flags.optimize
    root=Path(sys.argv[1])
    assert len(root.parts)==1 and not root.exists()
    root.mkdir()
    prev=None;data={}
    for tag in sys.argv[2:]:
        data[tag],prev=dump(tag,root,prev)
    (root/'checks.json').write_bytes((json.dumps(data,indent=2)+'\n').encode())