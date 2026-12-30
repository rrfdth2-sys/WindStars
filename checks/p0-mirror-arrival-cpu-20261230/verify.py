"""Public-only verification. Rebuild both CPU and wall sums from the nonoverlapping adjacent intervals."""
from pathlib import Path
import csv,hashlib,json
assert __debug__
root=Path(__file__).resolve().parent
files=set()
for line in (root/'SHA256SUMS').read_text().splitlines():
    h,k=line.split('  ')
    assert Path(k).name==k and k not in files and hashlib.sha256((root/k).read_bytes()).hexdigest()==h
    files.add(k)
assert files==set('README.zh-CN.md REPLAY.zh-CN.md clock.csv clocks.ts.in evidence.json frames.csv prepare.py reduce.py run.sh segments.csv short.ts.in verify.py'.split())
def table(name,strings=()):
    with (root/(name+'.csv')).open(newline='')as f:
        return [{k:(v if k in ('layout',*strings)else int(v)) for k,v in row.items()}for row in csv.DictReader(f)]
frames=table('frames',('actorTag','simClockTag'))
parts=table('segments',('mainLines','phase'))
cal=table('clock')
data=json.loads((root/'evidence.json').read_bytes())
assert len(frames)==36 and len(parts)==846 and len(cal)==514
assert data['source']=='437291b92faa19561ae6b32c5e95fe442f11acd1'and data['sourceFiles']==861
assert data['programTree']=='5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49'
assert data['noGameEdits'] and data['originalMeter'] and not data['priorArrivalOverlayApplied']
assert data['freshProcesses']==2 and data['transfersPerProcess']==1 and data['callbacksAfterTransfer']==2
assert data['quality']==2 and not data['adaptive']and data['fixedHz']==60
assert data['priorGapUs']==1109910 and data['gpu']=='unmeasured'and data['trackAddedM']==0
assert not data['device']and not data['apk']and not data['optimizationApplied']and data['release']=='HOLD'
by={}
for layout,cut in [('wide',38),('check',11)]:
    run=data['runs'][layout]
    assert run['marks']==cut and run['restored'] and run['total']==7784
    assert run['originalRender']=='69262ef605da5bd65637c1a404bd8af5b4f01b6b01c5b91ab4547b553c7c3bb2'
    assert run['sourcePins']['src/cartography/m02-full-world-perf.local.ts']=='2dac4a856a44f67cb4cdaa7e7e5064cc85ff709351bd11e50a961fb112f0122e'
    assert run['sourcePins']['src/main.ts']=='ef7cc22ccd2dd6a3885212f5bb96ba856edc47e78fba57d2c23f6963b4dda517'
    assert run['origin']and run['dest']and run['layer']and run['grounded']and run['capsule']and not run['mount']and not run['saved']
    assert run['ordinary']=='interrupted'and run['interruptedRows']==3 and run['paused']==9 and run['deltaHistory']==1
    assert run['confirm']['steps']==1 and run['confirm']['queries']==32
    a=[r for r in frames if r['layout']==layout];by[layout]=a
    assert [x['i']for x in a]==list(range(18))
    previous=0
    for i,f in enumerate(a):
        seg=[r for r in parts if r['layout']==layout and r['i']==i]
        assert [s['segment']for s in seg]==list(range(1,cut))
        names=[s['phase'] for s in seg]
        assert len(set(names))==len(names)
        assert names[:5]==['loop setup','meter.begin','meter.simBegin','simulation','meter.simEnd']
        assert names[-4:]==['eco','grass','meter.renderBegin','meter.end']
        assert seg[-4]['mainLines']=='1331'and seg[-3]['mainLines']=='1332'
        assert 0<=f['active']<=f['registered']and f['pins']==1 and not f['fallback']
        assert f['solves']==f['fixed']==f['step1']-f['step0'] and abs(min(100000,f['gapUs'])-f['dtUs'])<=1
        if i==16:
            confirm=run['confirm']
            assert abs(f['gapUs']-sum(confirm[k]for k in ('fromAnchorUs','wall','afterToStampUs')))<=1
            assert confirm['wall']>0 and confirm['thread']>0 and confirm['afterToStampUs']>=0
            assert previous==run['confirm']['startStep']==92 and run['confirm']['finishStep']==f['step0']==93
            assert f['queries']==770 and f['active']==132 and f['registered']==19662 and f['grounded']==1
        else:assert previous==f['step0']
        previous=f['step1']
        if i==17:
            assert 1000*f['gapUs']+500>=a[16]['outerWallNs']+a[16]['snapshotNs']
            assert f['step1']==105 and f['queries']==785 and f['grounded']==1
            assert run['traceTail']==[dict(fixed=6,solves=6,owner=105,queries=785)]
        assert (f['grassNew'],f['ecoNew'])==((49,25) if i in (0,16) else (7,5) if i==1 else (0,0))
        if i>=16:assert f['fixed']==6 and f['dtUs']==100000
        for clock,tag,outer in [('wallNs','Ns','outerWallNs'),('threadNs','CpuNs','outerThreadNs')]:
            val={s['phase']:s[clock]for s in seg}
            assert min(val.values())>=0 and sum(val.values())<=f[outer]+2
            total=sum(v for name,v in val.items()if name not in ('loop setup','meter.begin','simulation','meter.renderBegin','meter.end'))
            assert f['outsideSim'+tag]==total
            assert f['grass'+tag]==val['grass'] and f['eco'+tag]==val['eco']
            assert f['other'+tag]==total-val['grass']-val['eco']
            if str(i)in run['frames']:
                u=run['frames'][str(i)]
                for name in ['grass','eco','outsideSim','other']:assert u[name+tag]==f[name+tag]
                pct=round(100*(val['grass']+val['eco'])/total,5)
                assert u['combinedPct' if tag=='Ns'else 'combinedCpuPct']==pct
                if tag=='Ns':
                    assert u['simulationNs']==val['simulation']
                    assert u['grassPct']==round(100*val['grass']/total,5)and u['ecoPct']==round(100*val['eco']/total,5)
                    assert u['strictlyPostSimNs']==total-val['meter.simBegin']-val['meter.simEnd']
                    assert u['includingBothOuterMeterCallsNs']==total+val['meter.begin']+val['meter.renderBegin']
                    assert u['projectedLoopIterations']==[1560*f['grassNew'],86*f['ecoNew']]
    ctrl=[q for q in cal if q['layout']==layout]
    assert [r['i']for r in ctrl]==list(range(257))
    for col in ['wall','thread']:
        x=sorted(r[col+'Ns'] for r in ctrl)
        assert run['clockNs'][col]==dict(p50=x[128],p95=x[244],maximum=x[-1])
    first=run['frames']['16'];nxt=run['frames']['17']
    print(layout,'first outside %.3f ms, grass %.3f ms, eco %.3f ms, combined %.3f%%, CPU %.3f%%, next grass+eco %.3f ms'%(
        first['outsideSimNs']/1e6,first['grassNs']/1e6,first['ecoNs']/1e6,first['combinedPct'],first['combinedCpuPct'],(nxt['grassNs']+nxt['ecoNs'])/1e6))
for a,b in zip(by['wide'],by['check']):
    for k in ('fixed','solves','queries','step0','step1','active','registered','updates','grounded','pins','fallback','actorTag','simClockTag','grassNew','ecoNew'):
        assert a[k]==b[k]
assert data['matching']['all18WindowsEqual'] and data['matching']['priorFirstTwoCountsMatched']
assert data['matching']['firstLandingDeltaM']<1e-6 and data['matching']['secondLandingDeltaM']==0
print('OK',len(files),'digests,',len(parts),'adjacent intervals,',len(frames),'callbacks,',len(cal),'clock controls. No device or optimization claim.')
