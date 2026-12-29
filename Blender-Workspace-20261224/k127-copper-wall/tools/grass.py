"""Build the private, read-only source -> E10-B candidate -> Forge review experiment."""
from pathlib import Path
import hashlib
import json
import os
import subprocess
import sys
import zipfile

HERE=Path(__file__).resolve().parent
BASE='63de75b59f15aaf1cebbc80daa60313360e010ab'
HOST='27233de691835c4131bd32ef6d3c21218dd9d98c'
SOURCE='Grass_Common_Short'
MODEL='Grass_Windswept_01'
LICENSE='License_Standard.txt'
LICENSE_SHA='120710e542c3ebaf83856c4eb55b4a1e680593b39302eba7fdc5d942dfe78c58'
ARCHIVE_SHA='e471872c817bb65187d7a7e6e4e6bdd5eb14b0d964e5e2e8504de04ec00613ec'
EDITOR='WindStars-Grass-Edit.blend'
NATIVE='Grass-Windswept-E10B.zip'
FOUR,E10,NATURE,JOB=(Path(os.environ[key]).resolve() for key in ('WS_FOUR','WS_E10','WS_NATURE','WS_GRASS'))
PINS={
    "four": {
        "src/resources/e09-data.json": "bc24e6d8efb77fa014834a648c67253ec21f6e650cde25c221b460d6dd6743c1",
        "src/resources/registry.ts": "c21d61b2c0c1dc759a42ec8f5a98cd96329ed032d488f7fca15fddb2b0029ea2",
        "studio/forge/objects.ts": "091bd76dd6085621016574b112abf995fbcec1e98e5674a54d3c7e7dd0261d0f",
        "studio/forge/scenes.ts": "94e6a0f10c1ec2a1564b13be550a2f7f783eb0772fe331675e4b295e7da405b5",
        "studio/forge/scatter.ts": "a5a19072ad7f5794b5a8864770042a2ab2b47b1df7ea57a2b46b4804cecab6ad",
        "studio/forge/compile.ts": "297e305e5eb8e13adea558eccea756dfaca1c567e2f7e6ff28d339c997e7844b",
        "studio/forge/validate.ts": "227f6f88374723e2760d9f27f74464bf6717ec261ff6b54cda859deff8984e0d",
        "studio/forge/terrain.ts": "425aac7fc3356cee9612065adcf709dadb19e9e6279447e53c33b2496c4a709b",
        "src/cartography/region.ts":"91af1b6fc9759cb39e4ec1ccc556997e43d4680b07842ef06145fa5a38cbfdfc",
        "studio/examples/g04-host-recipes.json": "68e8353893effe49b4c273f66b97617d2bc9f6ff8afd50fcd9383c082c6dc82a"
    },
    "intake": {
        "tools/e10b-incremental.py": "a53365d4f3ebb5b6a646172aadf21a9983e27fe0bd7e55ec197ae1fd620c75e9",
        "tools/e10b-query.mjs": "fcf6d50524efdfd2607739a5249681c008488700070077c7abe66c530873d2bc",
        "tools/e10b-normalize.py": "25f741478368f8e518b9f83d376a232f758dd25b51d1b5b53533568b24c796dd",
        "tools/e10b-intake.py": "cc99355f6a984c0b2ddd8987b544b3c5afa6acdd8cf93c766c721bb54fafde68",
        "tools/e10b-pins.json": "c8390782333425eb587daf5df474b343376072ccecdcc0720590e81094d1e463",
        "tools/e10b-glb.py":"19bec849b9b9decdc80d48cf1044e89ad273a58fe5d33001391ddc58708e1ea1",
        "tools/e10b-bridge.mjs": "0e5163f464d3e53187cc8417796ea6d1022b2cab5d1ad077fa074b5b291b7bea"
    }
}

def read(p):
    return json.loads(p.read_bytes())

def sha(b):
    return hashlib.sha256(b).hexdigest()

def check_sources():
    assert __debug__
    for name,folder in [('four',FOUR),('intake',E10)]:
        assert folder!=JOB and folder not in JOB.parents
        for key,value in PINS[name].items():
            p=folder/key
            assert not p.is_symlink() and sha(p.read_bytes())==value,key
    assert sha(NATURE.read_bytes())==ARCHIVE_SHA
    catalog=read(FOUR/'src/resources/e09-data.json')['nature']
    assert catalog['pin']['sha256']==ARCHIVE_SHA and catalog['license']=='CC0-1.0'
    raw,=[m for m in catalog['models'] if m['name']==SOURCE]
    assert raw['approved'] is False and raw['triangles']==155
    return catalog,raw

def save(p,v):
    with p.open('x',encoding='utf8') as f:
        json.dump(v,f,indent=2,ensure_ascii=False)
        f.write('\n')

def source(catalog,raw):
    JOB.mkdir(mode=0o700)
    (JOB/'cache').mkdir(mode=0o700)
    folder=JOB/'original'
    folder.mkdir(mode=0o700)
    keys=[SOURCE+'.gltf',*raw['dependencies']]
    assert sorted(keys)==['Grass.png',SOURCE+'.bin',SOURCE+'.gltf']
    inputs={}
    with zipfile.ZipFile(NATURE) as z:
        for name in [*keys,LICENSE]:
            loc=name if name==LICENSE else 'glTF/'+name
            assert z.namelist().count(loc)==1
            b=z.read(loc)
            expected=LICENSE_SHA if name==LICENSE else catalog['files'][name]['sha256']
            assert sha(b)==expected and len(b)<65000
            with (folder/name).open('xb') as f:f.write(b)
            inputs[name]=expected
    save(JOB/'source.json',dict(base=BASE,importer=HOST,source=SOURCE,sourceArchive=ARCHIVE_SHA,
        approved=False,license=catalog['license'],sourceFiles=inputs,originalTriangles=155))
    print('SOURCE PASS',SOURCE,flush=True)

def blender(stage,opened=None):
    executable=os.environ.get('WS_BLENDER','blender')
    args=[executable,'-b','--factory-startup','--disable-autoexec','--offline-mode','-t','1']
    if opened:args.append(str(JOB/opened))
    args.extend(['--python-exit-code','53','--python',str(HERE/'grass-blender.py'),'--',stage])
    subprocess.run(args,cwd=JOB,check=True,stdin=subprocess.DEVNULL)

def node(script,*args):
    subprocess.run([os.environ.get('WS_NODE','node'),'--max-old-space-size=510','--v8-pool-size=1',
                    str(HERE/script),*map(str,args)],cwd=JOB,check=True,stdin=subprocess.DEVNULL)

def encode(data):
    return (json.dumps(data,sort_keys=True,ensure_ascii=False,separators=(',',':'))+'\n').encode()

def archive(path,parts):
    assert all('..' not in k and not k.startswith('/') for k in parts)
    with zipfile.ZipFile(path,'x') as z:
        for key,b in sorted(parts.items()):
            item=zipfile.ZipInfo(key,(2026,12,29,0,0,0))
            item.compress_type=zipfile.ZIP_DEFLATED
            item.external_attr=0o100600<<16
            z.writestr(item,b)
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None and z.namelist()==sorted(parts)
        assert all(z.read(k)==v for k,v in parts.items())

def register(catalog):
    proof=read(JOB/'reopen.json')
    changed=read(JOB/'edit.json')
    assert proof['glbReimported'] and proof['meshAndUV']==changed['after']!=changed['before']
    assert proof['editBlend']==sha((JOB/EDITOR).read_bytes())
    file=MODEL+'.glb'
    glb=(JOB/file).read_bytes()
    assert proof['rawExport']==sha(glb)==changed['rawExport']
    lic=(JOB/'original'/LICENSE).read_bytes()
    assert sha(lic)==LICENSE_SHA
    source=dict(namespace='ws-review',pack='wind-grass',author='Quaternius',
        url=catalog['pin']['url'],license='CC0-1.0',licensePath=LICENSE,licenseSha256=LICENSE_SHA)
    extra=dict(originalId='qtn:nature:'+SOURCE,originalArchive=ARCHIVE_SHA,
        authorCredit='Quaternius original CC0 model only. WindStars local vertex edit for technical review.',
        sourceSHA256=changed['sourceSHA256'],exportSHA256=sha(glb),blenderSHA256=proof['editBlend'],
        meshChanged=True,licenceEvidence=LICENSE_SHA,runtimeApproved=False)
    spec={'schema':'windstars.e10b.pack.1','source':source,
          'assets':[dict(key=MODEL,path=file,sha256=sha(glb),dependencies=[])]}
    raw=JOB/'original'
    deps=[dict(uri=n,sha256=sha((raw/n).read_bytes()),bytes=(raw/n).stat().st_size)
        for n in ['Grass.png',SOURCE+'.bin']]
    parent={'schema':'windstars.e10b.pack.1','source':{**source,'namespace':'qtn','pack':'nature'},
            'assets':[dict(key=SOURCE,path=SOURCE+'.gltf',sha256=changed['sourceSHA256'],dependencies=deps)]}
    raw_items={n:(raw/n).read_bytes() for n in [LICENSE,SOURCE+'.gltf',SOURCE+'.bin','Grass.png']}
    parent_items={**raw_items,'e10b.manifest.json':encode(parent)}
    candidate={file:glb,LICENSE:lic,'e10b.manifest.json':encode(spec),'adaptation.json':encode(extra)}
    def fresh(p,parts):
        if p.exists():
            assert p.is_file() and not p.is_symlink()
            with zipfile.ZipFile(p) as z:
                assert z.namelist()==sorted(parts) and all(z.read(k)==v for k,v in parts.items())
        else:archive(p,parts)
    fresh(JOB/'reference.zip',parent_items)
    fresh(JOB/NATIVE,candidate)
    node('grass-register.mjs')

def review():
    model=read(JOB/'registered.json')['candidate']
    params=dict(schema='windstars.grass-review.1',template='forest_trail',
        id=model['id'],fingerprint=model['fingerprint'],geometrySHA256=model['geometry'],runtimeApproved=False,
        variants=read(Path(os.environ.get('WS_GRASS_VARIANTS',HERE/'grass-variants.json'))))
    requested=params['variants']
    assert isinstance(requested,list) and len(requested)==2
    assert [v['name'] for v in requested]==['brook','glade']
    assert all(set(v)=={'name','seed','count','scale'} for v in requested)
    assert requested[0]['seed']!=requested[1]['seed']
    config=JOB/'review-inputs.json'
    if config.exists():
        assert read(config)==params
    else:
        save(config,params)
    results=[]
    for variant in params['variants']:
        key=variant['name']
        node('grass-batch.mjs',key,'build')
        d=read(JOB/key/'review-only.json')
        assert d['technicalOnly'] and not d['gameExport'] and d['source']==model['id']
        results.append(d)
    a,b=results
    assert a['modelSHA256']==b['modelSHA256']
    assert a['fingerprint']==b['fingerprint']==model['fingerprint']
    assert a['districtHash']!=b['districtHash'] and a['placements']!=b['placements']

def verify():
    results=[]
    for item in read(JOB/'review-inputs.json')['variants']:
        key=item['name']
        assert key in ('brook','glade')
        folder=JOB/key
        saved=folder/('WindStars-Grass-'+str(item['seed'])+'.blend')
        node('grass-batch.mjs',key,'audit')
        def scene(stage,opened=False):
            args=[os.environ.get('WS_BLENDER','blender'),'-b','--factory-startup','--disable-autoexec','--offline-mode','-t','1']
            if opened:args.append(str(saved))
            args.extend(['--python-exit-code','54','--python',str(HERE/'grass-scenes.py'),'--',stage,key])
            subprocess.run(args,cwd=JOB,check=True,stdin=subprocess.DEVNULL)
        scene('build')
        scene('audit',True)
        if '--stills' in sys.argv:
            scene('still',True)
        result=read(folder/'reopened.json')
        assert result['seed']==item['seed'] and result['instanceCount']==item['count']
        assert sha(saved.read_bytes())==result['blendSHA256']
        results.append(result)
    assert len(results)==2
    a,b=results
    assert a['seed']!=b['seed'] and a['blendSHA256']!=b['blendSHA256']
    assert all(a[k]==b[k] for k in ('id','fingerprint','geometrySHA256','modelSHA256','texture'))
    save(JOB/'verified.json',dict(nativePrefab=True,recreatedFromSeed=True,independentImport=True,
        gameAdmission='HOLD',productionExport=False,variants=results))

def package():
    output=Path(os.environ.get('WS_GRASS_ZIP',str(JOB/'WindStars-Forge-Grass-Editable.zip')))
    assert output.is_absolute() and output.parent.is_dir() and not output.is_symlink() and not output.exists()
    output=output.resolve()
    assert output.suffix=='.zip' and all(x not in output.parents for x in (FOUR,E10))
    members={}
    def add(rel,key,h=None):
        path=JOB/rel
        assert path.is_file() and not path.is_symlink() and path.resolve().is_relative_to(JOB)
        assert key not in members
        blob=path.read_bytes()
        if h is not None:assert sha(blob)==h,key
        members[key]=blob
    source=read(JOB/'source.json')
    edit=read(JOB/'edit.json')
    reopen=read(JOB/'reopen.json')
    proof=read(JOB/'registered.json')
    recipe=read(JOB/'review-inputs.json')
    verified=read(JOB/'verified.json')
    rec=proof['candidate']
    assert rec['fingerprint']!=proof['baseline']['fingerprint'] and rec['geometry']!=proof['baseline']['geometry']
    assert rec['source']==edit['rawExport']==reopen['rawExport']
    assert reopen['meshAndUV']==edit['after'] and reopen['reopened'] and reopen['glbReimported']
    assert recipe['id']==rec['id'] and recipe['fingerprint']==rec['fingerprint']
    assert not recipe['runtimeApproved'] and verified['gameAdmission']=='HOLD' and not verified['productionExport']
    assert proof['secondRegistry'] and proof['unchangedReused']==1 and not proof['runtimeNewApproved']
    assert proof['indexSHA256']==sha((JOB/'registry/index.json').read_bytes())
    assert proof['independentIndexSHA256']==sha((JOB/'independent-registry/index.json').read_bytes())
    for name,checksum in source['sourceFiles'].items():
        assert name in [SOURCE+'.gltf',SOURCE+'.bin','Grass.png',LICENSE]
        add('original/'+name,'Source-CC0/'+name,checksum)
    add(EDITOR,'Edit/'+EDITOR,edit['editBlend'])
    add(MODEL+'.glb','Export/'+MODEL+'.glb',rec['source'])
    add(NATIVE,'Forge/'+NATIVE,read(JOB/'imported.receipt.json')['archiveSha256'])
    with zipfile.ZipFile(JOB/NATIVE) as z:
        assert z.read(MODEL+'.glb')==members['Export/'+MODEL+'.glb']
        assert sha(z.read(LICENSE))==LICENSE_SHA
        assert json.loads(z.read('adaptation.json'))['blenderSHA256']==edit['editBlend']
    add('review-inputs.json','Forge/review-inputs.json')
    members['Forge/variants.json']=encode(recipe['variants'])
    add('brook/from-e10b.glb','Export/From-E10B.glb',verified['variants'][0]['modelSHA256'])
    assert members['Export/From-E10B.glb']==(JOB/'glade/from-e10b.glb').read_bytes()
    for conf,trial in zip(recipe['variants'],verified['variants'],strict=True):
        key=conf['name']
        assert key in ('brook','glade') and conf['seed']==trial['seed']
        assert trial['fingerprint']==rec['fingerprint'] and trial['geometrySHA256']==rec['geometry']
        assert not trial['floatingIslands'] and trial['rootIntersections']==conf['count']*9
        assert trial['independentReopen'] and not trial['runtimeApproved']
        assert trial['submittedTriangles']==conf['count']*rec['triangles']
        directory='Review/'+str(conf['seed'])+'/'
        scene='WindStars-Grass-'+str(conf['seed'])+'.blend'
        add(key+'/'+scene,directory+scene,trial['blendSHA256'])
        for n in ('review-only.json','native-export.json','reopened.json'):
            add(key+'/'+n,directory+n)
        if '--stills' in sys.argv:
            add(key+'/study.png',directory+'study.png')
        record=read(JOB/key/'review-only.json')
        assert record['hostSeed']==conf['seed'] and record['technicalOnly'] and not record['gameExport']
        assert record['productionRegistryBlocked'] and record['unmodifiedNativeProject']
        assert all(x['model']==rec['id'] and not x['solid'] for x in record['placements'])
    for n in ('source','edit','reopen','registered','verified','parent.receipt','imported.receipt',
              'repeated.receipt','repeat.receipt'):
        add(n+'.json','Checks/'+n+'.json')
    if 'WS_GRASS_WITNESS' in os.environ:
        witness=Path(os.environ['WS_GRASS_WITNESS']).resolve(strict=True)
        alternate=read(witness/'edit.json')
        assert sha((witness/(MODEL+'.glb')).read_bytes())==edit['rawExport']
        assert alternate['savedMeshInputSHA256']==edit['editBlend']
        assert all(alternate[k]==edit[k] for k in ('before','after','rawExport','originalAttributes'))
        assert read(witness/'reopen.json')['meshAndUV']==edit['after']
        members['Checks/direct-blend-input.json']=encode(alternate)
    members['README.zh-CN.txt']=(HERE.parent/'GRASS.md').read_bytes()
    for k in ['grass.py','grass-blender.py','grass-register.mjs','grass-batch.mjs','grass-scenes.py','grass-variants.json']:
        members['Tools/tools/'+k]=(HERE/k).read_bytes()
    members['Tools/GRASS.md']=members['README.zh-CN.txt']
    members['SHA256SUMS.txt']=''.join(sha(b)+'  '+k+'\n' for k,b in sorted(members.items())).encode()
    archive(output,members)
    print('GRASS PACKAGE PASS',len(members),output.stat().st_size,sha(output.read_bytes()))

def main():
    if not __debug__:
        raise SystemExit('Enable assertions')
    stage=sys.argv[1]
    assert stage in ('source','edit','reopen','register','review','verify','package','all')
    os.umask(0o077)
    assert not Path(os.environ['WS_GRASS']).is_symlink()
    assert JOB.parent.is_dir() and JOB not in (NATURE,FOUR,E10)
    for key in ('WS_GRASS_EDIT','WS_GRASS_VARIANTS'):
        if key in os.environ:
            p=Path(os.environ[key])
            assert p.is_absolute() and p.is_file() and not p.is_symlink() and JOB not in p.resolve().parents
    inputs=check_sources()
    if stage in ('source','all'):
        source(*inputs)
    assert JOB.is_dir() and not (JOB/'cache').is_symlink()
    wd=JOB/'cache'
    os.environ.update(WS_GRASS=str(JOB),WS_FOUR=str(FOUR),WS_E10=str(E10),PYTHON=sys.executable,
        TMPDIR=str(wd),TMP=str(wd),TEMP=str(wd),XDG_CACHE_HOME=str(wd),PYTHONDONTWRITEBYTECODE='1',
        BLENDER_USER_CONFIG=str(wd/'config'),BLENDER_USER_SCRIPTS=str(wd/'scripts'),GOMAXPROCS='1',
        OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',MKL_NUM_THREADS='1',UV_THREADPOOL_SIZE='1',LP_NUM_THREADS='1')
    if stage in ('edit','all'):
        blender('edit')
    if stage in ('reopen','all'):
        blender('reopen',EDITOR)
    if stage in ('register','all'):
        register(inputs[0])
    if stage in ('review','all'):
        review()
    if stage in ('verify','all'):
        verify()
    if stage in ('package','all'):
        package()
    for name,key in read(JOB/'source.json')['sourceFiles'].items():
        assert sha((JOB/'original'/name).read_bytes())==key
    check_sources()


if __name__=='__main__':
    main()
