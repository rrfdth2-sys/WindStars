"""Offline copper adapter for catalog.py. Original M04-B and G04 stay read-only."""
import json
import os
from pathlib import Path
import re
import subprocess
import sys

# The catalog checks this file before loading it and supplies its validation helpers.
need, raw, sha, put, parse = api.need, api.raw, api.sha, api.put, api.parse


def source(code, spec):
    """Explicitly use the real command-line project. No simulated Studio download."""
    def change(original, before, after, count=1):
        need(original.count(before)==count, 'copper-upstream-version')
        return original.replace(before,after)
    if spec=='assemble.mjs':
        code = change(code, ",auth=read(join(job,'studio.json'))", "")
        code = change(code, "auth.projects[i].downloadSHA256", "meta.projectSHA256")
        code = change(code, 'studio-export.project.json', 'study.project.json',2)
        code = change(code, 'original Studio download + M04-B recipe', 'native G04 project + M04-B recipe')
        code = change(code, 'the downloaded studies', 'native G04 studies')
    if spec=='workshop.py':
        code = change(code, 'studio-export.project.json','study.project.json',2)
        code = change(code, 'embeddedStudioDownloads=True','embeddedStudioDownloads=False')
        code = change(code, 'templateVerifiedObjects=49',
                      "templateVerifiedObjects=49 if os.environ['WS_CU_MODE']=='native' else 0")
        code = change(code, "Path(os.environ['WS_MINE_TEMPLATE'])",
                      "Path(os.environ.get('WS_MINE_TEMPLATE',JOB/'input/original.blend'))")
    return code.encode()


def host(c, data, scripts):
    # Use upstream full-tree checks as well as the shared catalog's dependency locks.
    ref = parse(data['Checks/verification.json'])['sources']
    files = {'WS_FOUR':{**ref['originalModules'],**{n:h for n,(_,h) in c['hostFiles'].items()}},
             'WS_STUDIO':{'studio/forge/compile.ts':ref['studioCompilerSHA256']},
             'WS_WEB':ref['studioWeb'],'WS_FIELD':{'':ref['fieldSHA256']},
             'WS_MINE_TEMPLATE':{'':ref['templateSHA256']}}
    env, _ = api.verify_host_files(files,c)
    pins = scripts/'pins.py'
    item = next(v for v in c['packages'] if v['id']=='copper')
    need(sha(raw(pins))==item['upstream']['pins.py'], 'copper-pins-version')
    probe = 'import json,sys,runpy;print(json.dumps(runpy.run_path(sys.argv[1])["verify"]()))'
    result = subprocess.run([sys.executable,'-I','-B','-c',probe,str(pins)],timeout=40,cwd=api.ROOT,
            env=dict(api.environment(),**env,WS_JOB=str(api.ROOT)),stdin=subprocess.DEVNULL,capture_output=True)
    need(result.returncode==0 and parse(result.stdout)==ref, 'copper-host-version')
    # Two package files are already included in the Four source hash.
    count = ref['sourceFiles']+ref['studioInputs']+len(ref['studioWeb'])+2
    count += sum(p.startswith('node_modules/') for p in c['hostFiles'])
    return env, count


def plan(args, c, item, data):
    original = parse(data[item['recipe']])
    config = original
    if args.copper_variants is not None:
        config = parse(raw(Path(args.copper_variants).absolute(),8192))
    need(isinstance(config,dict) and set(config)=={'schema','variants'}
         and config['schema']==original['schema']=='windstars.copper-wall.batch.1','copper-schema')
    entries = config['variants']
    need(isinstance(entries,list) and 1<=len(entries)<=4,'copper-count')
    for v in entries:
        need(isinstance(v,dict) and set(v)=={'name','seed','density'},'copper-fields')
        need(isinstance(v['name'],str) and re.fullmatch('[a-z][a-z0-9-]{1,23}',v['name'])
             and v['name'] not in {'input','tools','forge','recipes','private','cache','registry','studio','runtime',
             'dist','release','publish','public','assets','web','vite-four','vite-studio','glb','android',
             'con','prn','aux','nul'} and not re.fullmatch('(com|lpt)[0-9]',v['name']), 'copper-name')
        need(type(v['seed']) is int and 1<=v['seed']<=2147483647, 'copper-seed')
        need(type(v['density']) in (int,float) and .58<=v['density']<=1.10, 'copper-density')
    for k in ('name','seed'):
        need(len({v[k] for v in entries})==len(entries),'copper-duplicate-'+k)
    custom = config!=original
    need(not custom or args.mode=='native', 'copper-survey-required')
    files = Path(os.environ.get('WS_COPPER_TOOLS',api.ROOT/'upstream'))
    need(files.is_absolute() and files.is_dir() and files.resolve()==files,'copper-tools-missing')
    locked = {}
    for title,h in item['upstream'].items():
        if args.mode!='native' and title!='workshop.py':
            continue
        b = raw(files/title)
        need(sha(b)==h,'copper-tool-version')
        locked[title] = source(b.decode('utf8'),title)
    for name,h in item['drivers'].items():
        if name=='copper.py':
            continue
        b = raw(api.ROOT/'tools'/name)
        need(sha(b)==h,'copper-driver-hash')
        locked[name] = b
    verified = host(c,data,files) if args.mode=='native' else ({},0)
    return dict(variants=entries,config=config,custom=custom,scripts=locked,root=files,host=verified)


def validate(job, item, data, options, native):
    presets = options['variants']
    assembly = parse(raw(job/'assembly.json'))
    support = parse(raw(job/'support.json'))
    ref = parse(data['Checks/verification.json'])
    review = parse(raw(job/'forge.json')) if native else ref['native']
    need(assembly['schema']=='windstars.copper-wall.1' and assembly['base']==api.BASE
         and assembly['template']==ref['sources']['templateSHA256'], 'copper-binding')
    need(sha(raw(job/'assembly.json'))==support['assemblySHA256'] and support['shellTriangles']==32046
         and not support['release'] and not review['release'], 'copper-wall')
    if not options['custom']:
        need(raw(job/'assembly.json')==data['Assembly/assembly.json']
             and support['cases']==parse(data['Assembly/support.json'])['cases']
             and review==ref['native'], 'copper-original-drift')
    if native:
        need(parse(raw(job/'pins.json'))==ref['sources'] and review['negativeRecipesRejected']==6
             and support['input']=='native G04 project + M04-B recipe', 'copper-native')
    docs = (assembly['cases'], support['cases'], review['jobs'])
    need(all(len(x)==len(presets) for x in docs), 'copper-total')
    need(len({case['rawSignature'] for case in docs[0]})==len(presets), 'copper-geometry')
    groups = []
    for v,a,s,m in zip(presets,*docs,strict=True):
        name = v['name']
        need(all(all(proof[k]==v[k] for k in v) for proof in (a,s,m)), 'copper-parameters')
        need(all(m[k] for k in ('nativeRelief','nativeValidate','nativeGenerate','nativeScenePlan'))
             and m['gate']=='NEEDS_GAME' and m['warnings']==['STUDY_PLAY_REQUIRED']
             and m['heldAssetCount']==2 and not m['heldUsed'], 'copper-admission')
        need(a['districtHash']==m['districtSHA256'] and a['projectHash']==m['projectData']
             and s['lightDelta']==s['collisionDelta']==0 and s['originalWallTriangles']==335
             and s['lamps']==1 and s['materialRamp']==[84,161,239]
             and a['lod']==[11,25] and s['nativeTransitions']==[0,1,2,2,1,1,0], 'copper-baseline')
        out = job/'Recipes'
        for key,title in [('project','study.project.json'),('g04','g04.recipe.json'),('recipe','wall.recipe.json')]:
            path = name+'.'+key+'.json'
            b = raw(job/name/title)
            if not options['custom']:
                need(data['Forge/'+path]==b, 'copper-original-project')
            put(out/path,b)
        need(sha(raw(job/name/'study.project.json'))==a['projectFile']==m['projectSHA256']
             and sha(raw(job/name/'wall.recipe.json'))==a['recipeHash']==m['recipeSHA256'], 'copper-project')
        need(parse(raw(job/name/'wall.recipe.json'))['sites']==[parse(raw(job/name/'g04.recipe.json'))],
             'copper-recipe')
        need(len(a['levels'])==len(s['levels'])==2, 'copper-lods')
        for lod,layer,stats in zip(('near','far'),a['levels'],s['levels'],strict=True):
            need(layer['stats']==stats and stats['name']==lod and len(layer['rows'])==stats['meshes']
                 and stats['floating']==0 and stats['connected']==stats['solidComponents']
                 and stats['wallKeyedPosts']==2 and stats['lanterns']==1 and stats['walkwayMarginM']>0
                 and stats['inlayMaxErrorM']<.000001, 'copper-support')
        groups.append(dict(**v, projectSHA256=m['projectSHA256'], recipeSHA256=m['recipeSHA256'],
            districtSHA256=m['districtSHA256'], geometrySHA256=a['rawSignature'], crystals=s['nearCrystals'],
            levels=s['levels'], gate=m['gate'], unusedHeldModels=m['heldAssetCount']))
    return groups, support['assemblySHA256']


def build(job,item,data,native,tools,verified,c,env,invoke):
    options = tools['copper']
    params = options['config']
    sourcefile = job/'input/seeds.json'
    b = (json.dumps(params,ensure_ascii=False,indent=2)+'\n').encode() if options['custom'] else data[item['recipe']]
    put(sourcefile,b)
    (job/'Recipes').mkdir()
    put(job/'Recipes/seeds.json',b)
    for name,code in options['scripts'].items():
        put(job/'tools'/name,code)
    env['WS_CU_MODE'] = 'native' if native else 'blender'
    if native:
        invoke('pins',[sys.executable,'-I','-B','tools/pins.py'])
        node = [tools['node'],'--max-old-space-size=520','--v8-pool-size=1']
        invoke('forge',node+['tools/forge.mjs',str(sourcefile)])
        invoke('assemble',node+['tools/assemble.mjs'])
    else:
        env['WS_CU_BANK_SHA256'] = sha(data[item['blend'][0]])
        put(job/'input/original.blend',data[item['blend'][0]])
        for n in ('assembly.json','support.json'):
            put(job/n,data['Assembly/'+n])
        for spec in options['variants']:
            name = spec['name']
            (job/name).mkdir()
            for k,f in [('project','study.project.json'),('recipe','wall.recipe.json'),('g04','g04.recipe.json')]:
                put(job/name/f,data['Forge/'+name+'.'+k+'.json'])
    groups, assembly = validate(job,item,data,options,native)
    for step in ('build','audit'):
        invoke(step,[tools['blender'],'-b','--factory-startup','--disable-autoexec','--offline-mode',
                     '-t','1','--python-exit-code','47','--python',str(job/'tools/copper-edit.py'),'--',step])
    edit = parse(raw(job/'WindStars-Copper-Wall.audit.json'))
    blend = job/'WindStars-Copper-Wall.blend'
    need(edit['reopened'] and edit['editable'] and not edit['usesExternalAssets'] and edit['materialCount']==1
         and edit['blendSHA256']==sha(raw(blend)) and edit['assetCollections']==2*len(groups)
         and edit['templateVerifiedObjects']==(49 if native else 0) and not edit['embeddedStudioDownloads']
         and edit['embeddedRecipes'] and edit['metric'] and edit['gamePointLightsAdded']==0, 'copper-reopen')
    need(len(edit['levels'])==2*len(groups), 'copper-view-count')
    for v in groups:
        for s in v['levels']:
            level, = [x for x in edit['levels'] if x['name']==v['name'] and x['level']==s['name']]
            need(level['meshes']==s['meshes'] and level['triangles']==s['triangles']
                 and level['referenceTriangles']==335 and level['maxSpatialErrorM']<.00003
                 and level['maxColorError']<.000002, 'copper-editable')
    for step in ('export','readback'):
        invoke('glb-'+step,[tools['blender'],'-b','--factory-startup','--disable-autoexec','--offline-mode',
               '-t','1','--python-exit-code','47','--python',str(job/'tools/copper-glb.py'),'--',step])
    proof = parse(raw(job/'GLB/readback.json'))
    need(proof['identicalGLBs']==proof['actualImports']==len(proof['levels'])==len(groups)*2, 'copper-repeats')
    for v in groups:
        v['exports'] = []
        for s in v['levels']:
            name,level = v['name'],s['name']
            entry, = [q for q in proof['levels'] if q['name']==name and q['level']==level]
            b = raw(job/'GLB'/f'{name}-{level}.glb')
            need(entry['seed']==v['seed'] and entry['triangles']==s['triangles'] and entry['nodes']==s['meshes']
                 and entry['independentImport'] and entry['cornerDataPreserved'] and entry['originalRampRecorded']
                 and entry['externalFiles']==entry['referenceFaces']==0 and entry['sha256']==sha(b)
                 and entry['bytes']==len(b), 'copper-readback')
            v['exports'].append(entry)
    if native:
        need(host(c,data,options['root'])==verified,'copper-host-drift')
    return dict(id='copper', originalForgeCompiled=native, hostFilesVerified=verified[1],
        nativeCommands=['compileRelief','forgeRelief','validate','generate','scene-plan'] if native else [],
        custom=options['custom'], paramsSHA256=sha(raw(sourcefile)), assemblySHA256=assembly,
        verifiedAnchor=True, groups=groups, identicalGLBs=proof['identicalGLBs'],
        editable='copper/'+blend.name, reopened=True,
        blender=edit['version'], blendSHA256=edit['blendSHA256'], sharedMaterials=edit['materialCount'],
        sharedModelKeys=edit['sharedModelKeys'], layerChecks=edit['levels'], collisionDelta=0, newTrackM=0,
        realTimeLightDelta=0, gameWrites=False, studioBrowser='NOT RUN', productionApproval=False, art='HOLD')
