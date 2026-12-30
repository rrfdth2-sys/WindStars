"""Offline, read-only index of specific WindStars review archives. Python 3.11+."""
from __future__ import annotations

import argparse
import ast
import hashlib
import io
import json
import os
from pathlib import Path
import re
import runpy
import shutil
import stat
import subprocess
import sys
import zipfile

ROOT = Path(__file__).resolve(strict=True).parent.parent
LOCK = '2264da4ec1698d513c0f76a997c8468ec4d184e5f6ca7e3a6b81bb2fe1be272b'
BASE = '63de75b59f15aaf1cebbc80daa60313360e010ab'
SCOPE = 'review-only'
DRIVERS = ('pine', 'east', 'grass', 'copper', 'court', 'kestrel', 'stag')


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
    need({v['id'] for v in rows} == {'court','copper','grass','pine','east','preflight','kestrel','stag'}, 'index')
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
    if k=='stag':
        ref=get('source/ref.json')
        check(hashes==item['pins'] and ref['evidenceBlob']==item['receiptBlob'] and ref['commit']==item['revision'])
        check(len(ref['parts'])==4 and len(get('source/poses.json')['motion'])==114)
        check(params['scope']==SCOPE and params['schema']=='windstars.forge.stag.1'
              and params['template']=='brook-stag' and [[v['id'],v['frame']] for v in params['variants']]==item['variants'])
    elif k=='kestrel':
        ref=get('source/ref.json')
        check(hashes==item['pins'] and ref['evidenceBlob']==item['receiptBlob']
              and ref['patchCommit']==item['revision'] and ref['triangles']==194 and len(ref['matrices'])==144)
        check(params['scope']==SCOPE and params['schema']=='windstars.forge.kestrel.1'
              and params['template']=='aerie-kestrel' and [[v['id'],v['frame']] for v in params['variants']]==item['variants'])
    elif k in ('court','copper'):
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
            for script, digest in item['tools'].items():
                need(sha(raw(ROOT/'tools'/script))==digest, 'grass-tool-version')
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
    if k=='grass':
        return verify_host_files(grass_sources(c,data),c)
    pins = parse(data['tools/'+k+'-pins.json'])
    font = parse(data['Forge/'+k+'-build.json'])
    font = font['fontSHA256'] if k=='east' else font['source']['canvasFontSHA256']
    groups = {'WS_FOUR':{**pins['pinned'], **{p:h for p,(_,h) in c['hostFiles'].items()}},
              'WS_R4':{'':pins['r4SHA256']}, 'WS_FIELD':{'':pins['terrain']}, 'WS_CJK':{'':font}}
    if k == 'east':
        groups.update(WS_WEB=pins['web'], WS_M03=pins['walk'], WS_K=pins['transfer'],
                      WS_TRAIL={'':pins['trail']})
    return verify_host_files(groups,c)


def verify_host_files(groups,c):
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


def grass_options(args, c, data):
    original = parse(data['Forge/variants.json'])
    need(original == parse(data['Forge/review-inputs.json'])['variants'], 'grass-defaults')
    rows = original
    if args.grass_variants:
        custom = Path(args.grass_variants).absolute()
        rows = parse(raw(custom,8192))
    need(isinstance(rows,list) and len(rows)==2, 'grass-count')
    need(all(isinstance(x,dict) and set(x)=={'name','count','seed','scale'} for x in rows), 'grass-fields')
    need([x['name'] for x in rows] == ['brook','glade'], 'grass-names')
    limits = next(v['limits'] for v in c['packages'] if v['id']=='grass')
    for v in rows:
        for field in ('seed','count','scale'):
            t = (int,float) if field=='scale' else (int,)
            lo,hi = limits[field]
            need(type(v[field]) in t and lo<=v[field]<=hi, 'grass-'+field)
    need(rows[0]['seed'] != rows[1]['seed'], 'grass-duplicate-seed')
    need(rows == original or args.mode == 'native', 'grass-requires-new-survey')
    return rows


def grass_sources(c, data):
    # Read the original locked host file list as data without importing the build script.
    tree = ast.parse(data['Tools/tools/grass.py'])
    node, = [v for v in tree.body if isinstance(v,ast.Assign) and getattr(v.targets[0],'id','')=='PINS']
    pins = ast.literal_eval(node.value)
    need(len(pins['four'])==10 and len(pins['intake'])==7, 'grass-input-set')
    src = parse(data['Checks/source.json'])
    return {'WS_FOUR':{**pins['four'],**{p:h for p,(_,h) in c['hostFiles'].items()}},
            'WS_E10':pins['intake'],'WS_NATURE':{'':src['sourceArchive']}}


def grass_edit(job, groups, tools, c, invoke):
    target = job/'Edit'
    target.mkdir()
    bind = c['grassBinding']
    item = next(v for v in c['packages'] if v['id']=='grass')
    limits, budget = item['limits'], None
    script = job/'tools/grass-lod.py'
    stages = ('build','audit','readback') + (('previews',) if tools['previews'] else ())
    for row in groups:
        label, seed, n = row['name'], row['seed'], row['count']
        for step in stages:
            invoke('lod-'+label+'-'+step, [tools['blender'],'-b','--factory-startup',
                '--disable-autoexec','--offline-mode','--threads','1','--python-exit-code','54',
                '--python',str(script),'--',step,label])
        stem = f'grass-{seed}'
        blend = target/f'WindStars-Grass-{seed}.blend'
        meta = parse(raw(target/(stem+'.json')))
        check = parse(raw(target/(stem+'-readback.json')))
        need(meta['seed']==check['seed']==seed and meta['entry']==label
             and meta['blender']==c['blender'] and meta['sourceGLB']==bind['glbSHA256']
             and meta['sourceFingerprint']==bind['fingerprint'] and meta['packedTexture']==bind['textureSHA256']
             and meta['editedSHA256']==sha(raw(blend)), 'grass-edit')
        need(meta['sharedMaterial'] and meta['sharedMeshPerLevel'] and meta['gameLights']==meta['collision']==0
             and not meta['surveyExport'] and meta['art']==meta['studio']=='HOLD', 'grass-scope')
        budget = budget or meta['budget']
        need(budget==meta['budget'] and budget['triangles']==limits['far']
             and check['identicalRepeatExports']==2, 'grass-repeat')
        for lod, info, test in zip(('near','far'), meta['output'], check['checks'], strict=True):
            glb = raw(target/f'{stem}-{lod}.glb')
            need(lod==info['lod']==test['lod'] and info['glbSHA256']==sha(glb)
                 and info['glbBytes']==len(glb) and info['triangles']==limits[lod]
                 and info['instances']==n and info['rootHits']==9*n
                 and info['trianglesSubmitted']==test['triangles']==n*limits[lod], 'grass-level')
            need(test['independentImport'] and test['oneGeometry'] and test['oneTexture']
                 and test['vertexColorsExact'] and test['triangleOrderExact'] and test['onlyCandidate']
                 and not test['externalFiles'] and test['maxWorldErrorM']<.000035, 'grass-import')
            if tools['previews']:
                png = raw(target/f'{stem}-{lod}.png')
                need(png.startswith(b'\x89PNG\r\n\x1a\n'),'grass-preview')
                info['previewSHA256'] = sha(png)
        need(all(meta['openingView'][k] for k in ('focused','ortho','textureView','visibilityControls')), 'grass-view')
        row.update(editable='grass/Edit/'+blend.name, blendSHA256=meta['editedSHA256'], openingView=meta['openingView'],
                   levels=meta['output'], roundtrip=check['checks'], identicalGLBs=2)
    return budget


def run_grass(job, data, native, tools, host, c, env, invoke):
    """Reuse the original E10-B, Four and Blender scripts. Keep each candidate index private."""
    base, driver = job/'study', job/'tools'
    plans = tools['grass']
    custom = plans != parse(data['Forge/variants.json'])
    request = job/'input/variants.json'
    put(request, (json.dumps(plans, indent=2, sort_keys=True)+'\n').encode())
    env.update(WS_GRASS=str(base), WS_GRASS_VARIANTS=str(request), WS_BLENDER=tools['blender'])
    for n,b in data.items():
        if n.startswith('Tools/tools/') and (native or n.endswith(('grass-blender.py','grass-scenes.py'))):
            put(driver/Path(n).name,b)
    if native:
        env['WS_NODE'] = tools['node']
        def stage(name):
            invoke(name,[sys.executable,'-I','-B','tools/grass.py',name])
        stage('source')
        # Reuse the actual saved artist input and matching export as registration evidence only.
        # The two cluster scenes and their meshes are rebuilt below.
        for src in ('Edit/WindStars-Grass-Edit.blend','Export/Grass_Windswept_01.glb',
                    'Checks/edit.json','Checks/reopen.json','Forge/Grass-Windswept-E10B.zip'):
            put(base/Path(src).name,data[src])
        stage('register')
        got = parse(raw(base/'registered.json'))
        need(got['candidate'] == parse(data['Checks/registered.json'])['candidate']
             and got['runtimeNewApproved']==0 and got['localOnly'], 'grass-intake-binding')
        stage('review')
        stage('verify')
    else:
        # Replay only the two measured, pinned configurations on machines without the Forge host.
        base.mkdir()
        (base/'original').mkdir()
        put(base/'original/License_Standard.txt',data['Source-CC0/License_Standard.txt'])
        for name in ('edit','registered'):
            put(base/(name+'.json'),data['Checks/'+name+'.json'])
        for v in plans:
            label,seed = v['name'],v['seed']
            place = base/label
            place.mkdir()
            put(place/'from-e10b.glb',data['Export/From-E10B.glb'])
            put(place/'review-only.json',data[f'Review/{seed}/review-only.json'])
            for mode in ('build','audit'):
                opened = [str(place/f'WindStars-Grass-{seed}.blend')] if mode=='audit' else []
                invoke(label+'-'+mode, [tools['blender'],'-b','--factory-startup','--disable-autoexec',
                    '--offline-mode','-t','1',*opened,'--python-exit-code','54',
                    '--python',str(driver/'grass-scenes.py'),'--',mode,label])

    bind = c['grassBinding']
    groups = []
    for spec in plans:
        label,seed,n = spec['name'],spec['seed'],spec['count']
        folder = base/label
        doc = parse(raw(folder/'review-only.json'))
        study = parse(raw(folder/'reopened.json'))
        need(doc['entry']==label and doc['hostSeed']==seed and doc['technicalOnly'] and not doc['gameExport']
             and doc['productionRegistryBlocked'] and doc['unmodifiedNativeProject'], 'grass-scope')
        need(doc['source']==bind['id']==study['id'] and doc['fingerprint']==bind['fingerprint']==study['fingerprint']
             and doc['geometrySHA256']==bind['geometrySHA256']==study['geometrySHA256'], 'grass-version')
        need(sha(raw(folder/'from-e10b.glb'))==doc['modelSHA256']==bind['glbSHA256']
             and study['texture']==bind['textureSHA256'], 'grass-model')
        poses = doc['placements']
        need(len({p['id'] for p in poses})==len(poses)==n==study['instanceCount']
             and all(p['model']==bind['id'] and not p['solid'] for p in poses), 'grass-placement')
        need(study['independentReopen'] and not study['runtimeApproved'] and study['approval']=='HOLD'
             and study['linkedMeshes']==study['sharedMaterials']==1 and not study['floatingIslands']
             and study['rootIntersections']==9*n and study['submittedTriangles']==155*n,'grass-reopen')
        if not custom:
            need(doc==parse(data[f'Review/{seed}/review-only.json']), 'grass-default-drift')
        need(study['blendSHA256']==sha(raw(folder/f'WindStars-Grass-{seed}.blend')), 'grass-editable')
        groups.append(dict(**spec, placementSHA256=sha(raw(folder/'review-only.json')),
            recoveredSourceSHA256=doc['modelSHA256'], districtSHA256=doc['districtHash'],
            nearTriangles=study['submittedTriangles'], roots=study['rootIntersections'],
            reopened=True, floating=0, instances=n, stageSHA256=study['blendSHA256']))
    budget = grass_edit(job,groups,tools,c,invoke)
    if native:
        need(host_inputs('grass',c,data)==host, 'grass-host-drift')
    return dict(id='grass', originalForgeCompiled=native, nativeRegistry='isolated' if native else 'NOT RUN',
                hostFilesVerified=host[1], paramsSHA256=sha(raw(request)), custom=custom,
                version=bind['fingerprint'], groups=groups, budget=budget, identicalGLBs=4,
                art='HOLD', farRegistered=False, collisionDelta=0, realTimeLightDelta=0,
                newTrackM=0, gameWrites=False, studio='HOLD', registeredForRuntime=False)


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
    # Copy only the selected review inputs. Shipped models are never accepted as generated output.
    for name,b in data.items():
        if name.startswith('tools/') and (name == f'tools/{k}-blender.py' or
                native and name.endswith(('.mjs','.json'))):
            put(driver/Path(name).name,b)
        if k not in ('grass','copper','court','kestrel','stag') and name.startswith('Forge/') and (not native or name==item['recipe']):
            put(inputs/Path(name).name,b)

    def invoke(label, argv):
        require_capacity(job)
        with (job/(label+'.log')).open('xb') as log:
            status = subprocess.run(argv, cwd=job, env=env, stdin=subprocess.DEVNULL, stdout=log,
                                    stderr=subprocess.STDOUT, timeout=150, check=False)
        need(status.returncode == 0, k+'/'+label+'.log')

    if k in ('copper','court','kestrel','stag'):
        return tools[k]['build'](job,item,data,native,tools,host,c,env,invoke)
    if k == 'grass':
        for script, digest in item['tools'].items():
            b = raw(ROOT/'tools'/script)
            need(sha(b)==digest, 'grass-tool-version')
            put(driver/script,b)
        return run_grass(job,data,native,tools,host,c,env,invoke)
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
    plans = grass_options(args,c,payload['grass']) if 'grass' in args.ids else None
    hosts = {k:host_inputs(k,c,payload[k]) if args.mode=='native' else ({},0)
             for k in args.ids if k not in ('copper','court','kestrel','stag')}
    tools = {'blender':executable('blender'),'grass':plans,'previews':args.grass_preview}
    for kind in ('copper','court','kestrel','stag'):
        if kind not in args.ids:
            continue
        item = index[kind]
        entry = ROOT/'tools'/(kind+'.py')
        need(sha(raw(entry))==item['drivers'][entry.name], kind+'-driver-hash')
        adapter = runpy.run_path(str(entry),init_globals={'api':sys.modules[__name__]})
        options = adapter['plan'](args,c,item,payload[kind])
        hosts[kind] = options['host']
        tools[kind] = dict(options,build=adapter['build'])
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
    ap = argparse.ArgumentParser(allow_abbrev=False, description='核对 WindStars 工坊候选包，在独立目录重建松岭、东坡、风梢草、铜矿壁、双庭院、金隼和溪鹿。')
    ap.add_argument('action', choices=['list','verify','build'])
    ap.add_argument('ids', nargs='*', help='精确的候选 ID，省略时列出或检查所有条目')
    ap.add_argument('--source', action='append', default=[], help='原包目录，可重复指定')
    ap.add_argument('--base', default=BASE)
    ap.add_argument('--scope', default=SCOPE)
    ap.add_argument('--batch', help='新批次号，如 review-001')
    ap.add_argument('--mode', choices=['native','blender'], help='有授权原宿主时使用 native，只有包时使用 blender')
    ap.add_argument('--grass-variants', help='风梢草双配方 JSON 副本，修改落点参数需要 native 模式')
    ap.add_argument('--grass-preview', action='store_true', help='另用单线程 CPU 渲染近远对照图')
    ap.add_argument('--copper-variants', help='矿壁种子与密度 JSON，改变原配方需要 native 模式')
    ap.add_argument('--court-variants', help='双庭院批量配方 JSON，修改参数需要 native 模式')
    ap.add_argument('--kestrel-variants',help='金隼的采样帧与侧倾角 JSON')
    ap.add_argument('--stag-variants',help='溪风涧鹿姿态帧批次 JSON')
    args = ap.parse_intermixed_args()
    need(args.stag_variants is None or (args.action=='build' and 'stag' in args.ids),'stag-options')
    need(args.kestrel_variants is None or (args.action=='build' and 'kestrel' in args.ids),'kestrel-options')
    need(args.court_variants is None or (args.action=='build' and 'court' in args.ids),'court-options')
    need(args.copper_variants is None or (args.action=='build' and 'copper' in args.ids),'copper-options')
    need(not (args.grass_variants or args.grass_preview) or (args.action=='build' and 'grass' in args.ids),'grass-options')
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
            print('  配方', item['recipe'] or '无', '  工程', '、'.join(item['blend']) or item.get('output','无'))
            print('  '+item['lod'], item['license'])
        return
    roots = [Path(os.path.abspath(s)) for s in args.source]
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
