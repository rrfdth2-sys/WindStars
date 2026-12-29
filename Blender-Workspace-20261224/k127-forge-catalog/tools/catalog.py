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


def fresh_parent(batch):
    need(re.fullmatch('review-[a-z0-9][a-z0-9-]{0,29}', batch or ''), 'batch-id')
    guarded = {'public','runtime','release','publish','dist','android','assets','studio','web','registry'}
    need(not guarded.intersection(x.casefold() for x in ROOT.parts), 'formal-root')
    for p in (ROOT, *ROOT.parents):
        need(not (p/'studio/forge').exists() and not (p/'src/resources/registry.ts').exists(), 'host-root')
    for key in ('WS_FOUR','WS_STUDIO','WS_WEB','WS_E10','WS_FORGE'):
        if os.environ.get(key):
            need(not ROOT.is_relative_to(Path(os.environ[key]).resolve()), 'host-root')
    out = ROOT/'review-jobs'
    need(out.resolve() == out and not out.is_symlink(), 'output-link')
    path = out/batch
    need(not path.exists() and not path.is_symlink(), 'batch-exists')
    return path


def environment():
    # Do not pass host loader flags, addon paths, network credentials or mutable job settings.
    return dict(PATH=os.environ['PATH'], LANG='C.UTF-8', LC_ALL='C.UTF-8',
                PYTHONDONTWRITEBYTECODE='1', OMP_NUM_THREADS='1', OPENBLAS_NUM_THREADS='1',
                UV_THREADPOOL_SIZE='1', MKL_NUM_THREADS='1', LP_NUM_THREADS='1', GOMAXPROCS='1')


def executable(name):
    tool = shutil.which(name)
    need(tool and Path(tool).is_absolute(), 'missing-'+name)
    return str(Path(tool).resolve(strict=True))


def host_inputs(k, c, data):
    pins = parse(data['tools/'+k+'-pins.json'])
    font = parse(data['Forge/'+k+'-build.json'])
    font = font['fontSHA256'] if k=='east' else font['source']['canvasFontSHA256']
    groups = {'WS_FOUR':{**pins['pinned'], **{p:h for p,(_,h) in c['hostFiles'].items()}},
              'WS_R4':{'':pins['r4SHA256']}, 'WS_FIELD':{'':pins['terrain']}, 'WS_CJK':{'':font}}
    if k == 'east':
        groups.update(WS_WEB=pins['web'], WS_M03=pins['walk'], WS_K=pins['transfer'],
                      WS_TRAIL={'':pins['trail']})
    env, count = {}, 0
    for key, checks in groups.items():
        default = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc' if key=='WS_CJK' else ''
        root = Path(os.environ.get(key,default))
        need(root.is_absolute() and root.exists() and root.resolve()==root, 'require-'+key)
        for name,h in checks.items():
            p = root/name
            # Shared installations may link only the pinned dependency manifests.
            # Match both the package suffix and its bytes, never allow linked source or output.
            if key=='WS_FOUR' and name in c['hostFiles'] and name.startswith('node_modules/'):
                p = p.resolve(strict=True)
                need(p.as_posix().endswith('/'+name), 'dependency-path')
            need(p.is_file() and p.resolve()==p, 'missing-input-'+key)
            with p.open('rb') as f:
                need(hashlib.file_digest(f, 'sha256').hexdigest()==h, 'wrong-input-'+key)
            count += 1
        env[key] = str(root)
    return env, count


def put(p,b):
    with p.open('xb') as f:
        f.write(b)


def require_capacity(directory):
    need(shutil.disk_usage(directory).free >= 128*1024**2, 'disk-space')
    info = Path('/proc/meminfo')
    if info.is_file():
        line = next(t for t in info.read_text().splitlines() if t.startswith('MemAvailable:'))
        need(int(line.split()[1]) > 2100000, 'available-ram')


def run_job(k, item, data, job, mode, tools, host, c):
    """Call only the previous package's pinned build entry points in fresh directories."""
    job.mkdir(mode=0o700)
    driver, inputs, temp = job/'tools', job/'input', job/'cache'
    for d in (driver,inputs,temp):
        d.mkdir()
    env = environment()
    env.update(HOME=str(temp), XDG_CACHE_HOME=str(temp), TMPDIR=str(temp),
               BLENDER_USER_CONFIG=str(temp/'config'), BLENDER_USER_SCRIPTS=str(temp/'scripts'),
               WS_JOB=str(job))
    env.update(host[0])
    native = mode == 'native'
    # Copy only the tiny inputs and drivers used in this invocation. Never extract shipped models.
    for name,b in data.items():
        if name.startswith('tools/') and (name == f'tools/{k}-blender.py' or
                native and name.endswith(('.mjs','.json'))):
            put(driver/Path(name).name,b)
        if name.startswith('Forge/') and (not native or name==item['recipe']):
            put(inputs/Path(name).name,b)

    def invoke(label, argv):
        require_capacity(job)
        with (job/(label+'.log')).open('xb') as log:
            status = subprocess.run(argv, cwd=job, env=env, stdin=subprocess.DEVNULL, stdout=log,
                                    stderr=subprocess.STDOUT, timeout=150, check=False)
        need(status.returncode == 0, k+'/'+label+'.log')

    if native:
        node = [tools['node'],'--max-old-space-size=600','--v8-pool-size=1']
        if k=='east':
            invoke('survey',node+['tools/east-survey.mjs'])
        invoke('native',node+[f'tools/{k}-build.mjs',str(inputs/Path(item['recipe']).name)])
        # Recompile before Blender. Never fall back to the packed reference on failure.
        for name,b in data.items():
            if name.startswith('Forge/'):
                need(raw(job/Path(name).name)==b, k+'/native-drift/'+Path(name).name)
    else:
        env['WS_'+k.upper()+'_INPUT'] = str(inputs)

    out = job/'Study'
    for step in ('build','reopen','glb'):
        invoke(step,[tools['blender'],'--background','--factory-startup','--disable-autoexec','--threads','1',
                     '--python-exit-code','1','--python',f'tools/{k}-blender.py','--',step,'Study'])
    new = parse(raw(out/'reopen.json'))
    old = parse(data[f'checks/{k}-reopen.json'])
    meta = lambda rec: {key:v for key,v in rec.items() if key not in ('sha256','bytes')}
    need(meta(new)==meta(old), k+'/reopen')
    blend, = item['blend']
    export = parse(raw(out/'export.json'))
    need(new['sha256']==sha(raw(out/blend))==export['blendSHA256'] and not export['referencesIncluded'], k+'/export')
    shipped = {Path(n).name:sha(b) for n,b in data.items() if n.startswith('GLB/')}
    actual = {p.name:sha(raw(p)) for p in out.glob('*.glb')}
    need(shipped==actual and len(shipped)==(4 if k=='pine' else 2), k+'/glb-drift')
    if native:
        need(host_inputs(k,c,data)==host, k+'/host-drift')
    return dict(id=k, driverSHA256=sha(data[f'tools/{k}-blender.py']), archiveSHA256=item['sha256'],
                recipeSHA256=sha(data[item['recipe']]), recipeNativeInputs=len(item['native']),
                originalForgeCompiled=native, nativeFilesMatched=sum(x.startswith('Forge/') for x in data) if native else 0,
                hostFilesVerified=host[1], blender=new['blender'], reopened=True, reviewLayers=4,
                geometrySHA256=new['geometrySHA256'], blendSHA256=new['sha256'], editable=f'{k}/Study/{blend}',
                glbSHA256=actual, identicalGLBs=len(actual), gameWrites=False)


def run(args, c, index, paths, payload, report):
    need(args.ids and all(k in DRIVERS for k in args.ids), 'index-only')
    need(args.mode in ('native','blender'), 'select-mode')
    path = fresh_parent(args.batch)
    require_capacity(ROOT)
    hosts = {k:host_inputs(k,c,payload[k]) if args.mode=='native' else ({},0) for k in args.ids}
    tools = {'blender':executable('blender')}
    if args.mode=='native':
        tools['node'] = executable('node')
    # Only create a fresh batch after every source has passed preflight.
    path.parent.mkdir(mode=0o700, exist_ok=True)
    need(path.parent.resolve(strict=True)==path.parent, 'output-link')
    path.mkdir(mode=0o700)
    env = environment()
    env.update(HOME=str(path), XDG_CACHE_HOME=str(path))
    for tool in ('blender','node'):
        if tool not in tools:
            continue
        version = subprocess.check_output([tools[tool],'--version'], cwd=path, env=env, timeout=20,
                                          stderr=subprocess.STDOUT).decode().splitlines()[0]
        if tool=='blender':
            need(version == 'Blender '+c['blender'], 'blender-version')
        else:
            need(version.startswith('v'+str(c['nodeMajor'])+'.'), 'node-version')
    result = []
    for k in args.ids:  # sequential to avoid shared renderer or memory contention
        result.append(run_job(k,index[k],payload[k],path/k,args.mode,tools,hosts[k],c))
    need(all(sha(raw(p)) == index[k]['sha256'] for k,p in paths.items()), 'source-changed')
    report.update(batch=args.batch, mode=args.mode, result=result, sourcesUnchanged=True,
                  gamePlacement='NOT RUN', studioImport='HOLD', approved=False, publish=False)
    put(path/'receipt.json', (json.dumps(report,indent=2,ensure_ascii=False)+'\n').encode())


def main():
    os.umask(0o077)
    c, index = catalog()
    ap = argparse.ArgumentParser(allow_abbrev=False, description='核对 WindStars 工坊候选包，在独立目录重建松岭与东坡。')
    ap.add_argument('action', choices=['list','verify','build'])
    ap.add_argument('ids', nargs='*', help='精确的候选 ID，省略时列出或检查所有条目')
    ap.add_argument('--source', action='append', default=[], help='原包目录，可重复指定')
    ap.add_argument('--base', default=BASE)
    ap.add_argument('--scope', default=SCOPE)
    ap.add_argument('--batch', help='新批次号，如 review-001')
    ap.add_argument('--mode', choices=['native','blender'], help='有授权原宿主时使用 native，只有包时使用 blender')
    args = ap.parse_intermixed_args()
    need(args.scope == SCOPE, 'release-disabled')
    need(args.base == BASE, 'wrong-version')
    if args.action != 'build':
        need(args.batch is None and args.mode is None, 'build-options')
    if args.action == 'build':
        need(args.ids and all(k in DRIVERS for k in args.ids), 'index-only')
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
    if args.action == 'build':
        run(args,c,index,paths,payload,out)
    print(json.dumps(out, indent=2, ensure_ascii=False))


if __name__ == '__main__':
    try:
        main()
    except (OSError, Reject, zipfile.BadZipFile, ValueError, KeyError, subprocess.SubprocessError) as exc:
        print('HOLD', str(exc) if isinstance(exc, Reject) else type(exc).__name__, file=sys.stderr)
        sys.exit(2)
