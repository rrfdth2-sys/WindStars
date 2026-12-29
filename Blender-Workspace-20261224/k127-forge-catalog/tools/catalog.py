"""Offline, read-only index of specific WindStars review archives. Python 3.11+."""
from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import stat
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve(strict=True).parent.parent
LOCK = 'fdd5f6fa4a563e9beb8e8a6ec8c41728dbd643c8262d8bc33ce6121bc4abaf0d'
BASE = '63de75b59f15aaf1cebbc80daa60313360e010ab'
SCOPE = 'review-only'
DRIVERS = ('pine', 'east')


class Reject(ValueError):
    pass


def need(test, why):
    if not test:
        raise Reject(why)


def sha(b):
    return hashlib.sha256(b).hexdigest()


def unique(pairs):
    result = {}
    for key, value in pairs:
        need(key not in result, 'duplicate-key')
        result[key] = value
    return result


def parse(b):
    return json.loads(b, object_pairs_hook=unique)


def raw(p, limit=10000000):
    # No symlinked inputs, device files or in-place writes.
    need(p.is_absolute() and p.resolve(strict=True) == p and p.is_file(), 'unsafe-input')
    need(0 < p.stat().st_size <= limit, 'size')
    with p.open('rb') as f:
        b = f.read(limit + 1)
    need(0 < len(b) <= limit, 'size')
    return b


def catalog():
    b = raw(ROOT/'tools/catalog.json')
    need(sha(b) == LOCK, 'catalog-hash')
    c = parse(b)
    need(c['schema'] == 'windstars.forge.review-catalog.1' and c['scope'] == SCOPE
         and c['base'] == BASE and c['approved'] is False, 'catalog-scope')
    rows = c['packages']
    for k in ('id', 'archive', 'sha256'):
        need(len({v[k].casefold() for v in rows}) == len(rows), 'duplicate-'+k)
    need({v['id'] for v in rows} == {'court','copper','grass','pine','east','preflight'}, 'index')
    for v in rows:
        need(len({x[0] for x in v['variants']}) == len(v['variants']), 'duplicate-variant')
        need(v['driver'] == v['id'] if v['id'] in DRIVERS else v['driver'] in ('aux','index'), 'driver')
    return c, {v['id']:v for v in rows}


def locate(sources, item):
    hits = []
    for root in sources:
        p = root/item['archive']
        if p.exists() or p.is_symlink():
            hits.append(p)
    need(len(hits) == 1, item['id'] + ('/ambiguous' if hits else '/missing'))
    return hits[0]


def members(b, count):
    """Open only a byte-pinned, bounded ZIP. No extractall and no member links."""
    with zipfile.ZipFile(io.BytesIO(b)) as z:
        ns = z.namelist()
        need(len(ns) == count == len({n.casefold() for n in ns}), 'duplicate-member')
        need(sum(x.file_size for x in z.infolist()) < 10000000, 'expanded-size')
        for x in z.infolist():
            need(all(re.fullmatch('[A-Za-z0-9][A-Za-z0-9_.-]*', s) for s in x.filename.split('/'))
                 and x.orig_filename == x.filename and not x.flag_bits & 1
                 and stat.S_IFMT(x.external_attr >> 16) in (0, stat.S_IFREG), 'unsafe-member')
        return {n:z.read(n) for n in ns}  # ZipFile checks each CRC.


def audit(p, item, c):
    b = raw(p)
    need(len(b) == item['bytes'] and sha(b) == item['sha256'], 'archive-hash')
    m = members(b, item['count'])
    sums, = [n for n in m if n in ('SHA256SUMS','SHA256SUMS.txt')]
    hashes = unique(line.split('  ', 1)[::-1] for line in m[sums].decode().splitlines())
    need(set(hashes) == set(m)-{sums} and all(sha(m[n]) == h for n,h in hashes.items()), 'member-hash')
    k = item['id']
    def get(n):
        return parse(m[n])
    def check(v):
        need(v, k+'/metadata')
    check(sorted(item['blend']) == sorted(n for n in m if n.endswith('.blend')))
    check(all(n in m for n in item['native']))
    for license_file in item['notices']:
        check(b'CC0 1.0 Universal' in m[license_file])
    check(set(item['notices']) == {n for n in m if 'licens' in n.lower()})
    params = get(item['recipe']) if item['recipe'] else None
    if k in ('court','copper'):
        is_court = k == 'court'
        q = get('Metadata/checks.json' if is_court else 'Checks/verification.json')
        src = get('Metadata/registry.json') if is_court else q['sources']
        check(src['base'] == BASE and src['host' if is_court else 'studio'] == c['studioG04'])
        check(q['blender']['blendSHA256'] == hashes[item['blend'][0]])
        check([[x['name'],x['seed']] for x in params['variants']] == item['variants'])
        if is_court:
            check(len(src['records']) == 6 and all(a['license'] == 'CC0-1.0' for a in src['records'].values()))
            records = q['receipts']
        else:
            check(src['style'] == item['style'] and src['originalWall'] == item['wall'])
            check({v['level'] for v in q['blender']['levels']} == {'near','far'})
            records = q['native']['jobs']
        for rec, (name, seed) in zip(records, item['variants'], strict=True):
            stem = 'Forge/'+name
            project, recipe = stem+'.project.json', stem+'.recipe.json'
            check(rec['name'] == name and rec['recipeSHA256'] == hashes[recipe])
            check(rec['editorSHA256' if is_court else 'projectSHA256'] == hashes[project])
            check(get(project)['schema'] == 2 and get(project)['world'] == 'windstars')
            spec = get(recipe)
            if is_court:
                check(not rec['releaseReady'] and rec['nativeGate'] == 'NEEDS_GAME')
                check(spec['template'] == 'village_courtyard' and set(rec['triangles']) == {'near','far'})
            else:
                check(not rec['heldUsed'] and rec['heldAssetCount'] == 2 and rec['gate'] == 'NEEDS_GAME')
                check(spec['schema'] == 'windstars.forge.m04b.wall.1' and spec['sites'] == [get(stem+'.g04.json')])
                spec = spec['sites'][0]
                check(spec['template'] == 'mine_corridor')
            check(spec['seed'] == seed)
    elif k in ('grass','preflight'):
        grass = k == 'grass'
        folder = 'Checks/' if grass else 'Candidate/'
        source, reg = get(folder+'source.json'), get(folder+'registered.json')
        bind = c['grassBinding']
        check(source['base'] == BASE and source['importer'] == c['e10b'] and not source['approved'])
        check(source['license'] == 'CC0-1.0' and reg['localOnly'] and reg['runtimeNewApproved'] == 0)
        a = reg['candidate']
        check(a['technicalOnly'] and not a['reviewed'] and a['id'] == bind['id'])
        check(a['fingerprint'] == bind['fingerprint'] and a['geometry'] == bind['geometrySHA256'])
        check(a['model'] == bind['normalizedSHA256'] and a['texture'] == bind['textureSHA256'])
        check(hashes[('Export/' if grass else folder)+'From-E10B.glb'] == bind['glbSHA256'])
        if grass:
            check(all(hashes['Source-CC0/'+n] == h for n,h in source['sourceFiles'].items()))
            check([[v['name'],v['seed']] for v in params] == item['variants'])
            z = members(m['Forge/Grass-Windswept-E10B.zip'], 4)
            e = parse(z['e10b.manifest.json'])
            check(e['schema'] == 'windstars.e10b.pack.1' and e['source']['license'] == 'CC0-1.0')
            check(e['source']['licenseSha256'] == sha(z['License_Standard.txt']) == hashes[item['notices'][0]])
            asset, = e['assets']
            check(sha(z[asset['path']]) == asset['sha256'] == a['source'] == hashes['Export/'+asset['path']])
            check(get('Checks/reopen.json')['editBlend'] == hashes[item['blend'][0]])
            for rec in get('Checks/verified.json')['variants']:
                check(not rec['runtimeApproved'] and rec['approval']=='HOLD' and rec['fingerprint'] == bind['fingerprint'])
                check(rec['submittedTriangles'] == rec['instanceCount']*bind['triangles'])
        else:
            h = get('Checks/HOLD.json')
            check(h['state']=='HOLD' and h['browser']=='NOT RUN' and not h['published'])
            for n in item['native']:
                j = get(n)
                check(j['binding'] == bind and j['base'] == BASE and not j['runtimeApproved'] and j['scope'] == SCOPE)
    else:
        pins, report = get(f'tools/{k}-pins.json'), get(f'Forge/{k}-build.json')
        model = get(f'Forge/{k}-geometry.json')
        reopen = get(f'checks/{k}-reopen.json')
        check(pins['four'] == params['base'] == model['base'] == report['base'] == BASE and pins['r4'] == c['r4'])
        check(not any(o['approved'] or o['collision'] for o in (model,params)))
        check(params == get(f'tools/{k}-recipe.json') and params['scope'] == model['scope'] == report['scope'])
        check([f'Forge/{x}.json' for x in params['originalRecipes']] == item['native'])
        check(all(hashes[n] == pins['pinned']['studio/examples/m02/'+Path(n).name] for n in item['native']))
        check(report['geometrySHA256'] == hashes[f'Forge/{k}-geometry.json'] == reopen['geometrySHA256'])
        check(hashes[item['blend'][0]] == reopen['sha256'] and reopen['blender'] == c['blender'])
        check(not reopen['newCollision'] and not report['newRailsM'])
        if k == 'pine':
            check([[v['key'],v['lanterns']] for v in params['variants']] == item['variants'])
            check(not params['pointLights'] and report['nativeRegistryRolledBack'] and not report['productionWrite'])
        else:
            check(pins['m03'] == c['m03Walk'] and pins['m03Art'] == c['m03'] and pins['k'] == c['transfer'])
            check([[v['key'],v['postM']] for v in params['sites']] == item['variants'])
            check(not params['lights'] and not report['studioRegistration'] and not report['appliedToOfficialMap'])
        check({n.split('-')[-1] for n in m if n.endswith('.glb')} == {'near.glb','far.glb'})
    evidence = dict(id=k, archiveSHA256=sha(b), receipts=item['receiptBlob'], members=len(m),
        hashes=len(hashes), digitalSignature='NOT PROVIDED', cc0Notices=len(item['notices']),
        blenderFiles=len(item['blend']), nativeFiles=len(item['native']), driver=item['driver'],
        verified=True, release=False)
    return m, evidence


def main():
    os.umask(0o077)
    c, index = catalog()
    ap = argparse.ArgumentParser(allow_abbrev=False, description='只读核对 WindStars 工坊候选包。')
    ap.add_argument('action', choices=['list','verify'])
    ap.add_argument('ids', nargs='*', help='精确的候选 ID，省略时列出或检查所有条目')
    ap.add_argument('--source', action='append', default=[], help='原包目录，可重复指定')
    ap.add_argument('--base', default=BASE)
    ap.add_argument('--scope', default=SCOPE)
    args = ap.parse_intermixed_args()
    need(args.scope == SCOPE, 'release-disabled')
    need(args.base == BASE, 'wrong-version')
    ids = args.ids or list(index)
    need(len(ids) == len(set(ids)), 'duplicate-id')
    need(all(x in index for x in ids), 'unknown-id')
    if args.action == 'list':
        need(not args.source, 'unexpected-source')
        for k in ids:
            item = index[k]
            print(k, item['title'], item['driver'], item['archive'], sep=' | ')
            print('  配方', item['recipe'] or '无', '  工程', '、'.join(item['blend']) or '无')
            print('  '+item['lod'], item['license'])
        return
    roots = [Path(s).absolute() for s in args.source]
    need(roots and all(p.is_dir() and p.resolve(strict=True)==p for p in roots), 'invalid-source')
    rows, paths, payload = [], {}, {}
    for k in ids:
        paths[k] = locate(roots, index[k])
        data, row = audit(paths[k], index[k], c)
        rows.append(row)
        if k in DRIVERS:
            payload[k] = data
        del data
    out = dict(base=BASE, catalogSHA256=LOCK, scope=SCOPE, audit=rows)
    print(json.dumps(out, indent=2, ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except (OSError, Reject, zipfile.BadZipFile, ValueError, KeyError, subprocess.SubprocessError) as exc:
        print('HOLD', str(exc) if isinstance(exc, Reject) else type(exc).__name__, file=sys.stderr)
        sys.exit(2)
