"""Compare archived fixed-high surface data only. No launch, profile or network."""
import argparse
import hashlib
import json
import math
from pathlib import Path

TRACE = 'c15fa587f5eed15698969b91d78a469616c33a51da015ad5abff530faeb0fa02'
ROWS = 'c611db27ceea67b96b0f6db9ad78335f26a47b1479b7d3eb6d40597a01bb796c'
NAMES = ['idle1', 'camera1', 'walk1', 'idle2', 'camera2', 'walk2']
COLS = 'serial raf frame render sim rapier solver queryStep queryOther readMs steps fixed solverCalls queryStepCalls queryOtherCalls reads active ownerSteps fullIndexes draw tri colliders programs cameraMoves cameraHeld ground pins w h offsetMs'.split()
HOST = 'fromMs toMs test3D testCopy otherPeak testCpu'.split()


def check(test, msg):
    if not test:
        raise ValueError(msg)


def pack(rows):
    b = json.dumps(rows, separators=(',', ':')).encode()
    return hashlib.sha256(b).hexdigest()


def frame_row(f):
    check(len(f) == len(COLS), 'frame schema')
    return [round(v * (10 if 1 <= i <= 9 else 1)) for i, v in enumerate(f)]


def host_row(g):
    check(len(g) == len(HOST), 'host schema')
    return [round(v * (10000 if i >= 2 else 1)) for i, v in enumerate(g)]


def from_archive(trace):
    raw = trace.read_bytes()
    check(hashlib.sha256(raw).hexdigest() == TRACE, 'trace SHA-256')
    t = json.loads(raw)
    check(t['columns'] == COLS and t['gpuColumns'] == HOST, 'columns')
    return [[r['id'], r['durationMs'], list(map(frame_row, r['frames'])),
             list(map(host_row, r['gpu']))] for r in t['runs'] if not r['adaptive']]


def from_local(trial):
    samples = [x for x in map(json.loads, (trial / 'host.ndjson').read_bytes().splitlines())
               if x['kind'] == 'sample']
    output = []
    for name in NAMES:
        r = json.loads((trial / (name + '.json')).read_bytes())
        t, end = r['start'], r['end']
        for side in ('before', 'after'):
            s = r[side]
            check(s['size'] == [1912, 948, 1912, 948, 1] and s['quality'] == 2
                  and not s['adaptive'] and not s['flow'] and s['sun'] == 9.1
                  and s['weather'] == 0 and s['shake'] and not s['blur']
                  and s['visible'] and s['offline'] and s['glReady'], 'fixed-high settings')
        frames = []
        for f in r['frames']:
            check(f['canvas'] == [1912, 948] and f['pins'] and f['ground'], 'frame')
            frames.append(frame_row([f[k] for k in COLS[:-3]] + f['canvas'] + [f['ms'] - t]))
        gpu = [host_row([a['ms'] - t, b['ms'] - t] + [b[k] for k in HOST[2:]])
               for a, b in zip(samples, samples[1:]) if t <= a['ms'] < b['ms'] <= end]
        output.append([name, end - t, frames, gpu])
    return output


def summarize(rows):
    check([r[0] for r in rows] == NAMES and pack(rows) == ROWS, 'fixed windows SHA-256')
    frames = [f for r in rows for f in r[2]]
    samples = [g for r in rows for g in r[3]]
    steps = sum(f[COLS.index('steps')] for f in frames)
    raf_ms = sum(f[1] for f in frames) / 10
    wall_ms = sum(r[1] for r in rows)
    pairs = {}
    for k in ('raf', 'frame', 'sim', 'render', 'draw', 'tri', 'test3D', 'testCpu'):
        if k in HOST:
            vs = sorted(g[HOST.index(k)] / 10000 for g in samples)
        else:
            i = COLS.index(k)
            vs = sorted(f[i] / (10 if 1 <= i <= 9 else 1) for f in frames)
        pairs[k] = [vs[math.ceil(p * len(vs)) - 1] for p in (0.50, 0.95)]
    return dict(rowsSha256=ROWS, frameCount=len(frames), hostSamples=len(samples),
                windowMs=wall_ms, rafMs=raf_ms, fixedSteps=steps,
                simulatedSec=round(steps / 60, 5),
                simPerWindowSec=round(steps / 60 * 1000 / wall_ms, 5),
                simPerRafSec=round(steps / 60 * 1000 / raf_ms, 5),
                rafFps=round(1000 * len(frames) / raf_ms, 5), p50p95=pairs)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__)
    group = ap.add_mutually_exclusive_group(required=True)
    group.add_argument('--trial', type=Path, help='Original private trial directory')
    group.add_argument('--trace', type=Path, help='Original 6ce476c trace.json')
    opts = ap.parse_args()
    rows = from_archive(opts.trace) if opts.trace else from_local(opts.trial)
    print(json.dumps({'scope': 'HISTORICAL_SURFACE_ONLY', **summarize(rows)}))
