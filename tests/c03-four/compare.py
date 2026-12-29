"""Compare independently captured poses without aligning away a leading or trailing frame."""
from pathlib import Path
import csv
from hashlib import sha256
import json
import sys
import numpy as np

MODEL = 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
MASK = ('armsCuffsHands', 'ribbons', 'torsoHemLegs', 'tail', 'bladeAndScabbard', 'bowTies', 'otherLocks')
LEGACY = {'D': '1b21981f85bdd234e920fccdedb5270abd7f85a992eb243ebc5e98f7fe0f06ca',
          'F': '4f77e4e00187894df6962487098149fa0643da1154acc2d34c31717e80d92390'}


def digest(b):
    return sha256(b).hexdigest()


def read(p):
    return json.loads(p.read_text())


def write(p, value):
    with p.open('x') as fp:
        json.dump(value, fp, indent=2, ensure_ascii=False)
        fp.write('\n')


def load(folder, path):
    meta = read(folder / 'capture.json')
    raw = (folder / 'poses.bin').read_bytes()
    bvh = read(path)
    assert bvh['script'] == digest(Path(__file__).with_name('overlap.py').read_bytes())
    assert bvh['triangles'] == 5680 and bvh['locks'] == 27
    runs = [x for x in bvh['runs'] if x['poses'] == meta['poseHash'] and x['variant'] == meta['variant']]
    assert len(runs) == 1
    batch = runs[0]
    assert batch['model'] == meta['model'] == MODEL
    assert digest(raw) == batch['poses']
    assert batch['mode'] == meta['mode']
    m = np.frombuffer(raw, '<f4').reshape(-1, 65, 4, 4).swapaxes(-1, -2)
    assert len(m) == meta['poseCount'] == len(meta['frames']) == len(batch['rows'])
    assert np.isfinite(m).all()
    for i, (f, r) in enumerate(zip(meta['frames'], batch['rows'])):
        assert f['poseIndex'] == i and f['tick'] == r['tick'] and f['anim'] == r['anim']
        assert set(r['contacts']) == set(MASK)
    if meta['mode'] == 'pair':
        legacy = b''.join(raw[4160*i:4160*i+4160] for i, f in enumerate(meta['frames']) if f['legacy'])
        assert len(legacy) == 4160 * 53 and len(m) == 454
        assert digest(legacy) == meta['legacyHash']
        if meta['variant'] in LEGACY:
            assert meta['legacyHash'] == LEGACY[meta['variant']]
    return meta, m, batch['rows']


def total(row):
    # Panel counts are independent. Do not infer penetration depth from these counts.
    return sum(row['contacts'][k] for k in MASK[:-1])


def stats(rows):
    groups = {}
    for k in MASK[:-1]:
        hits = [r['contacts'][k] for r in rows]
        if any(hits):
            groups[k] = [sum(v > 0 for v in hits), sum(hits), max(hits)]
    return {'frames': len(rows), 'contactFrames': sum(total(r) > 0 for r in rows), 'panels': groups}


def compare(out, baseline, trial):
    a, m, before = baseline
    b, n, after = trial
    mode, name = a['mode'], b['variant']
    assert a['variant'] == 'D' and name in ('F', 'J') and b['mode'] == mode
    assert a['timing'] == b['timing'] and a['steps'] == b['steps'] == len(m) == len(n)
    for f, g in zip(a['frames'], b['frames']):
        for k in f.keys() - {'lift', 'lag', 'swing'}:
            assert g[k] == f[k], (k, f['tick'])
    diffs = (m.view('<u4') != n.view('<u4')).any(axis=(2, 3))
    ids = np.flatnonzero(diffs.any(axis=0)).tolist()
    assert ids in ([], [4, 5]), ids
    x, y = m.astype('f8'), n.astype('f8')
    rel = np.linalg.inv(x[:, 4]) @ y[:, 4]
    rotation = rel[:, :3, :3]
    assert np.max(np.abs(np.linalg.det(rotation)-1)) < 1e-6
    assert np.max(np.abs(rotation.swapaxes(-1, -2) @ rotation - np.eye(3))) < 1e-6
    propagated = y[:, 4] @ np.linalg.inv(x[:, 4]) @ x[:, 5]
    child_mm = np.linalg.norm(propagated[:, :3, 3]-y[:, 5, :3, 3], axis=1).max()*1000
    assert child_mm < .04
    assert np.max(np.abs(propagated[:, :3, :3]-y[:, 5, :3, :3])) < 1e-6
    u, _, vt = np.linalg.svd(rotation)
    deg = np.degrees(np.arccos(np.clip((np.trace(u @ vt, axis1=1, axis2=2)-1)/2, -1, 1)))
    label = mode + '-' + name
    raw = out / (label + '.csv')
    with raw.open('x', newline='') as fp:
        csvout = csv.writer(fp, lineterminator='\n')
        csvout.writerow(['tick', 'trial', 'step', 'anim', 'input', 'legacy', 'degrees'] +
                        [v + '_' + k for v in ('D', name) for k in MASK])
        for i, (r, s, f) in enumerate(zip(before, after, a['frames'])):
            csvout.writerow([f['tick'], f['runLength'], f['k'], f['anim'], f['command'], int(f['legacy']),
                             round(float(deg[i]), 5)] + [row['contacts'][k] for row in (r, s) for k in MASK])
    actions = list(dict.fromkeys(r['anim'] for r in before))
    def summary(info, rows):
        return {'source': info['source'], 'poses': info['poseHash'], 'all': stats(rows),
                'byAction': {k: stats([r for r in rows if r['anim'] == k]) for k in actions},
                'otherLocksTotal': sum(r['contacts']['otherLocks'] for r in rows),
                **({'legacy': stats([r for f, r in zip(info['frames'], rows) if f['legacy']]),
                    'legacyHash': info['legacyHash']} if mode == 'pair' else {})}
    regressions = {k: [s['tick'] for r, s in zip(before, after) if s['contacts'][k] > r['contacts'][k]]
                   for k in MASK[:-1]}
    result = dict(mode=mode, candidate=name, steps=len(m), timing=a['timing'], csv=digest(raw.read_bytes()),
                  changedJoints=ids, changedPoses=int(diffs.any(axis=1).sum()),
                  peakManeDifferenceDeg=round(float(deg.max()), 5), childResidualMm=round(float(child_mm), 6),
                  higherCounts={k: v for k, v in regressions.items() if v},
                  D=summary(a, before), **{name: summary(b, after)})
    write(out / (label + '.json'), result)
    print(mode, name, ids, result['peakManeDifferenceDeg'], result[name]['all'],
          'higher', {k: len(v) for k, v in regressions.items() if v})


if __name__ == '__main__':
    dest, d, trial, d_report, trial_report = map(Path, sys.argv[1:])
    dest.mkdir(exist_ok=True)
    compare(dest, load(d, d_report), load(trial, trial_report))
