"""Read-only R8-63 identity checks. No game, build, process control or network."""
import argparse
import hashlib
import json
import re
import stat
from pathlib import Path

A = 'c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513'
M = 'ee12fd6e666a8eaa0afd9ff8323f11cd0c6200f6a7c898011c234d6a24bbd3f2'
K = '3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9'
ROAD = '5e60f01fdcdff152d6fd13f75ad4f5c0e6ce280e328091f7fae40224d1552f63'
PATCHES = [
    ('motion.patch', '3df3ac2c79c28379070b5c0d06153dcf2614c89a1f5348cb42942acf9a944873'),
    ('kinematic.patch', '2ae5e1c455ae62109c1da003968c4c071b556d0a63a8c467415695f3df80a0de'),
]
PATHS = (
    'src/cartography/m02-s43-carrier.ts',
    'src/cartography/m02-transfer-desk.ts',
    'src/cartography/m02-transfer-native-fixture.ts',
    'src/cartography/m02-world-ride.ts',
    'src/cartography/rail-cart.ts',
    'src/world/p0-motion83.ts',
    'src/world/p0-owner53.ts',
    'tools/m04-69.mjs',
)
WEB = {'A': '84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb',
       'K': 'ea9cdc2033594a1835f7bce6ebffd2a6a4114c74378d2f351baf99a04af9e209'}
LAUNCH = {'A': '98e68d631bb61b172671c55c1fa945e51b446c9d84f1d6cc6c45906b2b49be94',
          'K': 'fe941781e329c7e0771bddf425aab3e9789a9be20b48fe9fb928f717746600b7'}
RUNTIME = 'a340a2adca614f8eaf04309fa599d2cf146e21f8521491d1a6d3117af4153a99'
SUMS = 'babe58d4ef0a5eb138f9e86c6092a0650536378f324fb40c68fe9166cda505fa'
ZIP = '73a58c08b0c8b0cf88152537b5ed9bbcf5dd7294bf4ea52f4962058846c4a65d'
GUARD = 'd32a65fbe8a3a9abe64f2033636432f8fefe2f5e0196517b59de7a7ed46cbe8f'
OBSERVER = '5c11e53fdaf340c7a129df1b49174c9cd8b246d0da1d966a459e5c84e5080c62'


def require(condition, msg):
    if not condition:
        raise ValueError(msg)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def digest(f):
    with f.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def canonical(data):
    return json.dumps(data, separators=(',', ':'), ensure_ascii=False).encode()


def clean(p):
    st = p.lstat()
    require(not stat.S_ISLNK(st.st_mode) and
            not (getattr(st, 'st_file_attributes', 0) & 0x400), 'link or reparse point')
    return st


def inventory(root, source=False):
    require(stat.S_ISDIR(clean(root).st_mode), 'directory expected')
    files = {}

    def visit(parent):
        for f in parent.iterdir():
            if source and parent == root and f.name == 'node_modules':
                continue
            st = clean(f)
            if stat.S_ISDIR(st.st_mode):
                visit(f)
            else:
                require(stat.S_ISREG(st.st_mode), 'non-regular file')
                files[f.relative_to(root).as_posix()] = f

    visit(root)
    return sorted(files.items())


def source_identity(src):
    files = inventory(src, source=True)
    h = hashlib.sha256()
    for name, f in files:
        h.update(name.encode() + b'\0')
        with f.open('rb') as stream:
            for block in iter(lambda: stream.read(262144), b''):
                h.update(block)
        h.update(b'\0')
    missing = sorted(set(PATHS) - dict(files).keys())
    source = h.hexdigest()
    return dict(files=len(files), sha256=source, missing=missing,
                matchesA=source == A and len(files) == 854 and not missing)


def verify_patches(folder):
    changed = set()
    for name, expected in PATCHES:
        path = folder / name
        clean(path)
        raw = path.read_bytes()
        require(sha(raw) == expected, 'patch digest')
        changed.update(line[6:] for line in raw.decode().splitlines() if line.startswith('+++ b/'))
    require(sorted(changed) == list(PATHS), 'patch targets')
    return dict(order=[p[0] for p in PATCHES], uniqueFiles=len(changed))


def manifest(root):
    files = inventory(root)
    items = [dict(name=name, bytes=f.stat().st_size, sha256=digest(f)) for name, f in files]
    return len(items), sha(canonical(items))


def verify_runner(root, role):
    require(role in WEB, 'unknown role')
    require(manifest(root / 'web') == (101, WEB[role]), 'Web manifest')
    require(manifest(root / 'runtime') == (17, RUNTIME), 'runtime manifest')
    clean(root / 'play.mjs')
    require(digest(root / 'play.mjs') == LAUNCH[role], 'launcher')
    return dict(role=role, web=WEB[role], launcher=LAUNCH[role], runtime=RUNTIME)


def verify_package(folder):
    root = folder / 'bin'
    files = dict(inventory(root))
    sums = files['SHA256SUMS']
    require(digest(sums) == SUMS and len(files) == 127, 'manifest or file count')
    expected = [line.split('  ', 1) for line in sums.read_text(encoding='utf-8-sig').splitlines()]
    require(len(expected) == 126 and {name for _, name in expected} == set(files) - {'SHA256SUMS'},
            'inventory mismatch')
    require(all(digest(files[name]) == h for h, name in expected), 'file mismatch')
    for name, expected_hash in [('guard3.py', GUARD), ('observer.mjs', OBSERVER),
                                ('WindStars-R8-63-Unified-Rail-Web-Private.zip', ZIP)]:
        clean(folder / name)
        require(digest(folder / name) == expected_hash, 'monitor, observer or ZIP')
    a = verify_runner(root, 'A')
    receipt = json.loads(files['web.receipt.json'].read_bytes())
    require(receipt['sourceFiles'] == 854 and receipt['sourceTreeSHA256'] == A, 'source receipt')
    # Decode the exact two arrays used by the original observer from the verified A only.
    js = files['web/assets/index-CiL3pDlS.js'].read_text(encoding='utf-8')
    p = re.search(r'F6=\[Su\[0\],Su\[1\],Su\[2\],(.+?)\],Kt=F6.length', js)
    q = re.search(r'f3=\[\.\.\.F6,(.+?)\],p3=', js)
    require(p and q, 'guide missing')
    route = [[0, 115], [.25, 118.5], [-5, 117.8]]
    for match in (p, q):
        route.extend(json.loads('[' + match[1] + ']'))
    require(len(route) == 38 and sha(canonical(route)) == ROAD, 'guide mismatch')
    return {**a, 'entries': 126, 'sums': SUMS, 'zip': ZIP, 'guard': GUARD,
            'observer': OBSERVER, 'waypoints': len(route), 'guide': ROAD}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--coach', type=Path, help='Existing authorized source root, no node_modules needed')
    parser.add_argument('--patch-dir', type=Path, help='Existing folder with both original diffs')
    parser.add_argument('--baseline', type=Path, help='Original Windows folder containing bin and guard3.py')
    parser.add_argument('--candidate', type=Path, help='A separately authorized K runner directory')
    args = parser.parse_args()
    if not any(vars(args).values()):
        parser.error('select at least one input')
    results = {}
    for label, path, check in [('baseline', args.baseline, verify_package),
                               ('coach', args.coach, source_identity),
                               ('patches', args.patch_dir, verify_patches),
                               ('candidate', args.candidate, lambda p: verify_runner(p, 'K'))]:
        if path is None:
            continue
        try:
            results[label] = check(path)
        except (ValueError, OSError, KeyError, TypeError) as exc:
            results[label] = {'failed': type(exc).__name__}
    failed = any('failed' in item or not item.get('matchesA', True) for item in results.values())
    print(json.dumps(dict(scope='INPUTS_ONLY', results=results, result='HOLD' if failed else 'CHECKED')))
    return 2 if failed else 0


if __name__ == '__main__':
    raise SystemExit(main())
