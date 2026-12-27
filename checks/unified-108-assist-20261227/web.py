"""Offline verification of the visible button, measured trajectory, transfer and return."""
import csv,sys,json,math
from hashlib import sha256
from pathlib import Path
from physics import approach,TARGET
from native import h,j,save
if not __debug__:raise RuntimeError('keep assertions')
root=Path(__file__).resolve().parent
def readframes(where,record):
    rows={}
    for filename,pin in record['frames'].items():
        path=where/filename;assert h(path)==pin
        for row in csv.DictReader(path.read_text().splitlines(),delimiter='\t'):
            n=int(row['step']);assert n not in rows
            rows[n]={k:v if k in ['arm','command','phase'] else None if v=='-' else float(v) for k,v in row.items()}
    return rows
def count(events,kind,id):
    return [x for x in events if x[1]==kind and x[2]==id]
def one(events,kind,id):
    found=count(events,kind,id)
    assert len(found)==1,(kind,id,len(found))
    return found[0]
def xyz(q):return [q[k] for k in 'xyz']
def near(a,b,eps=1e-8):assert abs(a-b)<eps,(a,b,eps)
def transfer(rows,base,action,start,seat,s):
    outgoing=action=='exit'
    sequence=[q for t,q in rows.items() if start<t<start+62]
    assert len(sequence)>=9 and all(q['phase']==action and q['revision']==(2 if outgoing else 3) and q['busy'] and not q['capsule'] for q in sequence)
    done=next(q for t,q in rows.items() if t>=start+62)
    assert done['step']-start<68 and done['phase']==('walk' if outgoing else 'ride')
    foot=xyz(sequence[-1] if outgoing else sequence[0])
    def pose(n):
        u=max(0,min(1,((n if outgoing else 62-n)-16)/36))
        return [a+(b-a)*u+(1.6*u*(1-u) if i==1 else 0) for i,(a,b) in enumerate(zip(seat,foot))]
    residual=max(math.dist(xyz(q),pose(q['step']-start)) for q in sequence)
    assert residual<2e-7
    axis=[(b-a)/.18 if i!=1 else 0 for i,(a,b) in enumerate(zip(base['seat'],base['rail']))]
    near(math.hypot(*axis),1)
    shift=lambda p:[x+(s-base['s'])*d for x,d in zip(p,axis)]
    near(math.dist(seat,shift(base['seat'])),0,1e-7)
    rail=shift(base['rail'])
    assert [math.floor(foot[i]/32) for i in [0,2]]==[math.floor(seat[i]/32) for i in [0,2]]==[1,-3]
    if outgoing:
        near(foot[0],rail[0]+.02*axis[0]+3.15*axis[2],1e-7)
        near(foot[2],rail[2]+.02*axis[2]-3.15*axis[0],1e-7)
    # Exact piecewise distance to an expanded oriented bar, along each chord.
    def gap(a,b,rim):
        center=shift(rim)
        def local(p):
            x,y,z=[p[i]-center[i] for i in range(3)]
            return [x*axis[0]+z*axis[2],y+.897,x*axis[2]-z*axis[0]]
        origin=local(a);delta=[y-x for x,y in zip(origin,local(b))]
        ext=[rim[3]/2,rim[4]/2+.545,rim[5]/2]
        edges=sorted({0,1}|{(side*e-x)/d for x,d,e in zip(origin,delta,ext) if d for side in (-1,1) if 0<(side*e-x)/d<1})
        def distance(t):return math.hypot(*(max(0,abs(x+t*d)-e) for x,d,e in zip(origin,delta,ext)))-.287
        best=min(map(distance,edges))
        for lo,hi in zip(edges,edges[1:]):
            mid=(lo+hi)/2
            active=[(x-math.copysign(e,x+d*mid),d) for x,d,e in zip(origin,delta,ext) if abs(x+d*mid)>e]
            den=sum(d*d for _,d in active)
            if den:
                t=-sum(x*d for x,d in active)/den
                best=min(best,distance(min(hi,max(lo,t))))
        return best
    margin=min(gap(pose(i-1),pose(i),rim) for rim in base['rims'] for i in range(1,63))
    assert margin>=.01
    return dict(click=start,samples=len(sequence),firstDone=done['step'],maxResidual=residual,modeledGapMM=1000*margin,foot=foot)
def audit(where,old,geom,doc=None):
    build=j(where/'build.json');w=j(where/'touch.json') if doc is None else doc
    assert w['status']=='PASS' and w['web']==build['web'] and w['launcher']==build['launcher'] and w['source']==build['source']
    assert w['hashes']['runner']==j(where/'drivers.json')['touch.mjs'] and w['uiCSS']==build['uiCSS']
    assert w['session']['starts']==1 and w['session']['peersAtLaunch']==w['session']['code']==0 and w['fresh']
    assert w['approach']['steps']==w['approach']['solves']==4128 and w['approach']['canBoard'] and w['approach']['ground']
    assert w['entry']=='https://appassets.androidplatform.net/index.html' and w['approach']['trace']==w['walk']==j(old/'touch.json')['walk']
    assert w['before']['preserved']==6 and w['before']['candidateKeys']==2 and w['closedLog']['originals']==6
    assert w['closedLog']['status']=='PASS' and w['closedLog']['legacyOverwrites']==w['closedLog']['deletions']==0
    assert w['closedLog']['unchanged']==w['before']['hashes']
    for k in ['atStop','atLanding','atExploration','atReturn','atReboard','after']:assert w[k]==w['before']
    env=w['environment']
    assert env['offline'] and env['viewport']==[844,390] and env['coarse'] and env['dpr']==1 and 'SwiftShader' in env['render']
    assert env['authority']=='native-services-only' and env['noPublic'] and not env['routable'] and env['closed']=='m02.ridge-link.run.end'
    assert w['cold']==w['finalSettings'] and w['cold']['quality']==0 and w['cold']['adaptive'] and w['cold']['flow'] and w['cold']['weather']==0
    assert env['rig']==65 and env['clips']==28 and env['motion83'] and env['cabin85'] and env['sliderCount']==1 and not w['errors']
    assert not w.get('imageErrors') and set(w['images'])=={'assisting','stopped','exit','landed','away','board'}
    events={q['name']:q for q in w['events']};inputs=w['inputs'];rows=readframes(where,w);summary=w['summary']
    assert all(x[3] and x[4]=='touch' and x[2] in ['board','forward','trial','exit','stick'] for x in inputs)
    assert all(b[8]>=a[8] and b[0]>=a[0] for a,b in zip(inputs,inputs[1:]))
    assert [x[2] for x in inputs if x[1]=='pointerdown' and x[2]!='stick']==['board','forward','trial','exit','board']
    kinds=['board','forward','trial','exit','stick','stick','stick','board']
    assert summary['trustedTouches']==kinds
    assert [(t[2],t[1]) for t in inputs]==[(kind,event) for kind in kinds for event in ('pointerdown','pointerup','click')]
    for item in inputs:
        near(rows[item[0]]['s'],item[9][0]);near(rows[item[0]]['v'],item[9][1])
    assert len(events)==len(w['events'])
    assert env['speed']==[['0.5','3.1','.1','目标车速（米每秒）']] and env['query']
    assert w['android']==w['deviceFPS']=='NOT RUN'
    assert len(rows)==summary['count'] and summary['fixed']==summary['solves']==sum(q['fixed'] for q in rows.values())
    assert summary['active']==[min(q['active'] for q in rows.values()),max(q['active'] for q in rows.values())]
    assert h(where/'labels.json')==w['labelHash']
    lab=j(where/'labels.json')
    def layout(q):
        ident=int(q['shown'])
        if not ident:return '',{}
        value,index=lab['labels'][ident]
        return value,lab['layouts'][index]
    def control(q,name):
        _,a=layout(q);button=a['controls'][name]
        assert a['visible'] and a['lines']==1 and button['hits']==5 and button['hit'] and button['visible']
        x,y,r,b=button['rect']
        assert 0<=x<r<=844 and 0<=y<b<=390 and b-y>=44 and r-x>=44
        for p in [a['rect']]+[v['rect'] for k,v in a['controls'].items() if k!=name]:
            assert x>=p[2] or y>=p[3] or r<=p[0] or b<=p[1]
        return button
    last=None
    for n,q in rows.items():
        assert q['guard']==n+1 and q['fixed']==q['steps']==q['solves'] and 0<q['fixed']<=6
        if last:
            assert q['serial']==last['serial']+1 and q['step']==last['step']+q['fixed'] and q['now']>last['now']
            assert abs(q['s']-last['s'])<=3.1*q['fixed']/60+1e-8
        last=q
        assert q['owned']==7784 and q['vehicles']==5 and q['lifts']==2 and q['hp']==100 and 0<q['active']<7784
        assert q['bothBuffers'] and q['pins'] and q['otherStill']
        assert all(not q[k] for k in ['fallback','lost','blocker','motionFault','cabinFault','weather','interventions'])
        if q['phase']=='ride':
            assert q['seatError']<.00004 and q['revision'] in [1,3] and q['value']==3.1
        if q['phase']=='walk':assert not q['busy'] and q['capsule'] and q['foot']
        else:assert q['busy'] and not q['capsule'] and q['carActive']
    for q in events.values():
        x=rows[q['step']]
        assert x['serial']==q['serial'] and x['phase']==q['phase'] and x['revision']==q['revision']
        assert q['train'][0]=='m02.silver-foothills'
        near(x['s'],q['train'][1]);near(x['v'],q['train'][2]);near(math.dist(xyz(x),q['actor']),0)
    first=one(inputs,'pointerdown','forward');lift=one(inputs,'pointerup','forward')
    down=one(inputs,'pointerdown','trial');click=one(inputs,'click','trial');exit=one(inputs,'click','exit')
    boards=count(inputs,'click','board');assert len(boards)==2
    nearStep=events['north-approach']['step']
    assert first[0]<nearStep<=lift[0]<=down[0]<=click[0] and click[0]-nearStep>=42 and click[10]=='辅助试停'
    for x in [first,lift,down,click,exit,*boards]:
        near(rows[x[0]]['s'],x[9][0]);near(rows[x[0]]['v'],x[9][1])
    for t,q in rows.items():
        trial='trial' in layout(q)[1].get('controls',{})
        if t<nearStep:assert not trial
        elif t<=click[0]:
            assert trial and .75+q['v']**2/4<=TARGET-q['s']<=9 and q['v']>0
            b=control(q,'trial')
            assert math.dist(down[6:8],b['center'])<2
    for item in inputs:
        if item[2] in ('trial','exit'):
            b=control(rows[item[0]],item[2])
            assert math.dist(item[6:8],b['center'])<2
    assert all(q['phase']=='ride' and q['revision']==1 for t,q in rows.items() if first[0]<=t<=exit[0])
    assert all('trial' not in layout(q)[1].get('controls',{}) for n,q in rows.items() if n<first[0] or q['s']<TARGET-9-.00001)
    # Compare the untouched powered approach against the archived 108 run.
    oldDoc=j(old/'touch.json');prior=readframes(old,oldDoc);priorStart=one(oldDoc['inputs'],'pointerdown','forward')[0]
    assert oldDoc['web']==build['reference']
    agreement=[]
    for n,q in rows.items():
        if n<first[0] or n>lift[0]:continue
        original=prior.get(n-first[0]+priorStart)
        if original:
            assert original['arm']==q['arm'] and original['command']==q['command']
            agreement.append(max(abs(q['s']-original['s']),abs(q['v']-original['v'])))
    assert len(agreement)>240 and max(agreement)<1e-8
    x,v=lift[9]
    for n in range(lift[0]+1,click[0]+1):
        v=max(0,v-(.19+.072*v)/60);x+=v/60
        if n in rows:near(rows[n]['s'],x);near(rows[n]['v'],v)
    near(x,click[9][0]);near(v,click[9][1])
    series=list(approach(*click[9]))
    modelStop=click[0]+len(series)
    braking=next(i for i,row in enumerate(series) if row[2])
    trialSamples=0;residual=0;ready=None;slow=[];brakes=[]
    for n,q in rows.items():
        if not click[0]<n<=exit[0]:continue
        xx,vv,park=series[min(n-click[0]-1,len(series)-1)]
        residual=max(residual,abs(q['s']-xx),abs(q['v']-vv));trialSamples+=1
        assert q['phase']=='ride' and q['revision']==1 and q['arm']==('brake' if park else 'power')
        assert q['command']==('PARK' if park else 'DRIVE')
        label,hud=layout(q);assert hud['visible']
        if q['v']:
            assert 'exit' not in hud['controls']
            if park:
                assert '试停制动' in label and 'trial' not in hud['controls'];brakes.append(n)
            else:
                assert '试停辅助中' in label;control(q,'trial')
                if q['v']<=.51:slow.append(n)
        if 'exit' in hud['controls']:
            assert q['v']==0 and n>=modelStop and label=='已停稳 · 可下车探索'
            control(q,'exit')
            if ready is None:ready=n
    assert trialSamples>25 and residual<1e-8 and ready and brakes and slow and slow[0]<brakes[0]<ready<exit[0]
    stop=events['stopped0'];s=stop['train'][1]
    assert abs(s-TARGET)<.02 and stop['command']=='PARK' and stop['reason']=='BRAKE' and not stop['station']
    assert all(q['v']==0 and abs(q['s']-s)<1e-8 for t,q in rows.items() if t>=ready)
    assert ready==stop['step'] and ready-modelStop<=6
    assert all('exit' in layout(q)[1]['controls'] for t,q in rows.items() if ready<=t<=exit[0])
    assert events['stable0']['step']+1<=exit[0] and exit[0]<boards[1][0] and events['decision0']['phase']=='exit'
    seat=events['back-in-seat'];assert seat['phase']=='ride' and seat['revision']==3 and seat['train'][1]==s
    assert h(geom)=='f03c5f0de21eb08ab9885066326968404629f603d793b13f4e8b0e78cf15b652'
    out=transfer(rows,j(geom),'exit',exit[0],seat['actor'],s)
    ret=transfer(rows,j(geom),'board',boards[1][0],seat['actor'],s)
    assert math.dist(out['foot'],ret['foot'])<.18
    home=events['ground'];far=events['explore-rest'];back=events['returned']
    assert home['board'] and back['board'] and not far['board'] and not home['station'] and not back['station']
    feet=[q for n,q in rows.items() if home['step']<=n<=back['step']]
    assert len(feet)==w['onFootFrames'] and all(q['phase']=='walk' and q['foot'] and q['capsule'] and not q['busy'] for q in feet)
    near(math.dist(home['actor'],far['actor']),w['distance'])
    near(math.dist(home['actor'][::2],far['actor'][::2]),w['farHorizontal']);assert w['farHorizontal']>2.4
    near(math.dist(home['actor'],back['actor']),w['returnError']);assert w['returnError']<.18
    assert w['groundSave']['layer']=='L0' and w['groundSave']['region']=='windstars.base.site.mirror'
    assert w['walkHUD']['hits']==5 and w['walkHUD']['copyBoxes']==0 and w['walkHUD']['runLines']==1 and not w['walkHUD']['rail']
    return dict(status='PASS',web=w['web'],frames=len(rows),fixed=summary['fixed'],solves=summary['solves'],legacy=w['closedLog']['originals'],
        firstOfferStep=nearStep,offerM=rows[nearStep]['s'],releaseStep=lift[0],clickStep=click[0],leadSteps=click[0]-nearStep,
        gameSeconds=(click[0]-nearStep)/60,wallSeconds=(click[8]-events['north-approach']['now'])/1000,
        handoffM=click[9][0],handoffSpeed=click[9][1],distanceToTargetM=TARGET-click[9][0],distanceToRestM=s-click[9][0],
        firstSlowSample=slow[0],firstBrakeSample=brakes[0],modeledBrakeAfterStep=click[0]+braking,modeledRestStep=modelStop,ready=ready,
        stopM=s,errorMM=(s-TARGET)*1000,exitClick=exit[0],backInSeat=seat['step'],out=out,ret=ret,walkingSamples=len(feet),
        horizontalM=w['farHorizontal'],distanceM=w['distance'],returnMissM=w['returnError'],legacyManualSamples=len(agreement),
        manualMaxDifference=max(agreement),stopSamples=trialSamples,maxReplayResidual=residual,touchEvents=len(inputs),
        bounds=control(rows[nearStep],'trial'),active=summary['active'],session=w['session'])
if __name__=='__main__':
    old=root.parent/'unified-103-stop57-20261227';geom=root.parent/'unified-101-stop55-20261227/geometry.json'
    if len(sys.argv)>1:old,geom=map(Path,sys.argv[1:3])
    v=audit(root,old,geom)
    if len(sys.argv)>3:save(root/'web-audit.json',v)
    else:assert v==j(root/'web-audit.json')
    print(json.dumps(v,ensure_ascii=False,indent=1))
