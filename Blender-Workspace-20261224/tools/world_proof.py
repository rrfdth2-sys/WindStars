"""Summarize verified Blender partitions, with no geometry or private placements in the receipt."""
from artpack import *
from collections import Counter
from artplan import LABELS

def proof():
    receipt=audit()
    meta=get(ROOT/'private/partitions.json')
    assert set(meta)==set(LABELS)
    parts=[];dropped=0;unique=set()
    for key in sorted(meta):
        path=ROOT/'private/audits'/(key+'.json')
        d=get(path)
        file=ROOT/'blends/parts'/(key+'.blend')
        assert d['reopened'] and d['fileSHA256']==digest(file)
        assert d['actual']['placements']==meta[key]['logicalInstances']
        assert d['sourceDraws']==meta[key]['draws']
        with (ROOT/'private/parts'/(key+'.jsonl')).open(encoding='utf8') as f:
            for line in f:
                r=json.loads(line)
                for draw in [r['id'],*r.get('mergedDraws',[])]:
                    assert draw not in unique
                    unique.add(draw)
                dropped+=r['count']*len(r.get('mergedDraws',[]))
        # Absolute XYZ, per-object identifiers and exact bounds remain on the local machine.
        parts.append({k:v for k,v in d.items() if k!='gameBoundsM'})
    native=receipt['summary']['stats']
    counts=sum((Counter(d['actual']) for d in parts),Counter())
    assert unique=={r['id'] for r in rows('rows')}
    assert sum(x['instances'] for x in native.values())==counts['placements']+dropped
    assert sum(x['triangles'] for x in native.values())==counts['trianglesWithInstances']
    assert counts['features']==len(get(ROOT/'private/feature-map.json'))
    out={'schema':'windstars.blender.parts.check.v1','source':receipt['entry'],'reopened':len(parts),
       'rawDraws':len(unique),'duplicateMaterialInstancesReunited':dropped,'actual':dict(counts),
       'sumFileBytes':sum(d['sizeBytes'] for d in parts),
       'maxMatrixDelta':max(d['maxMatrixDelta'] for d in parts),
       'maxVertexBoundsDeltaM':max(d['maxVertexBoundsDeltaM'] for d in parts),
       'maxTintDelta':max(d['maxTintDelta'] for d in parts),
       'scope':'All captured visual meshes including alternate levels, closed works and transient effects. Per-file counts are additive. No authority change.',
       'nearReplay':'One initially invisible cliff grass batch uses the source near q>0 index order. Temporal shader uniforms are not executed.',
       'parts':parts}
    save(ROOT/'checks/world-parts.json',out)
    print('PARTS PASS',len(parts),counts['placements'],counts['trianglesWithInstances'],out['maxVertexBoundsDeltaM'])
if __name__=='__main__':proof()
