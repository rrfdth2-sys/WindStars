"""Audit one natural-clock launch, retaining frame-by-frame evidence and unmodified WebGL PNGs."""
from pathlib import Path
import sys
import struct
import csv
from compare import load, read, write, digest, stats, MASK

folder, result, build_path, out = map(Path, sys.argv[1:])
out.mkdir(exist_ok=True)
meta, matrices, rows = load(folder, result)
proof = read(build_path)
name = meta['variant']
start = meta['start']
frames = meta['frames']
assert meta['mode'] == 'world' and name in ('D', 'J')
assert meta['fresh'] and not meta['bad'] and not meta['failure'] and not meta['errors']
assert meta['entry'] == 'https://appassets.androidplatform.net/index.html'
for k in ('variant', 'source', 'web', 'model', 'launcher', 'runtime'):
    assert proof[k] == meta[k]
assert proof['typecheck'] and proof['verified'] == 'OK 101 ' + meta['web']
assert start['quality'] == 2 and start['skills'] and start['bones'] == 65 and len(start['clips']) == 28
assert start['services'] == 3 and start['forgeClosed'] and start['colliders'] > 0
assert all(p['visible'] for p in start['points'].values())
assert all(e['trusted'] and e['source'] == 'touch' for e in meta['touch'])
presses = [e for e in meta['touch'] if e['event'] == 'pointerdown']
assert [e['id'] for e in presses] == ['stick', 'run', 'jump', 'Q', 'Q', 'E', 'Q', 'dodge']
targets = ['run', 'sprint', 'jump', 'lunge', 'thrust', 'riser', 'chase', 'dodge']
transitions = []
for i, (ev, anim) in enumerate(zip(presses, targets)):
    until = presses[i+1]['after'] if i+1 < len(presses) else len(frames)
    hit = next(r for r in frames[ev['after']:until] if r['anim'] == anim)
    transitions.append(dict(button=ev['label'], after=ev['after'], anim=anim, tick=hit['tick'], step=hit['step']))
assert any(r['anim'] == 'fall' for r in frames)
assert any(r['anim'] in ('land', 'hard') and r['grounded'] for r in frames)
assert any(r['draws'] == [[1, 2, 338404], [1, 1, 169202]] for r in frames)
assert all(a['ts'] < b['ts'] and a['step'] <= b['step'] for a,b in zip(frames, frames[1:]))
assert all(r['quality'] == 2 and r['closed'] and not r['busy'] and r['uploads'] == 1 for r in frames)
assert all(r['renderer']['calls'] > 0 and r['renderer']['triangles'] >= 338404 for r in frames)
images = meta['images']
keep = ['sprint', 'jump', 'land']
if name == 'J':
    keep += ['chase']
for key, img in images.items():
    p = folder / (key + '.png')
    b = p.read_bytes()
    f = frames[img['tick']-1]
    assert key == f['anim'] and f['step'] == img['step']
    assert b.startswith(b'\x89PNG') and digest(b) == img['sha256'] and len(b) == img['bytes']
    assert list(struct.unpack('>II', b[16:24])) == f['dimensions']
    if key in keep:
        img['original'] = name + '-' + p.name
        with (out / img['original']).open('xb') as stream:
            stream.write(b)
assert set(keep).issubset(images)
ledger = out / ('world-' + name + '.csv')
raw = (folder / 'poses.bin').read_bytes()
with ledger.open('x', newline='') as stream:
    writer = csv.writer(stream, lineterminator='\n')
    writer.writerow(['tick', 'rafMs', 'solverStep', 'action', 'anim', 'pose', 'age', 'grounded',
                     'x', 'y', 'z', 'calls', 'triangles', 'highIndex', 'width', 'height', 'closed',
                     'uploads', *MASK, 'matrixSHA256'])
    for i, (r, bvh) in enumerate(zip(frames, rows)):
        writer.writerow([r['tick'], r['ts'], r['step'], r['action'], r['anim'], r['pose'], r['age'],
                         int(r['grounded']), *r['p'], r['renderer']['calls'], r['renderer']['triangles'],
                         r['quality'], *r['dimensions'], int(r['closed']), r['uploads'],
                         *(bvh['contacts'][k] for k in MASK), digest(raw[i*4160:(i+1)*4160])])
summary = {k: v for k, v in meta.items() if k != 'frames'}
summary.update(dict(naturalClock=True, stepRange=[frames[0]['step'], frames[-1]['step']],
                    actions=transitions, ledger=digest(ledger.read_bytes()),
                    renderAudits=[dict(tick=r['tick'], draws=r['draws']) for r in frames if r['draws']],
                    contacts=stats(rows),
                    byAction={k: stats([r for r in rows if r['anim'] == k]) for k in sorted(set(r['anim'] for r in rows))},
                    otherLocksTotal=sum(r['contacts']['otherLocks'] for r in rows),
                    inputTrace=digest((folder / 'capture.json').read_bytes()), bvh=digest(result.read_bytes()),
                    driver=digest(Path(__file__).with_name('live.mjs').read_bytes())))
write(out / ('world-' + name + '.json'), summary)
print(name, len(frames), len(images), summary['contacts'], 'events',len(meta['touch']))
