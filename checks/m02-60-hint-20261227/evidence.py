"""Summarise fresh local traces, requiring exact equality to the saved 60/59 evidence where applicable."""
from native_checks import *
from audit import launch_test
from closed import closed
import csv,math
old=B/'private'
def select(q,names):return {k:q[k] for k in names.split()}
def gdata(path,n,reference=None):
    g=guard(path)
    assert g['samples']==g['solves']==g['ticks']==n
    if reference:
        r=guard(reference)
        for k in ('changes','streams','remoteWindows','remote','release','guard','minActive','peakActive','legacy','saves'):
            assert g[k]==r[k],k
        assert {k:v for k,v in g['windows'].items() if k!='9'}=={k:v for k,v in r['windows'].items() if k!='9'}
    return select(g,'ticks solves legacy saves guard indexes streamCalls remote release windows finalCount minActive peakActive revoked83 failed85 rawResult rawGuard')|dict(
        changes=sha(compact(g['changes'])),streams=sha(compact(g['streams'])))
def native(mode):
    path=P/mode;prev=old/mode
    data=j(path/'result.json');before=j(prev/'result.json')
    assert h(prev/'result.json')==j(K/'audit.json')['native'][mode]['rawResult']
    assert data['stats']['source']==candSource and data['stats']['web']==candWeb
    before['stats'].update(source=candSource,web=candWeb)
    for e in before['events']:
        if e['caption']=='镜月北岸站 · 可召唤北环矿车':e['caption']='镜月北岸站 · 点按请求召车 · 将核验站位与线路'
    assert before==data
    assert h(path/'copy.local.json')==data['checkpoint']==h(prev/'copy.local.json')
    assert h(path/'motion.tsv')==data['trace']==h(prev/'motion.tsv')
    if mode=='full':
        parts=[(D/f'motion-{i}.tsv').read_bytes().splitlines(keepends=True) for i in (1,2,3)]
        assert b''.join(parts[0]+parts[1][1:]+parts[2][1:])==(path/'motion.tsv').read_bytes()
        assert h(path/'transfer.tsv')==h(prev/'transfer.tsv')==h(D/'transfer.tsv')==data['poses']
        assert subprocess.check_output(['node',D/'verify.mjs',cand/'coach'],env=env(P))==(D/'recomputed.json').read_bytes()
        extra=select(data,'poses topAt crossings maxGap maxModel maxShell maxStep')
    else:
        assert h(D/'brake.tsv')==data['trace']
        extra=select(data,'restartAt stop obstacleAt')
    with (path/'motion.tsv').open() as f:rows=list(csv.DictReader(f,delimiter='\t'))
    assert len(rows)==data['steps'] and all(int(q['step'])==i for i,q in enumerate(rows,287))
    keys=[287,294,470,478,1106,1914,2118,2119] if mode=='full' else [420,421,448,449,587,588,589,621]
    ctr=j(path/'counters.json')
    assert ctr[2]['event']=='ready' and ctr[2]['stand']==ctr[2]['remote']==0
    assert all(not q['insideUI'] and q['stand']==q['shape'] for q in ctr)
    assert ctr[-1]['rideStand']==ctr[-1]['rideTicks']==data['steps']
    clicks=[]
    for a,b in zip(ctr,ctr[1:]):
        if a['event']!='press':continue
        assert b['event']=='dispatch' and b['trains']==a['trains']
        delta={k:b[k]-a[k] for k in ('stand','shape','scan','remote','release','index','lockRays')}
        assert delta['stand']==delta['shape']==2 and delta['release']==1 and delta['remote']>=20 and delta['lockRays']==72
        clicks.append(dict(n=a['n'],**delta))
    return dict(guard=gdata(path,2219 if mode=='full' else 621,prev),clicks=clicks,
        firstOffer=data['approach']['firstOffer'],walk=data['approach']['length'],trace=data['trace'],
        events=[select(x,'name n canCall calling canBoard mounted grounded collider') for x in data['events']],
        snapshots=[select(rows[i-287],'step s v travel legs casts calling board arm reason') for i in keys],
        counts=[select(x,'event n ui stand insideUI remote rideTicks rideStand index') for x in ctr if x['event'] in ('ready','first-motion','acceleration','end-run')],
        **select(data,'startStep firstMotion origin end steps refused duplicates topSpeed checkpoint'),**extra)
def leave():
    a=old/'leave-base';b=old/'leave59';c=P/'leave'
    x,y,z=[j(d/'result.json') for d in (a,b,c)]
    assert h(b/'result.json')==j(K/'audit.json')['leave']['candidate']['rawResult']
    assert all(h(t/'poses.local.json')==z['poses'] for t in (a,b,c))
    assert z['poses']==x['poses']==y['poses'] and z['grounded']==z['samples']==865
    for k in ['press','halt','braking','haltAt','hiddenAtStop','confirmed','walk','far','top','maxStep']:assert z[k]==y[k]
    assert [q['n'] for q in z['checkpoints']]==[q['n'] for q in y['checkpoints']]
    tracks=[j(t/'train.local.json') for t in (a,b,c)]
    for t,rec,v in zip((a,b,c),(x,y,z),tracks):
        assert len(v)==865 and h(t/'train.local.json')==rec['train']
    clean=lambda rows:[r[:5]+r[6:] for r in rows]
    assert clean(tracks[1])==clean(tracks[2])
    def diffs(start,end):return [v[end-7][5]-v[start-7][5] for v in tracks]
    return dict(guard=gdata(c,871,b),withoutIndex=sha(compact(clean(tracks[2]))),
        outside72=diffs(299,371),returned240=diffs(631,871),**select(z,'press braking halt haltAt walk grounded poses confirmed'))
def idle_dir(name):
    root=P if name=='fix' else Path(os.environ.get('CONTROLS',str(P)))
    return root/('idle-'+name)
def idle():
    summary={};reference=j(K/'audit.json')['idle']
    for name in ('108','60','fix'):
        path=idle_dir(name)
        x=j(path/'result.json');g=gdata(path,689)
        assert x['instrument'] and x['samples']==683 and g['remote']==0 and list(g['windows'])==['9']
        assert h(path/'path.local.json')==x['trace']==reference['poses']
        if name!='fix':
            assert x['periods'][::2]==reference['baseSteps' if name=='108' else 'candidateSteps']
        periods=[]
        for q in x['periods']:
            ui=q['inUI'];assert ui['updateUI']['calls']==q['steps']
            u={k:ui.get(k,{}).get('calls',0) for k in ('canStand','intersectionsWithShape','intersectionWithShape','castRay','castRayAndGetNormal')}
            u['uiIndexes']=ui['updateUI']['rebuilds']
            periods.append(select(q,'name from to steps center offers indexes active demand explicit stepsBuilt why')|u)
        summary[name]=dict(guard=g,periods=periods,**select(x,'byStep trace stacks'))
    assert summary['108']['byStep']['indexes']==summary['fix']['byStep']['indexes']
    assert summary['60']['byStep']['offers']==summary['fix']['byStep']['offers']
    assert len({q['byStep']['active'] for q in summary.values()})==1
    return summary
def denials():
    x=j(P/'deny/result.json')
    assert x['trainsUnchanged'] and x['noAutoRestart'] and x['restored'] and not any(e['calling'] for e in x['events'])
    assert x['counts']['remote']==21 and x['counts']['release']==1 and x['counts']['blocked']==1
    return dict(guard=gdata(P/'deny',x['stats']['ticks']),**select(x,'events edgeClick counts restored noAutoRestart trainsUnchanged'))
def timed(revs):
    rows={}
    for version in ['108','60','fix']:
        ref=j(idle_dir(version)/'result.json')
        runs=[]
        for rev in revs:
            path=P/f'time-{version}-{rev}'
            x=j(path/'result.json');g=guard(path)
            assert not x['instrument'] and x['trace']==ref['trace'] and x['byStep']==ref['byStep']
            assert g['solves']==g['ticks']==689 and not g['remote'] and g['finalCount']==9
            raw=j(path/'times.local.json')
            assert len(raw)==683 and all(u[0]==i and u[4]>=u[5]>=0 for i,u in enumerate(raw,7))
            samples={}
            for r,a in zip(x['periods'],ref['periods'],strict=True):
                assert {k:v for k,v in r.items() if k!='ms'}=={k:v for k,v in a.items() if k!='inUI'}
                t=r['ms'];subset=raw[r['from']-6:r['to']-6]
                assert len(subset)==r['steps']
                for col,key in [(4,'tick'),(5,'ui')]:
                    values=sorted(v[col] for v in subset)
                    assert all(math.isfinite(v) and v>=0 for v in values)
                    assert t[key]['median']==values[math.ceil(len(subset)*.5)-1] and t[key]['p95']==values[math.ceil(len(subset)*.95)-1]
                samples[r['name']]=[round(i,4) for i in (t['threadCpu']/r['steps'],t['tick']['sum']/r['steps'],t['tick']['median'],t['tick']['p95'],t['ui']['median'],t['ui']['p95'])]
            runs.append(dict(trial=rev,steps=689,solves=689,trace=x['trace'],raw=h(path/'times.local.json'),samples=samples))
        rows[version]=runs
    return dict(units='ms',fields=['threadCpuMean','tickMean','tickP50','tickP95','uiP50','uiP95'],results=rows)
def silver_run():
    import silver
    check()
    silver.run(G/'private/silver',cand,T,Path(os.environ['SEED']).resolve(),P/'silver')
def silver_check():
    import silver
    test=P/'silver'
    actual,meta1=silver.rows(test)
    ref=j(K/'silver.json')
    assert len(actual)==meta1['ticks']==1680 and meta1['state']=='PASS_PREFIX_1680'
    assert meta1['source']==candSource and meta1['inputs']['manifest']==candWeb
    assert meta1['tour']['quality']==2 and meta1['tour']['collisionDelta']==0
    assert meta1['flags']==meta['observed']['effective']
    assert meta1['reads']['legacy']==8 and not meta1['walk']['firstFailure'] and not meta1['walk']['firstFallback']
    for key,raw in silver.prepare(G/'private/silver',cand).items():assert (test/key).read_bytes()==raw
    for r in [G/'private/silver',old/'silver108',old/'silver59']:
        assert silver.rows(r)[0]==actual
    digest=sha(compact(actual))
    assert all(x['allButTiming']==digest for x in ref['sources'])
    assert all(x['steps']==x['solves']==x['n']==n and x['active']==106 and x['buffers']==[True,True] and not x['guardFallbacks'] for n,x in enumerate(actual,1))
    assert sum(x['perf']['motion']['run'] for x in actual)==782 and sum(x['perf']['cabin']['live'] for x in actual)==92
    return dict(sameAs=[103,108,60],allButTiming=digest,raw=meta1['reads']['rawHash'],ticks=len(actual),solves=len(actual),
      **select(ref,'quality activeRange cabinLive motionLive walking grounded legacy buffers vehicles lifts fallbacks'))
def reverse_check():
    check()
    x=j(P/'candidate/result.json');q=j(P/'reverse/result.json')
    assert x['source']==tree(inventory(cand/'coach'))==candSource and webhash(inventory(cand/'runner/web'))==candWeb==x['web']
    assert q['source']==meta['source'] and q['web']==meta['web'] and q['rawWeb']==meta['rawWeb']
    assert q['observed']==meta['observed']==x['observed'] and x['baseline120']==q['current120']==meta['current120']
    assert q['tsc'] and q['exactReverse'] and q['unmodified']==854 and q['sameRuntime']==120 and not q['contentDiff'] and not q['sourceDiff']
    assert runtime(P/'reverse')==runtime(base) and inventory(P/'reverse/coach')==inventory(base/'coach')
    for v in (G/'private/merge/candidate',orig,base,cand,P/'reverse'):
        m=j(v/'result.json')
        assert h(v/'runner/play.mjs')==m['launcher'] and webhash(inventory(v/'runner/runtime'))==RUNTIME
        assert subprocess.check_output(['node',v/'runner/play.mjs','--verify'],env=env(P)).decode().strip()=='OK 101 '+m['web']
    rejected=launch_test(base,P)
    return dict(untouched=[103,108,60],rejected=rejected,**select(q,'source web rawWeb launcher verified unmodified sameRuntime current120 exactReverse wrongDirectionsRefused tsc'))
def stage2(out,revs):
    check()
    for name,val in j(P/'drivers.json').items():assert h(P/'drivers'/name)==val
    assert j(receipt/'build.json')==j(cand/'result.json')
    save(out/'native.json',dict(drivers=j(P/'drivers.json'),full=native('full'),brake=native('brake'),leave=leave(),denials=denials()))
    save(out/'idle.json',idle())
    save(out/'timing.json',timed(revs))
def web(out):
    report=j(P/'touch/web.json')
    assert not report['errors'] and report['status']=='PASS' and report['source']==candSource and report['web']==candWeb
    assert report['frames']>=63 and report['steps']==report['solves'] and report['trace']==h(P/'touch/web.tsv')
    for k,q in report['images'].items():assert len(pin(P/'touch'/(k+'.png'),q['sha256']))==q['bytes']
    q=closed(O,P)
    assert q==j(P/'closed.json')
    save(out/'closed.json',q)
    for k in ('web.json','web.tsv'):put(out/k,(P/'touch'/k).read_bytes())
if __name__=='__main__':
    cmd=sys.argv[1]
    if cmd=='silver':silver_run()
    else:
        out=Path(sys.argv[2]).resolve()
        if cmd=='native':stage2(out,sys.argv[3])
        elif cmd=='web':web(out)
        elif cmd=='reverse':save(out/'reversal.json',dict(reverse=reverse_check(),silver=silver_check()))
        else:raise ValueError(cmd)
        print('PASS',cmd)

