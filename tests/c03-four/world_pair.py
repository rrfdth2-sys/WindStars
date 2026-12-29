"""Compare the actual launches at their recorded solver steps without shifting or resampling."""
from pathlib import Path
import sys
import numpy as np
from compare import load, stats, write, MASK

wd, wj, dbvh, jbvh, destination = map(Path, sys.argv[1:])
d, m, da = load(wd,dbvh)
j, n, ja = load(wj,jbvh)
assert d['mode'] == j['mode'] == 'world' and (d['variant'],j['variant']) == ('D','J')
assert d['start'] == j['start'] and d['fresh'] and j['fresh']
assert all(not r['errors'] and not r['bad'] and not r['failure'] for r in (d,j))


def steps(record):
    idx = {f['step']:i for i,f in enumerate(record['frames'])}
    assert len(idx) == len(record['frames'])
    return idx


a, b = steps(d), steps(j)
shared = sorted(a.keys() & b.keys())
state = ['anim','action','age','pose','grounded','p','charge','busy','closed']
fields = [*state, 'renderer','quality','dimensions','uploads']
diff = {k:[s for s in shared if d['frames'][a[s]][k] != j['frames'][b[s]][k]] for k in fields}
left = m[[a[s] for s in shared]].view('<u4')
right = n[[b[s] for s in shared]].view('<u4')
bones = np.any(left != right,axis=(2,3))
nonhair = np.any(np.delete(bones,[4,5],axis=1),axis=1)
all_match = bool(shared) and not any(diff[k] for k in state) and not any(nonhair)
result = dict(D=d['poseHash'],J=j['poseHash'],stepsD=len(a),stepsJ=len(b),shared=len(shared),
              onlyD=sorted(a.keys()-b.keys()),onlyJ=sorted(b.keys()-a.keys()),
              sameTouchLog=d['touch']==j['touch'],mismatches={k:v for k,v in diff.items() if v},
              differingJointIndices=np.flatnonzero(bones.any(axis=0)).tolist(),
              nonHairSteps=[s for s,changed in zip(shared,nonhair) if changed],
              identicalPoseStateAndNonHairOnAllSharedSteps=all_match,
              matchedImageSteps={k:r['step'] for k,r in d['images'].items() if k in j['images'] and r['step']==j['images'][k]['step']},
              identicalPNG=[k for k,r in d['images'].items() if k in j['images'] and r['sha256']==j['images'][k]['sha256']])
if all_match:
    result['DShared']=stats([da[a[s]] for s in shared])
    result['JShared']=stats([ja[b[s]] for s in shared])
    pairs=[]
    for s in shared:
        u,v=da[a[s]],ja[b[s]]
        hits={k:[u['contacts'][k],v['contacts'][k]] for k in MASK[:-1] if u['contacts'][k] or v['contacts'][k]}
        if hits:
            pairs.append(dict(step=s,anim=u['anim'],contacts=hits))
    result['allSharedContacts']=pairs
# Split once at the first skill press. Compare the entire pre-skill section only when
# both runs received the same movement touches and recorded the same solver states.
until = min(next(e['after'] for e in v['touch'] if e['id'] == 'Q' and e['event'] == 'pointerdown')
            for v in (d,j))
prefix_d, prefix_j = d['frames'][:until], j['frames'][:until]
ticks = [f['step'] for f in prefix_d]
touches = lambda v: [e for e in v['touch'] if e['after'] < until]
replayed = touches(d) == touches(j) and ticks == [f['step'] for f in prefix_j]
changed = [k for k in fields if any(s in diff[k] for s in ticks)]
aligned = replayed and not set(state).intersection(changed) and not set(ticks).intersection(result['nonHairSteps'])
result['movementBeforeEitherQ'] = dict(frames=until,stepRange=[ticks[0],ticks[-1]],
                                      sameInputsAndSteps=replayed,differingFields=changed,
                                      exactTelemetryAndNonHair=aligned)
if aligned:
    sections = result['movementBeforeEitherQ']
    sections['D'] = stats(da[:until])
    sections['J'] = stats(ja[:until])
    sections['byAction'] = {}
    for k in sorted(set(f['anim'] for f in prefix_d)):
        sections['byAction'][k] = {tag:stats([r for r in rows[:until] if r['anim']==k])
                                   for tag,rows in [('D',da),('J',ja)]}
    sections['differingJointIndices'] = np.flatnonzero((m[:until].view('<u4') != n[:until].view('<u4')).any(axis=(0,2,3))).tolist()
    sections['higherCounts'] = {k:[f['step'] for f,r,s in zip(prefix_d,da,ja)
                                    if s['contacts'][k] > r['contacts'][k]] for k in MASK[:-1]}
write(destination,result)
print('Shared solver steps',len(shared),'exact pose and non-hair matrices',all_match,'different fields',list(result['mismatches']))
