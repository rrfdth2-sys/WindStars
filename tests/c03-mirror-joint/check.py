"""Audit archived native observations against the three individual runs. No game needed offline."""
from pathlib import Path
from hashlib import sha256
import sys, json, gzip, math
if not __debug__: raise RuntimeError("assertions required")
T=Path(__file__).resolve().parent
R=T.parents[1]
C=R/'checks/c03-mirror-joint-20261230'
F=R/'forge/c03-mirror-joint/joint.patch'
SCENARIOS=('gap','hand','station')
def sha(b):return sha256(b).hexdigest()
def read(f):return json.loads(f.read_bytes())
def write(f,d):f.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def prior(name,path,h,case=None):
    buf=(C.parent/('c03-mirror-'+name+'-20261230')/path).read_bytes()
    assert sha(buf)==h
    return next(z for z in map(json.loads,gzip.decompress(buf).splitlines()) if case is None or z['config']['scenario']==case)
def projected(now,old):
    assert len(now)==len(old)
    for r,s in zip(now,old):
        assert all(r[k]==v for k,v in s.items()),(s.get('n'),[k for k,v in s.items() if r[k]!=v])
def phase(d,name,field='rows'):return [r for r in d[field] if r['phase']==name]
def start(rows,anim):return [r['n'] for r in rows if r['anim']==anim and r['age']==0]
def idle(r):return r['anim']=='idle' and r['v'][0]==r['v'][2]==0 and not r['queue']
def validate(data):
    m=read(C/'lineage.json')
    assert sha((C/'lineage.json').read_bytes())=='e6aad896a43e1ad4b134f01f26ca036562eb25be08023924ffaf744a24ff5c18'
    assert sha(F.read_bytes())==m['patch'] and m['base']==m['restore'] and m['duplicateRejected']
    assert m['files']==861 and m['pins']==87 and m['sameGameAsQ']
    assert [l[6:] for l in F.read_text().splitlines() if l.startswith('+++ b/')]==list(m['changed'])==[
        'src/main.ts','src/game.ts','tools/m04-69.mjs']
    for k,(ref,p,h,t) in m['refs'].items():assert sha((R/('forge/c03-mirror-'+p)).read_bytes())==h
    for name,ref in [('drop-q','face'),('drop-pair-and-facing','q'),('keep-pair','pair')]:
        assert m['verifiedRemovalAndReturn'][name]['tree']==m['refs'][ref][3]
    q=prior('q','isolated.jsonl.gz','bdb995bfe3f30d57f289a19a96f41ff9131c0c8a2964489abe2f59a9b916d857','gap')
    pair=prior('pair','native.jsonl.gz','9eedeb4085d434a5c416b7960cd3822b5a098afa81eead8a1e8a094672c6d182','gap')
    face=prior('facing','facing.json.gz','c255122910655ff06ed1a7a21679747a3c09eb7fa5600e05df4b1c2dcc9d6a61')
    dock=prior('facing','station.json.gz','f169a328391760a0b14bd6a4eac4978f8992dbed7b6457c3d63182b2b79530f3')
    for name,d in [('pair',pair),('face',face),('q',q)]:assert d['config']['source']==m['refs'][name][3]
    for key,d in data.items():
        cfg=d['config']
        assert cfg['scenario']==key and cfg['source']==m['source'] and cfg['flags']==57
        assert cfg['game']==q['config']['game']==m['changed']['src/game.ts'][1]
        assert cfg['main']==m['changed']['src/main.ts'][1]
        assert all(cfg[k]==q['config'][k] for k in ('host','frame','baselineWeb','model'))
        assert d['beforeArm']==q['beforeArm']
        assert all(cfg[k]==data['gap']['config'][k] for k in ('input','bindings'))
        assert cfg['schedule']=={
          'gap':'c6ec14fc50143117de308398b5c4b11a4e628039ebec0977e217493a2f6131fe',
          'hand':'9d71458e3ee56d06d562329b2c010537e682db332faf4d62cd9079a08f99e5dd',
          'station':'cab48a05572477734ff826d1142485b8097fde35bd3a2bcc554fa07c5eaa6d3d'}[key]
        for n,s in enumerate(d['rows'],1):
            assert s['n']==s['solver']==n and s['buffers']==[True,True]
            assert s['pending'] is None and not s['first']
            if key=='station':
                assert s['restored']==n and not s['bypass'] and all(s['gates'])
            else:
                assert s['guarded'] and abs(s['time']-n/60)<1e-10
                if s['anim']!='dodge':assert s['turn']==0 and s['body'][0]==s['facing']
                u=min(1,max(0,s['left']/.2))
                display=s['facing']+s['turn']*(1-.79**min(3,1+s['age']*60))*u*u*(3-2*u)
                assert abs(display-s['body'][0])<1e-12
        assert d['frames'][-1]['fixed']+int(key=='station')==len(d['rows'])
    gap,hand,station=(data[k] for k in SCENARIOS)
    for k in ('rows','events','frames','cases'):projected(gap[k],q[k])
    v=gap['rows']
    assert len(v)==546 and start(v,'lunge')==[499] and not start(v,'thrust')
    assert v[498]['lock']==v[519]['lock']==0 and not v[519]['foes'][0][4]
    assert [v[i]['foes'][0][0] for i in (518,519,545)]==[55,23,23]
    assert v[519]['feedback']=='突刺命中' and v[539]['anim']=='idle'
    assert [e['pending'] for e in gap['events'][19:]]==[None,None]+['drive']*5
    assert all(e['thumb'] is None and e['first'] for e in gap['events'][21:])
    assert all(not s['directed'] and s['thumb'] is None for s in v[498:])
    rows=station['rows']
    projected(rows,dock['rows'])
    assert station['frames']==dock['frames'] and len(rows)==446 and len(station['events'])==208
    notes={r['label']:r for r in station['notes']}
    before=notes['before-board']
    assert before['n']==307 and before['pending']=='drive' and before['first'] and before['queued']==['drive']
    assert notes['board-click']['busy'] and not notes['board-click']['cap']
    for name in ('board-click','seated','still-seated','out','neutral','released'):
        s=notes[name]
        assert s['pending'] is None and s['thumb'] is None and s['turn']==0 and not s['queued']
    assert notes['seated']['mounted'] and notes['out']['cap'] and notes['neutral']['anim']=='idle'
    assert all(not s['queued'] and s['pending'] is None and s['thumb'] is None and s['stick']==[-1,0,0]
               for s in station['events'] if s['phase'] in ('seat','exit'))
    assert [(x['n'],x['edge'][0],y['edge'][0]) for x,y in zip(station['events'],dock['events']) if x['edge']!=y['edge']]==[(307,'Q','dodge')]*3

    h=hand['rows']
    assert len(h)==627
    projected(h[:246],face['rows'][:246])
    projected(h[:102],pair['rows'][:102])
    for prefix,n in [(face,246),(pair,102)]:
        for k in ('events','frames'):
            # The next archived gesture starts with a zero-step callback at 246.
            # Include through the end of this gesture, not events that start the next one.
            before=lambda d:[x for x in d[k] if x.get('from',x['n'])<n]
            now,selected=before(hand),before(prefix)
            if k=='frames':assert now[-1]['n']==selected[-1]['n']==n
            projected(now,selected)
    assert start(h,'start')==[229] and all(not x['queue'] for x in h)
    dig={}
    for case in hand['cases']:
        name=case['name']
        rs=phase(hand,name)
        assert h[case['from']:case['to']]==rs
        delta=[b-a for a,b in zip(h[case['from']-1]['p'],rs[-1]['p'])]
        assert delta==case['delta']
        dig[name]=dict(firstStep=rs[0]['n'],firstVelocity=rs[0]['v'][::2],
          inputFacing=h[case['from']-1]['facing'],firstFacing=rs[0]['facing'],x=delta[0],z=delta[2],
          cast={a:start(rs,a) for a in ['dodge','lunge','thrust','start'] if start(rs,a)})
    for name in ('stale','blurQ','modeQ','cancelDodge','quiet'):
        assert all(idle(s) for s in phase(hand,name))
    for name,sign in [('side',1),('mirror',-1),('splitRight',1),('splitLeft',-1),('dodgeThenQ',1)]:
        r=phase(hand,name)
        assert dig[name]['cast']=={'dodge':[r[0]['n']]} and r[0]['v'][0]==sign*13 and idle(r[-1])
        if name in ('side','mirror'):
            angle=max(-sign*math.degrees(s['body'][0]) for s in r)
            assert abs(angle-45.62649)<1e-5 and all(s['facing']==0 for s in r)
            dig[name]['displayDegrees']=-sign*angle
    assert [x['thumb'] for x in phase(hand,'nudge')]==[2,1]+[None]*16
    assert all(s['v'][0]==s['v'][2]==0 for s in h[238:264]) and .14<dig['nudge']['x']<.15
    def event(k,control,ev):
        return next(e for e in phase(hand,k,'events') if e['edge'][1]==control and e['edge'][3]==ev)
    for key,age in [('nudge',119),('stale',134)]:
        assert phase(hand,key,'frames')[0]['received']-event(key,'stick','pointerup')['at']==age
    for name in ('blurQ','modeQ'):
        r=phase(hand,name,'events')
        assert r[2]['pending']=='drive' and not r[-1]['queue'] and not r[-1]['pending']
    assert event('cancelDodge','stick','pointercancel')['pending'] is None
    for k,slot,first in [('dodgeThenQ','dodge',True),('qThenDodge','drive',False)]:
        e=phase(hand,k,'events')[-1]
        assert e['pending']==slot and e['first']==first and [r[0] for r in e['queue']]==['dodge','drive']
        assert dig[k]['cast']=={'dodge':[dig[k]['firstStep']]} and all(r['thumb'] is None for r in phase(hand,k))
    assert dig['qThenDodge']['firstVelocity']==[0,-13]
    assert all(r['turn']==0 for r in phase(hand,'qThenDodge'))
    assert event('qAfterLift','stick','pointerup')['thumb']==3
    press=event('qAfterLift','Q','pointerdown')
    assert press['thumb'] is None and press['pending'] is None and press['yaw']==-.425
    for name in ('qAfterLift','cancelQ','liveLeft','repeatQ'):
        r=phase(hand,name)
        assert dig[name]['cast']=={'lunge':[r[0]['n']]} and all(s['thumb'] is None for s in r)
    for name in ('qAfterLift','cancelQ'):
        assert dig[name]['firstFacing']==dig[name]['inputFacing'] and dig[name]['firstFacing']!=-math.pi/2
    dropped=event('cancelQ','Q','pointercancel')
    assert dropped['pending'] is None and dropped['queue'][0][0]=='drive'
    takeover=phase(hand,'liveLeft')[0]
    assert takeover['directed'] and takeover['stickId']==11 and takeover['stickX']==-1 and takeover['facing']==math.pi/2
    callbacks=[f['n']-f['from'] for f in phase(hand,'repeatQ','frames')]
    assert callbacks[:3]==[0,1,5] and dig['repeatQ']['firstFacing']==-math.pi/2
    repeated=[e for e in phase(hand,'repeatQ','events') if e['edge'][1]=='Q' and e['edge'][3]=='pointerdown']
    assert len(repeated)==2 and repeated[0]['queue']==repeated[1]['queue'] and len(repeated[0]['queue'])==1
    return dict(status='HOLD',baseline=m['shipping'],tree=m['source'],patch=m['patch'],
      entry='CPU full-world native modules with scheduled touch and original menu handlers',
      runCounts={k:{f:len(z[f]) for f in ('rows','events','frames')} for k,z in data.items()},
      priorMatches=dict(q=546,face=246,pair=102,station=446),
      target=dict(index=v[498]['lock'],lunge=start(v,'lunge'),before=v[518]['foes'][0][0],
        contact=v[519]['n'],after=v[519]['foes'][0][0],feedback=v[519]['feedback'],
        horizontal=math.hypot(*gap['cases'][0]['delta'][::2])),
      board={k:{key:notes[k][key] for key in ('n','queued','pending','first','thumb','turn','busy','mounted','cap')}
             for k in ('before-board','board-click','seated','still-seated','out','neutral')},
      hand=dig,repeatFixedCounts=callbacks[:3],notRun=['browser','Android','human feel','device FPS','runtime of new drop-facing variant'])

def load():
    raw=gzip.decompress((C/'native.jsonl.gz').read_bytes())
    lines=raw.splitlines(keepends=True)
    assert len(lines)==len(SCENARIOS)
    assert read(C/'hashes.json')=={k:sha(s) for k,s in zip(SCENARIOS,lines)}
    return validate({k:json.loads(s) for k,s in zip(SCENARIOS,lines)})
if __name__=='__main__':
    if len(sys.argv)==3 and sys.argv[1]=='--collect':
        base=Path(sys.argv[2])
        assert read(base/'lineage.json')==read(C/'lineage.json') and (base/'joint.patch').read_bytes()==F.read_bytes()
        chunks={k:(base/k/'sample.json').read_bytes() for k in SCENARIOS}
        for raw in chunks.values():
            assert raw.endswith(b'\n') and raw.count(b'\n')==1
            assert all(x not in raw for x in (b'/workspace/',b'/home/',b'http:',b'Bearer ',b'file:',b'localStorage'))
        result=validate({k:json.loads(b) for k,b in chunks.items()})
        write(C/'hashes.json',{k:sha(buf) for k,buf in chunks.items()})
        (C/'native.jsonl.gz').write_bytes(gzip.compress(b''.join(chunks.values()),compresslevel=9,mtime=0))
        write(C/'result.json',result)
    elif len(sys.argv)!=1:raise SystemExit('check.py [--collect PRIVATE_JOINT_DIR]')
    assert load()==read(C/'result.json')
    print('Verified Q, pair, presentation and stopped boarding. Native only. HOLD.')
