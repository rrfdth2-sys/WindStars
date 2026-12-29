"""Verify every recorded Combo input and solve against frozen individual controls."""
import gzip
from hashlib import sha256
import json
from pathlib import Path

if not __debug__:
    raise RuntimeError('Run without -O')

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'checks/c03-combo-20261229'
PATCH = ROOT / 'forge/c03-combo'
OLD = ROOT / 'checks/c03-input-20261229'
SLOPE = ROOT / 'checks/c03-slope-20261229'
METAL = ROOT / 'checks/c03-metal-20261229'


def h(bytes_):
    return sha256(bytes_).hexdigest()


def read(path):
    return json.loads(path.read_bytes())


def load(path, expected, many=False):
    b = path.read_bytes()
    assert h(b) == expected, path
    raw = gzip.decompress(b)
    return list(map(json.loads, raw.splitlines())) if many else json.loads(raw)


def inputs():
    d = load(OLD / 'native-cadence-D.json.gz', '4b8e5e507cbf0141d6baa50e5303ea35ecd86a295cce70ca53f51ea59d36a654')
    c = load(OLD / 'native-cadence-Cue.json.gz', '970c0ba0a76d170e9d308d2267eaf62f5f22e897472b1560526807406f720257')
    slope = load(SLOPE / 'D.jsonl.gz', '0af404d61682da4e873c388a89727bb9f71026553172c6b79be4f5677ae9ec1e', True)
    corner = load(SLOPE / 'Corner2.jsonl.gz', 'b60c1a0a3890b7b29283c55f9a6fcfc04e6d13d7e97aaff2a20ee872b1919094', True)
    wall = load(METAL / 'motion.jsonl.gz', 'ac488a3dcfe7b6c83c9ee695b41053ca8ea2e02851c9e91d4bb9c65f7f3e83cd', True)
    originals = {q['name']: q for q in slope}
    singles = {q['name']: q for q in corner}
    history = {'slope:' + k: v for k, v in originals.items()}
    for q in wall:
        key = q['name'] + '-' + q['variant']
        if q['base']:
            q['rows'] = history[q['base']]['rows'][:q['shared']] + q['rows']
        history[key] = q
        assert len(q['rows']) == q['steps']
    for name in ('jump406', 'jump443'):
        originals[name] = history[name + '-D']
        singles[name] = history[name + '-WallJump']
    originals['cadence'], singles['cadence'] = d, c
    return originals, singles


def sources():
    s = read(OUT / 'source.json')
    b = read(OUT / 'build.json')
    assert s['parent'] == '701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
    assert s['source'] == b['source'] == 'd14a501da1a6ae6ed8866f2bb3f6042bd2914a8ff7da2b44831810d6cef6487d'
    assert s['patch'] == h((PATCH / 'combo.patch').read_bytes())
    assert set(s['changed']) == {'src/game.ts', 'tools/m04-69.mjs'}
    assert (s['files'], s['unchanged'], s['pins']) == (857, 855, 83)
    assert len(set(v['source'] for v in s['versions'].values())) == 8
    assert s['checks'] == dict(addOrders=6, removalOrders=6, transitions=36, directedEdges=24)
    for v, place, name in [(1, OLD, 'cue'), (2, SLOPE, 'corner2'), (4, METAL, 'wall-jump')]:
        solo = read(place / 'source.json')
        assert solo['source'] == s['versions'][str(v)]['source']
        assert solo['parent'] == s['parent'] and solo['patch'] == s['singles'][str(v)]
        delta = (PATCH / ('drop-' + name + '.patch')).read_text()
        assert '-    "src/game.ts": "' + s['versions']['7']['game'] + '",' in delta
        assert '+    "src/game.ts": "' + s['versions'][str(7 - v)]['game'] + '",' in delta
        assert [ln[6:] for ln in delta.splitlines() if ln.startswith('+++ b/')] == ['src/game.ts', 'tools/m04-69.mjs']
    assert b['web'] == '829d9cb2d36e9c3c6ed9cdea3ffb9c968afa51a8ceea9a4a8beb40bdce084256'
    assert b['typecheck'] and b['verified'] == 'OK 101 ' + b['web']
    assert (b['sourceFiles'], b['webFiles'], b['static'], b['webByteDelta']) == (857, 101, 70, 1199)
    assert (b['chunks'], b['reachable'], b['storage'], b['rejected']) == (29, 29, 30, 6)
    for key in ('model', 'runtime', 'staticDigest', 'observed', 'mounts', 'checkedModules', 'effective', 'flags'):
        assert all(b[key] == read(p / 'build.json')[key] for p in (OLD, SLOPE, METAL)), key
    return s


def trial(name, record, last):
    spec = record['runs'][name]
    compressed = (OUT / (name + '.json.gz')).read_bytes()
    assert h(compressed) == spec['gz']
    raw = gzip.decompress(compressed)
    assert h(raw) == spec['sha256']
    a = json.loads(raw)
    assert a['name'] == name and a['steps'] == len(a['rows']) == last == spec['steps']
    return a


def compare_walk(name, last, a, old, solo, source):
    assert a['variant'] == 'Combo' and a['source'] == source and a['fresh']
    assert a['beforeArm'] == 19630 and a['start'] == old['start'] == solo['start']
    assert a['bindings'] == solo['bindings'] and a['driver'] == solo['driver']
    assert a['rows'] == solo['rows'][:last], name
    assert a['events'] == [e for e in solo['events'] if e['step'] < last]
    # The old 438-step wall trace first sees the roof after this 415-step cut.
    assert a['shapes'] == solo['shapes'][:len(a['shapes'])]
    assert all(0 <= h['c'] < len(a['shapes']) for r in a['rows'] for h in r['contacts'])
    assert all(q['closed'] and q['hp'] == 100 and not q['support'] and q['t'] == i
               for i, q in enumerate(a['rows'], 1))
    r = {q['t']: q for q in a['rows']}
    d = {q['t']: q for q in old['rows'][:last]}
    if name == 'match':
        assert r[254]['grounded'] and r[254]['wall'] and r[255]['anim'] == 'sprint'
        assert d[255]['climb'] and d[301]['glide']
        assert not any(q['climb'] or q['glide'] for q in r.values())
        assert r[300]['grounded'] and r[301]['anim'] == 'jump'
    if name == 'head':
        assert a['rows'] == old['rows'][:last]
        assert [t for t in r if r[t]['climb']] == [239, 248]
        assert r[315]['anim'] == 'idle' and r[315]['grounded']
    if name == 'jump406':
        assert r[405]['climb'] and r[406]['wall'] and not r[406]['climb'] and r[406]['v'][1] > 0
        assert d[407]['glide'] and not r[407]['glide'] and r[407]['anim'] == 'jump'
        assert r[407]['v'][1] == 6.6565
    if name == 'jump443':
        assert r[442]['wall'] and not r[443]['wall'] and r[443]['air']
        assert r[444]['anim'] == d[444]['anim'] == 'glide' and r[444]['glide']
        assert a['rows'] == old['rows'][:last]
    print(name, last, 'steps match', solo['variant'], 'with', len(a['events']), 'input events')


def compare_duel(a, old, solo):
    assert a == solo and a['steps'] == a['solver'] == 897
    assert a['initial']['fresh'] and a['initial']['colliders'] == 19630
    assert a['scenario']['home'] == [36, 76]
    f = next(f for f in a['initial']['foes'] if f['at'][::2] == [36, 76])
    assert not f['practice'] and f['hp'] == 95
    assert a['outcome'] == 'target-dispersed'
    q = {r['tick']: r for r in a['rows']}
    assert list(q) == list(range(1, 898))
    assert q[634]['hp'] == 100 and q[635]['hp'] == 82 and q[635]['anim'] == 'hit'
    hits = [(t, q[t]['enemy']) for t in range(2, 898) if q[t]['enemy'] != q[t-1]['enemy']]
    assert hits == [(667, 76), (687, 52), (712, 23), (748, -11)]
    assert q[747]['visible'] and not q[748]['visible']
    assert all(q[t]['anim'] == 'slash' + str(i) for i, (t, _) in enumerate(hits, 1))
    assert all(q[t]['grounded'] for t in range(653, 749))
    assert [e['tick'] for e in a['inputs'] if e['control'] == 'KeyX' and e['edge'] == 'down'] == [798, 857]
    assert q[802]['anim'] == 'slash1' and q[803]['anim'] == 'dodge'
    assert q[836]['anim'] == q[861]['anim'] == 'lunge' and q[862]['anim'] == 'dodge'
    assert q[897]['anim'] == 'idle'
    for before, actual in zip(old['rows'], a['rows'], strict=True):
        assert before.keys() == actual.keys()
        assert all(actual[k] == before[k] for k in actual if k != 'hint')
    for trial, expected in ((old, [2, 2, 2, 29]), (a, [20, 25, 29, 29])):
        assert [sum(q['hint'] == '命中 · ' + str(i) for q in trial['rows']) for i in range(1, 5)] == expected
    assert sum(r['hint'] != s['hint'] for r, s in zip(a['rows'], old['rows'])) == 68
    print('Metal spirit', hits, 'damage', 95 - hits[-1][1], 'withdraw and Q cancel at 803, 862 after defeat')


def main():
    src = sources()
    original, single = inputs()
    data = read(OUT / 'runs.json')
    assert data['baseline'] == 'e2358554173e7790b4d6baff8698436c92552336'
    assert data['source'] == src['source'] and data['entry'] == read(OUT / 'build.json')['web']
    assert data['web']['attempts'] == 1 and data['web']['launched'] == 0 and 'busy' in data['web']['outcome']
    assert data['status'] == 'HOLD'
    for path, expected in data['sha256'].items():
        file = ROOT / path
        assert file.resolve().is_relative_to(ROOT) and h(file.read_bytes()) == expected
    runs = {'match': 315, 'head': 315, 'jump406': 415, 'jump443': 452, 'cadence': 897}
    assert set(data['runs']) == set(runs)
    events = 0
    for name, last in runs.items():
        actual = trial(name, data, last)
        if name == 'cadence':
            compare_duel(actual, original[name], single[name])
            events += len(actual['inputs'])
        else:
            compare_walk(name, last, actual, original[name], single[name], src['source'])
            events += len(actual['events'])
    assert sum(runs.values()) == 2394 and events == 156
    print('5 native controls matched, 2394 steps and 156 events. Web and physical hardware NOT RUN. HOLD.')


if __name__ == '__main__':
    main()
