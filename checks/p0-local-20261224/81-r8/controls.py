"""Verify isolated negative controls and the original offline 69 production buttons."""
from audit import HERE, SRC, WEB, Path, sys, read, save, table, stats, dump, run, us
assert __debug__
FALLBACK='new-attachment'
STAGES='passenger deploy retract sit depart stop'.split()
def pick(x,keys): return {k:x[k] for k in keys.split()}
def export(w,d):
    base=run(w/'clock')
    def compare(r,n):
        for i,(x,y) in enumerate(zip(base['samples'][:n],r['samples'][:n]),1):
            for k in 'tick v dist phase full active reads trees seat heads shapes body72 permitted point ground health cap lock door controls position'.split():
                assert x.get(k)==y.get(k),(i,k)
    faults={}
    for name in ['lease','pin','dynamic']:
        r=run(w/'safety'/name); compare(r,964)
        s=r['samples']; x=r['test81']; assert x['test']==name and r['ticks']==995
        assert r['end72']['brake']=='emergency' and r['end72']['deck'] and not r['end72']['door']
        assert all(a['phase']=='hold' and a['dist']==s[963]['dist'] and a['cap'] and a['seat']=='walk' and not a['lock'] and not a['door'] for a in s[964:])
        assert all(a['v']==0 for a in s[965:])
        z=r.get('firstFallback')
        details={'lease':'first wasGranted denied','pin':'shift live','dynamic':'before after hits'}[name]
        faults[name]=dict(driver=r['test'],samePrefix=964,tick=965,legacy=r['end72']['legacy'],
            fallback=pick(z,'tick why active') if z else None,
            **pick(x,'reason prev same next firstFault lastFault pin stationary delta door noBoard canReset unseated '+details))
    ex=run(w/'exit'); compare(ex,1644)
    e=ex['end72']; s=ex['samples'][-1]
    assert not ex.get('firstFallback') and s['ground'] and s['cap'] and s['seat']=='walk' and s['v']==0
    leave=dict(driver=ex['test'],samePrefix=1644,ticks=ex['ticks'],**pick(e,'legacy phase door deck brake'),
        **pick(ex['audit67'],'checks penetrations ungrounded removed'),events=[x['s'] for x in ex['events'][-7:]])
    save(d/'safety.json',dict(faults=faults,exit=leave))
    web=read(w/'web69/run/station.json'); f=web['trace']['frames']; clicks=web['trace']['clicks']
    assert web['fresh'] and web['start']['offline'] and not web['errors'] and web['protectedKeys']==8
    assert web['start']['canCall'] and web['start']['legacy']==8 and web['start']['receiver'] and web['start']['ground']
    assert all(x['safe'] and x['point']=='through' and x['step']==x['t'] and x['draw']>0 and x['tri']>0 and
        x['solves']==x['steps']==6 and (not j or x['t']==f[j-1]['t']+6 and x['i']==f[j-1]['i']+1) for j,x in enumerate(f))
    calls=[x for x in f if x['phase']=='calling']; o=[x for x in f if x['phase']=='outbound']; held=[x for x in f if x['phase']=='hold']
    assert all(x['active']==106 and x['deck'] and not x['fallback'] and not x['door'] and not x['hold'] for x in calls)
    assert all(x['active']==7784 and x['fallback']==FALLBACK and x['seat']=='seated' and x['lock'] and
        not x['door'] and not x['capsule'] and x['gap']<.001 for x in o+held)
    assert len(held)>=6 and all(x['hold']=='user-stop' and x['v']==0 and x['dist']==o[-1]['dist'] for x in held)
    assert [c['name'] for c in clicks]==STAGES and all(c['trusted'] and c['raf']>=c['end']>=c['begin'] for c in clicks)
    assert web['rows'][-1]['refusals']==1 and clicks[4]['post']-clicks[4]['parts']==1
    assert f[len(calls)]['dist']==base['samples'][1377]['dist'] and f[len(calls)]['v']==0
    info=dict(**pick(web,'version web launcher browser viewport fresh protectedKeys assets errors'),
        **pick(web['start'],'quality offline engine'),arrive=pick(web['arrive'],'steps frames peak permitted legs zone brake speed active ready'),
        buttons=[dict(**pick(x,'name trusted at'),handlerUs=us(x['end']-x['begin'])) for x in clicks],frames=len(f),safeFrames=sum(x['safe'] for x in f),
        finalM=f[len(calls)]['dist'],stopBefore=o[-1]['v'],stopAdvance=held[0]['dist']-o[-1]['dist'],
        stopAfter=held[0]['v'],heldFrames=len(held),insideRefused=web['rows'][-1]['refusals'],fallback=o[0]['fallback'])
    save(d/'buttons.json',info)
    dump(d/'web.csv','frame steps solves reads trees heads bodies raf_us callback_us sim_us render_us draw triangles',
        [[i,x['steps'],x['solves'],x['reads'],x['full']-y['full'],x['heads']-y['heads'],x['shapes']-y['shapes'],
        *[us(x[k]) for k in ['ms','cpu','sim','render']],x['draw'],x['tri']] for i,(x,y) in enumerate(zip(calls[5:-5],calls[4:]),1)])
def check(d):
    t=read(d/'safety.json'); m=t['faults']
    for name in ['lease','pin','dynamic']:
        a=m[name]; assert a['tick']==965 and a['samePrefix']==964 and a['prev']>2 and a['legacy']==8
        assert a['stationary']==31 and a['delta']==a['next']==0 and not a['door'] and a['noBoard'] and a['unseated'] and a['canReset']
        if name=='pin':
            assert a['shift']>.089 and a['live'] and a['pin'] is None and a['reason']=='moving-or-occupied-unproved-point'
            assert a['same']==a['prev'] and a['lastFault']=='unlocked'
        else:
            assert a['same']==0 and a['reason']=='empty-motion'
    assert m['lease']['first'] and m['lease']['wasGranted'] and m['lease']['denied']==2 and m['lease']['lastFault']=='unlocked'
    z=m['dynamic']; assert z['before']==z['after'] and z['hits']==2 and z['lastFault']=='unknown-physical-blocker'
    assert z['fallback']==dict(tick=965,why='createRigidBody',active=7784)
    e=t['exit']; assert e['legacy']==8 and e['phase']=='docked' and e['deck'] and not e['door'] and e['brake']=='brake'
    assert e['checks']==8544 and e['penetrations']==e['ungrounded']==0 and e['removed']==15
    assert e['events']==['seated','door-line','edge','plate-refused','safe','plate-clear','safe-exit']
    r=read(d/'buttons.json'); f=table(d/'web.csv')
    assert r['web']==WEB and str(r['version'])=='69' and r['quality']==0 and r['viewport']==dict(width=480,height=300)
    assert r['launcher']=='146eb26a0792e392f69900dc202acbcd9479891db1453f606d20ef9bfc30bdbf'
    assert 'SwiftShader' in r['engine'] and r['offline'] and r['fresh'] and not r['errors'] and r['protectedKeys']==8
    assert [x['name'] for x in r['buttons']]==STAGES and all(x['trusted'] for x in r['buttons'])
    a=r['arrive']; assert a['permitted']==691 and a['steps']==696 and a['legs']==1 and a['speed']==0 and a['ready']
    assert r['finalM']==18.73928984933547 and r['heldFrames']>=6 and r['insideRefused']==1 and r['fallback']==FALLBACK
    assert r['safeFrames']==r['frames'] and r['stopBefore']>1 and r['stopAdvance']==r['stopAfter']==0
    assert len(f)==105 and all(x['frame']==i and x['steps']==x['solves']==6 and x['draw']>0 and x['triangles']>0 for i,x in enumerate(f,1))
    total={k:sum(x[k] for x in f) for k in ['steps','solves','reads','trees','heads','bodies','draw','triangles']}
    assert [total[k] for k in ['steps','solves','reads','trees','heads','bodies']]==[630,630,487085,631,145356,24226]
    return dict(scope='69 only. Offline cloud SwiftShader. No hardware FPS.',frames=len(f),**total,
        **{k:stats([x[k+'_us'] for x in f]) for k in ['raf','callback','sim','render']})
if __name__=='__main__':
    if len(sys.argv)==4 and sys.argv[1]=='--private':
        w,d=map(Path,sys.argv[2:]); export(w,d); save(d/'web.json',check(d))
    else:
        assert len(sys.argv)==1
        q=check(HERE); assert read(HERE/'web.json')==q
        print('69 controls passed',q)

