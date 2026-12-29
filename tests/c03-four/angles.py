"""Rotation change at the original head-to-mane joint on consecutive 60 Hz poses."""
import json
import sys
from pathlib import Path
import numpy as np
from compare import digest, read

root = Path(sys.argv[1])
glb = (root/'D/review/web/liora.glb').read_bytes()
assert digest(glb) == 'cc2b0e4f5699d6973fbde738722dda8aba452e8c2ccc44f9082b25e010363826'
model = json.loads(glb[20:20+int.from_bytes(glb[12:16], 'little')])
joints = model['skins'][0]['joints']
assert model['nodes'][joints[2]]['name'] == 'head' and model['nodes'][joints[4]]['name'] == 'mane'
assert joints[4] in model['nodes'][joints[2]]['children']


def angles(p):
    cap = read(p/'capture.json')
    frames = cap['frames']
    buf = (p/'poses.bin').read_bytes()
    assert digest(buf) == cap['poseHash']
    m = np.frombuffer(buf, '<f4').reshape(-1,65,4,4).swapaxes(-1,-2)[:, :, :3, :3].astype('f8')
    assert len(m) == len(frames)
    relative = np.linalg.inv(m[:,2]) @ m[:,4]
    u, _, vt = np.linalg.svd(relative)
    rot = u @ vt
    steps = rot[:-1].transpose(0,2,1) @ rot[1:]
    deg = np.degrees(np.arccos(np.clip((np.trace(steps,axis1=1,axis2=2)-1)/2, -1, 1)))
    # New trials have a new actor. Never compare the last and first poses of different actors.
    valid = np.array([f['k'] != 1 for f in frames[1:]])
    i = int(np.where(valid,deg,-1).argmax())
    return dict(poseHash=cap['poseHash'],transitions=int(valid.sum()),maxDegrees=round(float(deg[i]),5),
                tick=frames[i+1]['tick'],fromAnim=frames[i]['anim'],toAnim=frames[i+1]['anim'],
                p95Degrees=round(float(np.percentile(deg[valid],95)),5))


out = {s: {k: angles(root/(s+'-'+k)) for k in ('DFJ' if s == 'pair' else 'DJ')}
       for s in ['pair','variation','skills','stationary']}
print(json.dumps(out, indent=2))
