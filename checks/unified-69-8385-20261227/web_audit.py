"""Extract scalar production observations without the profile, locations, screenshots or save data.
With no arguments, re-check the exported Web evidence without Playwright or the private inputs.
"""
from stage import *
from copy import deepcopy
HERE=Path(__file__).resolve().parent
def project(work,session):
    root=session.parent
    start=j(root/(session.name+'-start.json'))
    src=session/'web.json'
    rec=j(src)
    build=j(HERE/'build.json')
    assert start['peers']==0 and start['browser']=='Chromium '+rec['browser']
    assert rec['driver']==start['driver']==h(work/'drive.mjs')
    assert rec['web']==build['web']['sha256'] and rec['model']==build['model']
    assert rec['launcher']==start['launcher']==h(root/'B1/play.mjs')==build['launcher']
    assert rec['fresh'] and rec['entry']=='https://appassets.androidplatform.net/index.html'
    assert rec['events'][-1]['name']=='end'
    assert rec['state'] in ('PASS','HOLD')
    fields='name tick frames sampledSteps sampledSolves phase seat active fallback members activeCabin sealed released checks lock door fixed canStand canDeploy canReturn capsule cabin deck blocked queued speed legs distance brake ground hidden anim draw triangles quality oldKeys vehicles lifts buffers bones clips failure bad refused revokes fullIndexes starts ends'.split()
    def row(e):return {k:e[k] for k in fields if k in e}
    items=[row(v) for v in rec['events'][:-1]]
    first=rec['events'][0]
    assert first['old']==8 and first['station'] and first['receiver'] and first['cannotCall']
    images=rec.get('images',[])
    for im in images:
        assert im['name'] in ('open','seat')
        path=session/(im['name']+'.png')
        assert path.stat().st_size==im['bytes'] and im['sha256']==h(path)
    report={k:rec[k] for k in ('state','entry','web','driver','model','launcher','fresh','viewport','origin','input','browser','stats','assets')}
    why=rec.get('error','')
    reason=('bounded Web prefix' if 'bounded Web prefix' in why else 'driver stopped' if why else '')
    report.update(raw=h(src),engine=first['engine'],offline=first['offline'],limitUTCms=start['limitUTCms'],
        stop=reason,limited=rec.get('limited',False),completedControls=rec.get('completedControls',False),
        errors=len(rec['errors']),errorSHA=sha(why.encode()) if why else None,
        images=images,events=items,finalSample=row(rec['finalSample']),
        scope='Fresh offline high preset. Production Web with SwiftShader in a 480 x 300 QA window. Counters are sampled at rendered frames. They do not replay the native step numbers.',
        deviceFPS='UNMEASURED')
    if 'occupiedM' in rec:report['occupiedM']=rec['occupiedM']
    snap=report['finalSample']
    call=next((q['distance'] for q in items if q['name']=='arrived'),None)
    if call is not None and 'distance' in snap:report['occupiedThroughFinalSampleM']=snap['distance']-call
    report['checks']=inspect(report)
    return report
def inspect(q):
    b=j(HERE/'build.json')
    assert q['driver']==j(HERE/'postflight.json')['driver'] and q['launcher']==b['launcher']
    assert q['web']==b['web']['sha256'] and q['model']==b['model']
    assert q['entry']=='https://appassets.androidplatform.net/index.html' and q['deviceFPS']=='UNMEASURED'
    assert q['fresh'] and q['offline'] and q['browser']=='158.0.8127.0' and 'SwiftShader' in q['engine']
    assert q['viewport']==dict(width=480,height=300)
    stats=q['stats']
    bad=[]
    def test(x,name):
        if not x and name not in bad:bad.append(name)
    rows=q['events']
    events={v['name']:v for v in rows}
    s=q['finalSample']
    test(q['errors']==0,'page errors')
    test(stats['bad']==0,'strict frame checks')
    test(stats['fallbacks']==0,'fallbacks')
    test(stats['minQuality']==2 and stats['legacy']==8 and stats['legacyFrames']==stats['frames'],'quality or legacy')
    test(stats['activeMin']==106,'min active')
    test(stats['activeMax']==106,'max active')
    test(stats['walkFrames']>0 and stats['airFrames']==stats['climbFrames']==0,'ground')
    test(stats['solves']==stats['steps']>0 and sum(stats['phases'].values())==stats['frames'],'frame counts')
    test(stats['lockedFrames']==sum(stats['phases'].get(k,0) for k in ('outbound','east','inbound')),'lock counts')
    expected='passenger deploy retract sit vista vista depart return stand retract retract'.split()
    for typ in ['clicks','presses']:
        keys=stats[typ]
        test(all(trusted for key,trusted in keys) and [k for k,_ in keys]==expected[:len(keys)],typ)
    test(len(stats['clicks'])<=len(stats['presses'])<=len(stats['clicks'])+1,'pointer sequence')
    prev=0
    for e in [*rows,s]:
        test(e['tick']>=prev and e['sampledSolves']==e['sampledSteps'],'sample order')
        test(e['quality']==2 and e['bones']==65 and e['clips']==28 and e['oldKeys']==8,'D and legacy keys')
        test(e['draw']>0 and e['triangles']>0,'WebGL draw')
        test(e['vehicles']==5 and e['lifts']==2 and e['buffers']==[True,True],'roster')
        test(e['active']==106 and not any(e[k] for k in ['bad','failure','fallback','refused','revokes']),'health')
        if e['phase'] in ['outbound','east','inbound']:
            test(e['lock'] and not e['door'] and not e['fixed'] and e['activeCabin'] and e['members']==16,'sealed')
            test(e['seat']=='seated' and not e['capsule'] and not e['canStand'] and not e['canDeploy'],'seated')
        prev=e['tick']
    order='start foot align up berth platform choose arrived open aisle inside-refused window ready seated space-clear outbound east inbound back standing doorway plate plate-refused deck closed return-gate down world'.split()
    milestones=[e['name'] for e in rows if not re.fullmatch(r'(outbound|inbound)-[0-9]+',e['name'])]
    test(milestones==order[:len(milestones)],'milestone order')
    if 'arrived' in events:
        a=events['arrived']
        test(a['speed']==0 and a['brake']=='brake' and a['legs']==1 and abs(a['distance']-18.73928984933547)<1e-8,'arrival')
        test(abs(s['distance']-a['distance']-q['occupiedThroughFinalSampleM'])<1e-9,'distance')
    if 'open' in events:test(events['open']['door'] and events['open']['fixed'] and events['open']['members']==15,'boarding')
    if 'inside-refused' in events:
        a=events['inside-refused']
        test(a['blocked']==1 and a['door'] and a['cabin'],'inside refusal')
    if 'seated' in events:test(events['seated']['seat']=='seated' and not events['seated']['capsule'],'seat')
    if 'space-clear' in events:test(events['space-clear']['queued']==0,'queue')
    if 'outbound' in events:test(stats['lockedFrames']>0 and events['outbound']['phase']=='outbound' and events['outbound']['speed']>0,'depart')
    if 'east' in events:
        a=events['east']
        test(a['phase']=='east' and a['lock'] and a['canReturn'] and a['speed']==0 and a['legs']==2,'east')
    if 'inbound' in events:test(events['inbound']['phase']=='inbound' and events['inbound']['speed']>0,'return')
    if 'back' in events:
        a=events['back']
        test(a['phase']=='docked' and a['door'] and a['fixed'] and a['released']==1 and not a['activeCabin'],'release')
        test(abs(q.get('occupiedM',0)-37.478579698670934)<1e-8,'distance complete')
    if 'standing' in events:test(events['standing']['ground'] and events['standing']['capsule'],'stand')
    if 'plate-refused' in events:test(events['plate-refused']['blocked']==2 and events['plate-refused']['door'],'plate')
    if 'closed' in events:test(not events['closed']['door'] and not events['closed']['fixed'],'stow')
    if q['limited']:test(q['stop']=='bounded Web prefix' and q['state']=='HOLD','limited state')
    elif q['stop']:bad.append('driver stopped before time limit')
    complete=q['state']=='PASS' and q['completedControls'] and milestones==order and not bad and s['hidden'] and s['ground']
    return dict(observedMilestones=milestones,remaining=order[len(milestones):],issues=bad,
        observed='HOLD' if bad else 'PASS_SAMPLED_PREFIX' if not complete else 'PASS_SAMPLED_ROUTE',
        fullWeb='PASS' if complete else 'HOLD')
if __name__=='__main__':
    if len(sys.argv)==3:
        print(json.dumps(project(*(Path(k).resolve() for k in sys.argv[1:])),indent=2,ensure_ascii=False))
    else:
        assert len(sys.argv)==1
        q=j(HERE/'web.json')
        assert q['checks']==inspect(q)
        tests={'activeMin':(105,'min active'),'minQuality':(1,'quality or legacy'),'legacy':(7,'quality or legacy'),'fallbacks':(1,'fallbacks'),'solves':(-1,'frame counts'),'airFrames':(1,'ground'),'lockedFrames':(-1,'lock counts')}
        for key,(value,label) in tests.items():
            assert label not in q['checks']['issues']
            t=deepcopy(q)
            t['stats'][key]=value
            assert label in inspect(t)['issues']
        print(json.dumps(dict(**q['checks'],negativeChecks=len(tests)),indent=2))
