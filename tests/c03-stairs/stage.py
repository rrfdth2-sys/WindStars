"""Check either independent patch against clean Four in a new, private destination."""
from pathlib import Path
from hashlib import sha256
import json
import shutil
import subprocess
import sys

if not __debug__:
    raise RuntimeError("Run without -O")


def sha(b):
    return sha256(b).hexdigest()


def inventory(path):
    files = sorted((p.relative_to(path).as_posix(), p) for k in path.iterdir() if k.name != 'node_modules'
                   for p in ([k] if k.is_file() else k.rglob('*')) if p.is_file())
    assert len(files) == 857 and all(not p.is_symlink() for _, p in files)
    h = sha256()
    hashes = {}
    for key, p in files:
        raw = p.read_bytes()
        h.update(key.encode() + b'\0' + raw + b'\0')
        hashes[key] = sha(raw)
    return h.hexdigest(), hashes


def missed_pins(path, ids):
    proof = (path / 'tools/m04-69.mjs').read_text()
    checks = json.loads(proof.split('const proof=')[1].split('\nfunction attachRidge')[0])['files']
    assert len(checks) == 83
    return [k for k, v in checks.items() if ids[k] != v]


def stage(clean, patch, dest, restore):
    root = Path(__file__).resolve().parents[2]
    receipt = json.loads((root / 'checks/c03-stairs-20261229/receipts.json').read_bytes())
    versions = [v for v in ('K', 'CrestLand') if sha(patch.read_bytes()) == receipt[v]['patch']]
    assert len(versions) == 1
    v = versions[0]
    data = receipt[v]
    old, ids = inventory(clean)
    assert old == data['parent'] == data['reverse'] and not missed_pins(clean, ids)
    assert clean not in dest.parents and not dest.exists()
    dest.mkdir(mode=0o700)
    work = dest / 'coach'
    for key in ids:
        (work / key).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(clean / key, work / key)
    if not restore:
        (work / 'node_modules').symlink_to(clean / 'node_modules', target_is_directory=True)

    def apply(*flags, ok=True):
        result = subprocess.run(['git', 'apply', '--no-index', '--whitespace=error-all', *flags, str(patch)],
                                cwd=work, capture_output=True)
        assert (result.returncode == 0) == ok, result.stderr

    apply('--check')
    apply()
    apply('--check', ok=False)
    new, after = inventory(work)
    assert new == data['source']
    assert {k: [ids[k], after[k]] for k in ids if ids[k] != after[k]} == data['changed']
    assert missed_pins(work, after) == (['src/game.ts'] if v == 'K' else [])
    apply('--reverse', '--check')
    apply('--reverse')
    assert inventory(work) == inventory(clean) == (old, ids)
    assert not missed_pins(work, ids)
    if not restore:
        apply()
        assert inventory(work) == (new, after)
        (dest / 'source.json').write_text(json.dumps(data, sort_keys=True, indent=2) + '\n')
    print(v, 'applied once, duplicate refused, 857 source files restored.', 'Final tree', old if restore else new)


if __name__ == '__main__':
    assert len(sys.argv) == 4 or (len(sys.argv) == 5 and sys.argv[4] == '--restore')
    stage(*(Path(s).resolve() for s in sys.argv[1:4]), restore=len(sys.argv) == 5)
