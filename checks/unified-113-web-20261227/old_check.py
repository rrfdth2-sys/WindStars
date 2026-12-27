"""Separate control check. No older game observations are imported."""
import csv,hashlib,json,math,sys
from pathlib import Path
if not __debug__:raise SystemExit('enable assertions')
root=Path(__file__).resolve().parent
def j(p):return json.loads(p.read_bytes())
def h(p):return hashlib.sha256(p.read_bytes()).hexdigest()
home='m02.silver-foothills.foot'
def export(d,out):
    w=j(d/'web.json');raw=d/'frames.local.jsonl'
    assert w['fresh'] and w['status']=='PASS' and not w['errors']
    assert w['before']==w['after'] and w['before']['preserved']==6
    closed=j(d.parent/(d.name+'-closed.json'))
    assert closed.pop('unchanged')==w['before']['hashes']
    rows=list(map(json.loads,raw.read_text().splitlines()))
    assert len(rows)==w['frames']
    assert w['events']==list(map(json.loads,(d/'events.local.jsonl').read_text().splitlines()))
    assert h(d/'walk-hud.png')==w['images']['walk-hud']['sha256']
    ref=j(out/'web.json')
    for key in ('web','launcher','base','source','uiCSS','entry','version','viewport','checkpoint'):assert w[key]==ref[key]
    assert w['startUTC']>ref['utc'] and w['environment']['offline'] and w['environment']['coarse']
    assert w['environment']['noPublic'] and not w['environment']['routable']
    assert w['environment']['closed']=='m02.ridge-link.run.end'
    owner=ref['knownWorld']['owner'];layouts=[];labels=[]
    anchor=next(x['actor'] for x in w['events'] if x['name']=='home-ground')
    names='frame step fixed solves s v gear phase rev station driver mode target picker active board owner busy capsule ground oldErrors ui label panels feetDelta feetY health'.split()
    with (out/'old.tsv').open('x') as file:
        table=csv.writer(file,delimiter='\t',lineterminator='\n')
        table.writerow(names)
        for q in rows:
            assert q['train'][0]==owner and q['other']==ref['knownWorld']['other'] and q['owner'] in ('',owner)
            assert q['guard']==q['step']+1 and q['fixed']==q['steps']==q['solves']
            assert not q['trial'][0] and not q['call'][0] and not q['dead'] and not q['oldErrors']
            assert q['owned']==7784 and q['vehicles']==5 and q['lifts']==2 and q['buffers']==[True,True]
            assert q['pins'] and q['hp']==100 and q['bones']==65 and not q['callMotion'][4]
            assert not any(q.get(k) for k in ('motion83Fault','cabin85Fault','block','full','fallback','lost','interventions'))
            assert q['phase']!='ride' or q['seatError']<.00004
            if q['walkUI'] not in layouts:layouts.append(q['walkUI'])
            if q['text'] not in labels:labels.append(q['text'])
            vals=[q['serial'],q['step'],q['fixed'],q['solves'],q['train'][1],q['train'][2],q.get('gear'),q['phase'],q['revision'],int(q['station']==home),q.get('command'),q.get('mode'),q.get('target'),
                q['picker'],q['active'],q['board'],int(q['owner']==owner),q['busy'],q['collider'],q['foot'],q['oldErrors'],
                layouts.index(q['walkUI']),labels.index(q['text']),q['panels'],math.dist(q['actor'],anchor) if q['step']>=w['events'][-3]['step'] else None,
                q['actor'][1]-anchor[1] if q['step']>=w['events'][-3]['step'] else None,q['hp']]
            assert len(names)==len(vals)
            table.writerow(['-' if x is None else int(x) if isinstance(x,bool) else x for x in vals])
    short={k:w[k] for k in ['status','fresh','entry','web','base','source','launcher','version','assets','uiCSS','viewport','environment','checkpoint','startUTC','utc','frames','inputs','audit','images']}
    short['audit'].pop('hiddenExit',None)
    short.update(events={q['name']:q['step'] for q in w['events']},rawFrames=h(raw),rawReceipt=h(d/'web.json'),labels=labels,
                 layouts=layouts,trace=h(out/'old.tsv'),closed=closed,driver=h(d.parent/'old.mjs'))
    return short
def verify(out,short):
    w=short;primary=j(out/'web.json')
    assert w['status']=='PASS' and w['fresh'] and w['driver']=='6d519e9e9f630b8477d1398ebb4005749c0e7ad419196287a9e61588ea75c327'
    assert w['startUTC']>primary['utc'] and w['rawFrames']!=primary['rawFrames']
    for key in ('web','base','source','entry','launcher','version','viewport','uiCSS','checkpoint'):assert w[key]==primary[key]
    assert w['environment']['offline'] and w['environment']['coarse'] and w['environment']['viewport']==[844,390]
    assert h(out/'old.tsv')==w['trace']
    data=[]
    for row in csv.DictReader((out/'old.tsv').read_text().splitlines(),delimiter='\t'):
        data.append({k:None if v=='-' else v if k in ('phase','driver','mode','target') else float(v) if k in ('s','v','feetDelta','feetY') else int(v) for k,v in row.items()})
    assert len(data)==w['frames']
    n={q['step']:q for q in data};e=w['events']
    def at(k):return n[e[k]]
    assert len(n)==len(data)
    ui=w['audit'];db=w['closed']
    assert not any(ui[k] for k in ('dual','paired','multiple','call','trial','oldMismatch'))
    assert ui['reads']==6*ui['observations'] and ui['observations']>=len(n)
    assert db['status']=='PASS' and db['originals']==6 and not db['deletions'] and not db['legacyOverwrites'] and db['candidateKeys']==2
    inputs=w['inputs']
    for kind in ['pointerdown','pointerup','click']:
        assert [t[2] for t in inputs if t[1]==kind]==['board','forward','exit','back','brake','auto',home,'exit','stick']
    for t in inputs:
        assert t[3] and t[4]=='touch' and t[1]!='pointercancel'
        assert [n[t[0]]['s'],n[t[0]]['v']]==t[9]
    def click(key):return next(t[0] for t in inputs if t[2]==key and t[1]=='click')
    denied=click('exit');brake=click('brake')
    approve=next(t[0] for t in inputs if t[1:3]==['click','exit'] and t[0]>denied)
    unoccupied=[];last=None
    for t,q in n.items():
        assert q['fixed']==q['solves'] and 0<q['fixed']<=6 and 0<q['active']<7784 and not q['oldErrors']
        assert -1.25<=q['v']<=3.1
        if last:
            assert q['frame']==last['frame']+1 and t-last['step']==q['fixed']
            assert -1.25*q['fixed']/60-1e-9<=q['s']-last['s']<=3.1*q['fixed']/60+1e-9
        last=q
        if e['seated']<=t<=approve:
            assert q['phase']=='ride' and q['rev']==1 and not q['capsule'] and q['busy'] and q['owner']
        if q['phase']=='walk':
            assert q['capsule'] and not q['busy'] and q['health']==100
            if t<=e['off-deck'] or t>=e['walk-hud']:assert q['ground']
            if not q['ground']:assert not q['board'] and not q['panels'] and not q['owner']
        if q['mode']:assert q['mode']=='AUTO' and q['target']==home and not q['driver']
        if not q['panels']:unoccupied.append(q)
        screen=w['layouts'][q['ui']]
        assert screen['copyHidden'] and screen['copyBoxes']==0 and screen['copyDisplay']=='none'
        assert screen['runHits']==5 and screen['lines']==1 and screen['label']=='性能记录 10秒'
        a,b,c,d=screen['rect'];l,t0,r,u=screen['ink']
        assert 0<=a<=l<r<=c<=844 and 0<=b<=t0<u<=d<=390
    assert n[denied]['v']>0 and not n[denied]['station'] and at('rejected')['v']>0
    assert '请先在任一站台停稳再下车' in w['labels'][at('rejected')['label']]
    stop=at('station-required');back=at('back');rest=at('braked');arrived=at('home')
    assert stop['s']>n[denied]['s'] and not stop['v'] and not stop['station'] and stop['driver']=='PARK'
    assert back['v']<0 and back['gear']==-1 and back['driver']=='DRIVE' and n[brake]['v']<0
    assert any(q['driver']=='DWELL' and q['v']==0 for q in data)
    assert stop['s']>back['s']>rest['s']>arrived['s']
    assert not rest['v'] and rest['driver']=='PARK' and '制动停车' in w['labels'][rest['label']]
    assert at('picker')['picker'] and at('return')['mode']=='AUTO' and at('return')['v']<0
    assert arrived['station'] and arrived['v']==0 and abs(arrived['s']-3.6)<=.04 and not arrived['mode']
    assert at('home-ground')['phase']=='walk' and at('home-ground')['board'] and at('home-ground')['rev']==2
    assert unoccupied and not at('walk-hud')['panels'] and at('walk-hud')['feetDelta']>1.2
    air=[t for t,q in n.items() if q['phase']=='walk' and not q['ground']]
    assert air==[1170,1176,1182] and e['off-deck']==1164 and e['walk-hud']==1188
    points=[n[t]['feetY'] for t in [e['off-deck'],*air,e['walk-hud']]]
    assert all(a>b for a,b in zip(points,points[1:]))
    assert all(abs(q['feetY']+.54)<.001 and q['ground'] and not q['owner'] for t,q in n.items() if t>=e['walk-hud'])
    strict=all(q['ground'] for q in data if q['phase']=='walk')
    assert strict is False
    return dict(status='CONTROL_CHECKS_ONLY',allWalkingFramesGrounded=strict,airSamples=air,groundAgain=e['walk-hud'],finalDropM=-data[-1]['feetY'],frames=len(data),steps=sum(q['fixed'] for q in data),solves=sum(q['solves'] for q in data),
            firstFrame=data[0]['frame'],lastFrame=data[-1]['frame'],firstStep=data[0]['step'],lastStep=data[-1]['step'],
            deniedExit=[denied,n[denied]['s'],n[denied]['v']],firstStop=stop['s'],movingBrake=[brake,n[brake]['v']],
            reversePeak=min(q['v'] for q in data),reverseM=stop['s']-rest['s'],brakedAt=rest['s'],returned=arrived['s'],
            railFreeFrames=len(unoccupied),walkDisplacementM=at('walk-hud')['feetDelta'],gestures=9,trustedEvents=len(inputs),legacyReads=ui['reads'])
if __name__=='__main__':
    if len(sys.argv)>1:
        out=Path(sys.argv[2]) if len(sys.argv)>2 else root
        w=export(Path(sys.argv[1]),out);w['summary']=verify(out,w)
        with (out/'old.json').open('x') as f:json.dump(w,f,indent=2,ensure_ascii=False);f.write('\n')
    else:
        w=j(root/'old.json')
        assert verify(root,w)==w['summary']
    print(w['summary'])

