"""Join existing resource IDs, recipes and immutable visual references. No global registry mutation."""
from artpack import *
from artplan import LABELS,transforms
from collections import Counter,defaultdict
import argparse,math,re,os,sys
PRIVATE=ROOT/'private'
CHECK=ROOT/'checks'
LOCAL=PRIVATE/'workshop'
PARTS=ROOT/'blends/parts'
CATEGORY={
 '10':'terrain','11':'lod','12':'vegetation-props','13':'village','14':'village','15':'town',
 '16':'highlands','17':'ruins','18':'cave-rock','19':'water','20':'mine-lamps','21':'high-court',
 '22':'rail','23':'stations-lifts','24':'vehicles','25':'turnouts','26':'deep-rail',
 '27':'return','28':'northern-rail','29':'s43','30':'closed-survey','31':'west-pass',
 '32':'grass','33':'effects','34':'deep-ruins','35':'transit'}
def bounds(boxes):
    return [[extreme(a[i][j] for a in boxes) for j in range(3)] for i,extreme in enumerate((min,max))]
def size(box):return [b-a for a,b in zip(*box)]
def midpoint(box):return [(a+b)*.5 for a,b in zip(*box)]
def tok(s):return hashlib.sha256(str(s).encode()).hexdigest()[:16]
def finite(a):return all(math.isfinite(x) for x in a)
def describe(key):
    n=key[:2];category=CATEGORY[n]
    if n in {'22','23','24','25','26','27','28','29','30','31'}:
        return category,'fixed survey, no resizing or route grant','host M02 collision, frozen buffers and receiver'
    if n in {'18','20','34'}:return category,'original underground stratum and supports','native world shell, measure decoration with solidLanternProbe'
    if n in {'10','11','16','19','32','33'}:return category,'source elevation, LOD or loaded frame only','native surfaces, no rendered physics proxy'
    return category,'original measured placement only','native world collision only'
def source_anchors():
    anchors={}
    for d in get(ROOT.parent/'inputs/field-habitat-v1/districts.json'):
        for item in d['structures']:anchors[item['id']]=item['at'][:3]
        for item in d['ways']:anchors[item['id']]=item['points'][0][:3]
    return anchors
def describe_group(key,name,data,source):
    known=next(((k,v) for k,v in source.items() if name==k or name.endswith('.'+k)),None)
    box=bounds([x['bounds'] for x in data])
    model_ids=sorted({x['asset'] for x in data if x['asset']})
    category,terrain,collision=describe(key)
    # Explicit anchors from source recipes take precedence. Anonymous spans use
    # no invented placement point, they keep the original game-space origin.
    anchor=known[1] if known else [0,0,0]
    return {'key':key+'/'+tok(name),'name':name,'authority':'verified R20 visual snapshot only',
       'sourceRecipeID':known[0] if known else None,'assetIDs':model_ids,'category':category,
       'bounds':box,'dimensionsM':size(box),'anchorGameM':anchor,
       'anchorRole':'official recipe' if known else 'world origin (no fabricated pivot)',
       'objects':len(data),'placements':sum(t['count'] for t in data),'triangles':sum(t['triangles']*t['count'] for t in data),
       'materials':sorted({m for x in data for m in x['materials']}),'lod':'alternate' if key=='11_Far' else 'original',
       'collisionIntent':collision,'terrain':terrain,'allow':'original XYZ, unit scale, review or linked editing only','routeGrant':False}
def register():
    LOCAL.mkdir(exist_ok=True);receipt=audit();p=Pack()
    catalog=get(PRIVATE/'catalog.json');models={a['name']:a for a in catalog['assets']}
    actor=catalog['character']
    actor['allow']='Original skeleton, exact existing clip names and seconds only'
    actor['entry']='tools/character-template.mjs'
    actor['blend']='01_Liora_R20.blend'
    names=[x['name'] for x in actor['clips']]
    assert len(names)==len(set(names))==28
    assert actor['exportSHA256']==digest(ROOT/'exports/Liora_R20.game-candidate.glb')
    assemblyIndex=[];count=Counter();groups=[];ids=set();source=source_anchors()
    q=get(CHECK/'world-parts.json');main=get(CHECK/'hub-world.json')
    assert main['missing']==0 and main['fileSHA256']==digest(ROOT/'blends/00_WindStars.blend')
    allowed=get(CHECK/'catalog.json')['assetIds']
    assert {a['id'] for a in models.values()}==set(allowed)
    for part in q['parts']:
        key=part['partition'];dst=PARTS/(key+'.blend')
        assert part['fileSHA256']==digest(dst)
        byGroup=defaultdict(list)
        with (PRIVATE/'parts'/(key+'.jsonl')).open(encoding='utf8') as f:draws={r['id']:r for r in map(json.loads,f)}
        snapshots=get(PRIVATE/'audits'/(key+'-objects.json'))
        assert len(snapshots)==part['actual']['objects']
        emit=LOCAL/(key+'.jsonl')
        with emit.open('w',encoding='utf8') as f:
            for obj,(draw,slot,box,group,tri,copies) in snapshots.items():
                r=draws[draw];feature=r.get('features',{}).get(str(slot))
                model=models.get(r.get('library'));asset=model['id'] if model else r.get('library')
                local=key+'/'+str(draw)+'/'+str(slot)
                assert local not in ids;ids.add(local)
                assert finite(box[0]) and finite(box[1]) and min(size(box))>=0
                if slot>=0:
                    if r['count']==1 and 'transforms' not in r:mat=r['matrix']
                    else:mat=transforms(p,r)[slot]
                    assert finite(mat)
                    transform={'worldMatrixColumnMajor':mat,'anchor':mat[12:15]}
                else:
                    assert r['count']==copies and 'transforms' in r
                    transform={'worldRoot':r['matrix'],'pointSource':r['transforms'],'tintSource':r.get('tints'),'anchor':'per source instance'}
                if feature:count['features']+=1
                entry={'id':local,'draw':draw,'slot':slot,'object':obj,'sourceLabel':r['label'],'sourceRoot':r['root'],
                 'sourcePhase':r['phase'],'sourceGeometry':r['geometry'],'mergedDraws':r.get('mergedDraws',[]),
                 'asset':asset,'approvedAssetID':bool(model),'feature':feature,'bounds':box,'dimensionsM':size(box),
                 'count':copies,'triangles':tri,'group':key+'/'+tok(group),'materials':r['materials'],
                 'materialAuthority':'E09 source mesh with original slots' if model else 'runtime material table or linked donor',
                 'intent':model['collisionIntent'] if model else describe(key)[2],
                 'sourceLOD':[a['lod'] for a in r['ancestors'] if 'lod' in a],'firstFrameVisible':r['visible'],
                 'transform':transform,'routeGrant':False}
                f.write(json.dumps(entry,allow_nan=False,ensure_ascii=False,separators=(',',':'))+'\n')
                byGroup[group].append(entry)
                count['objects']+=1;count['placements']+=copies;count['triangles']+=tri*copies
        for name,items in byGroup.items():groups.append(describe_group(key,name,items,source))
        assemblyIndex.append({'key':key,'label':LABELS[key],'category':CATEGORY[key[:2]],'blend':'parts/'+dst.name,
            'collection':'WS_'+key,'fileSHA256':part['fileSHA256'],'sourceTable':emit.name,'tableSHA256':digest(emit),
            'drawTable':'../parts/'+key+'.jsonl','drawTableSHA256':digest(PRIVATE/'parts'/(key+'.jsonl')),
            'summary':part['actual'],'groups':len(byGroup),'routeGrant':False,'unit':'m'})

    p.close()
    assert len({g['key'] for g in groups})==len(groups)
    assert count['features']==163 and count['placements']==main['counts']['placements']
    assert count['triangles']==main['counts']['trianglesWithInstances']
    assert len(ids)==main['counts']['objects']
    extra=get(PRIVATE/'candidate-index.json')
    host={v['id']:v for v in get(CHECK/'candidate-host.json')['assets']}
    for asset in extra:
        h=host[asset['id']]
        assert h['sourceSHA256']==asset['version']
        file='candidates/'+asset['id']+'.game-candidate.glb'
        assert digest(ROOT/'exports'/file)==h['fileSHA256']
        asset.update(export=file,exportSHA256=h['fileSHA256'],dimensionsM=size(asset['gameAABB']),reopened=True,
                     triangles=h['triangles'],solidAuthorized=False,registryApproved=False)
    assert count['objects']==sum(g['objects'] for g in groups)
    roles={'approved-models':'src/resources/registry.ts + studio/forge/compile.ts',
      'village':'studio/forge/scatter.ts + src/world/timber.ts','mine-lamps':'src/cartography/miner-lanterns.ts',
      'cave-rock':'src/cartography/excavation.ts','terrain':'studio/forge/terrain.ts','world':'tools/hub.py',
      'closed-survey':'studio/forge/m02-underground-batch.ts','station':'studio/forge/m02-transfer-site.ts',
      'vehicles':'tools/forge-candidates.mjs m02','art':'tools/forge-candidates.mjs m03','actor':'tools/character-template.mjs'}
    inputs={'documents':catalog['sources'],'previewSHA256':receipt['entry'],'geometrySHA256':receipt['dataSHA256'],
       'materials':'../runtime/mats.jsonl','metadata':receipt['metaSHA256'],'textures':receipt['textureHashes'],
       'application':'WindStars R20 local candidate','unit':'1 game meter = 1 Blender meter','xyz':['X','-Z','Y']}
    registry={'schema':'windstars.studio.local-asset-index/1','readOnlyOverlay':True,'routeGrant':False,
      'approval':'native requireApproved remains authoritative','inputs':inputs,'actor':actor,'assets':catalog['assets'],
      'illustrativeRoles':roles,'candidates':extra,'collections':assemblyIndex,'groups':groups}
    save(LOCAL/'index.json',registry)
    report={'schema':registry['schema'],'localIndexSHA256':digest(LOCAL/'index.json'),'nativeEntries':len(models),
       'clips':len(names),'candidateAssemblies':len(extra),'sectionFiles':len(assemblyIndex),'groups':len(groups),
       'objects':count['objects'],'placements':count['placements'],'verifiedFeatures':count['features'],'triangles':count['triangles'],
       'materialRecords':receipt['summary']['materials'],'source':receipt['entry'],'registryModified':False,'routeGrant':False,
       'tables':[{'key':d['key'],'sha256':d['tableSHA256']} for d in assemblyIndex]}
    save(CHECK/'workshop-index.json',report)
    print('WORKSHOP',len(models),len(extra),len(groups),dict(count))
def lookup(term):
    d=get(LOCAL/'index.json')
    term=term.casefold()
    for family,seq in [('model',d['assets']),('candidate',d['candidates']),('clip',d['actor']['clips']),('section',d['collections']),('group',d['groups'])]:
        for x in seq:
            key=x.get('id') or x.get('key') or x['name']
            text=' '.join(str(x.get(k,'')) for k in ('name','title','label','key','id','category','originalName'))
            if term in text.casefold():print(family,key,x.get('name') or x.get('label') or x.get('originalName'),x.get('placements',''))
if __name__=='__main__':
    if len(sys.argv)==2 and sys.argv[1]=='register':register()
    elif len(sys.argv)==3 and sys.argv[1]=='find':lookup(sys.argv[2])
    else:raise ValueError('register | find NAME')
