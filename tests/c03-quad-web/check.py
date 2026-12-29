"""Rebuild evidence offline from two observed Web sessions. Never launch a game."""
from hashlib import sha256
from itertools import groupby
from math import sin, cos, hypot
from pathlib import Path
import gzip
import json
import sys

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
OUT = ROOT / 'checks/c03-quad-web-20261229'
D = ROOT / 'checks/c03-input-20261229'
BUILD = json.loads((ROOT / 'checks/c03-quad-20261229/build.json').read_bytes())
BASE = '63de75b59f15aaf1cebbc80daa60313360e010ab'
QUAD = 'dcc47be9d6c7a30ff1467c9febf69632a9633967'


def digest(b):
    return sha256(b).hexdigest()


def load(path, expected):
    raw = gzip.decompress(path.read_bytes())
    assert digest(raw) == expected
    return json.loads(raw)


def runs(rows, key, skip=None):
    result = []
    for value, items in groupby(rows, key):
        items = list(items)
        if value != skip:
            result.append([value, items[0]['step'], items[-1]['step'], len(items)])
    return result


def xyz(p):
    return [round(x, 4) for x in p]


def point(f):
    return [f['step'], f['anim'], f['grounded'], xyz(f['p'])]


def buttons(d):
    return [e for e in d['events'] if e['type'] == 'pointerdown']


def validate(d, new):
    s, rows, events = d['start'], d['rows'], d['events']
    assert d['fresh'] and d['failure'] is None and d['errors'] == []
    assert d['entry'] == 'https://appassets.androidplatform.net/index.html'
    assert d['viewport'] == dict(width=844, height=390) and s['screen'] == [844, 390]
    assert d['loaded'] == 90 and s['bones'] == 65 and len(s['clips']) == 28 and s['skills']
    assert d['engine'] == '78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
    assert s['services'] == 3 and s['colliders'] == 19636 and s['quality'] == 2
    assert hypot(s['p'][0], s['p'][2] - 115) < .1 and all(p['visible'] for p in s['points'].values())
    assert rows[0]['hp'] == 100 and rows[0]['anim'] == 'idle'
    assert all(f['closed'] and not f['busy'] and f['quality'] == 2 and f['renderer']['calls'] > 0 for f in rows)
    assert all(a['ts'] < b['ts'] and a['step'] <= b['step'] for a, b in zip(rows, rows[1:]))
    assert all(f['n'] == i for i, f in enumerate(rows, 1))
    assert events and all(e['source'] == 'touch' and e['trusted'] for e in events)
    down = {}
    for e in events:
        assert 0 < e['after'] <= len(rows)
        k = e['id']
        if e['type'] == 'pointerdown':
            assert k not in down
            down[k] = e['control']
        elif e['type'] in ('pointerup', 'pointercancel'):
            assert down.pop(k) == e['control']
        elif e['type'] == 'pointermove':
            assert k in down
        else:
            assert e['type'] == 'lostpointercapture'
    assert not down
    if new:
        assert d['variant'] == 'Quad' and d['identity']['commit'] == QUAD and d['identity']['parent'] == BASE
        assert all(d['identity'][k] == BUILD[k] for k in ['web', 'launcher', 'model', 'runtime'])
        assert all(f['buffers'] == [True, True] for f in rows)
        assert all(a['observed'] < b['observed'] for a, b in zip(rows, rows[1:]))
        for e in events:
            a, b = rows[e['after']-1:e['after']+1]
            assert a['step'] == e['step'] < b['step'] and a['anim'] == e['anim']
            assert e['at'] <= e['received'] and a['observed'] <= e['received'] <= b['observed']
        guard = (OUT / 'render-status.log').read_text().splitlines()
        assert guard == ['Available RAM 9073 MiB, disk 3447 MiB',
                         'Starting fresh Quad high-quality production entry.',
                         f"Recorded {len(rows)} events {len(events)} shots [ 'north', 'turned' ] errors 0",
                         'Closed production entry.']
        assert d['driver'] == digest((HERE / 'entry.mjs').read_bytes())
        assert d['driver'] == '4973b81e1f871956620aa2f215d85875d8b52e5b126db6e7ad15b623d5f85e35'
        assert digest((HERE / 'once.sh').read_bytes()) == 'fee47d8e53761802fb58e7286f3b035a74924e7c7f0cbc54f9f121eae7a6d7ec'
        assert d['test'] == 'fresh-production-quad'
        for key, shot in d['shots'].items():
            if shot is None:
                assert any(o['tag'] == 'screen-error' and o['data'] == key for o in d['observations'])
                continue
            assert key in ('north', 'turned', 'four')
            if key in ('north', 'turned'):
                image = (D / ('web-D-' + key + '.png')).read_bytes()
            else:
                image = (OUT / (key + '.png')).read_bytes()
            assert digest(image) == shot['sha256'] and len(image) == shot['bytes']
            assert image.startswith(b'\x89PNG\r\n\x1a\n')
            if not shot.get('radar'):
                assert [int.from_bytes(image[i:i+4], 'big') for i in (16, 20)] == s['screen']
    else:
        assert d['variant'] == 'D' and d['identity']['commit'] == BASE
        assert all(d['identity'][k] == BUILD[k] for k in ('model', 'runtime'))
    return dict(session=d['variant'], frames=len(rows), events=len(events),
                steps=[rows[0]['step'], rows[-1]['step']], pixels=runs(rows, lambda r: r['px']),
                stepIntervals=sorted(set(b['step']-a['step'] for a, b in zip(rows, rows[1:]))),
                spawn=xyz(s['p']), drawCalls=[min(r['renderer']['calls'] for r in rows),
                                            max(r['renderer']['calls'] for r in rows)])


def route(d):
    rows, events = d['rows'], d['events']
    push = next(e for e in events if e['control'] == 'stick' and e['y'] == 261 and e['type'] == 'pointermove')
    run, jump = [next(e for e in buttons(d) if e['control'] == key) for key in ('run', 'jump')]
    up = next(e for e in events if e['id'] == push['id'] and e['type'] == 'pointerup')
    pan = [e for e in events if e['control'] == 'world' and e['type'] in ('pointerdown', 'pointermove')]
    assert [(e['x'], e['y']) for e in pan] == [(538, 146), (453, 146)]
    assert (push['x'], run['x'], run['y'], jump['x'], jump['y']) == (87, 708, 330, 782, 322)
    assert push['step'] < run['step'] < jump['step'] <= up['step']
    before = rows[jump['after']-1]
    later = next(f for f in rows[jump['after']:] if f['step'] > jump['step'])
    assert jump['step'] == before['step'] and jump['anim'] == before['anim']
    landed = next((f for f in rows[later['n']:] if f['grounded'] and f['anim'] != 'swim'), None)
    path = rows[push['after']-1:up['after']+1]
    return dict(forward=push['step'], run=run['step'], jump=jump['step'], firstRelease=up['step'],
                offsets=[e['step']-push['step'] for e in (run, jump, up)], atJump=point(before),
                afterJump=point(later), nextGround=point(landed) if landed else None,
                observed=runs(path, lambda r: r['anim']), contacts=runs(path, lambda r: r['grounded']))


def historical_slope(d):
    # The archived fixed-step tape belongs to the old D Web event schedule.
    # It is not a reconstruction of the new browser run.
    prior = ROOT / 'checks/c03-quad-20261229/match.json.gz'
    n = load(prior, 'a1fa3a02ac6b6287320e14a141a31d082a5c6195b4f5de03b249f90eabdfc68f')
    assert n['source'] == BUILD['source'] and n['fresh'] and n['steps'] == 315
    assert len(n['events']) == 8
    for a, b in zip(d['events'], n['events']):
        assert all(a[k] == b[k] for k in ('step', 'type', 'control', 'id', 'x', 'y'))
    result = []
    for step in [222, 252, 258, 300, 301, 306]:
        f = n['rows'][step-1]
        assert f['t'] == step
        result.append([step-222, step, f['anim'], f['grounded'], xyz(f['p'])])
    return result


def duel(q):
    rows, events, markers = q['rows'], q['events'], q['observations']
    contact = next((o for o in markers if o['tag'] == 'real-contact'), None)
    if not contact:
        return dict(status='NOT RUN', reason='No observed incoming hit on this route with subsequent ground')
    assert any(a['hp'] > b['hp'] and b['anim'] == 'hit' and b['step'] <= contact['step']
               for a, b in zip(rows, rows[1:]))
    taps = [o for o in markers if o['tag'] == 'tap' and o['data'] == 'attack'
            and o['phase'] in ('duel', 'link-1', 'link-2', 'link-3')]
    attacks = [e for e in buttons(q) if e['control'] == 'attack' and e['step'] >= contact['step']]
    assert len(attacks) >= len(taps) > 0
    first = attacks[0]['after']
    last = attacks[len(taps)]['after'] if len(attacks) > len(taps) else len(rows)
    segment = rows[first:last]
    strokes = []
    for t, e in zip(taps, attacks):
        u = next(a for a in events if a['id'] == e['id'] and a['type'] in ('pointerup', 'pointercancel'))
        assert e['step'] >= t['step'] and rows[e['after']-1]['step'] == e['step']
        strokes.append([e['id'], e['step'], u['step'], u['type'], e['anim'], round(e['age'], 4),
                        rows[e['after']-1]['grounded']])
    return dict(contact=contact['step'], attackEdges=strokes,
                swings=runs(segment, lambda f: f['anim'] if f['anim'].startswith('slash') else '', ''),
                airborne=[f['step'] for f in segment if not f['grounded']],
                numberedCues=runs(segment, lambda f: f['hint'] if f['hintBox'] and
                                  f['hint'].startswith('命中 · ') else '', ''),
                defeatedToast=[f['step'] for f in segment if f['toastVisible'] and '灵体消散' in f['toast']])


def same_path(a, b, old, new):
    """Compare equal step offsets up to the earlier jump, not equal wall times."""
    stop = min(old['offsets'][1], new['offsets'][1])
    def window(d, origin):
        return {f['step'] - origin: f for f in d['rows'] if 0 <= f['step'] - origin <= stop}
    left, right = window(a, old['forward']), window(b, new['forward'])
    common = sorted(left.keys() & right.keys())
    result = []
    for k in common:
        p, q = left[k], right[k]
        result.append([k, p['anim'], p['grounded'], q['anim'], q['grounded'],
                       round(hypot(*[x-y for x, y in zip(p['p'], q['p'])]), 4)])
    return result


def stamp_interval(rows, e):
    # event.timeStamp can be much older than the actual event dispatch.
    return next(([a['step'], b['step']] for a, b in zip(rows, rows[1:])
                 if a['observed'] <= e['at'] < b['observed']), None)


def commands(q):
    # A driver observation precedes the touch request. Only event.step timestamps
    # a real action edge. Do not report their difference as device input lag.
    out = []
    downs = iter(buttons(q))
    for o in q['observations']:
        if o['tag'] != 'tap':
            continue
        e = next(e for e in downs if e['step'] >= o['step'] and e['control'] == o['data'])
        u = next(k for k in q['events'] if k['id'] == e['id'] and k['type'] in ('pointerup', 'pointercancel'))
        first = next(f for f in q['rows'][e['after']:] if f['step'] > e['step'])
        out.append(dict(phase=o['phase'], control=e['control'], driverObserved=o['step'], pointerId=e['id'],
                        down=e['step'], release=u['step'], downPose=e['anim'], downAge=round(e['age'],4),
                        stampBetweenSamples=stamp_interval(q['rows'], e),
                        stampToListenerMs=round(e['received'] - e['at'], 3),
                        nextDisplay=[first['step'], first['anim'], round(first['age'],4), first['hint']]))
    return out


def transitions(q):
    rows, events = q['rows'], q['events']
    presses = []
    for e in events:
        if e['type'] not in ('pointerdown', 'pointercancel') or e['control'] in ('world', 'stick'):
            continue
        f = rows[e['after'] - 1]
        g = next((r for r in rows[e['after']:] if r['step'] > e['step']), None)
        presses.append([e['control'], e['type'], e['step'], e['anim'], round(e['age'], 4), f['grounded'],
                        [g['step'], g['anim'], g['hint']] if g else None])
    return dict(
        presses=presses, taps=commands(q), animations=runs(rows, lambda r: r['anim']),
        charge=runs(rows, lambda r: r['charge'], 0),
        visibleHints=runs(rows, lambda r: r['hint'] if r['hintBox'] else '', ''),
        hintsWithoutBox=[r['step'] for r in rows if r['hint'] and not r['hintBox']],
        visibleToasts=runs(rows, lambda r: r['toast'] if r['toastVisible'] else '', ''),
        health=[[b['step'], a['hp'], b['hp'], b['anim']] for a,b in zip(rows, rows[1:]) if a['hp'] != b['hp']],
        milestones=[o for o in q['observations'] if o['tag'] not in ('world', 'display', 'tap')],
        shots=q['shots'])


def direction(q):
    """Require two complete pointers inside the same observed fixed-step gap."""
    actions = q['observations']
    mark = next((o for o in actions if o['tag'] == 'direction-start'), None)
    out = {'status': 'NOT RUN'}
    if not mark:
        return dict(out, reason='No idle ground at end')
    rows = q['rows']
    touch = [e for e in q['events'] if e['step'] >= mark['step'] and e['type'] != 'lostpointercapture']
    out['edges'] = [[e['control'], e['type'], e['step'], e['after'], e['id'], e['x'], e['y'],
                     round(e['at'], 3), round(e['received'], 3)] for e in touch]
    if len(touch) != 4 or [(e['control'], e['type']) for e in touch[:2]] != [
        ('stick', 'pointerdown'), ('dodge', 'pointerdown')
    ] or any(e['type'] != 'pointerup' for e in touch[2:]):
        return dict(out, reason='Incomplete or interrupted two-finger press')
    if len({(e['after'], e['step']) for e in touch}) != 1:
        return dict(out, reason='Events did not all occur in one inter-frame step')
    index = touch[0]['after']
    a, b = rows[index - 1], rows[index]
    out.update(stampBetweenSamples=[stamp_interval(rows,e) for e in touch],
               stampToListenerMs=[round(e['received']-e['at'], 3) for e in touch],
               eventStampInDeliveryFrame=all(a['observed'] <= e['at'] <= b['observed'] for e in touch),
               rafGapMs=round(b['ts'] - a['ts'], 3), observerGapMs=round(b['observed'] - a['observed'], 3),
               observerBounds=[round(x['observed'], 3) for x in (a,b)],
               rafBounds=[round(x['ts'], 3) for x in (a,b)],
               dispatchSpanMs=round(touch[-1]['received']-touch[0]['received'], 3),
               eventSpanMs=round(touch[-1]['at']-touch[0]['at'], 3))
    if not (a['step'] == touch[0]['step'] < b['step'] and
            all(a['observed'] <= e['received'] <= b['observed'] for e in touch)):
        return dict(out, reason='No common observed step bracket')
    if min(out['rafGapMs'], out['observerGapMs']) < 200:
        return dict(out, reason='No observed long frame at least 200 ms on both clocks')
    if not (a['anim'] == 'idle' and a['grounded'] and not a['stick'] and not b['stick'] and
            [(e['x'], e['y']) for e in touch[:2]] == [(129, 303), (683, 264)]):
        return dict(out, reason='No neutral ground to released right-stick dodge')
    # The only look input is the single -85px pan verified by route().
    heading = -85 * .005
    def project(f):
        x, z = f['p'][0]-a['p'][0], f['p'][2]-a['p'][2]
        return [f['step'], f['anim'], f['grounded'], round(x*cos(heading)+z*sin(heading), 4),
                round(x*sin(heading)-z*cos(heading), 4)]
    end = next(o['step'] for o in actions if o['tag'] == 'direction-end')
    return dict(out, status='OBSERVED AT LISTENER', cameraRadians=heading, before=point(a),
                projectedRightForward=[project(f) for f in rows[index:] if f['step'] <= end])


def summarize():
    d = load(D/'web-D.json.gz', '91368b336efd3c10adc6f6996612ad16327af1ed52cfc2143488592b4d22d17d')
    q = load(OUT/'quad.json.gz', '8a55d20ce0c116cc7a1ed37fcfbdde6ad09cf1fdfd1301827bb5d2953bff622d')
    old, new = validate(d, False), validate(q, True)
    assert all(d['start'][k] == q['start'][k] for k in ('p', 'clips', 'points', 'screen', 'quality'))
    a, b = route(d), route(q)
    assert len(q['events']) == 46 and len(q['rows']) == 141
    assert all(f['step'] == 60 + 6*i for i, f in enumerate(q['rows']))
    return dict(archivedD=old, Quad=new, routeD=a, routeQuad=b, commonRoute=same_path(d,q,a,b),
                historicalQuadNative=historical_slope(d), duel=duel(q),
                observations=transitions(q), longFrame=direction(q))


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Run without -O')
    result = summarize()
    if sys.argv[1:] == ['--print']:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        assert len(sys.argv) == 1
        assert result == json.loads((OUT / 'result.json').read_bytes())
        print('Web records and hashes verified. Quad frames:', result['Quad']['frames'],
              'browser touch events:', result['Quad']['events'], 'long-frame sample:', result['longFrame']['status'])
