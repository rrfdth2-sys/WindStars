"""Read-only checks on the 113 single-session export, independent of any browser or game."""
import hashlib,math,json,sys,csv,statistics,copy,collections,os
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
here=Path(__file__).resolve().parent
prior=Path(os.environ.get('UPSTREAM',here.parent/'unified-61-assist110-20261227'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def get(p):return json.loads(p.read_bytes())
def approx(a,b,eps=1e-8):assert abs(a-b)<eps,(a,b,eps)
def xyz(q):return [q[k] for k in ['dx','dy','dz']]
def load():
    w=get(here/'web.json');ident=get(here/'identity.json')
    assert sha(here/'identity.json')==w['identity'] and sha(here/'ui.json')==w['ui']
    assert sha(here/'route.mjs')==w['runScripts']['route.mjs']
    for name,dig in ident['upstream'].items():
        raw=(prior/name).read_bytes()
        assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==dig
    assert sha(prior/'build.json')=='e36bd6dc86102e45b3c6e249bb5a8660492b67268c521f4c5b2bbae24088fe7d'
    assert sha(prior/'physics.py')=='b8c8f3b7df6ca5ea8ff105551bbd7c7af144bf36075290ad19cf69e46ce008c7'
    sys.path.insert(0,str(prior))
    from physics import approach
    build=get(prior/'build.json')
    for k in ['source','web','launcher','uiCSS']:assert w[k]==build[k]
    old=get(prior/'reversal.json')
    for k,v in ident['versions'].items():assert old['verified']['join' if k=='113' else k]==v
    assert ident['model']==old['preservedModel'] and ident['style105']==old['style105'] and ident['tour']==old['tourSources']
    native=get(prior/'bridge.json')
    assert native['stats']['web']==build['web']
    comparison={}
    for name,dig in native['tracks'].items():
        assert sha(prior/name)==dig
        for q in csv.DictReader((prior/name).read_text().splitlines(),delimiter='\t'):
            comparison[int(q['step'])]=[int(q[k])*1e-6 for k in ['rail_um','speed_um_s']]
    frames=[]
    for name,dig in w['files'].items():
        assert sha(here/name)==dig
        for q in csv.DictReader((here/name).read_text().splitlines(),delimiter='\t'):
            frames.append({k:None if v=='-' else v if k in ['arm','reason','command','phase','mode','target'] else float(v) if '.' in v or 'e' in v.lower() else int(v) for k,v in q.items()})
    ui=get(here/'ui.json')
    for layout in ui['layouts']:
        if layout:layout['controls']=ui['controlSets'][layout['controls']]
    return w,frames,ui,comparison,approach

def empty(s,stop):
    """Flat final stretch. The first step after requesting the stock driver's park has no traction."""
    v=0;pressure=1
    for i in range(1,600):
        d=max(0,stop-s)
        if i>1:pressure=max(0,pressure-1/60/.23)
        cap=min(3.1,math.sqrt(2.24*d),max(.15,d*1.30))
        hazard=2.35 if v>cap+.065 or d<=1e-7 else 0
        traction=1.38 if i>1 and v<cap and not hazard else 0
        v=max(0,v+traction/60-(max(2.35*pressure,hazard)+.19+v*.072)/60)
        s+=min(d,v/60)
        if abs(s-stop)<1e-7:v=0
        yield s,v
        if d==0:return
    raise AssertionError('no final brake tick')
def metric(values):
    values=sorted(values)
    return [round(statistics.median(values),4),round(values[math.ceil(.95*len(values))-1],4)]
def audit(w,frames,ui,comparison,approach):
    assert w['base']=='c839ce7573c7f95a285bddc040c40ddb97ad263b'
    assert w['web']=='a82849a4eb75cba38844d927b3016443fd21ef51ba24597cb2a134079646041b'
    assert w['source']=='dae404fb46332d5bc6025a53b8fa8ed04de2668ab01f07e32246f91724aa2e0f'
    assert w['checkpoint']=='75f4e39cbb64866b81e22ff34154aeab76c15dbd0d30c55efa2662a8f6c3cbc8'
    assert w['status']=='PASS' and w['finished'] and w['fresh'] and not w['errors'] and w['restoreError']<.25
    assert w['android']==w['deviceFPS']=='NOT RUN' and w['entry']=='https://appassets.androidplatform.net/index.html'
    ext=w['environment']
    assert ext['offline'] and ext['viewport']==[844,390] and ext['coarse'] and ext['dpr']==1 and ext['quality']==0
    assert ext['authority']=='native-services-only' and ext['noPublic'] and not ext['routable'] and ext['closed']=='m02.ridge-link.run.end'
    assert ext['motion83'] and ext['cabin85'] and ext['rig']==65 and ext['clips']==28 and ext['sliderCount']==1
    assert 'SwiftShader' in ext['render'] and w['version']=='158.0.8127.0'
    assert ext['speed']==[['0.5','3.1','.1','目标车速（米每秒）']]
    assert w['knownWorld']['owner']==ext['owners'][0]=='m02.silver-foothills'
    assert len(w['knownWorld']['other'])==2 and all(row[2:]==[0,0] for row in w['knownWorld']['other'])
    wx=w['audit'];db=w['legacy']
    assert not any(wx[k] for k in ['dual','paired','multiple','oldMismatch'])
    assert wx['cycles']>=len(frames) and wx['call']>0 and wx['trial']>0
    assert wx['reads']==6*wx['observations'] and wx['observations']>=len(frames)
    assert db['status']=='PASS' and db['crc32cChecked']>0 and db['originals']==6 and w['legacyCheckpoints']==5
    assert db['candidateKeys']==2 and db['candidateWrites']>=2 and not db['legacyOverwrites'] and not db['deletions']
    assert len(frames)==w['frames'] and len(frames)>460
    rows={q['n']:q for q in frames}
    assert len(rows)==len(frames)
    e=w['events'];first=frames[0];last=frames[-1]
    def f(k):return rows[e[k]]
    def controls(q):return (ui['layouts'][q['ui']] or {}).get('controls',{})
    def title(q):return ui['labels'][q['text']]
    def onfoot(q):return q['phase']=='walk' and q['feet'] and q['capsule'] and not q['busy']
    def event(k,kind='click'):return [ev for ev in w['inputs'] if ev[2]==k and ev[1]==kind]
    counters=collections.Counter()
    lastrow=None
    for q in frames:
        n=q['n'];ct=controls(q);hud=ui['layouts'][q['ui']]
        assert q['trial'] in (0,1,2) and q['call'] in (0,1,2) and q['rev'] in (0,1,2,3,4)
        assert q['checks']==n+1 and q['fixed']==q['steps']==q['solves'] and 0<q['fixed']<=6
        assert q['active']>=106 and q['active']<7784 and q['colliders']>20000 and not q['faults']
        assert 3.6<=q['s']<=w['knownWorld']['stop'] and 0<=q['v']<=3.1 and q['reason'] in ('RUN','BRAKE','BERTH')
        approx(q['travel'],q['s']-3.6)
        if lastrow is not None:
            assert q['frame']==lastrow['frame']+1 and n==lastrow['n']+q['fixed'] and q['clock_ms']>lastrow['clock_ms']
            assert 0<=q['s']-lastrow['s']<=q['fixed']*3.1/60+1e-9
            assert 0<=q['tick']-lastrow['tick']<=q['fixed']
            if q['owner'] and lastrow['owner']:
                assert 0<=q['moved']-lastrow['moved']<=q['fixed'] and q['maxMove']<=.05166668
            if onfoot(q) and onfoot(lastrow):assert math.dist(xyz(q),xyz(lastrow))<=q['fixed']*.078
        lastrow=q
        if q['phase']=='walk':assert onfoot(q)
        else:assert q['busy'] and not q['capsule'] and q['owner']
        if q['phase']=='ride':assert q['rev'] in (1,3) and q['seatErr']<.00004
        if q['phase'] in ('board','exit'):assert not q['v'] and not ct and not q['canBoard']
        assert q['panels']==int(bool(hud)) and not (q['trial'] and q['call'])
        assert bool(q['trial'])==('trial' in ct) and bool(q['call'])==('call' in ct)
        assert bool(q['canBoard'])==('board' in ct) and bool(q['enabled'])==('speed' in ct)
        if q['trial']:assert q['phase']=='ride' and q['owner'] and not q['mode'] and not q['target'] and not q['call']
        if q['call']:assert onfoot(q) and q['owner'] and not q['canBoard'] and not q['trial'] and set(ct)=={'call'}
        if q['call']==1:assert not q['v'] and not q['mode'] and not q['target'] and not ct['call']['disabled'] and '点按请求召车' in title(q)
        if q['call']==2:assert q['mode']=='AUTO' and ct['call']['disabled'] and q['target']==w['knownWorld']['north']
        if q['mode'] or q['target']:assert q['call']==2 and not q['busy'] and not q['canBoard']
        if q['canBoard']:assert not q['v'] and q['owner'] and onfoot(q) and set(ct)=={'board'}
        if q['enabled']:assert q['phase']=='ride' and {'brake','speed','back','forward','auto'}<=set(ct)
        if hud:
            assert hud['visible'] and hud['lines']==1
            l,t,r,b=hud['rect']; ink=hud['ink']
            assert 0<=l<r<=844 and 0<=t<b<=390 and l-1<=ink[0]<ink[2]<=r+1 and t-1<=ink[1]<ink[3]<=b+1
            assert q['hits']==len(ct)*5
            for k,b in ct.items():
                counters[k]+=1
                x,y,r,bottom=b['rect']
                assert b['visible'] and b['hits']==5 and b['hit']==(not b['disabled'])
                assert 0<=x<r<=844 and 0<=y<bottom<=390 and r-x>=44 and bottom-y>=44
                for other in [hud['rect']]+[a['rect'] for key,a in ct.items() if key!=k]:
                    assert r<=other[0] or bottom<=other[1] or x>=other[2] or y>=other[3]
        for key in ['frame_ms','raf_ms','sim_ms','solver_ms','render_ms','draw','tri','readCount']:
            assert q[key]>=0 and math.isfinite(q[key])
    # The browser's input trail is separate from its per-frame telemetry.
    touches=w['inputs'];prevTime=-1;prevN=-1
    for n,kind,key,trusted,device,value,x,y,ms,(s0,v0),text in touches:
        assert n>=prevN and ms>=prevTime and trusted and kind!='pointercancel'
        assert device=='touch' or key=='speed' and kind in ('input','change')
        prevN,prevTime=n,ms
        row=rows[n];approx(s0,row['s']);approx(v0,row['v'])
        if key=='stick':
            assert onfoot(row) and math.dist([x,y],w['stick'][:2])<min(w['stick'][2:])
        elif kind in ('pointerdown','pointerup','click'):
            b=controls(row)[key]
            assert b['hit'] and not b['disabled']
            if key!='speed':assert math.dist(b['center'],[x,y])<=1.5
            else:assert b['rect'][0]<=x<=b['rect'][2]
    actions=[x[2] for x in touches if x[1]=='pointerdown']
    assert actions==[x[2] for x in touches if x[1]=='pointerup']
    main=[x for x in actions if x not in ('stick','auto','brake','speed')]
    assert main==['board','forward','trial','exit','call','board','exit']
    assert [t[2] for t in touches if t[1]=='click' and t[2] in main]==main
    assert len(event('stick','pointerdown'))==len(w['steering'])>=4
    t0,t1=[x[0] for x in event('board')]
    r0,r1=[x[0] for x in event('exit')]
    drive=event('forward','pointerdown')[0][0];lift=event('forward','pointerup')[0][0]
    click=event('trial')[0][0];call=event('call')[0][0]
    offered=next(q['n'] for q in frames if q['trial']==1)
    ready=next(q['n'] for q in frames if q['call']==1)
    assert t0<drive<offered<=lift<=click<e['stopped0']<r0<e['ground']<e['C1']<e['C2']<e['C3']<ready<=e['C4']<=call
    assert call<e['dispatch']<=e['empty-moving']<e['north-arrived']<t1<e['north-ride']<=r1<e['north-ground']<e['finish']
    assert first['station']==1 and first['s']==3.6 and first['v']==0 and first['canBoard'] and first['rev']==0
    assert event('trial')[0][-1]=='辅助试停' and event('call')[0][-1]=='召唤矿车'
    assert rows[call]['call']==1 and rows[click]['trial']==1
    assert all(not q['v'] and q['s']==3.6 for n,q in rows.items() if n<=drive)
    # Same-build native comparison is restricted to equal manual driving input.
    powered=[(n,q) for n,q in rows.items() if drive<=n<=lift and n-drive<=1649-46]
    residual=max(abs(q[k]-comparison[n-drive+46][i]) for n,q in powered for i,k in enumerate(['s','v']))
    assert len(powered)>245 and residual<=.00000051
    for n,q in rows.items():
        if drive<n<=lift:assert q['command']=='DRIVE' and q['arm']=='power' and q['speed']==3.1
        if offered<=n<=click:assert q['trial']==1 and .75+q['v']**2/4<=80.030182-q['s']<=9
        if n<offered or n>e['stopped0']:assert not q['trial']
        if n<ready or n>=e['north-arrived']:assert not q['call']
        if ready<=n<=call:assert q['call']==1 and not q['canBoard']
    x,v=rows[lift]['s'],rows[lift]['v']
    for n in range(lift+1,click+1):
        v=max(0,v-(.19+.072*v)/60);x+=v/60
        if n in rows:
            approx(rows[n]['s'],x);approx(rows[n]['v'],v)
            assert rows[n]['command']=='COAST'
    curve=list(approach(rows[click]['s'],rows[click]['v']))
    predicted=click+len(curve);modelErrors=[]
    for n,q in rows.items():
        if not click<n<=r0:continue
        x,v,braking=curve[min(n-click,len(curve))-1]
        modelErrors.append(max(abs(q['s']-x),abs(q['v']-v)))
        assert q['phase']=='ride' and q['rev']==1 and q['speed']==3.1 and not q['station']
        assert (q['arm'],q['command'])==(('brake','PARK') if braking else ('power','DRIVE'))
        if q['v']>0:
            assert 'exit' not in controls(q)
            if braking:assert '试停制动' in title(q) and not q['trial']
            else:assert '试停辅助中' in title(q) and q['trial']==2
        if 'exit' in controls(q):assert not q['v'] and n>predicted and title(q)=='已停稳 · 可下车探索'
    assert len(modelErrors)>35 and max(modelErrors)<1e-8
    rest=f('stopped0')['s'];offset=1000*(rest-80.030182)
    parked=next(n for n,q in rows.items() if n>click and 'exit' in controls(q))
    assert abs(offset)<20 and parked==e['stopped0'] and 0<parked-predicted<=6
    assert e['slow']<e['braking']<parked and f('braking')['v']>0
    assert all(q['s']==rest and not q['v'] for n,q in rows.items() if parked<=n<=call)
    # Ordinary transfer takes .52 s. The existing dry crossing has 16+36+10 fixed steps.
    transfers=[]
    for start,rev,span,phase,after in [(t0,1,32,'board','ride'),(r0,2,62,'exit','walk'),(t1,3,32,'board','ride'),(r1,4,32,'exit','walk')]:
        observed=[q for n,q in rows.items() if start<n<start+span]
        done=next(q for n,q in rows.items() if n>=start+span)
        assert len(observed)>=span//6 and done['n']-start-span<6 and done['phase']==after and done['rev']==rev
        assert all(q['phase']==phase and q['busy'] and not q['capsule'] and q['rev']==rev and q['s']==rows[start]['s'] for q in observed)
        transfers.append(dict(click=start,samples=len(observed),durationSteps=span,observedDone=done['n'],revision=rev))
        if rev==2:
            a=xyz(rows[start]);b=xyz(observed[-1]);errs=[]
            for q in observed:
                t=max(0,min(1,(q['n']-start-16)/36))
                pred=[v+(v2-v)*t+(1.6*t*(1-t) if k==1 else 0) for k,(v,v2) in enumerate(zip(a,b))]
                errs.append(math.dist(pred,xyz(q)))
                assert title(q)=='跨栏下车'
            assert max(errs)<2e-7 and math.dist(a[::2],b[::2])>3
            transfers[-1]['maxPoseErrorM']=max(errs)
        else:
            # Infer the common destination of each ordinary transfer from all intermediate poses.
            a=xyz(rows[start]);ends=[]
            for q in observed:
                u=(q['n']-start)/(.52*60);fraction=u*u*(3-2*u)
                ends.append([x+(y-x-(.20*math.sin(math.pi*fraction) if j==1 else 0))/fraction
                             for j,(x,y) in enumerate(zip(a,xyz(q)))])
            consistency=max(math.dist(z,ends[-1]) for z in ends)
            settling=math.dist(ends[-1],xyz(done))
            assert consistency<1e-7 and settling<(.01 if phase=='exit' else 1e-7)
            transfers[-1].update(endpointResidualM=consistency,endpointToFirstDoneM=settling)
    footStart=transfers[1]['observedDone']
    assert rows[footStart]['canBoard'] and not rows[footStart]['station'] and '跨栏上车' in title(rows[footStart])
    assert all(onfoot(q) for n,q in rows.items() if footStart<=n<=t1)
    assert all(not q['canBoard'] for n,q in rows.items() if e['C1']<=n<e['north-arrived'])
    assert all(q['owner'] or q['phase']=='walk' and q['panels']==0 and not q['canBoard'] and q['rev']==0 for q in frames)
    assert sum(q['owner']==0 for q in frames)>0
    points=[math.dist(xyz(f('C'+str(i)))[::2],target) for i,target in enumerate(w['pointOffsets'],1)]
    assert len(points)==4 and max(points)<.075 and math.dist(xyz(f('C4')),w['deckOffset'])<.105
    approx(math.dist(xyz(f('north-deck')),w['deckOffset']),w['deckError'])
    def length(lo,hi):
        positions=[xyz(q) for n,q in rows.items() if lo<=n<=hi]
        return [math.fsum(math.dist(x,y) for x,y in zip(positions,positions[1:])),
                math.fsum(math.dist(x[::2],y[::2]) for x,y in zip(positions,positions[1:]))]
    walked,flat=length(e['ground'],e['north-deck'])
    approx(walked,w['walkChordM']);assert 9.8<flat<=walked<15
    assert all(onfoot(rows[t[0]]) and footStart<t[0]<call for t in event('stick','pointerdown'))
    for st,down,up in zip(w['steering'],event('stick','pointerdown'),event('stick','pointerup'),strict=True):
        assert st['before']<=down[0]<up[0]<=st['rest']
        goal=w['pointOffsets'][int(st['label'][1])-1]
        approx(st['residual'],math.dist(xyz(rows[st['rest']])[::2],goal))
        approx(st['miss'],math.dist(xyz(rows[st['before']])[::2],goal))
    dst=w['knownWorld']['stop']
    approx(dst,86.36387789554766)
    emptyCurve=list(empty(rest,dst))
    emptySeen=[q for q in frames if call<q['n']<=e['north-arrived']]
    errors=[];baseTick=rows[call]['tick']
    for q in emptySeen:
        i=q['n']-call
        idx=min(i,len(emptyCurve))
        x,v=emptyCurve[idx-1]
        assert q['tick']==baseTick+idx
        assert q['owner'] and q['rev']==2 and onfoot(q) and not q['trial']
        assert q['call']==(2 if i<len(emptyCurve) else 0)
        assert q['canBoard']==int(i>=len(emptyCurve))
        assert math.dist(xyz(q),w['deckOffset'])<.11
        errors.append(max(abs(q['s']-x),abs(q['v']-v)))
    assert max(errors)<1e-8 and len(emptySeen)>45
    assert all(q['queries']>a['queries'] for a,q in zip([rows[call]]+emptySeen[:-2],emptySeen[:-1]))
    assert all(q['tick']==rows[r0]['tick'] for n,q in rows.items() if r0<=n<=call)
    assert rows[call]['tick']==rows[r0]['tick'] and rows[call]['moved']==rows[r0]['moved']
    assert e['north-arrived']-call>=len(emptyCurve) and e['north-arrived']-call-len(emptyCurve)<6
    tail=emptySeen[-1]
    assert tail['s']==dst and tail['station']==2 and not tail['v'] and tail['arm']=='brake'
    assert tail['tick']-baseTick==349
    atZero=[q for q in emptySeen[:-1] if q['s']==dst and q['v']==0]
    assert atZero and all(q['arm']!='brake' and not q['canBoard'] and q['call']==2 for q in atZero)
    assert max(q['v'] for q in emptySeen)>2 and tail['queries']>rows[call]['queries']
    assert not any(q['v'] or q['s']!=dst or q['station']!=2 for n,q in rows.items() if n>=e['north-arrived'])
    approx(dst-rest,w['emptyM'])
    assert all(q['phase']=='ride' and q['rev']==3 and q['busy'] and not q['capsule'] for n,q in rows.items() if e['north-ride']<=n<=r1)
    assert f('north-ground')['canBoard'] and last['rev']==4 and last['canBoard'] and onfoot(last)
    assert all(onfoot(q) and q['canBoard'] and q['station']==2 for n,q in rows.items() if n>=e['north-ground'])
    assert w['groundSave']['region']=='windstars.base.site.mirror' and w['groundSave']['layer']=='L0' and w['finishSave']['layer']=='L0'
    assert all(item[1]=='PASS' for item in w['extra'])
    assert [item[0] for item in w['extra']]==['brake','pick','close','speed-down','speed-back']
    assert '制动停车' in title(f('brake')) and f('brake')['command']=='PARK'
    assert f('picker-open')['picker'] and not f('picker-open')['enabled'] and not f('picker-close')['picker'] and f('picker-close')['enabled']
    assert f('speed-down')['speed']<2.1 and f('speed-back')['speed']==3.1
    assert len(event('auto'))==2 and len(event('brake'))==1 and len(event('speed','input'))>=2
    assert all(row[2] for row in w['picker']) and any('镜月北岸' in row[0] and row[1] for row in w['picker'])
    count=sum(q['fixed'] for q in frames)
    assert count==last['n']-first['n']+first['fixed']==sum(q['solves'] for q in frames)
    return {'status':'PASS','scope':'113 / 844 x 390 offline Chromium / synthetic save / one session',
        'frameSpan':[first['frame'],last['frame']],'sampleStepSpan':[first['n'],last['n']],
        'sampleCount':len(frames),'fixedSteps':count,'solves':sum(q['solves'] for q in frames),
        'inputThroughFinishSteps':last['n']-touches[0][0],'unobservedInitialSteps':first['n']-first['fixed'],
        'observedSeconds':round((last['clock_ms']-first['clock_ms'])/1000,3),
        'touchGestures':len(actions),'trustedEvents':len(touches),'actions':actions,
        'oldKeys':db,'legacyReads':wx['reads'],'UIObservations':wx['cycles'],'dualVisible':wx['paired'],'dualUsable':wx['dual'],
        'controlsByFrame':dict(counters),'controlPoints':sum(counters.values())*5,'disabledCallFrames':sum(q['call']==2 for q in frames),
        'active':[min(q['active'] for q in frames),max(q['active'] for q in frames)],'maxSeatErrorM':max(q['seatErr'] or 0 for q in frames),
        'initialM':first['s'],'driver':{'firstForward':drive,'firstOffer':offered,'released':lift,'releasedM':rows[lift]['s'],
            'sameInputFrames':len(powered),'nativeRoundoffMax':residual,'peakSpeedMps':max(q['v'] for q in frames)},
        'stop':{'click':click,'clickM':rows[click]['s'],'clickMps':rows[click]['v'],'referenceM':80.030182,
           'restM':rest,'errorMM':offset,'riderM':rest-first['s'],'assistM':rest-rows[click]['s'],
           'firstBrakeFrameStep':e['braking'],'modelRest':predicted,'observedReady':parked,
           'checkedSamples':len(modelErrors),'maxResidual':max(modelErrors)},
        'transfers':transfers,'walk':{'firstGround':footStart,'groundedFramesToCall':sum(footStart<=n<=call for n in rows),'measurement':[e['ground'],e['north-deck']],
             'steps':e['north-deck']-e['ground'],'frames':sum(e['ground']<=n<=e['north-deck'] for n in rows),
             'frameChordsM':walked,'horizontalChordsM':flat,'fullGroundToCallChordsM':length(footStart,call)[0],
             'waypointErrorsXZ':points,'deckErrorM':w['deckError'],'firstCallOffer':ready,
             'touchLegs':len(w['steering']),'noActiveServiceFrames':sum(not q['owner'] for q in frames)},
        'empty':{'click':call,'fromM':rest,'distanceM':dst-rest,'toM':dst,'allTravelM':tail['travel'],
             'firstSampleMoving':next(q['n'] for q in emptySeen if q['v']>0),'zeroBlocked':atZero[0]['n'],'firstBoardable':tail['n'],
             'sampledFrameCount':len(emptySeen),'railTicks':tail['tick']-baseTick,'motionSteps':tail['moved']-rows[call]['moved'],
             'peakMps':max(q['v'] for q in emptySeen),'queryCounterDelta':tail['queries']-rows[call]['queries'],
             'colliderCounts':sorted(set(q['colliders'] for q in emptySeen)),'maxResidual':max(errors)},
        'oldUI':{'pickerButtons':len(w['picker']),'speedChoices':[f(k)['speed'] for k in ['north-ride','speed-down','speed-back']],
          'brakeStep':e['brake'],'backInMainLoop':'hit-test only'},'finalFeet':last['feet'],'canBoardAgain':last['canBoard'],
        'softwareDiagnosticsOnly':{'columns':['median','p95'],'values':{k:metric([q[k] for q in frames]) for k in
           ['frame_ms','raf_ms','sim_ms','solver_ms','render_ms','draw','tri','readCount']},
           'renderSizes':[list(s) for s in sorted(set((q['pxW'],q['pxH']) for q in frames))]},
        'release':'HOLD','device':'NOT RUN'}

def tamper(data):
    """Mutate copies in memory only. No test changes a running game or saved evidence."""
    w,rows,ui,native,model=data
    tests=[]
    def reject(name,fn):
        d=copy.deepcopy((w,rows,ui))
        fn(*d)
        try:audit(*d,native,model)
        except AssertionError:tests.append(name);return
        raise AssertionError('accepted '+name)
    def change(tag,fn,k,v):
        def edit(w,rows,ui):
            t=next(q for q in rows if fn(q))
            t[k]=v(t[k]) if callable(v) else v
        reject(tag,edit)
    reject('wrong-build',lambda w,q,u:w.update(web='wrong'))
    reject('new-profile-required',lambda w,q,u:w.update(fresh=False))
    reject('wrong-seed',lambda w,q,u:w.update(checkpoint='wrong'))
    reject('wrong-service',lambda w,q,u:w['knownWorld'].update(owner='another'))
    reject('changed-secondary-stock',lambda w,q,u:w['knownWorld']['other'][0].__setitem__(2,.5))
    reject('legacy-touched',lambda w,q,u:w['legacy'].update(legacyOverwrites=1))
    reject('legacy-gap',lambda w,q,u:w['audit'].update(reads=w['audit']['reads']-1))
    reject('DOM-overlap',lambda w,q,u:w['audit'].update(dual=1))
    reject('non-trusted-tap',lambda w,q,u:w['inputs'][0].__setitem__(3,False))
    reject('wrong-device',lambda w,q,u:w['inputs'][0].__setitem__(4,'mouse'))
    reject('missing-click',lambda w,q,u:w['inputs'].remove(next(t for t in w['inputs'] if t[1:3]==['click','call'])))
    reject('missed-hit',lambda w,q,u:next(x for x in u['controlSets'] if 'trial' in x)['trial'].update(hits=4))
    reject('occluded-call',lambda w,q,u:next(x for x in u['controlSets'] if 'call' in x)['call'].update(hit=False))
    reject('missed-stick-leg',lambda w,q,u:w['steering'].pop())
    change('frame-gap',lambda q:True,'frame',lambda x:x+1)
    change('wrong-solver',lambda q:True,'solves',0)
    change('missing-guard',lambda q:True,'checks',0)
    change('fallback',lambda q:True,'faults',1)
    change('all-active',lambda q:True,'active',7784)
    change('early-dispatch',lambda q:q['trial']==1,'call',1)
    change('seat-motion',lambda q:q['phase']=='ride','seatErr',.1)
    change('transfer-gap',lambda q:q['phase']=='exit' and q['rev']==2,'dz',lambda x:x+.01)
    change('loss-of-ground',lambda q:q['call']==1,'feet',0)
    change('wrong-flag',lambda q:q['call']==2,'busy',1)
    change('empty-car-skip',lambda q:q['call']==2 and q['v']>0,'tick',lambda x:x+1)
    change('brake-not-confirmed',lambda q:q['call']==2 and q['station']==2,'canBoard',1)
    change('missing-query',lambda q:q['call']==2 and q['v']>0,'queries',0)
    change('gesture-even-when-moving',lambda q:q['trial']==2,'canBoard',1)
    change('wrong-speed',lambda q:q['trial']==2,'v',lambda x:x-.03)
    change('lost-distance',lambda q:q['call']==1,'travel',0)
    change('missing-last-exit',lambda q:q['rev']==4 and q['phase']=='walk','rev',3)
    reject('falsified-walk',lambda w,q,u:w.update(walkChordM=10))
    reject('falsified-position',lambda w,q,u:w['pointOffsets'][2].__setitem__(0,3.33))
    reject('falsified-empty-run',lambda w,q,u:w.update(emptyM=0))
    reject('old-picker-rejected',lambda w,q,u:w['extra'][1].__setitem__(1,'HOLD'))
    return tests
if __name__=='__main__':
    data=load()
    res=audit(*data);res['rejectedChanges']=tamper(data)
    if '--report' in sys.argv:print(json.dumps(res,indent=2,ensure_ascii=False))
    else:
        assert res==get(here/'verified.json')
        print('OK',res['sampleCount'],'frames',res['fixedSteps'],'steps',len(res['rejectedChanges']),'rejected changes')

