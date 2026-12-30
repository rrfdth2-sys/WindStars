"""G04 court adapter. No network, Studio UI, game writes or registration."""
import json
import os
from pathlib import Path
import subprocess
import sys

# Loaded by the digest-pinned catalog, which supplies its read and validation helpers.
need, raw, put, parse, sha = api.need, api.raw, api.put, api.parse, api.sha


def check_host(c, scripts, item):
    env = {}
    for k in ('WS_ARCHIVE','WS_FORGE','WS_WEB'):
        d = Path(os.environ.get(k,''))
        need(d.is_absolute() and d.exists() and d.resolve()==d,'require-'+k)
        need(d.is_file() if k=='WS_ARCHIVE' else d.is_dir(),'wrong-kind-'+k)
        env[k] = str(d)
    code = scripts/'sources.py'
    need(sha(raw(code))==item['upstream']['sources.py'],'court-tool-hash')
    test = 'import runpy,sys,json;print(json.dumps(runpy.run_path(sys.argv[1])["check"]()))'
    proc = subprocess.run([sys.executable,'-I','-B','-c',test,str(code)],cwd=api.ROOT,
       env=dict(api.environment(),**env,WS_JOB=str(api.ROOT)),timeout=45,
       stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    need(proc.returncode==0, 'court-host-version')
    ref = parse(proc.stdout)
    need(ref['base']==api.BASE and ref['authoringSource']==c['studioG04']
         and ref['sourceFilesChecked']==208 and ref['webPackageSHA256']==item['fourArchiveSHA256'],
         'court-host-binding')
    return env,ref


def plan(args,c,item,data):
    original = parse(data[item['recipe']])
    params = original
    if args.court_variants is not None:
        params = parse(raw(Path(args.court_variants).absolute(),8192))
    need(isinstance(params,dict) and set(params)==set(original) and type(params['schema']) is int
         and params['schema']==1 and params['template']=='village_courtyard', 'court-schema')
    variants = params['variants']
    need(isinstance(variants,list) and len(variants)==len(original['variants'])==2, 'court-pair')
    for variant,base in zip(variants,original['variants'],strict=True):
        need(isinstance(variant,dict) and set(variant)==set(base),'court-fields')
        # Retain these two reviewed courtyards, the original titles and the exact palette.
        for name in ('name','title','props','greenery'):
            need(variant[name]==base[name], 'court-'+name)
        seed = variant['seed']
        need(type(seed) is int and 0<=seed<=0xffffffff, 'court-seed')
        for k,(low,high) in item['ranges'].items():
            need(type(variant[k]) in (float,int) and low<=variant[k]<=high,'court-'+k)
    need(variants[0]['seed']!=variants[1]['seed'], 'court-duplicate-seed')
    custom = params!=original
    need(not custom or args.mode=='native', 'court-requires-survey')
    scripts = Path(os.environ.get('WS_COURT_TOOLS',api.ROOT/'court-source'))
    need(scripts.is_absolute() and scripts.is_dir() and scripts.resolve()==scripts,'court-tools')
    locked = {}
    for n,v in item['upstream'].items():
        if args.mode!='native' and n not in ('courtyard.py','pigments.py'):
            continue
        b = raw(scripts/n)
        need(sha(b)==v,'court-tool-hash')
        locked[n] = b
    for n,v in item['drivers'].items():
        if n!='court.py':
            b = raw(api.ROOT/'tools'/n)
            need(sha(b)==v,'court-driver-hash')
            locked[n] = b
    env,proof = check_host(c,scripts,item) if args.mode=='native' else ({},None)
    return dict(params=params,custom=custom,files=locked,scripts=scripts,proof=proof,
                host=(env,208 if proof else 0))


def verify_native(job,c,item,data,options):
    check = parse(data['Metadata/checks.json'])
    registry = parse(data['Metadata/registry.json'])['records']
    batch = parse(raw(job/'batch.json'))
    cli = parse(raw(job/'cli.json'))
    plans = parse(raw(job/'plans.json'))
    need(batch['source']==api.BASE and not batch['worldChanged'] and not batch['routeGrant'], 'court-study')
    need(parse(raw(job/'sources.json'))==options['proof'], 'court-source')
    checks = []
    for v,r,cmd,p,old in zip(options['params']['variants'],batch['results'],cli,plans,check['receipts'],strict=True):
        name = v['name']
        folder = job/name
        cap = parse(raw(folder/'physics.json'))
        geometry = raw(folder/'geometry.json')
        doc = parse(geometry)
        need(r['name']==p['name']==cmd['job']==cap['name']==doc['name']==old['name']==name, 'court-id')
        need(cmd['validate'] and cmd['generate'] and cmd['project']==r['bodySHA256']
             and p['recipeSHA256']==r['recipeSHA256'] and p['nativeScenePlan'] and p['sourceUnchanged']
             and not p['held'] and p['errors']==0 and p['gate']=='NEEDS_GAME'
             and not parse(raw(job/'native-cli/.studio-build/scene-reviews'/name/'review.json'))['releaseReady'],
             'court-commands')
        need(r['nativeGenerated'] and r['unchangedOnRepeat'] and r['handEditsProtected'] and r['compiledTwice']
             and r['grouped']==r['restamped']==p['groupMembers']==cap['modelCount']==len(doc['rows'])
             and r['surfaceEdits']==r['held']==0 and r['restampMaxDeltaM']<=.0011
             and r['minimumSampledRoadGapM']>0, 'court-groups')
        need(r['districtSHA256']==cmd['districts']==p['districtSHA256']==doc['districtSHA256']
             and sha(geometry)==cap['sha256'] and not doc['routeGrant'] and cap['sourceUnchanged']
             and not cap['production'], 'court-capture')
        need(cap['minimumFoundationEmbedM']>0 and cap['minimumDeckAboveGroundM']>0
             and cap['physicalGroundRays']>0 and cap['foundationSamples']>0 and cap['pathRays']>0
             and cap['groundMeshDeltaM']<.0001 and cap['pathMaxDeltaM']<.00015
             and cap['featurePointSurfaceDeltaM']<.001 and cap['hallUsesManualPreview']
             and cap['nearHallTriangles']==40204 and cap['farHallTriangles']==7422, 'court-ground')
        need(all(v0['license']=='CC0-1.0' and v0==registry.get(k) for k,v0 in doc['registry'].items()),
             'court-model-license')
        for k,local in [('recipe','g04.recipe.json'),('project','scene.project.json')]:
            n = name+'.'+k+'.json'
            b = raw(folder/local)
            need(sha(b)==r[k+'SHA256'], 'court-file')
            if not options['custom']:
                need(b==data['Forge/'+n], 'court-original-drift')
            put(job/'Recipes'/n,b)
        recipe = parse(raw(folder/'g04.recipe.json'))
        project = parse(raw(folder/'scene.project.json'))
        need(recipe['template']=='village_courtyard' and recipe['center']==parse(data['Forge/'+name+'.recipe.json'])['center']
             and all(recipe[k]==v[k] for k in ('seed','density'))
             and all(recipe['roadClearance'][k]==v[k] for k in ('width','margin'))
             and all(recipe['assetMix'][k]==v[k] for k in ('greenery','props'))
             and project['prefabs'][0]['title']==v['title'], 'court-params')
        if not options['custom']:
            need(old['districtSHA256']==r['districtSHA256'] and old['placed']==r['grouped'], 'court-original')
        checks.append(dict(name=name,seed=v['seed'],density=v['density'],width=v['width'],margin=v['margin'],
             projectSHA256=r['projectSHA256'],recipeSHA256=r['recipeSHA256'],districtSHA256=r['districtSHA256'],
             geometrySHA256=cap['sha256'],instances=r['grouped'],prefabReused=True,handEditsProtected=True,
             restampMaxDeltaM=r['restampMaxDeltaM'],minimumSampledRoadGapM=r['minimumSampledRoadGapM'],
             gate=p['gate'],ground={k:cap[k] for k in ('physicalGroundRays','foundationSamples',
               'minimumFoundationEmbedM','minimumDeckAboveGroundM','groundMeshDeltaM','featurePointSurfaceDeltaM',
               'pathRays','pathMaxDeltaM','nearHallTriangles','farHallTriangles','treeLODTransitions')}))
    return checks


def build(job,item,data,native,tools,verified,c,env,invoke):
    o = tools['court']
    edition = 'WindStars-127K-Four-Courtyards'
    env['WS_EDITION'] = edition
    driver = job/'adapter/tools'
    driver.mkdir(parents=True)
    for key,b in o['files'].items():
        put(driver/key,b)
    recipes = job/'Recipes'
    recipes.mkdir()
    config = recipes/'batch.json'
    if o['custom']:
        put(config,(json.dumps(o['params'],ensure_ascii=False,indent=2)+'\n').encode())
    else:
        put(config,data[item['recipe']])
    for name in item['notices']:
        dest = job/name
        dest.parent.mkdir(exist_ok=True)
        put(dest,data[name])
    def blender(label,script,*args,opened=False):
        files = [str(job/(edition+'.blend'))] if opened else []
        invoke(label,[tools['blender'],'-b','--factory-startup','--disable-autoexec','--offline-mode',
            '-t','1',*files,'--python-exit-code','47','--python',str(driver/script),'--',*args])
    if native:
        invoke('pins',[sys.executable,'-I','-B',str(driver/'sources.py')])
        def js(tool,*args):
            invoke('-'.join([tool,*args]) if tool=='capture' else tool,
              [tools['node'],'--v8-pool-size=1','--max-old-space-size=480',str(driver/(tool+'.mjs')),*args])
        js('compose',str(config))
        js('native-cli')
        js('review')
        for v in o['params']['variants']:
            js('capture',v['name'])
        groups = verify_native(job,c,item,data,o)
        blender('build','courtyard.py','build')
        blender('reopen','courtyard.py','audit',opened=True)
        stats = parse(raw(job/(edition+'.audit.json')))
        need(stats['cleanProcessReopen'] and stats['artGate']=='ART_REVIEW' and not stats['productionChanges']
             and stats['blendSHA256']==sha(raw(job/(edition+'.blend'))) and stats['metersPerUnit']==1
             and not stats['missingImages'] and not stats['externalLibraries'], 'court-edit')
        if not o['custom']:
            past = parse(data['Metadata/checks.json'])['blender']
            keys = ('textureSHA256','sharedModels','stockBackups','editableMaterials','meshDataBlocks')
            need(all(stats[k]==past[k] for k in keys)
                 and [s['triangles'] for s in stats['scenes']]==[s['triangles'] for s in past['scenes']],
                 'court-lod-drift')
        need(check_host(c,o['scripts'],item)==(verified[0],o['proof']), 'court-host-drift')
    else:
        env['WS_WEB'] = str(job/'input')
        env['WS_COURT_BANK'] = sha(data[item['blend'][0]])
        put(job/'input/original.blend',data[item['blend'][0]])
        groups = []
        for name,b in data.items():
            if name.startswith('Metadata/'):
                put(job/'input'/Path(name).name,b)
        old = parse(data['Metadata/checks.json'])
        for v,s in zip(o['params']['variants'],old['receipts'],strict=True):
            name = v['name']
            (job/name).mkdir()
            for key,filename in [('recipe','g04.recipe.json'),('project','scene.project.json')]:
                n = name+'.'+key+'.json'
                put(job/name/filename,data['Forge/'+n])
                put(recipes/n,data['Forge/'+n])
            groups.append(dict(name=name,seed=v['seed'],density=v['density'],width=v['width'],margin=v['margin'],
              projectSHA256=s['editorSHA256'],recipeSHA256=s['recipeSHA256'],districtSHA256=s['districtSHA256'],
              instances=s['placed'],gate=s['nativeGate'],ground='archived',prefabReused='NOT RUN'))
        blender('restore','court-study.py','restore')
        need(sha(raw(job/'input/original.blend'))==env['WS_COURT_BANK'],'court-bank-drift')
    blender('inspection','court-study.py','inspect',opened=True)
    study = parse(raw(job/'inspection.json'))
    need(study['blendSHA256']==sha(raw(job/(edition+'.blend'))) and study['reopened'] and study['editable']
         and study['scope']=='review-only' and study['missing']==0 and study['reviewOnlyLighting'], 'court-check')
    for group,scene in zip(groups,study['scenes'],strict=True):
        need(group['name']==scene['name'] and group['instances']==scene['instances']
             and group['projectSHA256']==scene['projectSHA256'] and group['recipeSHA256']==scene['recipeSHA256']
             and group['districtSHA256']==scene['districtSHA256'], 'court-proof')
        if native:
            verified_layer, = [s for s in stats['scenes'] if s['name']==group['name']]
            need(scene['triangles']==verified_layer['triangles'] and verified_layer['editable']
                 and verified_layer['separateViewLayers'], 'court-lod')
        group.update(scene)
    return dict(id='court', originalForgeCompiled=native, studioInputsVerified=verified[1],
        sourceArchive=item['sha256'],paramsSHA256=sha(raw(config)),groups=groups,custom=o['custom'],
        nativeCommands=['applySceneBatch','makePrefab','placePrefab','validate','generate','scene-plan'] if native else [],
        editable='court/'+edition+'.blend',blendSHA256=study['blendSHA256'],reopened=True,
        summary={k:v for k,v in study.items() if k not in ('scenes','blendSHA256')},
        newTrackM=0,realTimeLightDelta=0,gameWrites=False,collisionDelta=0,worldEdited=False,
        studioBrowser='NOT RUN',studioAdmission='HOLD',device='NOT RUN',art='HOLD',registeredForRuntime=False)
