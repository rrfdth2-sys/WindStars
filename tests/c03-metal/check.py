"""Verify the redacted C03 wall-contact traces without launching the private game."""
from hashlib import sha256
from pathlib import Path
from math import atan2, dist, isclose
import gzip
import json

if not __debug__:
    raise RuntimeError('Run without -O')

ROOT = Path(__file__).resolve().parents[2]
OLD = ROOT / 'checks/c03-input-20261229'
SLOPE = ROOT / 'checks/c03-slope-20261229'
OUT = ROOT / 'checks/c03-metal-20261229'
PATCH = ROOT / 'forge/c03-metal/wall-jump.patch'
D = '701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
FINAL = 'a878c3dc5c8730425d8a8ab2593d6a55582404a726e1d9abb3e39a59018e4455'
HISTORY = 'ff64d71f62fbb9617e19e52ed1f32f2671ee8e8ff84fb74644883ab5617d4047'
BINDINGS = '42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6'


def h(data):
    return sha256(data).hexdigest()


def read(p):
    return json.loads(p.read_bytes())


def compact(v):
    return json.dumps(v, ensure_ascii=False, separators=(',',':')).encode()


def verify_build():
    s, b = read(OUT / 'source.json'), read(OUT / 'build.json')
    stock = read(OLD / 'web-D.json')['source']
    assert stock['commit']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
    assert s['parent']==s['reverse']==D and s['source']==b['source']==FINAL
    assert (s['files'],s['unchanged'],s['pins'])==(857,855,83)
    assert s['updatedPin']=='src/game.ts' and s['rejectedDoubleApply']
    assert list(s['changed'])==['src/game.ts','tools/m04-69.mjs']
    assert s['untouched']==read(SLOPE / 'source.json')['untouched']
    patch = PATCH.read_bytes()
    assert h(patch)==s['patch']=='f5a82159b97e272b84116ddfbfda83154d096420c044061ce506913a259f009e'
    assert len(patch)==s['bytes']==1759
    assert b['model']==stock['model'] and b['runtime']==stock['runtime']
    assert b['web']=='4d447183af85081548969a4c01a9d9836e558a7afd44e15c18be87212623f802'
    assert b['verified']=='OK 101 '+b['web'] and b['typecheck']
    assert (b['webFiles'],b['webByteDelta'],b['static'],b['sameByPath'])==(101,209,70,86)
    assert (b['chunks'],b['reachable'],b['storage'],b['rejected'])==(29,29,30,6)
    print('Patch, D ancestry and build receipts verified.')


def trials():
    data = gzip.decompress((OUT / 'motion.jsonl.gz').read_bytes())
    meta = read(OUT / 'capture.json')
    assert h(data)==meta['log']=='da8fdf6ac5a1d78d293831da0518f75cac235cddd82b1cb5d3d0f95275234aac'
    assert meta['catalog']['game.ts']==read(OUT / 'source.json')['changed']['src/game.ts'][0]
    old = gzip.decompress((SLOPE / 'D.jsonl.gz').read_bytes())
    assert h(old)=='026d4ddcd19c79cb9365f5eaf6cd7959dedf2e3a6b49ecc84f2f1987bf631b09'
    pack = {'slope:'+r['name']:r for r in map(json.loads,old.splitlines())}
    for q in map(json.loads,data.splitlines()):
        key = q['name']+'-'+q['variant']
        assert key not in pack
        ref, common = q.pop('base'), q.pop('shared')
        receipt = meta['rawRecords'][key]
        assert common==receipt['shared']
        if ref:
            q['rows'] = pack[ref]['rows'][:common]+q['rows']
        assert h(compact([q['events'],q['rows'],q['shapes']]))==receipt['projection']
        assert len(q['rows'])==q['steps']==receipt['steps']
        assert q['fresh'] and q['start'][::2]==[0,115] and q['beforeArm']==19630
        for i,t in enumerate(q['rows'],1):
            assert t['t']==i and t['closed'] and t['hp']==100 and not t['support']
        if q['variant'] in ('D','WallJump'):
            assert q['source']==(D if q['variant']=='D' else FINAL)
        if key.startswith(('through','exit','jump')):
            assert q['bindings']==BINDINGS and q['baseline']==HISTORY
            assert all(t['yaw']==0 for t in q['rows'])
        pack[key]=q
    assert len(meta['rawRecords'])==18 and len(pack)==25
    return pack


def verify_face(pack):
    d=pack['through-D']
    a=d['rows']
    assert len(a)==541 and len(d['events'])==42
    for v,expected in [('D',HISTORY),('Cue','9c85c2fe82960d5cb10a10b98d7e24d06c37d17a954a96cdc2c1c701abd844c5')]:
        blob=gzip.decompress((OLD / ('native-metal-'+v+'.json.gz')).read_bytes())
        assert h(blob)==expected
        trace=json.loads(blob)
        events=[(e['tick'],e['control'],e['edge'],e['args']) for e in trace['inputs'] if e['tick']<541]
        assert events==[(e['step'],e['control'],e['edge'],e['args'])for e in d['events']]
        assert not any(e[1]=='jump' for e in events)
        for i,r in enumerate(a):
            for k in ('anim','p','action','age','queue','wall','grounded','energy','hp','enemy','target'):
                assert r[k]==trace['rows'][i][k],(v,i+1,k)
    for v in ('Corner2','WallJump'):
        other=pack['through-'+v]
        assert all(other[k]==d[k] for k in ('events','rows','shapes','driver'))
    assert pack['through-Corner2']['source']==read(SLOPE/'source.json')['source']
    box=d['shapes'][1]
    assert box['fixed'] and box['kind']=='Cuboid' and not box['sensor'] and not box['excluded']
    assert box['at'][::2]==[29,84] and isclose(box['half'][0],7*.74/2)
    assert isclose(box['half'][1],8.25*.74/2) and isclose(2*atan2(box['rot'][1],box['rot'][3]),.27,abs_tol=1e-6)
    assert [r['t'] for r in a if r['wall']]==list(range(368,443))
    assert all(any(e['c']==1 for e in r['contacts']) for r in a[367:442])
    assert all(all(e and e['c']==1 for e in r['front']) for r in a[367:435])
    assert all(not any(r['front']) for r in a[435:442])
    assert [r['t'] for r in a if r['climb']]==list(range(369,442,9))
    assert isclose(a[441]['p'][1]-a[367]['p'][1],3.256558418273926)
    assert a[519]['grounded'] and a[519]['anim']=='land' and a[540]['anim']=='idle'
    assert a[404]['v'][1]==3.28 and isclose(a[405]['v'][1],3.28-9.81/60)
    print('42 input edges, 541 matching steps. Wall 368–442, front rays 368–435, nine climb impulses.')


def verify_input(pack):
    routes=('jump405','jump406','jump443','exit406')
    for route,press in zip(routes,(405,406,443,406)):
        left,right=[pack[route+'-'+v]for v in ('D','WallJump')]
        assert left['driver']==right['driver']=='3729204245f233ebcb1f5f502843a92318402dd25573d36bc4fbb5cee6891541'
        edge=lambda e: (e['step'],e['control'],e['edge'],e['args'])
        assert list(map(edge,left['events']))==list(map(edge,right['events']))
        for trial in (left,right):
            taps=[e for e in trial['events'] if e['control']=='jump']
            assert [e['edge']for e in taps]==['pointerdown','pointerup','lostpointercapture']
            assert [e['step']for e in taps]==[press,press+3,press+3] and taps[0]['queue']==['jump']
            assert trial['rows'][:press]==pack['through-D']['rows'][:press]
        a,b=left['rows'],right['rows']
        if press!=406:
            assert a==b and left['events']==right['events']
            assert a[press]['anim']==('jump' if press==405 else 'glide')
        else:
            assert a[406]['anim']=='glide' and b[406]['anim']=='jump'
            assert a[406]['glide'] and not b[406]['glide'] and isclose(b[406]['v'][1],6.82-9.81/60)
            assert a[405]['wall'] and not a[405]['climb'] and a[405]['focus']<0
    for v in ('D','WallJump'):
        assert pack['exit406-'+v]['rows'][:438]==pack['jump406-'+v]['rows']
    b=pack['exit406-WallJump']['rows']
    assert len(b)==560 and b[430]['v'][1]==0 and any(e['c']==2 for e in b[430]['contacts'])
    assert not b[445]['wall'] and b[453]['anim']=='fall'
    assert b[503]['anim']=='land' and b[524]['anim']==b[-1]['anim']=='idle'
    for name in ('head','slant','free','match'):
        a,b=pack['slope:'+name],pack[name+'-WallJump']
        assert all(a[k]==b[k] for k in ('events','rows','shapes','driver','bindings'))
    assert [r['t'] for r in pack['head-WallJump']['rows'] if r['climb']]==[239,248]
    assert [r['t'] for r in pack['slant-WallJump']['rows'] if r['climb']]==[245,254,263]
    assert [pack['free-WallJump']['rows'][i-1]['anim']for i in (265,308,345,394)]==['jump','glide','fall','hard']
    assert pack['match-WallJump']['rows'][300]['anim']=='glide'
    print('Jump 405 / 406 and glide 443 verified. Head-on, diagonal, free and slope controls unchanged.')


def verify_visual_hold(pack):
    mesh=(OUT/'house.json').read_bytes()
    assert h(mesh)==read(OUT/'capture.json')['surface']=='4356297ae3da4e5c6962b613d592f220ead1da88920bc45d07b26129583c78d4'
    surfaces=json.loads(mesh)
    assert surfaces['mesh']=='e0b00a21b62f9e806d8bcc8e1f578975e45d451cbbfc3a37c27c86122a28c15c'
    hands=surfaces['samples']
    assert hands['D']==hands['WallJump']
    for v in ('D','Wall','Wall2','Wall3','WallJump'):
        a=pack['through-'+v]['rows']
        assert [r[0] for r in hands[v]]==list(range(368,444))
        assert all(r['p']==s['p'] for r,s in zip(a,pack['through-D']['rows']))
        delta=max(dist(x,y) for i in range(368,443) for x,y in zip(a[i-1]['joints'][:2],a[i]['joints'][:2]))
        gaps=[p['distance'] for _,*pair in hands[v] for p in pair if p['level']>0]
        print(v, 'peak hand change / nearest triangle distance at flagged hand points (m)',round(delta,4),round(max(gaps),4))
        if v in ('D','WallJump'):
            assert .077<max(gaps)<.078 and .614<delta<.616
        else:
            assert max(gaps)>.13
    print('Visual changes excluded. WallJump retains D poses and the existing contact risk.')


def verify_restore():
    from hashlib import sha1
    b = PATCH.read_bytes()
    r = read(OUT / 'restore.json')
    assert r['ref']=='9e69ed0d477693b5941b55ba9fde966f224c3d56'
    assert r['blob']==sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
    assert r['patch']==h(b) and r['forward']==FINAL
    assert r['parent']==r['reverse']==D and r['restoredFiles']==857 and r['duplicateRejected']
    print('Remote patch digest and reversal receipt match all 857 source entries.')


def verify_double(pack):
    blob=gzip.decompress((OUT/'double.jsonl.gz').read_bytes())
    assert h(blob)=='3e633cb8454037c4f1dab734e3c305d79f464a4944185f8d372ccdf106692385'
    d,c=map(json.loads,blob.splitlines())
    for q,v in ((d,'D'),(c,'WallJump')):
        assert q['variant']==v and q['base']=='jump406-'+v
        p=pack[q['base']]
        assert q['shared']==412 and q['steps']==455
        assert all(q[k]==p[k] for k in ('source','driver','bindings','fresh','baseline','start'))
        q['rows']=p['rows'][:412]+q['rows']
        assert len(q['rows'])==455
        assert all(r['t']==t and r['closed'] and r['hp']==100 for t,r in enumerate(q['rows'],1))
        taps=[e for e in q['events'] if e['control']=='jump' and e['edge']=='pointerdown']
        assert [t['step'] for t in taps]==[406,412] and all(t['queue']==['jump'] for t in taps)
    cmds=lambda q: [(e['step'],e['control'],e['edge'],e['args']) for e in q['events']]
    assert cmds(d)==cmds(c)
    a,b=d['rows'],c['rows']
    assert a[411]['glide'] and not a[412]['glide']
    assert b[411]['anim']=='jump' and not b[411]['glide'] and b[412]['glide']
    assert all(r['anim']=='jump' and r['glide'] for r in b[412:425])
    assert b[425]['anim']=='glide' and b[-1]['glide']
    assert not any(r['v'][1]>b[411]['v'][1] for r in b[412:])
    print('Second tap after six steps changes glide state without a second jump.')


if __name__=='__main__':
    verify_build()
    pack=trials()
    verify_face(pack)
    verify_input(pack)
    verify_visual_hold(pack)
    verify_double(pack)
    verify_restore()
