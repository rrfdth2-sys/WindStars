"""Compare real 65-joint captures. Validate each per-frame Blender source digest."""
from hashlib import sha256
import json
from pathlib import Path
import sys
import numpy as np


def digest(raw):
    return sha256(raw).hexdigest()


def load(folder, path):
    meta = json.loads((folder / 'capture.json').read_text())
    raw = (folder / 'poses.bin').read_bytes()
    bvh = json.loads(path.read_text())
    assert bvh['script'] == '969db8642ab10afaceca262fb43794efa2e67277b4ceb1a8daca12de97602390'
    assert bvh['lowerHairTriangles'] == 5680 and bvh['clumps'] == 27
    runs = [x for x in bvh['runs'] if x['poseHash'] == meta['poseHash']]
    assert len(runs) == 1
    r = runs[0]
    assert r['model'] == meta['model'] == 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
    assert digest(raw) == r['poseHash']
    mats = np.frombuffer(raw, '<f4').reshape(-1, 65, 4, 4).swapaxes(-1, -2)
    assert len(mats) == meta['poseCount'] == len(meta['frames']) == len(r['frames'])
    assert np.isfinite(mats).all()
    for m, f, g in zip(mats, meta['frames'], r['frames']):
        assert g['digest'] == digest(m.tobytes())
        assert f['tick'] == g['tick'] and f['anim'] == g['anim']
        assert g['reversals'] == 0
    return meta, mats, r['frames']


def contact(frame):
    return {k: v for k, v in frame['overlaps'].items() if k != 'otherLocks' and v}


def aggregate(rows):
    keys = set(k for r in rows for k in contact(r))
    return {'poses': len(rows), 'affected': sum(bool(contact(r)) for r in rows),
            'groups': {k: {'poses': sum(v > 0 for v in count), 'facesSummed': sum(count), 'peak': max(count)}
                       for k in sorted(keys) if (count := [r['overlaps'][k] for r in rows])}}


def compare(base, trial):
    a, m, before = base
    b, n, after = trial
    world = a['mode'] == 'R8-69'
    assert a['mode'] == b['mode']
    if world:
        assert a['start'] == b['start'] and a['entry'] == b['entry']
        assert a['errors'] == b['errors'] == []
        assert a['images']['idle'] == b['images']['idle']
        assert len(before) == 39
    else:
        assert a['timing'] == b['timing'] and a['steps'] == b['steps'] == 454
        assert len(before) == 53
    # Exact controls, position, gait labels, action age, ground state, and draw census.
    assert a['frames'] == b['frames']
    changed = (m.view('<u4') != n.view('<u4')).any(axis=(2, 3))
    ids = np.flatnonzero(changed.any(axis=0)).tolist()
    assert ids == [4, 5]
    assert not changed[0].any()
    x, y = m.astype('f8'), n.astype('f8')
    rel = np.linalg.inv(x[:,4]) @ y[:,4]
    rot = rel[:,:3,:3]
    assert np.max(np.abs(np.linalg.det(rot)-1)) < 1e-6
    assert np.max(np.abs(rot.swapaxes(-1,-2) @ rot - np.eye(3))) < 1e-6
    propagated = y[:,4] @ np.linalg.inv(x[:,4]) @ x[:,5]
    child_mm = np.linalg.norm(propagated[:,:3,3]-y[:,5,:3,3], axis=1).max()*1000
    assert child_mm < .04
    assert np.max(np.abs(propagated[:,:3,:3]-y[:,5,:3,:3])) < 1e-6
    u, _, vt = np.linalg.svd(rot)
    deg = np.degrees(np.arccos(np.clip((np.trace(u @ vt, axis1=1,axis2=2)-1)/2, -1, 1)))
    groups = list(dict.fromkeys(r['anim'] for r in before))
    diffs = []
    for f, r, s in zip(a['frames'], before, after):
        if contact(r) or contact(s):
            diffs.append({'step' if world else 'sampleTick': f['step'] if world else f['tick'],
                          'action':f['anim'], 'D':contact(r), b['variant']:contact(s)})
    def summary(rows):
        return {'all': aggregate(rows), 'byAction':{k:aggregate([r for r in rows if r['anim']==k]) for k in groups},
                'internalHairFacesSummed':sum(r['overlaps']['otherLocks'] for r in rows)}
    return {'mode':a['mode'],'candidate':b['variant'],'pairedPoses':len(before),
            'exactObservations':True,'poseHashes':[a['poseHash'],b['poseHash']],
            'changedJoints':ids,'changedPoses':int(changed.any(axis=1).sum()),
            'peakManeDifferenceDeg':round(float(deg.max()),5),'childResidualMm':round(float(child_mm),6),
            'D':summary(before),b['variant']:summary(after),'contacts':diffs,
            **({'identicalScreens':[k for k,v in a['images'].items() if v==b['images'][k]],
                'peakSceneCalls': max(r['renderer']['calls'] for r in a['frames']),
                'peakSceneTriangles': max(r['renderer']['triangles'] for r in a['frames'])} if world else
               {'simStepsPerRun':a['steps'],'timing':a['timing']})}


if __name__ == '__main__':
    d, f, d_report, f_report = map(Path, sys.argv[1:])
    print(json.dumps(compare(load(d,d_report),load(f,f_report)),indent=2))
