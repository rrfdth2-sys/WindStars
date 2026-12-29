"""Offline checks of recorded C03 inputs and solver outputs. No private game tree required."""
from hashlib import sha256
from math import cos, isclose
from pathlib import Path
import gzip
import json

if not __debug__:
    raise RuntimeError("Run without -O")

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'checks/c03-slope-20261229'
OLD = ROOT / 'checks/c03-input-20261229'
PATCH = ROOT / 'forge/c03-slope/passing-corner.patch'
D = '701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
CORNER = '36ce0cb1a9a6ea88a592958205613dfa39874a4654f85344a9d25dd96a0911b9'
WEB_LOG = '91368b336efd3c10adc6f6996612ad16327af1ed52cfc2143488592b4d22d17d'
KEYS = ('step', 'control', 'id', 'type', 'x', 'y')
SIZES = {'match': 378, 'noJump': 397, 'jump-258': 312, 'jump-259': 312,
         'head': 355, 'slant': 385, 'free': 405}


def digest(b):
    return sha256(b).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def verify_source():
    s, b = read(OUT / 'source.json'), read(OUT / 'build.json')
    assert s['source'] == b['source'] == CORNER and s['parent'] == s['reverse'] == D
    assert (s['files'], s['unchanged'], s['pins']) == (857, 855, 83)
    assert set(s['changed']) == {'src/game.ts', 'tools/m04-69.mjs'}
    assert s['rejectedDoubleApply'] and s['updatedPin'] == 'src/game.ts'
    assert s['untouched'] == read(OLD / 'source.json')['untouched']
    patch = PATCH.read_bytes()
    assert len(patch) == s['bytes'] == 2225
    assert digest(patch) == s['patch'] == '7b2273c3771adec949dded6eeafd40df6c516f9c60bb06a17081d275b0efa3fc'
    assert [line[6:] for line in patch.decode().splitlines() if line.startswith('+++ b/')] == list(s['changed'])
    assert b['typecheck'] and b['webFiles'] == 101 and b['static'] == 70
    assert b['verified'] == 'OK 101 ' + b['web']
    assert b['web'] == 'b1937cd3183a8a6432a9f331573ed51cde46b942e2e1b92c5c0e64ed92269ab3'
    assert b['webByteDelta'] == b['bytes'] - 28257902 == 680
    assert (b['chunks'],b['reachable'],b['storage'],b['rejected']) == (29,29,30,6)
    assert b['effective'] == 57 and b['flags'] == 40
    for k in ('staticDigest','runtime','model','observed'):
        assert b[k] == read(OLD / 'build.json')[k]
    print('Corner patch, source inventory and offline build receipts verified.')


def load_trials(variant):
    b = gzip.decompress((OUT / (variant+'.jsonl.gz')).read_bytes())
    assert digest(b) == {
        'D':'026d4ddcd19c79cb9365f5eaf6cd7959dedf2e3a6b49ecc84f2f1987bf631b09',
        'Corner':'9d5c8db7aea8722b7e8d32d9e37d009fcffb2daed548205751df4bc60a562291'
    }[variant]
    trials = {r['name']:r for r in map(json.loads,b.splitlines())}
    assert set(trials)==set(SIZES)
    for k, n in SIZES.items():
        r = trials[k]
        assert r['steps'] == len(r['rows']) == n
        assert r['variant'] == variant and r['web'] == WEB_LOG
        assert r['source'] == (D if variant == 'D' else CORNER)
        assert r['fresh'] and r['start'][::2] == [0,115] and r['beforeArm'] == 19630
        assert r['bindings']=='f7f958776e8f042a7dede96c17bae515aaaab3c6566cb340825b6fcf8a59b239'
        assert r['driver']=='b7a43ec8d83f418e69ef36d75b4ddd3c8ee394af6dc89ec97b6005f8d715aa97'
        for t, row in enumerate(r['rows'],1):
            assert t == row['t'] and row['closed'] and row['hp'] == 100
            assert not (row['support'] or row['fly'] or row['swim'])
    return trials


def project(events, keys=KEYS):
    return [tuple(e[k] for k in keys) for e in events]


def verify_web(trial):
    blob = gzip.decompress((OLD / 'web-D.json.gz').read_bytes())
    assert digest(blob)==WEB_LOG
    web = json.loads(blob)
    assert web['identity']['commit']=='63de75b59f15aaf1cebbc80daa60313360e010ab'
    assert web['fresh'] and not web['errors'] and not web['failure']
    events = [e for e in web['events'] if e['step']<=372]
    assert len(events)==16 and all(e['source']=='touch' and e['trusted'] for e in events)
    assert project(events)==project(trial['events'])
    frames = [r for r in web['rows'] if r['step']<=378]
    assert len(frames)==54 and all(f['quality']==2 for f in frames)
    for f in frames:
        native = trial['rows'][f['step']-1]
        for k in ('p','anim','age','action','grounded','hp'):
            assert native[k]==f[k], (f['step'],k)
    print('D replay matches 16 touch events and all 54 Web observations through solver step 378.')


def verify_motion(d,c):
    for key in SIZES:
        r, s = d[key], c[key]
        assert project(r['events'], KEYS+('queue',)) == project(s['events'], KEYS+('queue',))
        assert r['shapes'] == s['shapes']
        if key in ('head','slant','free'):
            assert r['rows']==s['rows'] and r['events']==s['events']
        else:
            assert r['rows'][:254]==s['rows'][:254]
    a,b = d['match']['rows'],c['match']['rows']
    contact = a[253]
    assert contact['grounded'] and contact['wall'] and len(contact['contacts'])==1
    assert contact['front']==[None]*3 and contact['base']['normal'][1] > cos(.88)
    h = contact['contacts'][0]
    shape = d['match']['shapes'][h['c']]
    assert shape['kind']=='Cuboid' and shape['fixed'] and not shape['sensor'] and not shape['excluded']
    assert h['relY']>.32 and abs(h['normal'][1])<.56
    assert isclose(contact['heading'],-.425) and contact['v'][1]==0
    assert a[254]['climb'] and a[254]['v'][1]==3.28 and a[255]['anim']=='air'
    assert not b[254]['climb'] and b[254]['anim']=='sprint'
    assert all(a[t-1]['wall'] and b[t-1]['wall'] for t in (254,255,256))
    assert a[299]['anim']=='fall' and a[300]['anim']=='glide'
    assert b[299]['grounded'] and b[300]['anim']=='jump'
    assert 2.41<a[299]['base']['distance']-.18<2.43 and .06<b[299]['base']['distance']-.18<.063
    assert all(f['grounded'] for f in b[221:300])
    assert [f['t'] for f in d['noJump']['rows'][221:] if f['air']]==list(range(255,341))
    assert d['noJump']['rows'][340]['anim']=='hard'
    assert all(f['grounded'] and not f['climb'] for f in c['noJump']['rows'][221:])
    for trial in (d,c):
        assert not any(e['control']=='jump' for e in trial['noJump']['events'])
        assert trial['noJump']['rows'][:300]==trial['match']['rows'][:300]
        assert [r['t'] for r in trial['head']['rows'] if r['climb']]==[239,248]
        assert [r['t'] for r in trial['slant']['rows'] if r['climb']]==[245,254,263]
        assert [trial['free']['rows'][n-1]['anim'] for n in (255,265,308,345,394)]==['sprint','jump','glide','fall','hard']
    for t, expected in ((258,'jump'),(259,'glide')):
        original, candidate = d['jump-'+str(t)], c['jump-'+str(t)]
        assert [e['step'] for e in original['events'] if e['control']=='jump']==[t]
        assert original['rows'][:t]==a[:t] and candidate['rows'][:t]==b[:t]
        assert original['rows'][t]['anim']==expected
        assert (a[t-1]['focus']-1/60>0)==(expected=='jump')
        assert candidate['rows'][t]['anim']=='jump'
    first = gzip.decompress((OUT / 'slant-rejected.json.gz').read_bytes())
    assert digest(first)=='113229456867316ac7328f51a7a163e1b3ee86450d6029422a75fabfacb90adc'
    reject = json.loads(first)
    assert reject['name']=='slant' and reject['variant']=='Glance'
    assert project(reject['events'])==project(d['slant']['events'])
    assert [r['t'] for r in reject['rows'] if r['climb']]==[258]
    print(sum(SIZES.values()),'paired solver steps. Head-on climb, oblique climb and deliberate glide unchanged.')


if __name__=='__main__':
    verify_source()
    original, candidate = map(load_trials, ('D','Corner'))
    verify_web(original['match'])
    verify_motion(original,candidate)
