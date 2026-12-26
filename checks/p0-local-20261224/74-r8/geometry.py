"""Recompute geometric comparisons and movement deltas from the sanitized survey."""
import math,hashlib,csv,json
from pathlib import Path
assert __debug__
p=Path(__file__).resolve().parent
def obj(k):return json.loads((p/k).read_bytes())
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def rows(k,digest):
    path=p/'raw'/k
    assert sha(path)==digest
    with path.open() as f:return list(csv.DictReader(f))
def check():
    g=obj('geometry.json')
    inventory=obj('inventory.json')
    a,b=[g[t]['faces'] for t in 'AB']
    for field in ('heads','caps','other','triangles','steel','capsHeld','duplicates'):
        assert a[field]==b[field]
    assert a['triangles']==79908 and a['steel']==1546 and a['capsHeld']==22 and a['duplicates']==0
    assert a['physical']==6439 and b['physical']==3599 and b['old']==3434 and b['shared']==594
    assert b['maxSpan']<12 and b['physical']==a['physical']-b['old']+b['shared']
    for arm,faces in zip('AB',[a,b]):
        assert faces['physical']==inventory[arm]['nativeReturn']
        assert sum(v['tri'] for v in faces['counts'].values())==faces['triangles']
        assert sum(v['native'] for v in faces['counts'].values())==faces['physical']
        assert all(row[0]==16 and not row[1] and not row[2] and row[3]<=.024 for row in g[arm]['seams'])
    assert g['A']['seams']==g['B']['seams'] and len(g['A']['seams'])==29
    for k,v in a['counts'].items():
        x=b['counts'][k]
        assert x['tri']==v['tri'] and x['authored']==v['authored']==v['native']
        if any(s in k for s in ['head','wall','stop','stair','tread','landing','jamb']):assert x==v
    r,t=[rows('route-'+k+'.csv',g[k]['scan']) for k in 'AB']
    assert len(r)==len(t)==965
    ray=list(r[0])[5:];mm={};matched={}
    for x,y in zip(r,t):
        assert all(x[k]==y[k] for k in list(r[0])[:5]) and x['wheel_ok']=='1' and x['obstruction']=='0'
        assert all(bool(x[k])==bool(y[k]) for k in ray)
    for k in ray:
        mm[k]=max(abs(int(x[k])-int(y[k])) for x,y in zip(r,t) if x[k])/1e6
        matched[k]=sum(bool(q[k]) for q in r)
    result={'samples':len(r),'wheelChecks':sum(int(x['wheel_count']) for x in r),
        'maxWheelErrorMm':max(int(x['wheel_err_nm']) for x in r)/1e6,
        'seamChecks':sum(x[0] for x in g['A']['seams']),'maxDifferenceMm':mm,'hits':matched,
        'sharedGroups':b['shared'],'pooledParts':b['old'],'maxAabbSideM':b['maxSpan'],'clearanceBlocked':0}
    assert result['wheelChecks']==3852 and matched['drop_nm']==965 and max(mm.values())<1
    for name,size in [('deck',253),('wall',288)]:
        stats=result[name]={}
        pair=[]
        for k in 'AB':
            item=g[k][name]
            assert item['legacy']==8 and item['grounded'] and item['restored'] and item['noFallback'] and item['noRescueWarp'] and item['health']==100
            line=rows(name+'-'+k+'.csv',item['file']);pair.append(line)
            assert len(line)==size and all(int(x['tick'])==i+1 and x['solves']=='1' and int(x['active'])<7784 for i,x in enumerate(line))
            grounding=[int(x['tick']) for i,x in enumerate(line) if i and x['ground']!=line[i-1]['ground']]
            if name=='wall':
                assert not item['short132']['ground'] and item['short132']['samePrefix'] and not item['short132']['restored']
                assert item['wall']['role']=='flared-sill-supported-sealed-wall'
                margin=item['wall']['distance']-max(int(x['lateral_um']) for x in line if x['lateral_um'])/1e6
                assert margin>.29 and grounding==[4,83,152]
                assert any(x['wall']=='1' for x in line) and any(x['climb']=='1' for x in line)
                stats[k]={'wallMarginM':round(margin,6),'contacts':sum(x['wall']=='1' for x in line),
                    'climbSteps':sum(x['climb']=='1' for x in line),'finalDistanceM':round(item['distance'],6)}
            else:
                assert grounding==[4,139,220] and item['distance']>2
                assert line[-1]['role']=='through-deck'
                stats[k]={'deckM':round(item['distance'],6),'heightAboveTakeoffM':
                    round((max(int(x['dy_um']) for x in line)-int(line[137]['dy_um']))/1e6,6),
                    'onShared':sum(int(x['members'] or 0)>1 for x in line)}
            stats[k]['groundChanges']=grounding
        assert all(x[k]==y[k] for x,y in zip(*pair) for k in ['ground','animation','climb','tick','solves'])
        pos=lambda o:[int(o[t])/1e6 for t in ['dx_um','dy_um','dz_um']]
        diffs=[math.dist(pos(x),pos(y)) for x,y in zip(*pair)]
        stats.update(peakDeltaM=round(max(diffs),6),peakTick=diffs.index(max(diffs))+1,finalDeltaM=round(diffs[-1],6))
    return result
if __name__=='__main__':print(json.dumps(check(),indent=1))
