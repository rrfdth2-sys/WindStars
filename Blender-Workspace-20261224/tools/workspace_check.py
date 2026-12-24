"""Fast read-only validation against the latest completed disk checks."""
from artpack import *
from collections import Counter
from pathlib import Path
import sys,re

def verify(complete=True):
    checked={};counts=Counter()
    def receipt(name):return get(ROOT/'checks'/(name+'.json'))
    def test(rel,expected):
        file=(ROOT/rel).resolve()
        assert ROOT in file.parents and file.is_file(),str(rel)
        actual=digest(file)
        assert actual==expected,'Changed or unverified file: '+str(rel)
        if rel not in checked:counts[file.suffix]+=1
        checked[rel]=actual
    originals=receipt('inputs')['originals']
    for n,h in originals.items():
        test('originals/'+n+'.glb',h['sha256'])
        test('private/'+n+'.glb',h['decoded'])
    for name,ref in [('00_WindStars','hub-world'),('01_Liora_R20','character'),('02_Forge_E09','assets'),('03_Forge_Batches','forge-blender'),
        ('04_Jade_Valley','hub-jade'),('05_Field_Guides','field-guides'),('06_Forge_Candidates','candidate-blender'),('07_Forge_Villages','forge-villages')]:
        d=receipt(ref);assert d['reopened']
        test('blends/'+name+'.blend',d['sha256' if ref=='forge-blender' else 'fileSHA256'])
    world=receipt('world-parts')
    assert len(world['parts'])==world['reopened']==26
    for r in world['parts']:
        test('blends/parts/'+r['partition']+'.blend',r['fileSHA256'])
        assert r['reopened'] and r['maxVertexBoundsDeltaM']<.00025
    for k in ('world','jade'):
        d=receipt('hub-'+k);assert d['missing']==0 and not d['railPermission']
    frame=audit()
    assert frame['entry']==world['source']
    actor=receipt('character');rt=receipt('roundtrip')
    assert not rt['exceeded'] and actor['joints']==65 and len(actor['clips'])==28 and rt['reimported']
    assert rt['sameIndices'] and rt['sameAtlasBytes'] and rt['sameHierarchy']
    test('exports/Liora_R20.game-candidate.glb',rt['exportSHA256'])
    test('exports/Liora_R20.blender.glb',receipt('native-deltas')['exportSHA256'])
    for n,d in receipt('assets')['exportSHA256'].items():test('exports/'+n,d)
    test('exports/E09.game-candidate.glb',receipt('forge-physics')['pack']['candidate'])
    for x in receipt('forge-batch')['batches']:
        name=x['batch']['id']
        test('forge/'+name+'.glb',x['assemblySHA256'])
        test('forge/'+name+'.project.json',x['projectSHA256'])
    for x in receipt('candidate-blender')['assets']:test('exports/candidates/'+x['id']+'.glb',x['exportSHA256'])
    for x in receipt('candidate-host')['assets']:test('exports/candidates/'+x['id']+'.game-candidate.glb',x['fileSHA256'])
    for name in ('m02','m03'):
        assert audit(ROOT/'private'/name)==receipt('forge-'+name)
    for x in receipt('forge-scenes')['jobs']:
        folder='forge/village-pair/'+x['id']+'/'
        test(folder+'scene.project.json',x['projectSHA256'])
        test(folder+'plants-props.glb',x['assemblySHA256'])
        assert x['lamps']['total']==x['lamps']['wall']==14 and not x['lamps']['collisionChanged']
        assert audit(ROOT/folder)['dataSHA256']==x['packetDataSHA256']
    for x in receipt('g04-scenes')['jobs']:
        test('forge/g04/'+x['id']+'.project.json',x['projectSHA256'])
        if x['assemblySHA256']:test('forge/g04/'+x['id']+'.glb',x['assemblySHA256'])
        else:assert x['held'] and not x['models']
    index=receipt('workshop-index')
    test('private/workshop/index.json',index['localIndexSHA256'])
    for x in index['tables']:test('private/workshop/'+x['key']+'.jsonl',x['sha256'])
    registry=get(ROOT/'private/workshop/index.json')
    for section in registry['collections']:test('private/parts/'+section['key']+'.jsonl',section['drawTableSHA256'])
    assert len(registry['groups'])==index['groups'] and not index['registryModified']
    for name in ['travel-review','blade-review']:
        proof=get(ROOT/'exports/clip-sets'/(name+'.json'))
        assert proof['sourceSHA256']==rt['exportSHA256'] and proof['originalSamplesOnly']
        test('exports/clip-sets/'+name+'.glb',proof['exportSHA256'])
    studio=receipt('offline-studio')
    test('forge/WindStars-Studio.html',studio['applicationSHA256'])
    assert len(studio['documents'])==12 and all(x['size']<2097152 for x in studio['documents'])
    assert {x['fileSHA256'] for x in studio['documents']}=={h for path,h in checked.items() if path.endswith('project.json')}
    if complete:
        ui=receipt('studio-ui')
        assert ui['applicationSHA256']==studio['applicationSHA256']
        assert ui['imports']==12 and ui['exports']>=5 and ui['realFileImport'] and ui['assetPanel']
        assert ui['editUndoRedo'] and ui['editedExport'] and ui['manualSelectorReset'] and ui['originalUnchanged']
        assert not (ui['errors'] or ui['consoleErrors'] or ui['externalRequests'])
        for project,check in zip(studio['documents'],ui['projects']):
            assert project['payloadSHA256']==check['stored'] and project['layer']==check['layer']
    assert counts['.blend']==34
    # Optional artist batches sit outside the 12 immutable Studio samples.
    batches=[];assemblies=[];custom=0
    for entry in sorted((ROOT/'forge').glob('*/studio-index.json')):
        job=entry.parent.name
        assert re.fullmatch(r'[a-z][a-z0-9-]{1,34}',job)
        data=get(entry);proof=get(entry.parent/'blender-check.json')
        assert data['source']==receipt('inputs')['inventory'] and data['nativeSchema']==2
        assert not data['activated'] and not data['routeGrant']
        assert proof['reopened'] and not proof['missing'] and not proof['routeGrant']
        if job=='village-pair':
            assert data==receipt('forge-scenes') and proof==receipt('forge-villages')
            continue
        test('blends/07_'+job+'.blend',proof['fileSHA256'])
        assert data['packSHA256']==receipt('forge-physics')['pack']['candidate']
        assert len(data['jobs'])==len(proof['jobs'])
        for src,out in zip(data['jobs'],proof['jobs'],strict=True):
            name=src['id'];assert re.fullmatch(r'[a-z][a-z0-9-]{1,34}',name)
            folder='forge/'+job+'/'+name+'/'
            test(folder+'scene.project.json',src['projectSHA256'])
            test(folder+'plants-props.glb',src['assemblySHA256'])
            assert audit(ROOT/folder)['dataSHA256']==src['packetDataSHA256']
            assert src['lamps']['wall']==out['supportedLamps']==14 and not src['lamps']['collisionChanged']
            assert out['job']==name and src['registryPlacements']==out['modelFeatures']
            assert len(src['foundation']['houses'])==2 and src['foundation']['samples']==18
            assert src['compiledTwice'] and src['fieldRoadsCavesUnchanged']
            assert src['roadTests']==src['parameters']['pines']+src['parameters']['flowers']
            assert out['maxFeatureBoundsDeltaM']<.0002
            custom+=1
            batches.append({'projectSHA256':src['projectSHA256'],'fileSHA256':proof['fileSHA256'],'registered':out['modelFeatures'],
                'procedural':out['proceduralPlacements'],'triangles':out['trianglesExcludingSharedContext'],
                'lights':out['supportedLamps'],'groundRays':src['foundation']['samples'],'roadChecks':src['roadTests'],
                'maxTerrainRayErrorM':src['foundation']['maxTerrainRayErrorM'],'maxBoundsDeltaM':out['maxFeatureBoundsDeltaM']})
    for item in sorted((ROOT/'private/workshop').glob('08_*.json')):
        d=get(item)
        assert d['sourceSHA256']==index['localIndexSHA256']
        assert d['reopened'] and not d['routeGrant'] and not d['activated']
        assert d['maxMatrixDelta']<.00015 and d['maxBoundsDeltaM']<.00025
        assert d['counts']['placements']>=d['counts']['objects']>0
        test('blends/'+item.stem+'.blend',d['fileSHA256'])
        assemblies.append({k:v for k,v in d.items() if k!='selection'})
    # Report only sealed results. Do not include personal project names or selections.
    testedProjects=sum(k.endswith('project.json') for k in checked)
    assert testedProjects==len(studio['documents'])+custom
    allBlends={p.relative_to(ROOT).as_posix() for p in (ROOT/'blends').glob('*.blend') if p.name.startswith(('07_','08_'))}
    assert not (allBlends-set(checked)),'Unverified local batch file(s)'
    for item in sorted((ROOT/'exports/clip-sets').glob('*.json')):
        d=get(item)
        assert d['sourceSHA256']==rt['exportSHA256'] and d['originalSamplesOnly'] and d['bones']==65
        test('exports/clip-sets/'+item.stem+'.glb',d['exportSHA256'])
    report={'tested':len(checked),'blends':counts['.blend'],'glb':counts['.glb'],'projects':testedProjects,'studioSamples':len(studio['documents']),
      'additionalBatches':batches,'assemblies':assemblies,
      'studioVerified':complete,'characterActions':len(actor['clips']),'officialModels':len(registry['assets']),
      'visualGroups':index['groups'],'worldPlacements':index['placements'],'reopenedParts':world['reopened'],
      'localFileHashSet':hashlib.sha256(json.dumps(checked,sort_keys=True).encode()).hexdigest(),'promotion':False}
    print('WORKSPACE VALIDATED',json.dumps({k:(len(v) if isinstance(v,list) else v) for k,v in report.items()}))
    return report
if __name__=='__main__':
    if not __debug__:raise RuntimeError('Use Python without -O')
    report=verify('--without-ui' not in sys.argv)
    if '--record' in sys.argv:
        assert report['studioVerified']
        save(ROOT/'checks/workspace.json',report)
