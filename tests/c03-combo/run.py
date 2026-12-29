"""Run five fresh, control-only cases using the pinned local Four native adapters."""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys

if not __debug__:
    raise RuntimeError('Run without -O')

Q = Path(os.environ['Q']).resolve()
D = Path(os.environ['D']).resolve()
I = Path(os.environ['I']).resolve()
COMBO = I / 'Combo'
CASES = {
    'cadence': ('cadence-cue/job', 897, 'cc29329c5aa732f0fc919d928adce6546a03ed7cb80371dae505e6ba2e566245'),
    'match': ('slope/match-Corner2', 315, '255dc744dab0db5f1eb27753fb432892b62ae565de154b0a2ab5013b0ba328a4'),
    'head': ('slope/head-Corner2', 315, '061397a79c7b12d4a7263ca9aa0c81a8c808e3fc7c6e6df1b8d6f56894e15b58'),
    'jump406': ('metal-face/jump406-WallJump', 415, 'e5d2c599844f672685410942905240eb3661b4262370ad7d264c20ae6cb9a70a'),
    'jump443': ('metal-face/jump443-WallJump', 452, 'd0da5100e291ccb61c5c3db941eb477fc6b913bfc0dc80124d0ea9653bb22ce2'),
}
HOSTS = {
    'cadence-cue': '5dcd15ebc38c867b0dc5c35b7536cb48e1c575f4df653fcd2111476861b736fc',
    'slope': '387d8fce9fce20552fc17c0f2d983340fdcd0e848888aea7089e05dea95f15dd',
    'metal-face': '8288e595771d44854fbacbc2fa34256ed0618d234ca8453af4a450a4b97e758d',
}


def sha(data):
    return hashlib.sha256(data).hexdigest()


def digest(root):
    h = hashlib.sha256()
    pairs = sorted((f.relative_to(root).as_posix(), f) for top in root.iterdir() if top.name != 'node_modules'
                   for f in ([top] if top.is_file() else top.rglob('*')) if f.is_file())
    assert len(pairs) == 857 and not any(f.is_symlink() for _, f in pairs)
    for key, p in pairs:
        h.update(key.encode() + b'\0' + p.read_bytes() + b'\0')
    return h.hexdigest()


def run(name):
    folder, end, expected = CASES[name]
    original = Q / folder
    job = I / name
    root = COMBO / 'coach'
    build = json.loads((COMBO / 'build/receipt.json').read_bytes())
    assert build['source'] == digest(root) == 'd14a501da1a6ae6ed8866f2bb3f6042bd2914a8ff7da2b44831810d6cef6487d'
    assert build['web'] == '829d9cb2d36e9c3c6ed9cdea3ffb9c968afa51a8ceea9a4a8beb40bdce084256'
    assert build['model'] == sha((COMBO / 'review/web/liora.glb').read_bytes())
    category = folder.split('/')[0]
    host = (original / 'host.mjs').read_bytes()
    io = (original / 'bindings.ts').read_bytes()
    assert sha(host) == HOSTS[category]
    assert sha(io) == ('f7f958776e8f042a7dede96c17bae515aaaab3c6566cb340825b6fcf8a59b239' if category == 'slope'
                       else '42e79c3ed5007e8c8ae8a88f96299d83f1afe310aa3cf4ccce28bad3001f9dd6')
    old = str((Q / 'Cue' if name == 'cadence' else D) / 'review/web').encode()
    assert host.count(old) == 1
    selected = host.replace(old, str(COMBO / 'review/web').encode())
    file = 'actions.jsonl' if name == 'cadence' else 'route.json'
    data = (original / file).read_bytes()
    assert sha(data) == expected
    if name != 'cadence':
        route = json.loads(data)
        assert end < route['end']
        route.update(variant='Combo', source=build['source'], end=end)
        # Input changes are scheduled only before the last recorded solve.
        route['events'] = [e for e in route['events'] if e['step'] < end]
        data = json.dumps(route).encode()
    assert not job.exists()
    job.mkdir(mode=0o700)
    (job / 'bindings.ts').write_bytes(io)
    (job / 'host.mjs').write_bytes(selected)
    (job / file).write_bytes(data)
    (job / 'node_modules').symlink_to(root / 'node_modules', target_is_directory=True)
    env = dict(HOME=str(job), LANG='C.UTF-8', NODE_ENV='production', PATH=os.environ['PATH'],
               GOMAXPROCS='1', UV_THREADPOOL_SIZE='1', RAYON_NUM_THREADS='1', OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1')
    subprocess.run(['node', '--check', job / 'host.mjs'], cwd=root, env=env, check=True)
    with (job / 'trace.log').open('xb') as out:
        subprocess.run(['node', '--v8-pool-size=1', job / 'host.mjs', job],
                       cwd=root, env=env, stdout=out, stderr=subprocess.STDOUT, check=True)
    assert digest(root) == build['source']
    output = 'native-result.json' if name == 'cadence' else 'record.json'
    raw = (job / output).read_bytes()
    result = json.loads(raw)
    assert len(result['rows']) == result['steps'] == end
    previous = json.loads((original / output).read_bytes())
    mismatches = [i for i, (a, b) in enumerate(zip(result['rows'], previous['rows']), 1) if a != b]
    print(name, end, 'single-to-combo row differences', len(mismatches), mismatches[:3], 'sha', sha(raw), flush=True)


if __name__ == '__main__':
    run(sys.argv[1])
