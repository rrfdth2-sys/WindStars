"""Public offline checks for the two measured K sweeps. Standard library."""
import csv
import hashlib
import json
import math
import struct
import sys
from pathlib import Path
from audit import HERE, READ, SHA, WEB, previous, receipt, rejected, passenger

assert __debug__
STEPS = [3528,3532,3533,3534,3535,3540,4332,4333,4334,4335,4338,4350]
PHASES = ['sweep','before','inside','solved','restored','tick']
SHAPES = {
 639950136823:(62,60,'c21542258d2794cdd3216431b37c76eb713ab51028f973aa7db7beae256e6052'),
 639950136824:(124,124,'9914ad8b2421306864c2c6624bef374e9e5493eee60f5a834557096ba40b6fae'),
 639950136946:(1344,672,'cfeccf421b657d60f189195b1c7e75d3664e249fcccb063fc1d21d5777986ec0'),
 639950136947:(1344,672,'eb0a9943af7ab43d2803b25e08f487f7d6629e6e082ae626443f84ad3e95a959')}
EMPTY = hashlib.sha256(b'[]').hexdigest()
F32 = lambda n: struct.unpack('<f',struct.pack('<f',n))[0]
INTERVALS = [[1,5,6139,2069,0],[6,150,6002,2206,0],[151,304,5994,2206,8],
             [305,3533,5918,2282,8],[3534,4333,5916,2284,8],[4334,4350,5914,2286,8]]


def contains(span,tile):
    return all(span[i]<=tile[i]<=span[i+3] for i in range(3))


def tile_id(tile):
    x,y,z = tile
    assert all(type(n)==int and -2048<=n<2048 for n in tile)
    return (x*4096+y)*4096+z


def collider(c,tile):
    assert c['enabled'] and not any(c[k] for k in ('sensor','parent','sealed','hooks','events','skin'))
    assert c['type']==15
    assert c['collisionGroups']==c['solverGroups']==4294967295
    assert c['kind']=='TriMesh' and c['pos']==[0,0,0]
    assert (c['vertices'],c['triangles'],c['geometry'])==SHAPES[c['h']]
    assert c['shape']==6 and c['rot'][:3]==[0,0,0] and abs(c['rot'][3])==1
    assert c['vertices']>=3 and c['triangles']>=1 and len(c['geometry'])==64
    lo,hi=c['bounds']
    assert all(a<=b for a,b in zip(lo,hi))
    bounds=[x-.1 for x in lo]+[x+.1 for x in hi]
    assert c['span']==[math.floor(x/16) for x in bounds]
    assert contains(c['span'],tile)


def geometry(f):
    assert f['dt']==F32(1/60) and f['band']['count']==1
    assert math.isclose(f['band']['radius'],math.hypot(1.20,.36,.65),abs_tol=1e-12,rel_tol=0)
    assert f['next']==f['solvedPosition']
    assert f['next'][1]>f['p'][1] and abs(f['next'][1]-f['p'][1]-.02)<.00001
    assert f['vel'][1]>0 and f['p'][::2]==f['next'][::2]
    assert all(F32(v)==v for v in f['vel'])
    assert abs(f['vel'][0])<.001 and abs(f['vel'][2])<.001
    speed=math.hypot(*f['vel'])
    assert 1.199<speed<1.201 and abs(speed-f['speed'])<=math.ulp(speed)
    radius=f['band']['radius']+12+speed*(3+f['dt'])
    assert abs(radius-f['r'])<1e-12
    low=[min(a,b)-radius for a,b in zip(f['p'],f['next'])]
    high=[max(a,b)+radius for a,b in zip(f['p'],f['next'])]
    assert abs(high[1]-f['upper'])<1e-12
    span=[math.floor(x/16) for x in low+high]
    assert span==f['span']
    old=f['band']['span']
    visits=0 if old==span else math.prod(span[i+3]-span[i]+1 for i in range(3))
    assert f['after'][3]-f['before'][3]==visits
    assert f['before'][4]-f['after'][4]==len(f['groups'])
    assert [g['k'] for g in f['groups']]==sorted(set(g['k'] for g in f['groups']))
    for g in f['groups']:
        assert g['k']==tile_id(g['tile']) and contains(span,g['tile']) and not contains(old,g['tile'])
        assert len(g['group'])==len(set(g['group']))>0


def trace(f,targets,woken):
    n=f['n']
    assert n==f['restored']==f['age']+150==f['motion']+2264
    geometry(f)
    assert f['safe']==dict(empty=True,closed=[True,True],clamped=True,clear=True,gate=[False,False],
        pins=[False,False],permit=False,ready=False,seated=False,stationary=True,brake='brake',
        board=False,support=True,cap=True,liftY=f['safe']['liftY'])
    assert abs(f['safe']['liftY']-f['next'][1]-25.305999755859375)<1e-5
    assert f['foot'][0]==639950136803 and abs(f['foot'][1])<.09 and f['foot'][2]>=.84
    assert f['before'][:3]==[5918-len(woken),2282+len(woken),8]
    dropped={c['h']:c for c in f['dropped']}
    assert len(dropped)==len(f['dropped'])==(2 if n in (3534,4334) else 0)
    assert not set(dropped).intersection(woken) and set(dropped).issubset(targets)
    if dropped:
        assert f['preHash']!=f['maskHash']
    else:
        assert f['preHash']==f['maskHash']
    # The input groups are snapshots around the actual shell callback.
    # Reconstruct visit() order and reject duplicate claims across cells.
    causal={}
    for group in f['groups']:
        for h in group['group']:
            if h in dropped:
                collider(dropped[h],group['tile'])
                causal.setdefault(h,group['k'])
    assert set(causal)==set(dropped)
    assert [[h,k] for h,k in causal.items()]==f['causal']
    woken.update(dropped)
    assert f['after'][:3]==[5918-len(woken),2282+len(woken),8]
    assert f['masked']==f['after'][0]
    assert f['maskHash']==f['handlesHash'] and len(f['maskHash'])==64 and f['maskHash']!=EMPTY
    assert list(f['bits'])==PHASES
    for stage,item in f['bits'].items():
        inner=stage in ('inside','solved')
        assert item['disabled']==(f['masked'] if inner else 0)
        assert item['enabled']+item['disabled']==5918
        assert item['disabledHash']==(f['maskHash'] if inner else EMPTY)
        assert item['targets']==[[h,(not inner or h in woken)] for h in targets]


def verify(x):
    receipt(x,'wake',4350)
    assert x['inputs']==[[150,'call']] and x['checked25']==6002 and x['inner']==4350
    assert x['bodyHalf']==[F32(1.20),F32(.36),F32(.65)]
    assert x['moving']==2086 and x['occupiedWest']>0 and x['maxStepGap']<.00001
    assert x['intervals']==INTERVALS and x['stop'][:3]==[4200,2086,'transfer']
    assert x['web']==dict(record=WEB,samples=724,first=12,last=4350,
                          sameMasked=724,sameAge=724,sameMoving=724,sameBodyY=724)
    frames=x['frames']
    assert [f['n'] for f in frames]==STEPS
    by={f['n']:f for f in frames}
    assert len(x['targets'])==len(set(x['targets']))==4
    assert set(x['targets'])==set(x['boundaryIds'])
    assert all(h!=x['body'] and isinstance(h,int) and 0<h<2**53 for h in x['targets'])
    assert all(g['k']==tile_id(g['tile']) for g in x['forward'])
    woken=set()
    prior=None
    for f in frames:
        trace(f,x['targets'],woken)
        if prior is not None:
            assert f['preHash']==prior['maskHash']
            if f['n']==prior['n']+1:
                assert f['p']==prior['next'] and f['band']['span']==prior['span']
        prior=f
    assert woken==set(x['targets'])
    assert [h for f in frames for h,_ in f['causal']]==x['boundaryIds']
    for n,boundary in [(3534,16),(4334,32)]:
        a,b=by[n-1],by[n]
        assert a['upper']<boundary<=b['upper']
        assert a['span'][4]+1==b['span'][4]==boundary//16
        assert a['span'][:4]+a['span'][5:]==b['span'][:4]+b['span'][5:]
        assert a['masked']==b['masked']+2
        assert all(t['tile'][1]==boundary//16 and t in x['forward'] for t in b['groups'])
    assert x['stop'][-1]==frames[-1]['next'][1]
    assert x['targets']==[639950136823,639950136824,639950136946,639950136947]
    assert x['startFoot'][0]==639950136803 and abs(x['startFoot'][1])<.09 and x['startFoot'][2]>=.84
    assert x['marks']==[[150,'dispatch'],[4350,'second-boundary-tail']]
    assert x['solver']['masked']==5914 and x['solver']['invalidated']==8 and x['solver']['activated']==2286
    for i,n in enumerate((3534,4334),1):
        f=by[n]
        assert f['groups']==[g for g in x['forward'] if g['tile'][1]==i]
        assert len(f['groups'])==4
        assert [d['h'] for d in f['dropped']]==x['targets'][2*i-2:2*i]
        assert f['after'][3]==f['before'][3]+48
    assert len({c['geometry'] for f in frames for c in f['dropped'] if c['kind']=='TriMesh'})==4
    assert by[3534]['causal']==[[h,-134213642] for h in x['targets'][:2]]
    assert by[4334]['causal']==[[h,-100655114] for h in x['targets'][2:]]
    assert [sum(h in g['group'] for g in x['forward']) for h in x['targets']]==[1,1,1,2]
    assert x['occupiedWest']==403 and x['saves']==0 and x['stop'][3]==36.083307585810985
    assert x['solver']['mesh']==6670 and x['solver']['shallow']==1538
    assert x['solver']['visits']==14861 and x['solver']['unvisited']==2327


def archived(x,checks):
    d=previous(checks)
    m=READ(d/'mask.json')
    by={f['n']:f for f in x['frames']}
    for r in m['reference']['nativeEdges']:
        n=r['dispatchAge']+150
        f=by[n]
        assert r['nativeStep']==r['dispatchAge']+7134 and f['motion']==r['motionStep']
        assert r['masked']==[by[n-1]['masked'],f['masked']]
        assert f['solvedPosition']==[r['position'][k] for k in 'xyz']
    for r in m['webEdges']:
        pair=[by[r['before']],by[r['after']]]
        assert r['age']==[f['age'] for f in pair] and r['movingSteps']==[f['motion'] for f in pair]
        assert r['bodyY']==[f['next'][1] for f in pair] and r['K']==pair[1]['masked'] and r['A']==5918
    rows=[]
    for part in sorted((d/'clock').glob('full-*.csv')):
        with part.open(newline='') as stream:
            rows.extend(csv.DictReader(stream))
    assert [int(r['n']) for r in rows]==list(range(12,10885,6))
    assert sum(int(r['n'])>=3534 for r in rows)==1226
    count=0
    for r in rows:
        n=int(r['n'])
        assert int(r['fixed'])==int(r['solves'])==6
        assert int(r['masked'])==next(v['masked'][1] for v in m['maskIntervals'] if v['start']<=n<=v['through'])
        if n<=4350:
            assert int(r['masked'])==next(v[2] for v in x['intervals'] if v[0]<=n<=v[1])
            count+=1
    assert count==x['web']['samples']==724
    print('Archive: 724 overlapping mask counts; M02-71 still HOLD, 1226 A/K differences.')


def negative(x):
    return rejected(verify,x,[
        (('frames',3,'motion'),1269), (('frames',3,'upper'),15.98), (('frames',3,'vel',1),1.2),
        (('frames',3,'dropped',0,'sensor'),True), (('frames',3,'dropped',0,'enabled'),False),
        (('frames',3,'dropped',0,'parent'),True), (('frames',3,'dropped',1,'sealed'),True),
        (('frames',3,'dropped',1,'shape'),1), (('frames',3,'dropped',1,'solverGroups'),0),
        (('frames',3,'causal',0,1),-1), (('frames',3,'groups',0,'tile',0),-7),
        (('frames',3,'before',1),2281), (('frames',3,'after',2),10), (('frames',3,'safe','pins',0),True),
        (('frames',3,'safe','closed',1),False), (('frames',3,'foot',2),.4), (('frames',3,'safe','board'),True),
        (('frames',3,'bits','inside','targets',0,1),False), (('frames',3,'bits','solved','targets',3,1),True),
        (('frames',8,'restored'),4333), (('frames',8,'preHash'),EMPTY), (('frames',8,'handlesHash'),EMPTY),
        (('frames',8,'bits','before','disabled'),1), (('frames',8,'bits','inside','targets',3,1),False),
        (('frames',8,'bits','restored','disabled'),2), (('frames',8,'bits','tick','disabledHash'),'leak'),
        (('frames',8,'safe','support'),False), (('frames',8,'safe','clear'),False),
        (('frames',8,'safe','seated'),True), (('frames',8,'safe','stationary'),False),
        (('frames',8,'safe','permit'),True), (('frames',8,'masked'),5916),
        (('frames',8,'dropped',1,'geometry'),EMPTY), (('frames',3,'dropped',1,'vertices'),62),
        (('frames',8,'dropped',0,'triangles'),671), (('frames',3,'dropped',0,'collisionGroups'),1),
        (('solver','bypass'),1), (('targets',2),639950136823), (('intervals',5,0),4335),
        (('web','sameBodyY'),723), (('sealed',2),False), (('sealed',3),False)])


if __name__=='__main__':
    assert len(sys.argv) in (1,2)
    x=READ(HERE/'wake.json')
    path=HERE/'frames.jsonl'
    assert SHA(path)==x['samplesHash']
    x['frames']=list(map(json.loads,path.read_bytes().splitlines()))
    verify(x)
    archived(x,Path(sys.argv[1]) if len(sys.argv)==2 else HERE.parent)
    passenger()
    print('4350 solves, 12 steps x 6 stages, 4 new active colliders,',negative(x),'bad copies rejected')
