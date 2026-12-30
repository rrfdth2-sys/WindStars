"""Read-only comparison of court defaults, the supplied width study and ZIP-only recovery."""
import argparse
import ast
import json
from pathlib import Path
import re
import runpy

if not __debug__:
    raise RuntimeError('Assertions required')
root = Path(__file__).resolve(strict=True).parent.parent
catalog = runpy.run_path(str(root/'tools/catalog.py'))
read, sha, parse = (catalog[k] for k in ('raw','sha','parse'))
cfg,index = catalog['catalog']()
item = index['court']
ap = argparse.ArgumentParser()
ap.add_argument('--source', type=Path, required=True)
ap.add_argument('jobs',nargs=3,metavar='BATCH')
args = ap.parse_args()
assert len(set(args.jobs))==3
archive = args.source.absolute()/item['archive']
data,meta = catalog['audit'](archive,item,cfg)
sample = read(root/'tools/court-example.json')


def study_driver(b):
    # A fix limited to the ZIP-only restore function need not invalidate previous
    # native captures. Bound all executed code outside that function by AST.
    m = ast.parse(b)
    m.body = [node for node in m.body if not (isinstance(node,ast.FunctionDef) and node.name=='restore')]
    return sha(ast.dump(m).encode())


def batch(batch_id,mode,changed):
    assert re.fullmatch('review-[a-z0-9][a-z0-9-]{0,29}',batch_id)
    base = root/'review-jobs'/batch_id
    proof = parse(read(base/'receipt.json'))
    assert proof['base']==cfg['base'] and proof['scope']=='review-only' and proof['audit']==[meta]
    assert proof['mode']==mode and proof['batch']==batch_id and proof['sourcesUnchanged']
    assert not proof['publish'] and not proof['approved'] and proof['gamePlacement']=='NOT RUN'
    r, = proof['result']
    assert r['id']=='court' and r['originalForgeCompiled']==(mode=='native') and r['custom']==changed
    assert r['reopened'] and r['summary']['vertexAndSocketUndo'] and r['sourceArchive']==item['sha256']
    assert r['newTrackM']==r['realTimeLightDelta']==r['collisionDelta']==0
    assert not r['gameWrites'] and not r['worldEdited'] and not r['registeredForRuntime']
    folder = base/'court'
    tools = folder/'adapter/tools'
    for name,h in item['upstream'].items():
        if mode=='native' or name in ('courtyard.py','pigments.py'):
            assert sha(read(tools/name))==h
    driver = read(tools/'court-study.py')
    if mode=='blender':
        assert sha(driver)==item['drivers']['court-study.py'] and proof['catalogSHA256']==catalog['LOCK']
        assert read(folder/'input/original.blend')==data[item['blend'][0]] and not (folder/'sources.json').exists()
    assert study_driver(driver)==study_driver(read(root/'tools/court-study.py'))
    assert sha(read(folder/item['blend'][0]))==r['blendSHA256']
    assert read(folder/'Recipes/batch.json')==(sample if changed else data[item['recipe']])
    assert sha(read(folder/'Recipes/batch.json'))==r['paramsSHA256']
    for name in item['notices']:
        assert read(folder/name)==data[name]
    inspection = parse(read(folder/'inspection.json'))
    assert inspection['blendSHA256']==r['blendSHA256']
    assert all(inspection[k]==v for k,v in r['summary'].items())
    for group,sc in zip(r['groups'],inspection['scenes'],strict=True):
        assert group['gate']=='NEEDS_GAME' and all(group[k]==v for k,v in sc.items())
        for typ in ('project','recipe'):
            part = group['name']+'.'+typ+'.json'
            b = read(folder/'Recipes'/part)
            assert sha(b)==group[typ+'SHA256'] and changed==(b!=data['Forge/'+part])
    result = dict(mode=mode,catalogSHA256=proof['catalogSHA256'],paramsSHA256=r['paramsSHA256'],
       blendSHA256=r['blendSHA256'],inspectionToolSHA256=sha(driver),custom=changed,
       hostFiles=r['studioInputsVerified'],reopened=True)
    return folder,r,result


(a,default,d),(b,example,e),(c,back,f) = [
    batch(name,mode,v) for name,mode,v in zip(args.jobs,['native','native','blender'],[False,True,False],strict=True)]
assert default['summary']==example['summary']==back['summary']
assert read(a/'sources.json')==read(b/'sources.json')
refs = parse(data['Metadata/checks.json'])
assert default['summary']['packedImages']==refs['blender']['packedImages']
assert default['summary']['materials']==refs['blender']['editableMaterials']
results = []
for old,new,recovered,ref in zip(default['groups'],example['groups'],back['groups'],refs['receipts'],strict=True):
    name = old['name']
    assert name==new['name']==recovered['name']==ref['name']
    assert old['triangles']==new['triangles']==recovered['triangles']==ref['triangles']
    assert old['instances']==new['instances']==recovered['instances']==ref['placed']
    assert old['districtSHA256']==ref['districtSHA256']
    for key in ('recipeSHA256','projectSHA256','districtSHA256','meshPlacementSHA256','width'):
        assert old[key]==recovered[key] and old[key]!=new[key]
    for key in ('density','seed','margin'):
        assert old[key]==new[key]==recovered[key]
    docs = []
    counts = []
    for job,result in ((a,old),(b,new)):
        src = read(job/name/'geometry.json')
        assert sha(src)==result['geometrySHA256']
        doc = parse(src)
        assert doc['way']['width']==result['width']
        assert result['prefabReused'] and result['handEditsProtected']
        assert result['minimumSampledRoadGapM']>result['margin'] and result['restampMaxDeltaM']<=.0011
        docs.append(doc)
        counts.append(parse(read(job/name/'physics.json'))['candidateWorldColliders'])
    x,y = docs
    assert counts[0]==counts[1]
    assert set(x)==set(y) and {k for k in x if x[k]!=y[k]}=={'projectSHA256','districtSHA256','paving','way'}
    assert {**x['way'],'width':new['width']}==y['way']
    strips = list(zip(x['paving'],y['paving'],strict=True))
    assert strips and all(u['vertices']!=v['vertices'] and u['index']==v['index']
                          and u['material']==v['material'] for u,v in strips)
    results.append(dict(name=name,original=old,adjusted=new,
        changedPavingMeshes=len(strips),roadCenterlineUnchanged=True,existingColliderCount=counts[0],
        assetsAndTerrainUnchanged=True,restoredMeshPlacementSHA256=recovered['meshPlacementSHA256']))
assert sha(read(archive))==item['sha256']
print(json.dumps(dict(archive=meta,base=cfg['base'],studioG04=cfg['studioG04'],
    verifiedSourceTree=parse(read(a/'sources.json'))['authoringTreeSHA256'],jobs=[d,e,f],
    nativeCommands=default['nativeCommands'],sameNativeInspectionCode=True,shared=default['summary'],
    cases=results,originalFilesRecoveredExactly=5,zipUnchanged=True,scope='review-only',
    studioAdmission='HOLD',art='HOLD',studioBrowser='NOT RUN',game='NOT RUN',device='NOT RUN',
    newTrackM=0,realTimeLightDelta=0,collisionDelta=0,gameWrites=False,apk=False),indent=2))
