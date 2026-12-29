"""Read the checked-in C03 evidence with the Python standard library, without private assets."""
import csv
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parents[2]
checks = root / 'checks' / 'c03-four-20261229'
forge = root / 'forge' / 'c03-four'
panels = ['armsCuffsHands', 'ribbons', 'torsoHemLegs', 'tail', 'bladeAndScabbard', 'bowTies']


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def read(name):
    return json.loads((checks / name).read_text())


def ledger(name, fingerprint):
    p = checks / name
    assert sha(p) == fingerprint
    with p.open() as fp:
        rows = list(csv.DictReader(fp))
    assert [int(r['tick']) for r in rows] == list(range(1, len(rows)+1))
    return rows


def stats(rows, prefix=''):
    counts = {k: [int(r[prefix+k]) for r in rows] for k in panels}
    assert all(min(v) >= 0 for v in counts.values())
    return {'frames': len(rows), 'contactFrames': sum(any(row) for row in zip(*counts.values())),
            'panels': {k: [sum(x > 0 for x in v), sum(v), max(v)] for k, v in counts.items() if any(v)}}


def audit_counts(rows, summary, prefix=''):
    assert stats(rows, prefix) == summary.get('all', summary.get('contacts'))
    assert {k: stats([r for r in rows if r['anim'] == k], prefix) for k in set(r['anim'] for r in rows)} == summary['byAction']
    assert sum(int(r[prefix+'otherLocks']) for r in rows) == summary['otherLocksTotal']


lineage = read('lineage.json')
ids = lineage['identity']
base = read('source-D.json')
trial = read('source-J.json')
assert lineage['entry']['model']['sha256'] == ids['model']
assert read('derive-D.json')['derived']['src/animation/actions.ts'] == ids['action']
assert sha(forge / 'mane.patch') == trial['patch']
assert trial['changed'] == ['src/animation/actions.ts']
assert trial['unchanged'] == 856 and trial['files'] == 857
assert trial['reverse'] == trial['parent'] == base['source'] == ids['source']
assert base['model'] == trial['model'] == ids['model']
assert base['flags'] == trial['flags'] == ids['flags']
contract = read('contract.json')
assert contract['fullContactDamage'] == sum(b['damage'] for b in contract['combo']) == 106
assert [b['contact'] for b in contract['combo']] == [.217, .217, .25, .417]
assert [b['buffer'] for b in contract['combo']] == lineage['source']['bufferSeconds']
assert all(lineage['source']['kept'][p] == h for p, h in contract['kept'].items())
reverse = read('roundtrip.json')
assert reverse['patch'] == trial['patch'] and reverse['J'] == trial['source']
assert reverse['D'] == reverse['reverse'] == base['source']
all_steps = 0
pair = None
for task in ['pair-F', 'pair-J', 'variation-J', 'skills-J', 'stationary-J']:
    report = read(task + '.json')
    rows = ledger(task + '.csv', report['csv'])
    tag = report['candidate']
    assert len(rows) == report['steps']
    if tag == 'J':
        all_steps += len(rows)
    for which in ['D', tag]:
        result = report[which]
        assert read('source-' + which + '.json')['source'] == result['source']
        audit_counts(rows, result, which+'_')
        if 'legacy' in result:
            selected = [r for r in rows if r['legacy'] == '1']
            assert len(selected) == 53 and stats(selected, which+'_') == result['legacy']
    assert report['changedJoints'] in ([], [4, 5])
    assert report['peakManeDifferenceDeg'] == max(float(r['degrees']) for r in rows)
    higher = {k: [int(r['tick']) for r in rows if int(r[tag+'_'+k]) > int(r['D_'+k])] for k in panels}
    assert {k: v for k, v in higher.items() if v} == report['higherCounts']
    if report['mode'] == 'pair':
        if pair:
            assert pair['timing'] == report['timing'] and pair['D'] == report['D']
        pair = report
    if task == 'stationary-J':
        assert report['D']['poses'] == report[tag]['poses']
assert all_steps == 2865
print('Read back', all_steps, 'paired poses. Source hashes and both D recordings agree.')
d, j = read('build-D.json'), read('build-J.json')
assert j['webByteDelta'] == j['bytes']-d['bytes']
for key in ('model', 'runtime', 'static', 'staticDigest', 'webFiles', 'flags', 'effective', 'observed'):
    assert d[key] == j[key]
for build in (d, j):
    name = build['variant']
    assert build['typecheck'] and build['verified'] == 'OK 101 ' + build['web']
    assert read('source-' + name + '.json')['source'] == build['source']
    obs = read('world-' + name + '.json')
    assert obs['naturalClock'] and obs['fresh'] and not obs['bad'] and not obs['errors'] and not obs['failure']
    assert sha(Path(__file__).with_name('live.mjs')) == obs['driver']
    assert obs['start']['skills'] and obs['start']['bones'] == 65 and len(obs['start']['clips']) == 28
    for key in ('model', 'source', 'web', 'launcher', 'runtime'):
        assert obs[key] == build[key]
    assert all(e['trusted'] and e['source'] == 'touch' for e in obs['touch'])
    rows = ledger('world-' + name + '.csv', obs['ledger'])
    assert obs['poseCount'] == len(rows)
    audit_counts(rows, obs)
    assert all(r['highIndex'] == '2' and r['closed'] == r['uploads'] == '1' for r in rows)
    for ev in obs['actions']:
        assert rows[ev['tick']-1]['anim'] == ev['anim'] and ev['tick'] > ev['after']
    for key, im in obs['images'].items():
        assert key == rows[im['tick']-1]['anim']
        if 'original' in im:
            assert sha(checks / im['original']) == im['sha256']
    print(name, len(rows), 'rendered poses. Checked input and screenshot evidence.')
views = read('views.json')
assert views['model'] == ids['model'] and views['character'] == ids['character']
for v in views['outputs']:
    assert sha(checks / (v['view']+'.jpg')) == v['hash']
    assert v['drawCalls'] == 2 and v['triangles'] == 338404
    print(v['view'], len(v['images']), 'fixed-camera renders.')
angles = read('angles.json')
for mode, trials in angles.items():
    for v, summary in trials.items():
        paired = read(mode + ('-F.json' if v == 'F' else '-J.json'))
        assert paired[v]['poses'] == summary['poseHash']
        assert 0 < summary['transitions'] < paired['steps']
        assert 0 < summary['tick'] <= paired['steps']
        assert 0 <= summary['p95Degrees'] <= summary['maxDegrees']
photos = [r for view in views['outputs'] for r in view['images']]
assert len(photos) == 27
for mode, tick, count in [('pair', 36, 3), ('stationary', 147, 2)]:
    subset = [r['png'] for r in photos if r['mode'] == mode and r['tick'] == tick]
    assert len(subset) == count and len(set(subset)) == 1
first, second = read('world-D.json'), read('world-J.json')
for k in ('engine', 'viewport', 'entry', 'runtime', 'model', 'driver'):
    assert first[k] == second[k]
assert first['start'] == second['start']
assert [(e['button'], e['anim']) for e in first['actions']] == [(e['button'], e['anim']) for e in second['actions']]
print('Confirmed original skill timings, image groups and matching touch actions.')

world = read('world-pair.json')
move = world['movementBeforeEitherQ']
limit = min(next(e['after'] for e in obs['touch'] if e['id']=='Q' and e['event']=='pointerdown')
            for obs in (first, second))
assert limit == move['frames'] == 46
assert world['sameTouchLog'] == (first['touch'] == second['touch']) == False
assert not world['identicalPoseStateAndNonHairOnAllSharedSteps']
assert move['exactTelemetryAndNonHair'] and move['sameInputsAndSteps'] and not move['differingFields']
assert move['differingJointIndices'] == [4, 5]
assert [e for e in first['touch'] if e['after'] < limit] == [e for e in second['touch'] if e['after'] < limit]
sessions = []
for obs in (first, second):
    tag = obs['variant']
    rows = ledger('world-' + tag + '.csv', obs['ledger'])
    assert world[tag] == obs['poseHash'] and world['steps'+tag] == len(rows)
    assert [e['id'] for e in obs['touch'] if e['event'] == 'pointerdown'] == [
        'stick', 'run', 'jump', 'Q', 'Q', 'E', 'Q', 'dodge']
    assert len(obs['images']) == 12
    assert any(a['draws'] == [[1, 2, 338404], [1, 1, 169202]] for a in obs['renderAudits'])
    assert [int(rows[k]['solverStep']) for k in (0, limit-1)] == move['stepRange']
    assert stats(rows[:limit]) == move[tag]
    for anim, report in move['byAction'].items():
        assert stats([r for r in rows[:limit] if r['anim']==anim]) == report[tag]
    sessions.append(rows)
steps = [{int(r['solverStep']) for r in rows} for rows in sessions]
assert len(steps[0] & steps[1]) == world['shared']
assert sorted(steps[0] - steps[1]) == world['onlyD']
assert sorted(steps[1] - steps[0]) == world['onlyJ']
for left, right in zip(sessions[0][:limit], sessions[1][:limit]):
    for key in ('solverStep', 'anim', 'action', 'pose', 'age', 'grounded', 'x', 'y', 'z',
                'calls', 'triangles', 'highIndex', 'width', 'height', 'closed', 'uploads'):
        assert left[key] == right[key]
for key in panels:
    higher = [int(a['solverStep']) for a, b in zip(sessions[0][:limit], sessions[1][:limit])
              if int(b[key]) > int(a[key])]
    assert higher == move['higherCounts'][key]
print('Matched', limit, 'pre-skill world frames. Subsequent skill inputs differ.')
