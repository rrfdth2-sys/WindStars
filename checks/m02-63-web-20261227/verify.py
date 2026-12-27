"""Verify one Web run from its sanitized, lossless observer records. Python 3.10+, standard library."""
from pathlib import Path
from hashlib import sha256
from itertools import groupby
from copy import deepcopy
import gzip, json, math, sys, struct
if not __debug__: raise SystemExit('Assertions required')
root=Path(__file__).resolve().parent
ID='m02.ridge-tide.loaded'
ROUTE='m02.ridge-tide'
HIGH='m02.silver-ridge.a'
BASE='54946666744e73fb7a04f08e4ecc4f8946621537'
HOME=1.8
SIGNAL=2.55
SEAM=36.083307585810985
TOP=131.100345801
LIFT=58.43519482333088
CENTER=[-94.55598900613522,29.0568,-194.12351106938866]
BOTH=[True,True]
NONE=[False,False]
LOW=[True,False]
UP=[False,True]
def sha(b): return sha256(b).hexdigest()
def read(p): return json.loads(p.read_bytes())
def pos(q): return tuple(q['tide']['position'][k] for k in 'xyz')
def close(a,b,eps=1e-8): assert math.isfinite(a) and abs(a-b)<=eps,(a,b,eps)
def first(rows,p): return next((q['n'] for q in rows if p(q)),None)
def span(rows,p):
    x=[q['n'] for q in rows if p(q)]
    return [x[0],x[-1],len(x)] if x else []
def distinct(seq): return [k for k,_ in groupby(seq)]
def load(folder):
    meta=read(folder/'index.json')
    report=read(folder/'run.json')
    assert sha((folder/'run.json').read_bytes())==meta['runSHA256']
    assert sha((folder/'changes.jsonl').read_bytes())==meta['changesSHA256']
    assert sorted(x.name for x in folder.glob('frames-*.jsonl.gz'))==[b['name'] for b in meta['blocks']]
    blocks=[]
    for i,b in enumerate(meta['blocks'],1):
        assert b['name']=='frames-%03d.jsonl.gz'%i
        packed=(folder/b['name']).read_bytes()
        assert sha(packed)==b['sha256']
        raw=gzip.decompress(packed)
        assert sha(raw)==b['raw'] and raw.endswith(b'\n')
        lines=raw.splitlines()
        assert len(lines)==b['count']<=180
        assert json.loads(lines[0])['n']==b['first'] and json.loads(lines[-1])['n']==b['last']
        blocks.append(raw)
    raw=b''.join(blocks)
    assert len(raw)==meta['bytes'] and sha(raw)==meta['rawSHA256']
    rows=[json.loads(s) for s in raw.splitlines()]
    assert len(rows)==meta['frames']==report['observedFrames']
    assert rows[-1]==report['last']
    byStep={q['n']:q for q in rows}
    assert len(byStep)==len(rows)
    changes=[json.loads(line) for line in (folder/'changes.jsonl').read_bytes().splitlines()]
    assert len(changes)==meta['changes'] and all(byStep[t['n']]==t for t in changes)
    assert changes[0]==rows[0] and changes[-1]==rows[-1]
    for event in report['events']:
        assert byStep[event['n']]=={k:v for k,v in event.items() if k!='name'}
    for name,x in report['images'].items():
        data=(folder/(name+'.png')).read_bytes()
        assert len(data)==x['bytes'] and sha(data)==x['sha256']
        assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(844,390)
        assert x['pre'] in byStep and x['post'] in byStep and x['pre']<=x['post']
    identity=read(root/'identity.json')
    assert report['base']==identity['base']==BASE
    assert report['source']==identity['source']=='c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
    assert report['web']==identity['web']=='84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb'
    assert report['launcher']==identity['loader']
    assert identity['observer']==sha((root/'touch.mjs').read_bytes())
    obs={'positive':identity['observer'],
         'estop':'b25d681cb41786f426dee03f155121ed890e9a705eda43f3cdbe38a25b22fc50'}
    assert report['observer']==obs[report['lane']]
    assert report['checkpoint']=='aefb32a4f6eceb5d4a1c2602a654a16ec7e77aed68d774a9258c15e665ae70dc'
    assert report['lane']==folder.name
    assert report['fresh'] and report['version']=='158.0.8127.0'
    e=report['environment']
    assert e['viewport']==[844,390] and e['coarse'] and e['offline'] and e['quality']=='低' and 'SwiftShader' in e['renderer']
    assert e['closed']=='m02.ridge-link.run.end' and e['noPublic'] and e['authority']=='native-services-only'
    if report['status']=='CAPTURED':
        assert not report['errorCount'] and report['unchanged']==8
    else: assert report['status']=='PREFIX' and '--complete' not in sys.argv
    return rows,report,meta

def inputs(rows,r):
    events=r['touches']
    keys=['call']
    if r['status']=='CAPTURED' and r['lane']=='positive': keys+=['board','exit']
    if r['lane']=='estop': keys+=['stop-tide']
    assert [(i[1],i[2])for i in events]==[(t,k)for k in keys for t in ('pointerdown','pointerup','click')]
    assert all(a[0]<=b[0]for a,b in zip(events,events[1:]))
    ref={q['n']:q for q in rows};clicks={}
    for n,typ,k,trusted,pointer,x,y in events:
        assert trusted is True and pointer=='touch' and n in ref
        box=r['boxes'][k]
        assert box['width']>=44 and box['height']>=44
        assert 0<=box['x']<=x<=box['x']+box['width']<=844
        assert 0<=box['y']<=y<=box['y']+box['height']<=390
        assert abs(x-box['x']-box['width']/2)<1 and abs(y-box['y']-box['height']/2)<1
        if typ=='pointerdown': assert ref[n]['stop' if k=='stop-tide' else k],k
        if typ=='click': clicks[k]=n
    return clicks

def check_frame(q,p,ref,lane):
    c,l,z=q['tide'],q['lift'],q['switch']
    s,v=q['stock'][1:3]
    assert q['n']==q['ownerSteps'] and q['fixed']==q['solves'] and 0<q['fixed']<=6
    assert q['legacy']==8 and q['active']==106 and q['fleet']==[5,2,BOTH,7784,0]
    assert q['good'] and not q['fallback'] and not q.get('block') and not q['revokes'] and not q['refused'] and not q['cabinFailure']
    assert q['hp']=='100%' and q['weather']==0 and q['other']==ref['other'] and q['yard']==ref['yard']
    assert q['yard'][2:]==[False,False,True,True]
    assert q['stock'][0]==ROUTE and q['stock'][3]==0 and HOME-1e-9<=s<=TOP+1e-8 and 0<=v<=1.15
    assert q['mounted']==(q['phase']=='ride') and q['busy']==(q['phase']!='walk')
    assert q['board']==q['canBoard'] and q['capsule']!=q['busy']
    assert q['proof']['ports']==BOTH and not z['denied']
    assert not q['busy'] or not (q['canBoard'] or q['call'] or q['stop'])
    if not q['busy']: assert q['foot']
    if p:
        assert q['frame']==p['frame']+1 and q['n']==p['n']+q['fixed']
        assert q['observed']>p['observed'] and q['wall']>=p['wall']
    assert q['owner']==ROUTE
    motionCount,peak=q['railMotion'].split(',')
    assert 0<=float(peak)<=1.15/60+.000000005
    if p:
        count0,peak0=p['railMotion'].split(',')
        assert 0<=int(motionCount)-int(count0)<=q['fixed'] and float(peak)>=float(peak0)
        assert q['fullIndexes']>=p['fullIndexes']
    assert c['id']==ID and c['body']==ref['tide']['body'] and c['live'] and c['direction']==1
    assert q['motion'][1:4]==[c['travel'],c['arm'],c['reason']] and q['motion'][4]==0
    assert c['reason']!='QUERY_FAULT'
    close(c['travel'],s-HOME)
    close(math.dist(pos(q),q['cart']),.63,.00004)
    if lane=='positive':assert not c['fault']
    if lane=='estop':assert c['fault'] in ('','user-stop')
    if c['calling']:
        assert not (q['mounted'] or q['busy'] or q['canBoard'] or q['call']) and q['foot'] and q['capsule']
        assert l and not l['rider'] and l['ports']==BOTH
        if not c['fault']:
            assert l['emptyGrant'] and q['stop']
            assert math.dist(q['xyz'],CENTER)<=1.36
    if not p: return
    ds=s-p['stock'][1]
    dt=q['fixed']/60
    assert -1e-10<=ds<=1.15*dt+1e-8
    assert math.dist(pos(q),pos(p))<=1.3*dt+.0001
    if not l:
        assert not c['calling'] and not ds and not v
        return
    y=l['y']; prior=p['lift'] or {}
    dy=y-prior.get('y',0)
    dm=l['movingSteps']-prior.get('movingSteps',0)
    assert l['id']==ID and not l['movingWithPin'] and not l['ready'] and l['ports']==BOTH
    assert 0<=dm<=q['fixed'] and 0<=dy<=1.2*dt+1e-8 and (dy>1e-9)==(dm>0)
    assert 0<=y<=LIFT+1e-8 and 0<=l['v']<=1.2 and 0<=l['dy']<=.02000001
    assert not (dy>1e-9 and ds>1e-9)
    assert not all(l['gate']) and not all(l['pins'])
    for i in (0,1):
        if l['gate'][i]: assert l['pins'][i] and l['align'][i] and not l['gate'][1-i]
    if l['permit']:
        assert l['phase']=='dock' and l['gate']==l['pins']==l['align'] and any(l['pins'])
    real=z['real']
    if real['moving'] or z['pending']:
        assert s==SIGNAL and v==0 and c['arm']=='brake' and not real['occupied'] and not z['authorized']
    if real['occupied']:
        assert not real['moving'] and real['proved'] and real['locked']==real['seated']==z['selected']=='west'
    # Test traction and position changes within the same block. A boundary render
    # can include braking, alignment and the beginning of custody in one frame.
    if v>0 or (ds>0 and c['block']==p['tide']['block']):
        assert l['permit'] and l['custody']=='rail' and l['phase']=='dock' and l['free'] and not l['clamped']
        pin=LOW if s<=SEAM else UP
        assert l['pins']==l['align']==l['gate']==pin and l['closed']==pin[::-1]
        path='main' if s<=SIGNAL else 'west'
        assert z['authorized'] and not z['pending'] and not real['moving'] and real['proved']
        assert z['selected']==real['locked']==real['seated']==path
    if c['block']=='lift':
        assert l['owner']==ID and l['deckFit'] and l['custody']=='deck' and not l['permit']
        assert l['empty'] and not l['rider'] and not q['mounted'] and not q['busy']
        if not c['fault']: assert c['calling'] and l['emptyGrant']
        else: assert lane=='estop' and not l['emptyGrant'] and not l['permit']
        assert s==SEAM and v==0 and c['arm']==l['brake']=='brake' and l['station']==SEAM
        assert z['selected']==real['locked']=='west'
        x,b,h=pos(q)
        close(x,-95.87169647,.00002);close(h,-169.01620483,.00002)
        close(b,y-25.306,.00001)
    # The UI retains the last controller sample after a latched fault.
    # Count motion by the actual deck displacement and cumulative step count.
    if dy>1e-9 or l['v'] or l['dy']>1e-9 and c['calling']:
        assert c['block']=='lift' and l['closed']==BOTH and l['gate']==l['pins']==NONE
        assert l['clamped'] and not l['free'] and not l['movingWithPin']
        if l['dy'] or l['v']:
            assert l['boltsClear']
            if lane=='estop' and c['fault']: assert l['phase'] in ('emergencyBrake','fault')
            else: assert l['phase']=='transfer'
        else:
            # A render can contain the final substeps of motion followed by a
            # stationary lock approach. Only the last substep is in l.dy.
            assert dy>0 and dm>0 and l['phase']=='landing' and prior['boltsClear']
            close(l['y'],LIFT)
            assert not any(l['pins']) and not any(l['gate']) and l['movingWithPin']==0
        assert l['phase'] in (('transfer','emergencyBrake','fault') if lane=='estop' else ('transfer','landing'))
        assert dy<=.02*dm+1e-8
        if prior.get('v')==l['v']==1.2:
            assert dm==q['fixed']
            close(dy,dm*.02)
    if s>SEAM:
        close(y,LIFT)
        assert l['permit'] and l['side']=='high' and l['pins']==l['gate']==UP and l['custody']=='rail'
    if s<TOP-1e-7: assert not q['canBoard'] and not l['rider']
def check(rows,r):
    clicks=inputs(rows,r)
    lane=r['lane'];a=rows[0];end=rows[-1];ready=r['events'][0]
    assert ready['name']=='ready' and ready['call'] and not ready['board']
    assert abs(ready['stock'][1]-HOME)<1e-9 and ready['stock'][2]==0
    assert math.dist(ready['xyz'],[-94.5,29.068896,-194.057755])<.12
    for i,q in enumerate(rows):
        try: check_frame(q,rows[i-1] if i else None,a,lane)
        except (AssertionError,KeyError,TypeError) as error:
            raise AssertionError(('frame check',q['frame'],q['n'],str(error))) from error
    called=[q for q in rows if q['tide']['calling']]
    assert called and called[0]['n']-called[0]['fixed']==clicks['call']
    assert all(q['stock'][2]==0 and q['call'] and q['tide']['travel']==0 and not q['tide']['calling'] for q in rows if q['n']<=clicks['call'])
    assert all(q['n']-clicks['call']==q['tide']['age'] for q in called if not q['tide']['fault'])
    move=span(rows,lambda q:q['switch']['real']['moving'])
    occupied=span(rows,lambda q:q['switch']['real']['occupied'])
    lock=first(rows,lambda q:q['switch']['real']['locked']=='west')
    rise=span(rows,lambda q:q['lift'] and q['lift']['dy']>1e-9)
    out=dict(lane=lane,status=r['status'],frames=len(rows),firstFrame=a['frame'],lastFrame=end['frame'],
        observedSteps=[a['n'],end['n']],fixed=sum(q['fixed']for q in rows),solves=sum(q['solves']for q in rows),
        intervalSteps=end['n']-a['n'],clicks=clicks,requested=called[0]['n'],firstMotion=first(called,lambda q:q['stock'][2]>0),
        lastCalling=called[-1]['n'],body=a['tide']['body'],turnout=move,westLock=lock,westOccupied=occupied,
        peakTrackMps=max(q['stock'][2] for q in rows),travelM=end['tide']['travel'],endStock=end['stock'],
        maxBodyPerFrameM=max(math.dist(pos(q),pos(p))for p,q in zip(rows,rows[1:])),
        maxModelOffsetErrorM=max(abs(math.dist(pos(q),q['cart'])-.63) for q in rows),
        maxStationOffsetDuringGrantM=max(math.dist(q['xyz'],CENTER) for q in called if not q['tide']['fault']),
        onFootAirFrames=sum(not q['foot'] and not q['busy'] for q in rows),protected=106,vehicles=5,lifts=2,
        oldKeys=8,pins=BOTH,fullIndexes=[a['fullIndexes'],end['fullIndexes']],images=len(r['images']))
    if lane=='positive':
        assert all(q['tide']['calling'] for q in rows if clicks['call']<q['n']<=called[-1]['n'])
        assert move and occupied and move[1]<lock<occupied[0]
        assert distinct(q['tide']['block']for q in called)==['signal','points','lower','lift','upper'][:len(distinct(q['tide']['block']for q in called))]
        assert all(q['foot'] and q['capsule'] and q['phase']=='walk' and not q['busy'] for q in called)
        out['emptyTripFrames']=len(called)
        out['calledBySection']={}
        for phase,batch in groupby(called,lambda q:q['tide']['block']):
            samples=list(batch)
            out['calledBySection'][phase]={'start':samples[0]['n'],'end':samples[-1]['n'],'frames':len(samples),
                'distanceAtLastSampleM':samples[-1]['tide']['travel']}
        assert all(not q['mounted'] and not q['lift']['rider'] and not q['exit'] for q in called)
        out['counterHorizontalSteps']=int(end['railMotion'].split(',')[0])
        out['peakRecordedTrackStepM']=float(end['railMotion'].split(',')[1])
        out['peakStepMPrecision']=1e-8
        deck=[q for q in rows if q['tide']['block']=='lift']
        if deck:
            mark=lambda pred:first(deck,lambda q:pred(q['lift']))
            out.update(deck=deck[0]['n'],clamped=mark(lambda l:l['clamped']),closed=mark(lambda l:l['closed']==BOTH),
                boltsClear=mark(lambda l:l['boltsClear']),liftMotion=rise,actualLiftM=end['lift']['y'],landed=mark(lambda l:l['phase']=='landing'),
                peakLiftMps=max(q['lift']['v'] for q in deck),nonzeroLiftSteps=end['lift']['movingSteps'],
                movingWithPin=end['lift']['movingWithPin'],highPinned=mark(lambda l:l['pins']==UP),
                highGate=mark(lambda l:l['gate']==UP),released=first(rows,lambda q:q['lift'] and q['lift']['gate']==UP and q['lift'].get('free')),
                railRestored=first(rows,lambda q:q['tide']['block']=='upper'))
            out['deckHeightErrorM']=max(abs(pos(q)[1]+25.306-q['lift']['y'])for q in deck)
            out['observedLiftFramesWithBoltsClear']=sum(q['lift']['dy']>1e-9 and q['lift']['boltsClear'] for q in deck)
            if rise: assert out['deck']<=out['clamped']<=out['closed']<=out['boltsClear']<=rise[0]
            if out['railRestored']:
                assert rise[1]<out['highPinned']<=out['highGate']<=out['released']<=out['railRestored']
                close(out['actualLiftM'],LIFT)
                assert out['nonzeroLiftSteps']==3019
        if r['status']=='CAPTURED':
            assert out['railRestored'] and out['movingWithPin']==0
            assert end['proof']['fixed']['forward']>0 and not end['proof']['fixed']['reverse']
            assert end['proof']['fixed']['maxHeadM']<.001 and end['proof']['fixed']['maxBedM']<.001
            out['trackChecksAtEnd']=end['proof']
            out['lastFixedSeamFirstBeyond']=first(rows,lambda q:q['stock'][1]>=127.500345801)
            out['firstBoarding']=first(rows,lambda q:q['phase']=='board')
            out['firstExit']=first(rows,lambda q:q['phase']=='exit')
            out['initialLiftSeatSnapshot']=first(rows,lambda q:q['lift'] and q['lift']['rider'])
            out['finalUI']=end['text']
            out['finalPhase']=end['phase']
            out['finalCapsule']=end['capsule']
            out['finalGrounded']=end['foot']
            out['finalBusy']=end['busy']
            out['framesInMotion']=span(rows,lambda q:q['stock'][2]>0)
            out['frameIntervalSec']=(end['wall']-a['wall'])/1000
            assert out['lastFixedSeamFirstBeyond'] and out['initialLiftSeatSnapshot']
            arrival=first(rows,lambda q:q['canBoard'])
            seated=first(rows,lambda q:q['mounted'])
            walk=first(rows,lambda q:q['n']>clicks['exit'] and q['phase']=='walk' and not q['busy'] and q['foot'] and q['capsule'] and q['canBoard'])
            assert called[-1]['n']<arrival<=clicks['board']<seated<=clicks['exit']<walk<=end['n']-48
            assert distinct(q['phase']for q in rows)==['walk','board','ride','exit','walk']
            assert all(q['station']==HIGH and q['stock'][2]==0 and not q['tide']['calling'] and abs(q['stock'][1]-TOP)<1e-8 for q in rows if q['n']>=arrival)
            assert any(q['exit'] and q['mounted'] and q['busy'] and not q['capsule'] and q['lift']['rider'] for q in rows)
            assert all(q['foot'] and q['capsule'] and not q['busy'] and not q['mounted'] and q['phase']=='walk' and q['canBoard'] and q['board'] for q in rows if q['n']>=walk)
            assert end['dismount']['id']==HIGH and end['dismount']['capsuleEnabled']
            assert math.dist(end['xyz'],end['dismount']['xyz'])<.05 and math.dist(end['xyz'],CENTER)<.05
            close(end['tide']['travel'],TOP-HOME)
            out.update(arrival=arrival,seated=seated,walk=walk,restSteps=end['n']-walk,
                staleFinalLiftRider=end['lift']['rider'],finalMounted=end['mounted'],finalFoot=end['xyz'],
                finalPosition=pos(end),dismount=end['dismount'],endBoard=end['canBoard'])
    if lane=='estop':
        hit=clicks['stop-tide']
        pre=next(q for q in rows if q['n']==hit)
        assert move and occupied and move[1]<lock<occupied[0]<hit
        assert pre['tide']['calling'] and pre['stop'] and not pre['tide']['fault']
        assert pre['lift']['v']==1.2 and pre['lift']['phase']=='transfer' and pre['lift']['y']>1.6
        assert all(q['foot'] and q['capsule'] and not q['busy'] and not q['mounted'] and not q['board'] for q in rows)
        after=[q for q in rows if q['n']>hit]
        assert distinct(q['lift']['phase'] for q in after)==['emergencyBrake','fault']
        arrest=next(q for q in after if not q['tide']['calling'])
        assert arrest['lift']['phase']=='fault' and end['n']-arrest['n']>=48
        prior=pre
        for q in after:
            l=q['lift'];c=q['tide']
            assert c['fault']=='user-stop' and not q['call'] and not q['stop'] and not q['canBoard']
            assert not l['emptyGrant'] and l['empty'] and not l['rider'] and not l['permit']
            assert l['custody']=='deck' and l['clamped'] and not l['free'] and l['boltsClear']
            assert l['gate']==l['pins']==NONE and l['closed']==BOTH and not l['movingWithPin']
            assert l['owner']==ID and l['deckFit'] and q['stock'][1:3]==[SEAM,0]
            if q['n']<=arrest['n']:
                # Compare frame boundaries against the original 1.05 m/s² brake.
                # The intermediate values used in this calculation are not samples.
                v=prior['lift']['v']; y=prior['lift']['y'];count=0
                for _ in range(q['fixed']):
                    if v==0: break
                    nxt=max(0,v-1.05/60); y+=(nxt+v)/120; v=nxt;count+=1
                close(l['v'],v);close(l['y'],y)
                assert l['movingSteps']==prior['lift']['movingSteps']+count
                assert c['calling']==(v>0)
            else:
                assert not c['calling'] and not l['v'] and l['y']==arrest['lift']['y'] and pos(q)==pos(arrest)
                assert l['movingSteps']==arrest['lift']['movingSteps'] and l['phase']=='fault'
            prior=q
        braking=arrest['lift']['movingSteps']-pre['lift']['movingSteps'];assert braking==69
        assert 0<pre['lift']['y']<arrest['lift']['y']<LIFT
        out.update(stopClick=hit,brakeFrames=span(after,lambda q:q['lift']['phase']=='emergencyBrake'),
            firstFaultHold=arrest['n'],movingStepsToRest=braking,holdSteps=end['n']-arrest['n'],
            preStopY=pre['lift']['y'],preStopSpeed=pre['lift']['v'],heldY=end['lift']['y'],
            coastM=end['lift']['y']-pre['lift']['y'],heldBody=pos(end),fault=end['tide']['fault'],
            retainedLastLiftDy=end['lift']['dy'],movingWithPin=end['lift']['movingWithPin'])
    return out

def reject_modified(rows,r):
    # Only alter in-memory copies of telemetry and require the independent verifier to reject them.
    cases=[]
    def edit(label,index,path,value):
        sample=deepcopy(rows[index])
        parent=sample
        for name in path[:-1]: parent=parent[name]
        assert parent[path[-1]]!=value,label
        parent[path[-1]]=value
        try: check_frame(sample,rows[index-1],rows[0],r['lane'])
        except AssertionError: cases.append(label)
        else: raise AssertionError('unnoticed change: '+label)
    active=next(i for i,q in enumerate(rows) if q['tide']['calling'] and q['stock'][2]>.16)
    for label,path,x in [('step gap',['n'],100000),('dropped solve',['solves'],0),
        ('different stock',['tide','body'],-1),('new vehicle',['fleet',0],6),
        ('missing buffer',['fleet',2,0],False),('legacy changed',['legacy'],7),
        ('other car moved',['other',0,1],87),('airborne',['foot'],False),
        ('ghost seat',['mounted'],True),('early boarding',['canBoard'],True),
        ('shell jump',['tide','position','y'],29.15),('overspeed',['stock',2],2),
        ('unearned distance',['tide','travel'],15),('missing protection',['active'],105)]:
        edit(label,active,path,x)
    old=deepcopy(r);old['touches'][0][3]=False
    try: inputs(rows,old)
    except AssertionError: cases.append('untrusted pointer')
    else: raise AssertionError('untrusted input accepted')
    if r['lane'] in ('positive','estop'):
        moving=next(i for i,q in enumerate(rows) if q['switch']['real']['moving'])
        edit('points occupied',moving,['switch','real','occupied'],True)
        edit('points authorized',moving,['switch','authorized'],True)
        rising=next((i for i,q in enumerate(rows) if (q['lift'] or {}).get('v')==1.2),None)
        if rising is not None:
            for label,path,x in [('low gate',['gate',0],True),('high gate',['gate',1],True),
                ('low pin',['pins',0],True),('high pin',['pins',1],True),('chock unlocked',['clamped'],False),
                ('moving with pin',['movingWithPin'],1),('deck lost',['deckFit'],False),
                ('unbolted proof lost',['boltsClear'],False),('false permit',['permit'],True),
                ('seat occupied',['rider'],True),('load not empty',['empty'],False),
                ('grant withdrawn',['emptyGrant'],False),('custody lost',['custody'],'rail'),
                ('wrong deck height',['y'],0),('door not closed',['closed',1],False)]:
                edit(label,rising,['lift']+path,x)
        if r['lane']=='positive' and r['status']=='CAPTURED':
            edit('final capsule inactive',-1,['capsule'],False)
            edit('false seat at return',-1,['mounted'],True)
    return cases

if __name__=='__main__':
    names=[x for x in sys.argv[1:] if not x.startswith('--')] or ['positive']
    results=[]
    for name in names:
        rows,report,meta=load(root/name)
        out=check(rows,report)
        out['rawSHA256']=meta['rawSHA256']
        if '--mutations' in sys.argv: out['rejectedEvidenceChanges']=reject_modified(rows,report)
        results.append(out)
    print(json.dumps(results,ensure_ascii=False,indent=2))
