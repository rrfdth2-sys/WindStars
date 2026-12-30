"""Offline M04-D / Brook adapter for the existing review catalog. No registry or game access."""
import json
from pathlib import Path
import re

need,raw,parse,put,sha = api.need,api.raw,api.parse,api.put,api.sha


def plan(args,c,item,data):
    defaults = parse(data[item['recipe']])
    params = defaults if args.stag_variants is None else parse(raw(Path(args.stag_variants).absolute(),8192))
    need(type(params) is dict and set(params)==set(defaults) and
         all(params[k]==defaults[k] for k in ('schema','scope','template')),'stag-schema')
    variants = params['variants']
    need(type(variants) is list and 1<=len(variants)<=4,'stag-count')
    seen = set()
    for v in variants:
        need(type(v) is dict and set(v)=={'id','frame'},'stag-fields')
        label = v['id']
        need(isinstance(label,str) and re.fullmatch('[a-z][a-z0-9-]{0,19}',label) and
             label not in ('public','runtime','publish','release','registry','batch','studio'),'stag-id')
        need(label not in seen,'stag-duplicate-id')
        seen.add(label)
        need(type(v['frame']) is int and 1<=v['frame']<=114,'stag-frame')
    scripts = {}
    for key,h in item['drivers'].items():
        content = raw(api.ROOT/'tools'/key)
        need(sha(content)==h,'stag-driver')
        scripts[key] = content
    host = api.verify_host_files({'WS_FORGE':item['host']},c) if args.mode=='native' else ({},0)
    return dict(host=host,scripts=scripts,params=params,custom=params!=defaults)


def build(job,item,data,native,tools,host,c,env,invoke):
    o=tools['stag']
    inp=job/'input'
    kit=job/'tools'
    recipes=job/'Recipes'
    recipes.mkdir()
    for name,b in o['scripts'].items():
        put(kit/name,b)
    for name,b in data.items():
        if name.startswith('source/') and name!='source/geometry.bin':
            put(inp/Path(name).name,b)
    def save(n,value):
        put(recipes/n,(json.dumps(value,indent=2,ensure_ascii=False,allow_nan=False)+'\n').encode())
    save('batch.json',o['params'])
    for row in o['params']['variants']:
        save(row['id']+'.json',{**o['params'],'variants':[row]})
    def node(mode,out):
        invoke(mode,[tools['node'],'--v8-pool-size=1','--max-old-space-size=320',
              str(kit/'stag-native.mjs'),mode,str(inp),str(out)])
    probe=None
    if native:
        node('capture',job/'native')
        bank=raw(job/'native/geometry.bin')
        probe=parse(raw(job/'native/probe.json'))
        need(bank==data['source/geometry.bin'] and probe['sha256']==sha(bank) and
             probe['frames']==114 and probe['hoofSamples']==4 and probe==parse(data['source/probe.json'])
             and raw(job/'native/poses.json')==data['source/poses.json'],'stag-source')
    else:
        bank=data['source/geometry.bin']
    put(inp/'geometry.bin',bank)
    blend=job/item['output']
    for step in ('build','inspect'):
        args=[tools['blender'],'-b','--factory-startup','--offline-mode','--disable-autoexec','-t','1']
        if step=='inspect':
            args.append(str(blend))
        invoke(step,args+['--python-exit-code','47','--python',str(kit/'stag-blender.py'),'--',step])
    s=parse(raw(job/'inspection.json'))
    need(s['reopened'] and s['editable'] and s['materialMeshAndPoseUndo'] and
         s['externalLibraries']==0 and s['blendSHA256']==sha(raw(blend)) and s['sharedMaterial']
         and s['nearTriangles']==626 and s['farTriangles']==250 and s['actionFrames']==114
         and s['farStatic'] and s['sourceStreamsVerified']==16 and s['maxHoofErrorM']<2e-5,
         'stag-inspection')
    files={}
    for row,case in zip(o['params']['variants'],s['variants'],strict=True):
        need(all(row[k]==case[k] for k in row) and case['maxPoseDelta']<3e-6,'stag-pose')
        for level in ('near','far'):
            n=row['id']+'-'+level+'.glb'
            files[n]=sha(raw(job/'Export'/n))
            need(files[n]==case['glb'][level],'stag-export')
    checked=None
    if native:
        node('verify',job)
        check=parse(raw(job/'gltf-check.json'))
        need({entry['name'] for entry in check['files']}==set(files),'stag-glb-check')
        checked={'loader':check['loader'],'count':len(files),
                 'maxDelta':max(entry['transformError'] for entry in check['files'])}
        need(host==api.verify_host_files({'WS_FORGE':item['host']},c),'stag-host-drift')
    need(sha(raw(inp/'geometry.bin'))==item['pins']['source/geometry.bin'],'stag-input-drift')
    return dict(id='stag',authoringEntry='M04 dressBrook / pose' if native else 'verified M04 capture',
        nativeProbe=probe,inputsVerified=host[1],custom=o['custom'],recipeSHA256=sha(raw(recipes/'batch.json')),
        editable='stag/'+blend.name,inspection=s,glb=files,glbImport=checked if native else 'NOT RUN',
        gameFar='original static drinking silhouette',sourceArchive=item['sha256'],originalForgeCompiled=False,
        studioAdmission='HOLD',studioBrowser='NOT RUN',art='HOLD',device='NOT RUN',
        worldEdited=False,collisionDelta=0,realTimeLightDelta=0,newTrackM=0,registeredForRuntime=False)
