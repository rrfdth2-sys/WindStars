"""Derive the three scoped C03 changes from clean Four D. Write only to a new destination."""
from pathlib import Path
from hashlib import sha256
from itertools import permutations
import argparse
import difflib
import json
import re
import shutil
import subprocess
import tempfile

if not __debug__:
    raise RuntimeError("Run without -O")

ROOT = Path(__file__).resolve().parents[2]
GAME = 'src/game.ts'
PROOF = 'tools/m04-69.mjs'
SOURCE = '701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae'
ORIGINAL = 'ac84fd6d0e41acd43db457ca6394be0f934a5b9b1d683659b950ac512fa2b71c'
PATCHES = {
    1: ('Cue', 'forge/c03-input/hit-cue.patch',
        '18efd78e3e8230ff40a169a6dd42e4fc10d5fba6ff4c9ee3bd37279c60466375',
        '1c30c9d69a3a8b4200b0ab731c7d4f6adbe4a90296d280fe5c06c0008ade0efd'),
    2: ('Corner2', 'forge/c03-slope/passing-corner.patch',
        '87ffbb2710a6b099b50d14871b448f1e2fc63d34e647839f45cbd4c253d365cb',
        'bcb0f6b1e72a7a9d3af204960bf4294fa4bcf7e66ae24fdfb7355a0d731c2a43'),
    4: ('WallJump', 'forge/c03-metal/wall-jump.patch',
        'f5a82159b97e272b84116ddfbfda83154d096420c044061ce506913a259f009e',
        'a878c3dc5c8730425d8a8ab2593d6a55582404a726e1d9abb3e39a59018e4455'),
}


def sha(raw):
    return sha256(raw).hexdigest()


def inventory(path):
    pairs = [(f.relative_to(path).as_posix(), f) for top in path.iterdir() if top.name != 'node_modules'
             for f in ([top] if top.is_file() else top.rglob('*')) if f.is_file()]
    assert len(pairs) == 857 and all(not f.is_symlink() for _, f in pairs)
    return {name: f.read_bytes() for name, f in sorted(pairs)}


def digest(rows):
    h = sha256()
    for name in sorted(rows):
        h.update(name.encode() + b'\0' + rows[name] + b'\0')
    return h.hexdigest()


def check_pins(rows):
    data = rows[PROOF].decode().split('const proof=')[1].split('\nfunction attachRidge')[0]
    pins = json.loads(data)['files']
    assert len(pins) == 83 and GAME in pins
    assert all(sha(rows[k]) == v for k, v in pins.items())
    return pins


def apply(path, patch, *args, ok=True):
    result = subprocess.run(['git', 'apply', '--no-index', '--whitespace=error-all', *args, '-'],
                            cwd=path, input=patch, capture_output=True)
    assert (result.returncode == 0) == ok, result.stderr
    if not ok:
        assert b'patch does not apply' in result.stderr


def edits(raw, lines):
    # Strip unchanged context so all offsets refer to the same original D.
    text = raw.decode().split('--- a/tools/m04-69.mjs\n')[0]
    out = []
    for part in text.split('@@ -')[1:]:
        header, body = part.split(' @@\n', 1)
        start, count = map(int, header.split(' +')[0].split(','))
        before = [r[1:] for r in body.splitlines(True) if r[0] in ' -']
        after = [r[1:] for r in body.splitlines(True) if r[0] in ' +']
        i = start - 1
        assert count == len(before) and before == lines[i:i + count]
        while before and after and before[0] == after[0]:
            before.pop(0)
            after.pop(0)
            i += 1
        while before and after and before[-1] == after[-1]:
            before.pop()
            after.pop()
        out.append((i, i + len(before), after))
    return out


def assemble(clean, mods, mask):
    lines = clean[GAME].decode().splitlines(True)
    operations = [item for flag in PATCHES if mask & flag for item in mods[flag]]
    if mask & 6 == 6:
        # Only the final climb predicate overlaps. A corner cannot start a
        # wall jump. Preserve WallJump's original post-solve contact check.
        corner = (854, 855, ['      v.y < 2 && !this.passingCorner(dir);\n'])
        wall = (853, 855, ['      this.energy > 0.03;\n', '    this.climb = climbInput && v.y < 2;\n'])
        assert lines[853:855] == ['      this.energy > 0.03 &&\n', '      v.y < 2;\n']
        operations.remove(corner)
        operations.remove(wall)
        operations.append((853, 855, ['      this.energy > 0.03;\n',
                                       '    this.climb = climbInput && v.y < 2 && !this.passingCorner(dir);\n']))
    previous = len(lines) + 1
    for first, last, replacement in sorted(operations, reverse=True):
        assert 0 <= first <= last <= previous
        lines[first:last] = replacement
        previous = first
    game = ''.join(lines).encode()
    assert clean[PROOF].count(ORIGINAL.encode()) == 1
    proof = clean[PROOF].replace(ORIGINAL.encode(), sha(game).encode())
    return {GAME: game, PROOF: proof}


def diff(before, after):
    return ''.join(''.join(difflib.unified_diff(
        before[k].decode().splitlines(True), after[k].decode().splitlines(True),
        'a/' + k, 'b/' + k, n=1)) for k in (GAME, PROOF)).encode()


def name(mask):
    return '+'.join(v[0] for k, v in PATCHES.items() if mask & k) or 'D'


def verify_routes(variants, originals, temporary):
    # Run all six insertion orders and all six independent removal orders.
    # Check bytes after each transition, including all intermediate pins.
    used = set()
    transitions = 0
    with tempfile.TemporaryDirectory(dir=temporary) as tmp:
        work = Path(tmp)
        for k, b in variants[0].items():
            (work / k).parent.mkdir(parents=True, exist_ok=True)
            (work / k).write_bytes(b)

        def expect(mask):
            assert all((work / k).read_bytes() == v for k, v in variants[mask].items())

        for flag, patch in originals.items():
            apply(work, patch)
            expect(flag)
            apply(work, patch, '--reverse')
            expect(0)
        for order in permutations(PATCHES):
            mask = 0
            for flag in (*order, *order):
                nxt = mask ^ flag
                delta = diff(variants[mask], variants[nxt])
                apply(work, delta)
                expect(nxt)
                used.add((mask, nxt))
                mask = nxt
                transitions += 1
            assert mask == 0
        assert len(used) == 24 and transitions == 36
    return dict(directedEdges=len(used), transitions=transitions, addOrders=6, removalOrders=6)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('clean', type=Path, help='verified Four D coach directory')
    parser.add_argument('out', type=Path, help='new independent working directory')
    parser.add_argument('--source', type=int, choices=range(8), default=0)
    parser.add_argument('--target', type=int, choices=range(8), default=7)
    parser.add_argument('--stage', action='store_true', help='also stage a new, full independent copy')
    parser.add_argument('--verify-patch', type=Path, help='require exact patch bytes from another source')
    args = parser.parse_args()
    clean_path, out = args.clean.resolve(), args.out.resolve()
    assert args.source != args.target and not out.exists() and clean_path not in out.parents
    clean = inventory(clean_path)
    assert digest(clean) == SOURCE and sha(clean[GAME]) == ORIGINAL
    pins = check_pins(clean)
    raw, mods = {}, {}
    for key, (_, path, expected, _) in PATCHES.items():
        raw[key] = (ROOT / path).read_bytes()
        assert sha(raw[key]) == expected
        mods[key] = edits(raw[key], clean[GAME].decode().splitlines(True))
    variants, summaries = {}, {}
    for mask in range(8):
        pair = variants[mask] = assemble(clean, mods, mask)
        state = {**clean, **pair}
        new_pins = check_pins(state)
        assert [k for k in pins if pins[k] != new_pins[k]] == ([GAME] if mask else [])
        tree = digest(state)
        if mask in PATCHES:
            assert tree == PATCHES[mask][3]
        summaries[mask] = dict(name=name(mask), source=tree, game=sha(pair[GAME]), proof=sha(pair[PROOF]))
    first, last = args.source, args.target
    a, b = variants[first], variants[last]
    patch = diff(a, b)
    if args.verify_patch:
        assert args.verify_patch.read_bytes() == patch
    out.mkdir(mode=0o700)
    checks = verify_routes(variants, raw, out)
    (out / 'change.patch').write_bytes(patch)
    if args.stage:
        work = out / 'coach'
        for key, data in {**clean, **a}.items():
            (work / key).parent.mkdir(parents=True, exist_ok=True)
            (work / key).write_bytes(data)
        apply(work, patch, '--check')
        apply(work, patch)
        assert inventory(work) == {**clean, **b}
        apply(work, patch, '--check', ok=False)
        apply(work, patch, '--reverse', '--check')
        apply(work, patch, '--reverse')
        assert inventory(work) == {**clean, **a}
        apply(work, patch)
        assert inventory(work) == {**clean, **b}
        (work / 'node_modules').mkdir()
        for child in (clean_path / 'node_modules').iterdir():
            if not child.name.startswith('.'):
                (work / 'node_modules' / child.name).symlink_to(child.resolve(), target_is_directory=True)
        shutil.copyfile(clean_path.parent / 'flags.json', out / 'flags.json')
    assert inventory(clean_path) == clean
    content = dict(variant='Combo' if last == 7 else name(last), first=first, last=last, pins=len(pins),
                   parent=summaries[first]['source'], source=summaries[last]['source'], patch=sha(patch),
                   changed={k: [sha(a[k]), sha(b[k])] for k in a}, files=len(clean), unchanged=len(clean)-2,
                   singles={key: sha(v) for key, v in raw.items()}, versions=summaries,
                   checks=checks, staged=args.stage)
    (out / 'source.json').write_text(json.dumps(content, indent=2, sort_keys=True) + '\n')
    print(name(first), 'to', name(last), content['source'], 'patch', content['patch'], checks)


if __name__ == '__main__':
    main()
