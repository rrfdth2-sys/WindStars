"""Verify the real Web excerpt and the complete isolated native traces offline."""
import gzip
import json
import math
import sys
from hashlib import sha256
from pathlib import Path

if not __debug__:
    raise RuntimeError("run without -O")

ROOT = Path(__file__).resolve().parents[2]
EVIDENCE = ROOT / 'checks/c03-stairs-20261229'
M = json.loads((EVIDENCE / 'receipts.json').read_bytes())
D = '701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
K = M['K']
L = M['CrestLand']
V = ('D', 'K', 'CrestLand')
ROUTES = ('web', 'jump', 'steer')
assert M['sourceCommit'] == '63de75b59f15aaf1cebbc80daa60313360e010ab'
assert M['webCommit'] == 'eea698880adf1cdeabe4c0e037df65fb9a73fb3e'
assert K['reference'] == '661d01e0fbd43c9e7477de350174899d835ac936'
assert K['patch'] == '7067dae5e7da523082b9315f0b624f8a7ec17d63fbac457bffbe34df47a3748f'
assert K['parent'] == L['parent'] == K['reverse'] == L['reverse'] == D
assert K['unchanged'] == 856 and K['pin']['stale'] == ['src/game.ts']
assert L['files'] == 857 and L['pins'] == 83 and L['unchanged'] == 855 and L['rejectedDoubleApply']
assert set(L['changed']) == {'src/game.ts', 'tools/m04-69.mjs'}
assert K['changed']['src/game.ts'][0] == L['changed']['src/game.ts'][0]
assert K['unchangedProbes']['src/physics.ts'] == L['untouched']['src/physics.ts']
assert len(M['artifacts']) == 14
for rel, digest in M['artifacts'].items():
    p = ROOT / rel
    assert p.resolve().is_relative_to(ROOT) and sha256(p.read_bytes()).hexdigest() == digest, rel
patch = ROOT / 'forge/c03-stairs/crest-land.patch'
assert sha256(patch.read_bytes()).hexdigest() == L['patch']
assert [s[6:] for s in patch.read_text().splitlines() if s.startswith('+++ b/')] == list(L['changed'])
build = M['build']
assert build['source'] == L['source'] and build['typecheck']
assert (build['sourceFiles'], build['webFiles'], build['static']) == (857, 101, 70)
assert build['verified'] == 'OK 101 ' + build['web']
assert (build['chunks'], build['reachable'], build['storage'], build['rejected']) == (29, 29, 30, 6)


def unpack(name):
    return gzip.decompress((EVIDENCE / (name + '.json.gz')).read_bytes())


def edges(data):
    return [{k: e[k] for k in ('step', 'control', 'type', 'x', 'y', 'id')} for e in data['events']]


def bearing_contact(a, q):
    x, y, z = q['p']
    for h in q['contacts']:
        c = a['shapes'][h['c']]
        if c['kind'] != 'TriMesh' or c['body'] or c['sensor'] or not c['fixed'] or c['excluded']:
            continue
        w = h['witness']
        center = (x, y + .30, z)
        if (h['normal'][1] >= .88 and abs(w[2] + 120) <= .04 and abs(w[1] + 9.7) <= .02 and
                center[1] - w[1] >= .27 and abs(math.dist(w, center) - .312) <= .008):
            return True
    return False


web = json.loads(unpack('web-excerpt'))
if sys.argv[1:]:
    assert len(sys.argv) == 3 and sys.argv[1] == '--web-dir'
    for name, spec in M['webShards'].items():
        raw = (Path(sys.argv[2]) / name).read_bytes()
        assert sha256(raw).hexdigest() == spec['sha256']
        logs = [json.loads(line) for line in gzip.decompress(raw).splitlines()]
        src = [e for e in logs if e['doc'] == 2 and 31285 <= e['n'] <= 31957]
        if name.startswith('records-'):
            selected = web['samples']
        else:
            selected = web['input']
            src = [e for e in src if (e['k'] == 'input' and e['event'].startswith('pointer')) or
                   (e['k'] == 'point' and e['sel'] == '#stick') or e['k'] == 'goal']
        assert len(src) == len(selected)
        for source, excerpt in zip(src, selected):
            assert {k: source[k] for k in excerpt} == excerpt
        print('Verified', name, len(src), 'excerpt records')

wr = {v['n']: v for v in web['samples']}
assert list(wr) == list(range(31285, 31958, 6))
assert all(o['sealed'] and o['cap'] and not o['busy'] and not o['active'] and
           o['buffers'] == [1, 1] and o['fixedHigh'] and not o['fallback'] and not o['bypass']
           and o['n'] == o['solve'] == o['restore'] for o in wr.values())
wi = [e for e in web['input'] if e['k'] == 'input']
assert len(wi) == 9 and all(e['n'] == e['step'] and e['trusted'] and e['device'] == 'touch' for e in wi)
expected = [dict(step=e['n'], control=e['button'], type=e['event'], x=e['x'], y=e['y'], id=e['id']) for e in wi]
assert [e['step'] for e in expected] == [31297, 31375, 31513, 31513, 31633, 31633, 31753, 31837, 31909]
boxes = [e for e in web['input'] if e['k'] == 'point']
assert len(boxes) == 3 and all((e['x'], e['y'], e['w'], e['h']) == (87, 273, 110, 110) for e in boxes)
fork = next(e for e in web['input'] if e.get('label') == 'fork')
assert (fork['x'], fork['z']) == (-106, -113)
assert [t for t in wr if not wr[t]['ground']] == list(range(31381, 31754, 6))
assert wr[31759]['anim'] == 'hard' and wr[31957]['p'][2] > -120

TRACE, R = {}, {}
for name in ROUTES:
    for v in V:
        key = name + '-' + v
        raw = unpack(key)
        assert sha256(raw).hexdigest() == M['traces'][key]['sha256']
        a = TRACE[name, v] = json.loads(raw)
        assert a['name'] == name and a['variant'] == v and a['web'] == M['webCommit']
        assert a['source'] == {'D': D, 'K': K['source'], 'CrestLand': L['source']}[v]
        assert a['bindings'] == 'f7f958776e8f042a7dede96c17bae515aaaab3c6566cb340825b6fcf8a59b239'
        assert a['driver'] == 'a7ba16f981e25f1e586a114ae55dc0bbb1581f27dd4ade416a718982a8179731'
        assert a['beforeArm'] == 19667 and a['region'] == 'windstars.base.network.dry-descent'
        assert a['seed'] == wr[31285]['p'] and a['layer'] == 'L-1'
        assert math.dist(a['seed'], a['start']) < .02
        assert a['origin'] == 31285 and a['steps'] == len(a['rows']) == M['traces'][key]['steps']
        assert len(a['events']) == M['traces'][key]['edges']
        rows = R[name, v] = {q['t']: q for q in a['rows']}
        assert list(rows) == list(range(31286, 31286 + a['steps']))
        assert rows[31297]['grounded'] and rows[31297]['anim'] == 'idle'
        for t, q in rows.items():
            assert q['hp'] == 100 and q['closed'] and not q['support']
            assert not any(q[k] for k in ('fly', 'swim', 'glide', 'climb', 'wall'))
            assert q['move'] == q['relative'] and q['computed'] == q['grounded']
            x, y, z = q['p']
            assert math.dist((x, y + .86, z), q['capsule']) < 1e-6
            if not q['grounded'] and not q['air']:
                assert v != 'D' and bearing_contact(a, q) and q['v'][1] == 0
                assert abs(x + 106) < 2.65 and abs(z + 120) < .22 and abs(y + 9.7) < .12
                assert q['move'][1] >= -.002 and q['move'][2] >= -.0003
        print(key, a['steps'], 'steps, raw ungrounded', sum(not q['grounded'] for q in a['rows']),
              'game airborne', sum(q['air'] for q in a['rows']))
    if name != 'web':
        assert edges(TRACE[name, 'D']) == edges(TRACE[name, 'K']) == edges(TRACE[name, 'CrestLand'])

d, k, l = (R['web', v] for v in V)
assert edges(TRACE['web', 'D']) == expected
assert edges(TRACE['web', 'K']) == edges(TRACE['web', 'CrestLand']) == expected[:4]
assert (len(d), len(k), len(l)) == (672, 348, 348)
assert all(d[t] == k[t] == l[t] for t in range(31286, 31376))
assert k == l
matches = sorted(set(d).intersection(wr))
error = max(math.dist(d[t]['p'], wr[t]['p']) for t in matches)
assert len(matches) == 112 and error < .02
assert all((d[t]['grounded'], d[t]['anim']) == (wr[t]['ground'], wr[t]['anim']) for t in matches)
stuck = [d[t] for t in range(31376, 31754)]
assert len(stuck) == 378 and all(not q['grounded'] and q['air'] and len(q['contacts']) == 1
                                 and bearing_contact(TRACE['web', 'D'], q) for q in stuck)
assert all(abs(q['v'][1] - max(-32., -(q['t'] - 31375) * 9.81 / 60)) < 1e-9 for q in stuck)
assert next(t for t in d if d[t]['v'][1] == -32) == 31571
assert d[31561]['front'] == [None] * 3
# Unit tangent in the YZ section points uphill. Its dot product with the
# commanded velocity is negative during the entire 120-step press.
dots = []
for t in range(31514, 31634):
    q = d[t]
    _, ny, nz = q['contacts'][0]['normal']
    dots.append((q['v'][2] * ny - q['v'][1] * nz) / math.hypot(ny, nz))
    assert q['stickId'] == 76 and q['stickY'] < -.99
assert max(dots) < 0 and abs(d[31633]['p'][2] - d[31513]['p'][2]) < .001
assert d[31754]['grounded'] and d[31754]['anim'] == 'hard' and d[31957]['grounded']
assert d[31897]['p'][2] < -122.5 and d[31957]['p'][2] > -120
assert l[31513]['anim'] == 'idle' and l[31513]['v'][1] == 0 and not l[31513]['grounded']
assert all(not z['air'] and z['anim'] != 'hard' for z in l.values())
assert [t for t in l if not l[t]['grounded']] == list(range(31376, 31516))
assert next(t for t in l if l[t]['p'][2] > -120) == 31516
assert l[31516]['grounded'] and l[31516]['anim'] == 'start'
nearest, at = min((math.hypot(q['p'][0] + 106, q['p'][2] + 113), t) for t, q in l.items())
inside = [t for t, q in l.items() if math.hypot(q['p'][0] + 106, q['p'][2] + 113) <= fork['tolerance']]
assert fork['tolerance'] == .21 and inside == [31566, 31567, 31568]
assert nearest < .04 and at == 31567
assert l[31633]['contacts'][0]['normal'][2] < -.99 and abs(l[31633]['p'][2] + 110.28) < .01
print('Web/native matches', len(matches), 'max error', error, 'uphill velocity range', min(dots), max(dots))
print('Forward at 31513. D delta', d[31633]['p'][2] - d[31513]['p'][2],
      'm. Both candidates clear crest after 3, enter fork after', inside[0] - 31513,
      'steps, nearest after', at - 31513, 'steps. Raw ground FAIL.')

d, k, l = (R['jump', v] for v in V)
assert len(d) == len(k) == len(l) == 414
for v in V:
    e = TRACE['jump', v]['events']
    assert e[2]['step'] == 31513 and e[2]['type'] == 'pointerdown' and e[2]['queue'] == ['jump']
    assert e[3]['step'] == 31516 and e[3]['type'] == 'pointerup'
    assert all(R['web', v][t] == R['jump', v][t] for t in range(31286, 31514))
assert d[31533]['queue'] == ['jump'] and d[31534]['queue'] == []
assert all(q['anim'] != 'jump' for q in d.values()) and d[31699]['anim'] == 'fall'
assert next(t for t in k if k[t] != l[t]) == 31597
assert l[31514]['anim'] == 'jump' and l[31514]['v'][1] == 6.6565
assert all(l[t]['air'] and not l[t]['contacts'] for t in range(31515, 31596))
assert bearing_contact(TRACE['jump', 'K'], k[31596]) and l[31596]['move'][1] < -.04
assert all(k[t]['air'] and k[t]['anim'] == 'fall' and not k[t]['grounded'] and
           bearing_contact(TRACE['jump', 'K'], k[t]) for t in range(31596, 31641))
assert k[31640]['v'][1] < -13 and k[31641]['anim'] == 'hard'
for key in ('p', 'move', 'relative', 'contacts', 'capsule', 'computed', 'grounded'):
    assert k[31597][key] == l[31597][key], key
assert abs(l[31597]['move'][1]) < .00002 and l[31597]['v'][1] == 0
assert not l[31597]['grounded'] and l[31597]['anim'] == 'land' and l[31618]['anim'] == 'idle'
assert all(l[t]['anim'] != 'hard' for t in l)
assert l[31627]['p'][2] < -120 and l[31630]['p'][2] > -120 and l[31630]['grounded']
assert all(l[t]['grounded'] for t in range(31630, 31700))
print('Crest jump. D drops queued jump, K hard at 31641, CrestLand ordinary landing at 31597.')
print('Shared jump rise', max(q['p'][1] for q in l.values()) - l[31513]['p'][1], 'm')

d, k, l = (R['steer', v] for v in V)
assert len(d) == len(k) == len(l) == 366 and k == l
for r in (d, k, l):
    assert r[31427]['p'][2] > -119 and r[31521]['p'][2] < -125
    assert r[31428]['anim'] == r[31522]['anim'] == 'turn'
    assert r[31532]['anim'] == 'jump' and r[31532]['v'][1] == 6.6565
    assert r[31598]['grounded'] and r[31598]['anim'] == 'land'
    assert r[31651]['grounded'] and r[31651]['anim'] == 'idle'
    assert all(r[t]['air'] for t in range(31532, 31598))
    assert not any(q['anim'] == 'hard' for q in r.values())
assert all(d[t]['v'][1] == l[t]['v'][1] for t in range(31532, 31599))
downhill = [[t for t in range(31428, 31522) if not r[t]['grounded']] for r in (d, l)]
assert downhill == [[31445, 31446], [31446]]
delta = max(math.dist(d[t]['p'], l[t]['p']) for t in d)
assert delta < .01
print('Both turns, uphill jump and landing. Max path difference', delta, 'm. Raw downhill gaps', downhill)
print('Native steps checked', sum(len(r) for r in R.values()), 'Web/Android/Windows candidate play NOT RUN')
