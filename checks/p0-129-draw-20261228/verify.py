"""Recompute sanitized statistics using just the files in this directory."""
from pathlib import Path
import csv,itertools,math
from identity import BASE,ROOT,WEB,BOOT,RUNTIME,j,h
from score import size,config,pairs,aggregate
assert __debug__
here=Path(__file__).resolve().parent
proof=j(here/'on.json');delta=h(here/'candidate.patch')
assert j(here/'identity.json')['source']==ROOT
for mode in ('on','off','reverse'):
    q=j(here/(mode+'.json'))
    assert q['base']==BASE and q['baseRoot']==ROOT and q['mode']==mode and q['patch']==delta
    assert q['oldWeb']==WEB and q['verify']=='OK 101 '+q['web'] and q['runtime']==RUNTIME
    assert q['assets']==70 and q['webFiles']==101 and q['types'] and q['observed'] and q['reachable']==29
    assert q['storage']==30 and q['reject']==6 and q['flags']==38+int(mode=='on')
    if mode=='reverse':
        assert q['source']==ROOT and q['web']==WEB and q['identicalWeb'] and q['launcher']==BOOT and q['unchanged']==101
    if mode=='on':assert q['web']!=WEB and not q['identicalWeb']
g=j(here/'guards.json')
assert g['passes']>=64 and g['negativeCases']>=27 and g['components']>500000 and g['removed']
print('source, patch, builds, guards OK')
def check_env(d):
    assert d['web']==proof['web'] and d['launcher']==proof['launcher'] and d['size']==size and d['settings']==config
    assert d['offline'] and d['verifiedGuards'] and not d['error'] and d['depth']==24 and d['sample']==4 and d['dpr']==1
    assert 'SwiftShader' in d['gpu']
    a=d['trusted']
    assert a['down']==a['up'] and a['key']==a['release']
def ab(rs):
    return aggregate(rs,[p for _,g in itertools.groupby(rs,key=lambda s:s['session'])for p in pairs(list(g))])
def parse(x):
    if x=='':return x
    try:return int(x)
    except ValueError:pass
    try:return float(x)
    except ValueError:return x
if (here/'score.json').exists():
    stats=j(here/'score.json')
    assert stats['base']==BASE and stats['softwareOnly'] and stats['patch']==delta and stats['samplesSha']==h(here/'samples.csv')
    data=[{k:parse(x) for k,x in row.items()}for row in csv.DictReader((here/'samples.csv').open())]
    for a in data:
        assert a['arm'] in ('A','B') and a['draw']==1+a['mirrorDraw']+a['mainDraw']
        assert a['tri']==2+a['mirrorTri']+a['mainTri']
        assert abs(a['renderCpu']-sum(a[k+'Cpu']for k in ('main','mirror','grade')))<.00001
        assert 0<a['renderCpu']<=a['callbackCpu'] and a['raf']>0
        if a['arm']=='B':assert 0<a['batches']<a['packed']
        else:assert a['batches']==a['cut']==a['dirty']==a['packed']==0
    assert set(a['session']for a in data)==set(range(1,1+len(stats['sessions'])))
    for i,run in enumerate(stats['sessions'],1):
        check_env(run['env']);rows=[a for a in data if a['session']==i]
        assert [r['seq']for r in rows]==list(range(len(rows)))
        assert set(a['phase']for a in rows)==set(run['phases'])
        for k,res in run['phases'].items():
            if k=='sweep':assert res['maxYawGap']<.002 and res['maxPitchGap']<.002 and res['yawSpan']>.5
            if k=='walk':assert res['walkMetres']>0
            assert all(res[name]==val for name,val in ab([r for r in rows if r['phase']==k]).items())
    assert set(stats['pooled'])==set(a['phase']for a in data)
    for name,res in stats['pooled'].items():
        assert res==ab([a for a in data if a['phase']==name])
        print(name,res['A']['n'],'pairs',res['A']['renderCpu'],'->',res['B']['renderCpu'])
    print(len(data),'timed frames OK')
if (here/'pixels.json').exists():
    for session in j(here/'pixels.json'):
        check_env(session['environment'])
        for row in session['rows']:
            sides=row['sides'];paths=''.join(s['path']for s in sides)
            assert paths[0]==paths[-1]=='A' and 'B'in paths
            lanes=['mirror','main','shadow','grade']
            for idx,s in enumerate(sides):
                if idx:
                    for k in ['main','mirror']:
                        lane=s[k];test=lane['audit']
                        assert test['rejected']==lane.get('stats',{}).get('cut',0)
                        assert test['components']==41*test['ordinary']+16*test['instances']
                        assert test['vertices']>=test['rejected'] and 'auditError' not in lane
                for k,v in zip(lanes,[768*480,math.prod(size),1536**2,math.prod(size)]):
                    a=s[k];assert a['pixels']==v and a['calls']==sum(a['gl'])
                for v in ('tri','calls'):assert s[v]==sum(s[k][v]for k in lanes)
                assert s['main']['water']==1 and s['mirror']['water']==s['shadow']['proxy']==0
                for k in ('mirror','main'):
                    if s['path']=='A':assert s[k]['proxy']==0
                    else:assert s[k]['proxy']==s[k]['stats']['batches']>0
                assert s['shadow']['calls']==sides[0]['shadow']['calls']
                if s['path'] in 'AC':assert s['tri']==sides[0]['tri']
            for name in lanes:
                drift=row['drift'][name]
                assert 0<=drift['stable']<=drift['components']<=drift['sum']
                assert 0<=drift['over1']<=drift['pixels']<=drift['components']
                comp=row['compare'][name]
                assert len(comp)==len(sides)*(len(sides)-1)//2
                for key,d in comp.items():
                    p,i,q,m=key
                    a=sides[int(i)];b=sides[int(m)]
                    assert p==a['path'] and q==b['path']
                    assert (a[name]['hash']==b[name]['hash'])==(d['count']==0)
                    assert 0<=d['over1']<=d['count']<=d['components']<=d['sum']
                    assert d['alpha']<=d['components'] and d['max']<=d['sum']
                    if name=='shadow':assert d['count']==0
            print(row['label'],[s['calls']for s in sides],{k:[d['count']for d in row['compare'][k].values()]for k in lanes})
    print('pixel summaries OK')
