"""Read existing evidence only. Never drive the game from archived rows."""
from pathlib import Path
import hashlib
import json
import sys
from audit import KROOT, READ, SHA, WEB, witness
from extract import emit

assert __debug__
TRACE = '3f67e21949b27453ae3c01026258dff1f19858e13a15c267b2fe23a0eccf275c'
DRIVER = 'b1d25b27b118a9a1b2c941f9c1ca2e0adf46975c930ddc941f393b69d065e8f9'
A = 'b22038c61acd78edea61028cf4993238b54683ca403b0524af940b978a5e0273'
WORLD = '8042205df4b4c6cf856daa302e248e61539030487d0ed5a9a5fc370071b5bb20'
CART = 'ff5e4d2f1d01ed98fc21c3ff71e185096b91d9488d05c81515e0a6668f1b432d'
HOLD = '77827155066c272ce8381dcfdc0f992c883cbbf1c895ccf8357da6556cb8e478'
STEPS = [7134,7135,17405,17417,17449,17450,22555,22556,22557,27903,27904,27934,27935,27983]


def inspect_source(root):
    src = root/'src/cartography'
    pins = {'m02-world-ride.ts':WORLD, 'rail-cart.ts':CART, 'rail-hold.ts':HOLD}
    for name,digest in pins.items():
        assert SHA(src/name)==digest
    controller = (src/'m02-world-ride.ts').read_text()
    assert '(!highCall||v.direction===1&&v.s===west.sM&&fault==="")' in controller
    assert 'callButton.disabled=!waitingHere||!parkedForCall()||!localStockReady();' in controller
    assert 'if(!tideReady()||!provedSection(vehicle.view().s,shaft.signal)||!tideReady())' in controller
    hold = (src/'rail-hold.ts').read_text()
    assert 'parking=true;dwell=0;staged=0;obstacleLock=false;cart.input("brake");' in hold
    assert 'dwell+1e-9<reversalDwellSeconds||!cart.input("reverse")' in hold
    return pins


def old_k67(d):
    assert SHA(d/'yard.mjs') == DRIVER and READ(d/'meta.json')['source']==KROOT
    h = hashlib.sha256()
    selected = set(STEPS) | set(range(27935,27984))
    wanted = {}
    for file in sorted(d.glob('steps-*.local.jsonl')):
        buf = file.read_bytes()
        h.update(buf)
        if b'"n":279' not in buf and not any(b'"n":'+str(i).encode()+b',' in buf for i in STEPS):
            continue
        for row in map(json.loads,buf.splitlines()):
            i = row['n']
            if i not in selected:
                continue
            t = row['tide']
            assert i==t['n']==row['solves'] and row['active']==106 and row['buffers']==[True,True]
            assert not row['guardFallbacks'] and row['vehicles']==5 and row['lifts']==2
            c,l,z = t['call'],t['l'] or {},t['z']['real']
            assert t['role']=='m02.ridge-tide' and not c['fault'] and c['live']
            assert i not in wanted
            wanted[i] = dict(phase=t['phase'],cap=t['capsule'],ground=t['ground'],
                      busy=t['busy'],mounted=t['mounted'],station=t['station'],board=t['canBoard'],
                      calling=c['calling'],direction=c['direction'],brake=c['arm'],s=t['train'][0],v=t['train'][1],
                      historicalRider=l.get('rider'),ready=l.get('ready'),deckFit=l.get('deckFit'),
                      permit=l.get('permit'),owner=l.get('owner'),side=l.get('side'),lift=l.get('phase'),
                      custody=l.get('custody'),gate=l.get('gate'),pins=l.get('pins'),lock=z['locked'],
                      occupied=z['occupied'],moving=z['moving'],proved=z['proved'])
    assert h.hexdigest()==TRACE and set(wanted)==selected
    assert all(wanted[i]==wanted[27935] for i in range(27935,27984))
    return {str(i):wanted[i] for i in STEPS}


def web_before(a,k):
    assert SHA(a/'frames.jsonl')==A and SHA(k/'frames.jsonl')==WEB
    result = {}
    for name,folder in [('A',a),('K',k)]:
        data = list(map(json.loads,(folder/'frames.jsonl').read_bytes().splitlines()))
        assert len(data)==1813
        walk = [r for r in data if r['n']>=10740]
        assert [r['n'] for r in walk]==list(range(10740,10885,6))
        for r in walk:
            assert r['lift']['rider'] and not r['lift']['ready'] and r['lift']['owner'] is None
            assert r['controls']['board'] and not r['controls']['lift'] and not r['controls']['call']
            assert witness(r['phase'],r['busy'],r['capsule'],r['ground'])=='on-foot'
        result[name]=len(walk)
    return result


def check(x):
    assert x['K67']==TRACE and x['K67Host']==DRIVER and x['web']==[A,WEB]
    assert x['webWalkWithLastRider']=={'A':25,'K':25}
    assert x['code']=={'m02-world-ride.ts':WORLD,'rail-cart.ts':CART,'rail-hold.ts':HOLD}
    assert x['archivedOnly'] and x['secondHighCall']=='NOT RUN' and x['newWebReturn']=='NOT RUN'
    q = x['samples']
    assert list(map(int,q))==STEPS
    assert q['7134']['direction']==1 and not q['7134']['calling'] and q['7135']['calling']
    assert q['7135']['historicalRider'] is False and q['17417']['board']
    assert q['17449']['mounted'] and not q['17449']['cap'] and not q['17449']['historicalRider']
    assert q['17450']['mounted'] and q['17450']['historicalRider']
    for i in ('22555','22556','22557'):
        assert q[i]['mounted'] and q[i]['deckFit'] and q[i]['historicalRider'] and q[i]['v']==0
    assert q['22555']['ready'] and q['22555']['permit'] and q['22555']['brake']=='brake'
    assert not q['22556']['ready'] and not q['22556']['permit'] and q['22556']['custody']=='deck'
    assert q['22557']['owner']=='m02.ridge-tide.loaded' and q['22557']['lift']=='securing'
    assert q['27903']['mounted'] and q['27904']['phase']==q['27934']['phase']=='exit'
    t = q['27983']
    assert q['27935']==t and x['unchangedLowRange']==[27935,27983,49]
    assert t['direction']==-1 and t['s']==q['7134']['s'] and t['v']==0 and t['brake']=='brake'
    assert t['station']=='m02.tide-ledge.b' and t['historicalRider'] and t['board'] and not t['ready']
    assert not t['busy'] and not t['mounted'] and t['phase']=='walk' and t['cap'] and t['ground']
    assert not t['calling'] and t['owner'] is None and not t['deckFit'] and t['permit']
    assert t['side']=='low' and t['gate']==t['pins']==[True,False]
    assert t['lock']=='main' and t['proved'] and not t['occupied'] and not t['moving']


if __name__=='__main__':
    root,history,a,k,target=map(Path,sys.argv[1:])
    data=dict(K67=TRACE,K67Host=DRIVER,web=[A,WEB],code=inspect_source(root),samples=old_k67(history),
              unchangedLowRange=[27935,27983,49],webWalkWithLastRider=web_before(a,k),
              archivedOnly=True,secondHighCall='NOT RUN',newWebReturn='NOT RUN')
    check(data)
    emit(target,data)
