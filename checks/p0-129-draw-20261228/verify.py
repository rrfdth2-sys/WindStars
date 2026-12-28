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
    assert q['edits']==proof['edits']
    if mode in ('off','reverse'):
        assert q['web']==WEB and q['identicalWeb'] and q['launcher']==BOOT and q['unchanged']==101
    if mode=='off':assert q['source']==proof['source']
    if mode=='reverse':assert q['source']==ROOT
    if mode=='on':assert q['web']!=WEB and not q['identicalWeb']
g=j(here/'guards.json')
assert g['passes']>=64 and g['negativeCases']>=27 and g['components']>500000 and g['removed']
if 'src/sky.ts' in proof['edits']:
    assert g['paired']>=9 and g['blocked']>=6 and g['verified']>90000
    assert g['paintedPackets']>0 and g['basicPackets']>0
    p=j(here/'page.json')
    assert p['passes']>=30 and p['components']>2000000 and p['mainPages']>=3 and p['mirrorPages']>=3
    assert p['separate'] and p['unchangedWrites']==0 and p['bufferSubData']>0 and p['plainFallbacks']>0
    if b'stats.reused' in (here/'candidate.patch').read_bytes():
        cache=j(here/'cache.json')
        assert cache['identity'] and cache['changes'] and cache['removed'] and cache['passes']>=12
        assert cache['instances']>=300 and cache['components']==16*cache['instances']
if (here/'runs.json').exists():
    runs=j(here/'runs.json');survey=j(here/'survey.json')
    assert runs['base']==BASE and runs['web']==WEB and runs['inputSha']==survey['raw']
    assert list(runs['poses'])==[f['label']for f in survey['frames']]
    for results in runs['poses'].values():
        for group,c in results.items():
            assert c[0]+c[2]==c[1] and 0<=c[5]<=c[3] and c[1]<=c[3] and c[4]>0
print('source, patch, builds, guards OK')
for snap in [here/'profile.json',*sorted(here.glob('diagnostic-*.json'))]:
    if not snap.exists():continue
    p=j(snap)
    if not p.get('rows'):continue
    import statistics
    for arm in ['A','B']:
        rows=[r for r in p['rows'] if r['arm']==arm]
        for k,(middle,worst) in p[arm].items():
            values=[r[k] for r in rows]
            assert abs(statistics.median(values)-middle)<.0011 and max(values)==worst
    print(snap.name,len(p['rows']),'profile rows OK')
def check_env(d,base=False):
    assert d['web']==(WEB if base else proof['web']) and d['launcher']==(BOOT if base else proof['launcher'])
    assert d['size']==size and d['settings']==config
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
        if a['arm']=='B':
            assert 0<a['batches']<a['packed']
            if 'paired'in a:assert a['paired']==1 and a['writes']>=0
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
if (here/'elapsed.json').exists():
    from elapsed import summary,sampled
    doc=j(here/'elapsed.json')
    assert doc['softwareOnly'] and doc['web']==proof['web'] and doc['fixedSeconds']=='1/60' and doc['dtLimitSeconds']==.1
    assert doc['profile']==h(here/'profile.json') and doc['window']==h(here/'window.csv')
    serials=[{k:parse(v)for k,v in row.items()}for row in csv.DictReader((here/'window.csv').open())]
    observed=j(here/'profile.json')['rows']
    assert summary(observed,serials)==doc['continuousMixed']
    assert sampled(observed)==doc['sampled']
    for k in ['first','shared']:
        assert sampled(j(here/('diagnostic-'+k+'.json'))['rows'])==doc['historical'][k]
    assert len(observed)==len(data)
    for a,b in zip(observed,data):
        assert a['arm']==b['arm'] and a['steps']==b['steps'] and a['draw']==b['draw'] and a['tri']==b['tri']
        assert a['render']==b['renderCpu'] and a['callbackCpu']==b['callbackCpu'] and abs(a['raf']-b['raf'])<.001
    print(len(serials),'consecutive frames, simulated and elapsed time OK')
if (here/'alias-first.json').exists():
    snap=here/'alias-first.json'
    assert h(snap)=='6b9cd7f0f18bf74f18baad2dd7ea69d1bdb267e3a4ea523e3fb6913d885830a6'
    session,=j(snap);row,=session['rows']
    assert session['environment']['web'].startswith('8910c928') and row['label']=='spawn'
    a,b,c,d=row['sides']
    assert [s['calls']for s in [a,b,c,d]]==[4849,2012,2015,4849]
    assert [s['tri']for s in [a,b,c,d]]==[6693800,6226489,6693800,6693800]
    for k in ['main','mirror']:
        assert b[k]['audit']['identicalCopies']==c[k]['audit']['identicalCopies']==11976
        assert b[k]['audit']['rejected']==b[k]['stats']['cut']
    assert all(row['compare'][k]['A0B1']['count']==0 for k in ['main','shadow','grade'])
    assert row['drift']['mirror']['pixels']==0
    assert [sum(s[k]['bufferSubData']for k in row['compare'])for s in [a,b]]==[6,372]
    print('first geometry and upload check OK')
if (here/'pixels.json').exists():
    for session in j(here/'pixels.json'):
        check_env(session['environment'])
        assert [x['label'] for x in session['rows']]==['spawn','yaw','east','walk']
        assert all(session['environment']['trusted'].values())
        assert [sum(r['sides'][i]['calls'] for r in session['rows'])for i in [0,1]]==[20100,9349]
        assert [sum(r['sides'][i]['tri'] for r in session['rows'])for i in [0,1]]==[23714994,22172992]
        assert sum(r['compare']['mirror']['A0B1']['count']for r in session['rows'])==7
        assert sum(r['drift']['mirror']['pixels']for r in session['rows'])==5
        for row in session['rows']:
            sides=row['sides'];paths=''.join(s['path']for s in sides)
            assert paths=='ABCA' and row['mirrorOrder']==[0,2,3,1] and row['mainOrder']==[1,0,2,3]
            assert row['graph']['nodes']==14759 and row['graph']['sky']==row['graph']['visibility']==1
            assert row['compare']['mirror']['A0B1']['max']<=1 and row['compare']['mirror']['A0B1']['alpha']==0
            assert all(sides[1][k]['audit']['mixed']==0 for k in ['main','mirror'])
            assert row['graph']['other']==0 and row['graph']['sky']==row['graph']['changed']
            if row['mainOrder'][0]==1:
                assert row['mirrorOrder'][-1]==1 and sides[1]['main']['stats']['paired']==1
                assert all(s[k]['audit']['identicalCopies']==0 for s in sides[1:] for k in ['main','mirror'])
            lanes=['mirror','main','shadow','grade']
            for idx,s in enumerate(sides):
                if idx:
                    for k in ['main','mirror']:
                        lane=s[k];test=lane['audit']
                        assert test['rejected']==lane.get('stats',{}).get('cut',0)
                        assert test['components']==41*test['ordinary']+16*test['instances']
                        assert test['vertices']>=test['rejected'] and 'auditError' not in lane
                        if row['mainOrder'][0]==1:
                            groups=test['groups']
                            assert set(groups)<={'CC0','lantern','M02','otherInstance','sprite','S43Box','liftBox','yardBox','otherBox','other'}
                            assert all(len(v)==4 and all(x>=0 for x in v)for v in groups.values())
                            original=sides[0][k]
                            assert [sum(v)for v in zip(*groups.values())]==[original['calls'],lane['calls'],original['tri'],lane['tri']]
                            if test['mixed']==0:
                                assert all(v[2]==v[3] for name,v in groups.items()if name!='CC0')
                                assert all(v[0]>=v[1] and v[2]>=v[3] for v in groups.values())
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
                    if name in ('shadow','main','grade'):assert d['count']==0
            print(row['label'],[s['calls']for s in sides],{k:[d['count']for d in row['compare'][k].values()]for k in lanes})
    print('pixel summaries OK')
if (here/'block.json').exists():
    from block import summary
    doc=j(here/'block.json')
    assert doc['softwareOnly'] and doc['base']==BASE and doc['patch']==delta
    def read(name):
        f=here/('block-'+name+'.csv')
        assert h(f)==doc['sha'][f.name]
        return [{k:parse(x)for k,x in row.items()}for row in csv.DictReader(f.open())]
    selected,whole=read('trace'),read('span')
    assert len(doc['sessions'])==2*len(doc['poseChecks'])
    for i,r in enumerate(doc['sessions'],1):
        check_env(r['env'],r['arm']=='A')
        rows=[a for a in selected if a['session']==i];span=[a for a in whole if a['session']==i]
        n=r['n']
        assert len(rows)==4*n and [a['seq']for a in rows]==list(range(4*n))
        assert [a['serial']for a in span]==list(range(rows[0]['serial'],1+rows[-1]['serial']))
        assert all(a['arm']==r['arm']for a in rows+span)
        assert r['walkMetres']>0 and r['phases']==summary(rows,span)
        assert all(a['tri']==a['mainTri']+a['mirrorTri']+2 and a['draw']==a['mainDraw']+a['mirrorDraw']+1 for a in rows)
        if i%2==0:
            check=doc['poseChecks'][i//2-1];assert max(check['yaw'],check['pitch'])<.002 and check['span']>.5
            assert prev['arm']!=r['arm'] and prev['n']==n
            assert angles==[(a['phase'],a['direction'],a['angle'])for a in rows]
        else:
            prev=r;angles=[(a['phase'],a['direction'],a['angle'])for a in rows]
    print(len(doc['sessions']),'fresh launches',len(selected),'timed samples',len(whole),'serials OK')
