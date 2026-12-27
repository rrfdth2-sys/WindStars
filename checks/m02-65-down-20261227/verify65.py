"""Offline evidence verifier, including motion bounds, independent seat and fixture checks.
python3 -B verify65.py [raw] [--mutations] [--complete]
"""
from pathlib import Path
from hashlib import sha256
import copy,gzip,math,sys,json
if not __debug__:raise SystemExit('assertions are required')
here=Path(__file__).resolve().parent
args=[x for x in sys.argv[1:]if not x.startswith('--')]
root=Path(args[0]) if args else here/'raw'
def read(name):return json.loads((root/(name+'.json')).read_bytes())
def sha(b):return sha256(b).hexdigest()
def near(a,b,tol=1e-8):
    assert math.isfinite(a) and math.isfinite(b) and abs(a-b)<=tol,(a,b,tol)
def xyz(p):return [p[k]for k in 'xyz']
def shell(r):return r['post']['body']if r['post']else xyz(r['t']['call']['position'])
def seatOffset(q):
    # Rotate the real model's seat relative to the collider centre.
    x,y,z,w=q;near(x*x+y*y+z*z+w*w,1,.000002)
    a,b=-.18,.369
    u,v,k=-2*z*b,2*z*a,2*(x*b-y*a)
    return [a+w*u+y*k-z*v,b+w*v+z*u-x*k,w*k+x*v-y*u]
def span(nums):
    a=list(nums)
    return [a[0],a[-1],len(a)]if a else None
def runs(nums):
    acc=[]
    for n in nums:
        if not acc or n!=acc[-1][1]+1:acc.append([n,n])
        else:acc[-1][1]=n
    return acc
m=read('run');ledger=read('ledger');events=read('events')
pins=json.loads((here/'pins.json').read_bytes())
assert pins['source63']=='54946666744e73fb7a04f08e4ecc4f8946621537'
assert pins['parent64']=='b25f2767f50e8663a9e01b09d70d26a47baa1f9c'
assert pins['source']==m['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
assert pins['runtime']=='056657a817c8d2ccd6a0942f0b09e3c93abc599b943dadbb40014b19e499a91c'
assert pins['web']==m['inputs']['manifest']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
assert pins['test']==m['test'] and pins['down']==sha((here/'down65.mjs').read_bytes())
assert pins['files']==pins['unchangedSource63']==854 and pins['keys63']==36 and pins['effectiveFlags']==55
assert m['stepSeconds']==1/60 and m['legacyInput']=='aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc'
assert m['tread']==dict(run=.365,width=1.45,drop=.125,meshColliderError=0,rotationDot=1,solids=1)
boot=m['bootstrap'];assert boot['authority']=='native-services-only' and not boot['publicRoute'] and boot['restored']
assert boot['vehicles']==5 and boot['lifts']==2 and boot['buffers']==[True,True] and boot['active']==106
st=m['station']['st'];hi=m['station']['high'];lo=m['station']['low']
home=st['home'];deck=st['deck'];rise=st['rise'];high=dict(st['stop'])[hi['id']]
assert st['id']=='m02.ridge-tide.loaded' and hi['id']=='m02.silver-ridge.a' and lo['id']=='m02.tide-ledge.b'
assert dict(st['stop'])[lo['id']]==home
assert [home,st['signal'],st['reverseSignal'],st['lowPort'],deck,st['highPort'],high,rise]==[
    1.8000000000000007,2.55,14.25,33.30830758581099,36.083307585810985,38.858307585810984,131.10034580084422,58.43519482333088]
assert st['noPublicRouting'] and not st['oldTideWestInService'] and st['closedPort']=='m02.ridge-link.run.end'
assert st['seams'][0]==['m02.ridge-tide.ridge-join',127.50034580084423]
assert events[0]['k']=='ready' and events[0]['n']==48 and events[0]['button'][:2]==[False,False]
assert events[0]['feet']['dry'] and events[0]['feet']['canStand'] and not events[0]['feet']['capObstruction']
assert events[1]['k']=='requested' and events[1]['n']==48 and events[1]['calling'] and not events[0]['calling']
assert m['tally']['clicks'][0]==[48,'call',True]
assert not m['tally']['firstFallback'] and not m['tally']['fullTicks'] and m['tally']['legacy']==8
assert [q[0]for q in ledger]==list(range(1,len(ledger)+1)) and sum(q[1]for q in ledger)==m['captured']
assert all(1<=q[1]<=60 and q[2]>0 and len(q[3])==64 for q in ledger)
assert sorted(p.name for p in root.glob('*.gz'))==[q[0]for q in m['chunks']]
raw=sha256();rows=[]
for filename,size,length,packed,flat in m['chunks']:
    assert filename==f'steps-{1+len(rows):05d}.jsonl.gz'
    b=(root/filename).read_bytes()
    assert len(b)==length and sha(b)==packed
    data=gzip.decompress(b);raw.update(data);lines=data.splitlines()
    assert sha(data)==flat and len(lines)==size
    rows.extend(map(json.loads,lines))
assert raw.hexdigest()==m['projectionSha256'] and len(rows)==m['captured']
assert sum(q['post']is not None for q in rows)==m['postSteps']
if m['postSteps']:
    assert m['downSHA']==pins['down'] and not m.get('fixtureError')
    f=m['fixtures'];assert len(set(f['handles']))==13==f['count']==f['pointQueries']
    assert f['kinds']==['landing-bar']*6+['landing-lock-pin']*2+['wheel-chock']*4+['deck']
    sizes=[[.11,.105,2.52]]*6+[[.093,.10,.27]]*2+[[.074,.12,.105]]*4+[[5.526,.163,2.445]]
    assert all(math.dist(a,b)<.00005 for a,b in zip(sizes,f['sizes'],strict=True))
    near(f['atHigh'][-1][1]+.085,rise,.00005)
both=[True,True];off=[False,False];lowLock=[True,False];highLock=[False,True]
body=rows[47]['t']['call']['body'];phys=rows[0]['x']['phys']
def validate(u,r):
    n=r['n'];t=r['t'];x=r['x'];a=r['post'];s,v,_=t['train'];c=t['call'];l=t['l'];z=t['z']
    assert r['steps']==r['solves']==n and (u is None and n==1 or u and n==u['n']+1)
    assert r['vehicles']==5 and r['lifts']==2 and r['buffers']==both and r['active']==106
    assert not r['fallback'] and not r['guard'] and not r['guardFallbacks'] and not any(r['guard83'].values()) and not r['failure85']
    assert r['legacyCount']==8 and x['health']==100 and x['phys']==phys
    assert x['receiver']==[True,True,True,False,False] and t['rig']==[False,False,False,True,True]
    assert t['capsule']!=t['busy'] and not r['climb'] and r['delta']<.8
    assert home-1e-8<=s<=high+1e-8 and abs(v)<=1.15 and all(math.isfinite(num) for num in t['p'])
    if u:assert r['fullIndexes']>=u['fullIndexes']
    if n<=48:
        assert s==home and v==0 and not (t['calling']or t['mounted']or t['busy']) and t['capsule']
        if 5<=n<=6:assert t['button'][1]
        if n==48:assert c['arm']=='brake' and c['live'] and t['button'][:2]==off
        return
    assert c['body']==body and c['live'] and c['id']==st['id']==l['id'] and not c['fault']
    assert t['role']=='m02.ridge-tide' and t['ui'] and not t['block'] and not t['hit']
    assert c['calling']==t['calling'] and c['reason'] not in ('QUERY_FAULT','OBSTACLE','EMERGENCY')
    assert x['gear'][1:]==[c['travel'],c['arm'],c['reason'],0]
    assert t['proof']['ports']==l['ports']==both and t['proof']['maxEndGap']<.016
    assert t['proof']['fixed']['maxHeadM']<.024 and t['proof']['fixed']['maxBedM']<.023
    assert not z['denied'] and not l['movingWithPin'] and not all(l['gate']) and not all(l['pins'])
    for j in range(2):
        if l['gate'][j]:assert l['pins'][j] and l['align'][j] and not l['gate'][1-j]
    if l['permit']:assert l['phase']=='dock' and l['pins']==l['gate']==l['align'] and any(l['pins'])
    p=u['t'];ps=p['train'][0];ds=s-ps;dy=l['dy'];py=(p['l']or{}).get('y',0)
    near(l['y']-py,dy);near(c['travel'],s-home)
    assert 0<=l['y']<=rise+1e-9 and abs(ds)<=1.15/60+1e-8 and abs(dy)<=1.2/60+1e-8 and not(ds and dy)
    assert abs(l['v'])<=1.2 and l['movingSteps']==(p['l']or{}).get('movingSteps',0)+int(abs(dy)>1e-9)
    assert math.dist(shell(r),shell(u))<.035
    if t['calling']:
        assert not a and c['direction']==1 and ds>=0 and v>=0 and t['ground'] and t['capsule'] and t['layer']=='L0'
        assert not(t['air']or t['busy']or t['mounted']or t['canBoard']or l['rider']) and t['phase']=='walk' and l['emptyGrant']
        assert math.dist(t['p'],hi['platform']['center'])<=1.36
    if t['mounted']:
        assert not t['calling'] and t['busy'] and not t['capsule'] and not t['canBoard'] and t['phase']=='ride'
        assert ds<=0 and v<=0
        if p['mounted']:assert l['rider']
    if ds!=0 or v!=0:
        assert t['calling'] if ds>0 or v>0 else (t['mounted'] and a and a['held'] and c['direction']==-1)
        assert l['permit'] and l['custody']=='rail' and l['phase']=='dock'
        low=max(s,ps)<=deck+1e-8 and min(s,ps)<deck
        assert l['side']==('low' if low else 'high') and l['pins']==(lowLock if low else highLock)
        path='main'if max(s,ps)<=st['signal']+1e-8 else 'west';rstate=z['real']
        assert z['authorized'] and not z['pending'] and z['selected']==rstate['locked']==rstate['seated']==path
        assert not rstate['moving'] and rstate['proved']
        if t['calling']:assert l['free'] and not l['clamped'] and l['closed']==l['pins'][::-1]
        if ds<0 and s<st['reverseSignal']-1e-7:assert x['reverse']==dict(s=14.25,brake='brake',v=0,observations=1)
    if z['real']['moving']or z['pending']:
        assert s==st['signal'] and ds==v==0 and c['arm']=='brake' and not z['real']['occupied'] and not z['authorized']
    if dy:
        assert l['owner']==st['id'] and l['deckFit'] and l['brake']==c['arm']=='brake' and l['phase']in ('transfer','landing')
        assert not l['permit'] and l['custody']=='deck' and l['gate']==l['pins']==off and s==deck and v==0
        assert z['selected']=='west' and z['authorized']
        near(shell(r)[0],st['center'][0],.00002);near(shell(r)[1],st['center'][1]+l['y']+.63,.00002);near(shell(r)[2],st['center'][2],.00002)
        if dy>0:
            assert t['calling'] and not l['rider'] and l['empty'] and l['emptyGrant'] and l['closed']==both
            assert l['clamped'] and l['boltsClear'] and not l['free'] and c['block']=='lift'
        else:
            assert t['mounted'] and l['rider'] and not t['calling'] and a and a['layer']=='L-1' and not a['held']
            assert 'emptyGrant'not in l and 'empty' not in l and c['direction']==-1
    if a:
        assert a['n']==n and a['live'] and not t['calling'] and 'emptyGrant'not in l
        # Production UI precedes the draw for loaded motion. Explicitly compare
        # its snapshot to the last drawn body, not to a newly invented pose.
        assert xyz(c['position'])==shell(u)
        if t['mounted']:
            assert a['seatError']<.001 and math.dist([b+v for b,v in zip(a['body'],seatOffset(a['rot']))],t['p'])<.001
            assert l['rider'] and not t['air'] and not t['window']
            if s>deck:assert a['layer']=='L0'
            if s<deck:assert a['layer']=='L-2'
        h=x['hardware'];assert h['solid'] and h['error']<.00005
        near(h['deckM'],l['y'],.00005)
        assert len(h['bars'])==6 and len(h['bolt'])==2 and len(h['chock'])==4
        closed=[];cleared=all(abs(k)<.004 for k in h['bolt'])
        for j in range(2):
            group=h['bars'][3*j:3*j+3];closed.append(all(abs(k)<.004 for k in group))
            assert all(-.004<=k<=2.554 for k in group) and max(group)-min(group)<.00005
            assert all(abs(k-2.55)<.004 for k in group)==l['gate'][j]
            assert (abs(h['bolt'][j]-.20)<.004 and l['align'][j])==l['pins'][j]
        locked=all(abs(k-.31)<.004 for k in h['chock']);free=all(abs(k+.06)<.004 for k in h['chock'])
        assert max(h['chock'])-min(h['chock'])<.00005
        if dy:assert locked and not free and cleared and closed==both
        if ds or l['permit']:assert free and not locked and closed==l['pins'][::-1]
    else:assert s==high or t['calling']
    if a and abs(s-home)<1e-7 and v==0:
        assert t['station']==lo['id'] and z['selected']=='main' and z['authorized']
        if t['phase']=='walk':
            assert a['exit']['id']==lo['id'] and a['exit']['capsuleEnabled'] and t['capsule'] and not t['busy']
            if a['segment']=='on-platform':
                assert t['canBoard'] and t['ground'] and not t['air'] and math.dist(t['p'],lo['platform']['center'])<.08
    if not t['busy'] and not t['calling']:
        assert v==0 and c['arm']=='brake' and not t['window']
        assert t['station']==(hi['id']if s==high else lo['id'])
run=[];up=[];down=[];out=[];back=[];boarded=[];called=[];points=[];changes=[]
seen=None;maxBody=0;maxSeat=0;maxDrift=0;maxGap=0;inputs=[]
firstStop=None;firstReverse=None;gateReport={}
for i,r in enumerate(rows):
    u=rows[i-1] if i else None
    try:validate(u,r)
    except Exception:
        print('failed at',i+1,file=sys.stderr);raise
    t=r['t'];n=r['n'];a=r['post'];l=t['l'];z=t['z'];s,v,_=t['train'];x=r['x']
    if r['inputs']:inputs.extend([n-1,row]for row in r['inputs'])
    if n<=48:continue
    c=t['call'];dy=l['dy'];prev=u['t'];ps=prev['train'][0];ds=s-ps
    maxBody=max(maxBody,math.dist(shell(r),shell(u)))
    if t['calling']:
        called.append(n)
        maxDrift=max(maxDrift,math.dist(t['p'],hi['platform']['center']))
    elif not firstStop:firstStop=n
    if t['mounted']:boarded.append(n)
    if ds>0:out.append((n,ds))
    if ds<0:back.append((n,-ds))
    if dy>0:up.append((n,dy))
    if dy<0:down.append((n,-dy))
    if c['direction']==-1 and firstReverse is None:firstReverse=n
    if z['real']['occupied']:points.append(n)
    if a:
        maxSeat=max(maxSeat,a['seatError']or 0)
        maxGap=max(maxGap,abs(x['hardware']['deckM']-l['y']))
    state=[t['phase'],c['block'],t['calling'],c['direction'],z['stage'],z['selected'],z['real']['occupied'],l['phase'],l['side'],
        l['permit'],l['gate'],l['pins'],l['rider'],t['canBoard'],t['station'],x['target'],bool(x['reverse']),a['segment']if a else None]
    if state!=seen:changes.append([n,*state]);seen=state
    if s<ps:
        for name,limit in [('ridgeJoin',st['seams'][0][1]),('highPort',st['highPort']),('lowPort',st['lowPort'])]:
            if ps>limit>=s:
                assert name not in gateReport
                gateReport[name]=dict(n=n,s=s,previous=ps,v=v,position=shell(r),rider=t['p'],layer=a['layer'],
                    side=l['side'],proof=t['proof']['fixed']['reverse'],query=t['query'],indexes=r['fullIndexes'])
assert called==list(range(49,(firstStop or len(rows)+1)))
assert inputs and inputs[0]==[48,['rail','call']]
assert all(row[0]=='rail'and row[1]in ('call','board','lift','main','auto','low','exit') or
           row[0]=='keyboard'and row[1]=='KeyS'and type(row[2])is bool for _,row in inputs)
assert len(set(i for i,_ in out)&set(i for i,_ in back))==0
assert len(runs(i for i,_ in up))<=1 and len(runs(i for i,_ in down))<=1
def first(pred):return next((r['n'] for r in rows[48:]if pred(r['t'],r['x'],r['post'])),None)
def at(i):return rows[i-1]['t']
def measured(ls):return math.fsum(v for _,v in ls)
def nums(ls):return [n for n,_ in ls]
def phaseMarks():
    return dict(firstMove=out[0][0] if out else None,
        switchUnlock=first(lambda t,x,a:t['z']['stage']=='unlock'),
        switchWest=first(lambda t,x,a:t['z']['selected']=='west' and t['z']['authorized']),
        lowDeck=first(lambda t,x,a:t['train'][0]==deck),
        liftClamp=first(lambda t,x,a:t['l'].get('clamped')),
        gatesClosed=first(lambda t,x,a:t['l'].get('closed')==both),
        pinsClear=first(lambda t,x,a:t['l'].get('boltsClear')),
        highPin=first(lambda t,x,a:t['l']['pins']==highLock),
        highOpen=first(lambda t,x,a:t['l']['gate']==highLock),
        highPermit=first(lambda t,x,a:t['l']['side']=='high' and t['l']['permit']),
        highCallReleased=firstStop,boardPhase=first(lambda t,x,a:t['phase']=='board'),
        mounted=boarded[0]if boarded else None,rider=first(lambda t,x,a:t['l']['rider']),
        reverse=firstReverse,reverseMotion=back[0][0]if back else None,
        onHighDeck=first(lambda t,x,a:t['mounted'] and t['train'][0]==deck and t['l']['side']=='high'),
        requestReady=first(lambda t,x,a:t['mounted'] and t['l']['ready']and t['l']['side']=='high'),
        loadedCustody=first(lambda t,x,a:t['mounted']and t['l']['custody']=='deck'),
        loadedClamped=first(lambda t,x,a:a and all(abs(b-.31)<.004 for b in x['hardware']['chock'])),
        loadedClosed=first(lambda t,x,a:a and all(abs(b)<.004 for b in x['hardware']['bars'])),
        loadedClear=first(lambda t,x,a:a and all(abs(b)<.004 for b in x['hardware']['bolt'])),
        lowPin=first(lambda t,x,a:a and t['l']['pins']==lowLock),lowOpen=first(lambda t,x,a:a and t['l']['gate']==lowLock),
        lowPermit=first(lambda t,x,a:a and t['l']['side']=='low'and t['l']['permit']),
        reverseBrake=first(lambda t,x,a:x['reverse']),signal=first(lambda t,x,a:a and t['train'][0]==st['signal']),
        main=first(lambda t,x,a:a and t['z']['selected']=='main'and t['z']['authorized']),
        lowTarget=first(lambda t,x,a:x['target']==lo['id'] and x['mode']=='MANUAL'),
        lowStation=first(lambda t,x,a:a and t['station']==lo['id']),
        exitPhase=first(lambda t,x,a:a and t['phase']=='exit'),restored=first(lambda t,x,a:a and not t['busy'] and t['capsule']))
milestones=phaseMarks()
if firstStop:
    assert at(firstStop)['station']==hi['id'] and at(firstStop)['canBoard'] and not at(firstStop)['window']
    near(measured(up),rise);near(measured(out),high-home)
    assert len(up)==3019 and runs(points)[0]==[344,746]
if boarded:
    assert firstStop and boarded==list(range(boarded[0],boarded[-1]+1))
    assert all(at(n)['train'][:2]==[high,0]for n in range(firstStop,boarded[0]+1))
    assert firstStop<milestones['boardPhase']<boarded[0]
if back:
    assert firstReverse and firstReverse>boarded[0] and back[0][0]>=firstReverse
    assert inputs[:3]==[[48,['rail','call']],[milestones['boardPhase']-1,['rail','board']],[boarded[0]+6,['keyboard','KeyS',True]]]
    assert at(firstReverse-1)['train'][1]==0 and at(firstReverse-1)['call']['arm']=='brake'
    assert m['postSteps']==len(rows)-boarded[0]-6
    near(measured(back),high-rows[-1]['t']['train'][0])
    assert all(at(n)['mounted']for n,_ in back)
# Join actual dispatches to the input edges consumed by the next physics step.
# An aligned cut can omit an edge on its final boundary until the following step.
if back:
    observed=[]
    for k in m['operations']:
        if k['n']>=len(rows):continue
        if 'click'in k:
            assert k['hidden'] is False and k['disabled'] is False
            # The native Element stub does not parse static innerHTML labels.
            # Exit is the pinned [data-m02="exit"] callback. Verify its actual
            # state transition and the next-step input instead of inventing text.
            labels={'lift':'启动升降机','main':'← 潮汐廊原线','auto':'手动停靠','low':'潮汐廊站','exit':None}
            assert k['text']==labels[k['click']]
            if k['click']=='exit':
                i=k['n'];before=at(i);after=at(i+1)
                assert k['station']==before['station']==after['station']==lo['id']
                assert before['train'][:2]==after['train'][:2]==[home,0] and before['call']['arm']=='brake'
                assert before['mounted'] and not before['capsule'] and not after['mounted']
                assert after['phase']=='exit' and after['busy'] and not after['capsule']
                assert rows[i]['inputs']==[['rail','exit']] and rows[i]['x']['revision']==rows[i-1]['x']['revision']+1
                assert milestones['exitPhase']==i+1
            if k['click']=='low':
                assert k['target']==lo['id'] and milestones['lowTarget']==k['n']+1
            observed.append([k['n'],['rail',k['click']]])
            if k['click']=='lift':
                q=at(k['n']);l=q['l']
                assert q['mounted'] and q['train'][:2]==[deck,0] and q['call']['arm']=='brake'
                assert l['ready'] and l['rider'] and l['deckFit'] and l['side']=='high'
                assert l['gate']==l['pins']==l['align']==highLock
        else:
            assert k['key']=='KeyS' and type(k['down'])is bool
            observed.append([k['n'],['keyboard',k['key'],k['down']]])
    assert observed==inputs[2:]
    assert [[n,k]for n,k,_ in m['tally']['clicks']if n<len(rows)]==[[n,a[1]]for n,a in inputs if a[0]=='rail']
    for pause in m.get('pauses',[]):
        q=rows[pause['n']-1]
        assert q['post']['segment']==pause['segment'] and q['post']['held']==pause['held']
        ends=[e for e in events if e['n']==pause['n'] and e.get('label')=='window-end']
        assert ends and ends[-1]['body']==shell(q) and ends[-1]['p']==q['t']['p']
        if not pause.get('resumed'):assert pause['n']==len(rows)
        else:
            resumed=next(e for e in events if e['n']==pause['n']and e.get('label')=='window-resume')
            for key in ['train','body','p','phase','seated','enabled','held','keys']:
                assert resumed[key]==ends[-1][key]
if down:
    assert len([1 for n,a in inputs if a==['rail','lift'] and n<down[0][0]])==1
    assert 'highPort'in gateReport and gateReport['highPort']['proof']>0
    assert milestones['loadedCustody']<milestones['loadedClamped']<milestones['loadedClosed']<milestones['loadedClear']<down[0][0]
    assert all(at(n)['mounted']for n,_ in down)
    near(measured(down),rise-rows[-1]['t']['l']['y'])
if milestones['lowPermit']:
    near(measured(down),rise)
    assert len(down)==3019 and down[-1][0]<milestones['lowPin']<milestones['lowOpen']<milestones['lowPermit']
if milestones['reverseBrake']:
    n=milestones['reverseBrake'];assert at(n)['train'][:2]==[st['reverseSignal'],0] and at(n)['call']['arm']=='brake'
if milestones['lowStation']:
    assert milestones['main']<milestones['lowTarget']<milestones['lowStation'] and len(runs(points))==2
    assert at(milestones['lowStation'])['train'][1]==0 and at(milestones['lowStation'])['call']['arm']=='brake'
    near(measured(back),high-home)
    assert list(gateReport)==['ridgeJoin','highPort','lowPort']
done=m['state']=='EMPTY_UP_LOADED_DOWN_EXIT'
if '--complete'in sys.argv:assert done
if done:
    assert m['completeFile'] and m['captured']==m['reported']==m['end']['steps']==m['tally']['checked']
    assert milestones['lowStation']<milestones['exitPhase']<milestones['restored'] and len(rows)-milestones['restored']>=48
    assert all(not q['t']['busy'] and q['t']['ground']and q['t']['capsule']and q['t']['canBoard']and q['t']['station']==lo['id']for q in rows[-48:])
    assert m['end']['saves']==2 and m['end']['writes']==4 and m['end']['climbTicks']==0
    assert [q[1]for q in m['tally']['clicks']]==['call','board','lift','main','auto','low','exit']
    e=next(e for e in events if e.get('k')=='low-stable')
    assert e['feet']['canStand']and e['feet']['dry'] and not e['feet']['capObstruction']
    assert e['exit']['id']==lo['id'] and e['exit']['capsuleEnabled'] and math.dist(e['p'],lo['platform']['center'])<.08
    assert m['other'][0][2]==m['other'][1][2]==0 and not m['yardOther'][0]['moving']
mutations=[]
def reject(n,name,path,value):
    q=copy.deepcopy(rows[n-1]);d=q
    for k in path[:-1]:d=d[k]
    assert d[path[-1]]!=value
    d[path[-1]]=value
    try:validate(rows[n-2],q)
    except AssertionError:mutations.append(name);return
    raise AssertionError('accepted bad observation '+name)
if '--mutations'in sys.argv:
    for name,path,value in [
        ('second-solve',['solves'],961),('active-count',['active'],107),('legacy',['legacyCount'],7),
        ('guard',['guardFallbacks'],1),('yard-grant',['x','receiver',4],True),('buffer',['buffers',0],False),
        ('switch',['t','z','authorized'],False),('wrong-shell',['t','call','body'],body+1),
        ('false-board',['t','mounted'],True),('early-traction',['t','l','permit'],False),
        ('teleport',['t','call','position','x'],0),('false-speed',['t','train',1],1.5)]:
        reject(960,name,path,value)
    if up:
        for name,k,v in [('pin','pins',lowLock),('gate','closed',lowLock),('grant','emptyGrant',False),
                         ('clamp','clamped',False),('seat','rider',True),('owner','owner',None)]:
            reject(up[0][0],name,['t','l',k],v)
    if back:
        for name,path,v in [('rider-lost',['t','l','rider'],False),('capsule',['t','capsule'],True),
            ('seat',['post','seatError'],1),('body',['post','body',0],0),('fixture',['x','hardware','solid'],False),
            ('key',['post','held'],False),('direction',['t','call','direction'],1)]:
            reject(back[0][0],'loaded-'+name,path,v)
    if down:
        for name,path,v in [('pin',['x','hardware','bolt',1],.2),('door',['x','hardware','bars',0],2.55),
            ('chock',['x','hardware','chock',2],-.06),('brake',['t','l','brake'],'power'),
            ('deck',['x','hardware','deckM'],0),('authority',['t','l','permit'],True)]:
            reject(down[0][0],'down-'+name,path,v)
    # New checks cover observed low-side frames only. No live state is changed.
    if milestones['lowPermit']:
        landing=down[-1][0]
        for n,name,path,v in [
            (landing,'false-permit',['t','l','permit'],True),
            (landing,'opening-in-motion',['x','hardware','bars',0],2.55),
            (milestones['lowPin'],'pin-not-engaged',['x','hardware','bolt',0],0),
            (milestones['lowOpen'],'no-low-lock',['t','l','pins'],off),
            (milestones['lowPermit'],'clamp-still-on',['x','hardware','chock'],[.31]*4),
            (milestones['lowPermit'],'unproved-low-port',['t','l','ports'],highLock)]:
            reject(n,'low-'+name,path,v)
    if 'lowPort'in gateReport:
        i=gateReport['lowPort']['n']
        for name,path,v in [('wrong-side',['t','l','side'],'high'),('missing-grant',['t','l','permit'],False),
              ('unauthorized-switch',['t','z','authorized'],False),('unproved-switch',['t','z','real','proved'],False),
              ('wrong-layer',['post','layer'],'L0'),('no-seat',['t','mounted'],False)]:
            reject(i,'low-cross-'+name,path,v)
    if milestones['reverseBrake'] and back[-1][0]>milestones['reverseBrake']:
        crossing=next((i for i,_ in back if at(i)['train'][0]<st['reverseSignal']-1e-7),None)
        if crossing:reject(crossing,'missing-reverse-stop',['x','reverse'],None)
    if milestones['main']:
        i=next(q['n']for q in rows if q['n']>milestones['signal']and q['t']['z']['real']['moving'])
        reject(i,'moving-while-occupied',['t','z','real','occupied'],True)
        reject(i,'points-under-power',['t','call','arm'],'power')
    if milestones['lowStation']:
        reject(milestones['lowStation'],'wrong-station',['t','station'],hi['id'])
    if done:
        n=len(rows)
        for name,path,v in [('capsule',['t','capsule'],False),('receipt',['post','exit','id'],hi['id']),
             ('legacy',['legacyCount'],7),('closed-board',['t','canBoard'],False),('standing',['t','ground'],False),
             ('yard-access',['x','receiver',3],True),('missing-buffer',['buffers',1],False)]:
            reject(n,'platform-'+name,path,v)
r=rows[-1];t=r['t']
stats=dict(result='PASS' if done else 'VERIFIED_PREFIX_HOLD',session=m['started'],ticks=len(rows),solves=r['solves'],
    complete=done,emptyRailM=measured(out),emptyRiseM=measured(up),loadedRailM=measured(back),loadedDropM=measured(down),
    railSegments={'empty':runs(nums(out)),'loaded':runs(nums(back))},rise=span(nums(up)),descent=span(nums(down)),
    occupancy=runs(points),milestones=milestones,reverseCrossings=gateReport,controls=inputs,
    maxBodyStepM=maxBody,maxHighDriftM=maxDrift,maxSeatErrorM=maxSeat if m['postSteps'] else None,
    maxDeckErrorM=maxGap if m['postSteps'] else None,maxRailMps=max(abs(q['t']['train'][1]) for q in rows),
    maxLiftMps=max(abs((q['t']['l']or{}).get('v',0))for q in rows),postDrawSteps=m['postSteps'],
    fullIndexes=[rows[0]['fullIndexes'],rows[47]['fullIndexes'],rows[firstStop-1]['fullIndexes']if firstStop else None,r['fullIndexes']],
    query=t['query'],body=body,legacy=r['legacyCount'],active=r['active'],roster=[r['vehicles'],r['lifts']],buffers=r['buffers'],
    airborne=runs(q['n']for q in rows if not q['t']['ground']and not q['t']['busy']),
    end=dict(n=r['n'],s=t['train'][0],v=t['train'][1],position=shell(r),actor=t['p'],model=t['cart'],state=t['phase'],
             gear=t['call']['direction'],arm=t['call']['arm'],reason=t['call']['reason'],station=t['station'],target=r['x']['target'],
             block=t['block'],hit=t['hit'],lift=t['l'],mechanics=r['x']['hardware'],points=t['z'],held=(r['post']or{}).get('held'),seat=t['mounted'],
             capsule=t['capsule'],ground=t['ground'],saves=t['saves'],board=t['canBoard'],proof=t['proof'],trigger=(r['post']or{}).get('segment')),
    pauses=m.get('pauses',[]),mutations=mutations,hash=m['projectionSha256'])
costs=[]
for q in rows:
    t=q['t'];p=q['post'];c=t['call'];n=q['n']
    lane='station-start' if n<=48 else 'empty-'+c['block'] if t['calling'] else p['segment'] if p else 'high-'+t['phase']
    if not costs or costs[-1]['name']!=lane:
        old=rows[n-2] if n>1 else q
        costs.append(dict(name=lane,first=n,priorIndexes=old['fullIndexes'],priorQueries=old['t']['query']))
    k=costs[-1]
    k.update(last=n,indexes=q['fullIndexes'],shapeQueries=t['query'])
for k in costs:
    k['builds']=k['indexes']-k['priorIndexes'];k['steps']=k['last']-k['first']+1
    k['shapes']=k['shapeQueries']-k['priorQueries']
assert sum(k['builds']for k in costs)==rows[-1]['fullIndexes']-rows[0]['fullIndexes']
stats['phaseCounters']=costs
if '--changes'in sys.argv:print(json.dumps(changes,ensure_ascii=False))
else:print(json.dumps(stats,indent=2,ensure_ascii=False))
