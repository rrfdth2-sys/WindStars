"""Reconcile the sealed 00e3a2f9 original survey by object ID. No game or browser."""
import hashlib,json,sys
from pathlib import Path
from collections import Counter,defaultdict
assert __debug__
root,source=map(Path,sys.argv[1:3])
def read(p):return json.loads(p.read_bytes())
h=hashlib.sha256(source.read_bytes()).hexdigest()
assert h=='d60f210f0d7bed48f2534c89e7fa974a7f0bdde505b786a0d900d58db73c8dee'
baseline=read(source);env=baseline['environment'];end=read(root/'end.json')
assert end['web']==env['web']=='c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06'
assert end['launcher']==env['launcher'] and end['mode']=='survey' and not end['errors']
assert end['init']['offline'] and end['init']['fresh'] and env['size']==[478,237]
# Keep the original classification unchanged.
def branch(nodes):
    scene=next(iter(nodes));roots={scene:scene}
    for i,a in nodes.items():
        if i==scene:continue
        roots[i]=i if a[1]==scene else roots[a[1]]
    return roots
def category(a,r):
    name=r[2]
    if name=='m02.forge.recovered.closed-survey':return 'forgePool' if a[2].startswith('p0-59/') else 'forgeSource'
    if name=='m02.return-heavy-sample':return 'returnSource'
    if name.startswith('p0-59/return/'):return 'returnPool'
    if name.startswith('cc0/'):return 'scenery'
    if name=='m02.lift-field.manual':return 'meadowLift'
    if name=='m02.ridge-tide':return 'tideLift'
    if name=='m02.return.foothill.s43.turnout':return 's43'
    if name.endswith('.physical-lab'):return 'transfer'
    if name.startswith('m02.'):return 'otherM02'
    if a[17]=='valley-floor' or name.startswith('forge-exterior:'):return 'ground'
    if r[3]=='LOD':return 'lod'
    if a[3]=='Sprite':return 'sprite'
    if a[3]=='InstancedMesh':return 'instances'
    if a[10]=='BoxGeometry':return 'box'
    if a[3] in ('Bone','SkinnedMesh'):return 'skeleton'
    if a[3] in ('Mesh','Points','Line','LineSegments'):return 'otherMesh'
    return 'otherNode'

eyes=('main','mirror','mainShadow')
shots=[read(root/f'sample{x}.json')for x in [0,-75,115,288]]
def view(q,ref):
    nodes={a[0]:a for a in q['nodes']};owners=branch(nodes)
    assert q['state']['safe'] and ref['x']==q['x'] and len(nodes)==ref['world']==14764
    items={i:v for i,v in nodes.items()if category(v,nodes[owners[i]])=='otherMesh'}
    assert len(items)==ref['groups']['otherMesh'][0]==1037
    calls=[];tri=[]
    for lane in eyes:
        expected=dict(zip(baseline['viewFields'],ref['lanes'][lane]['groups']['otherMesh']))
        draw=[(i,d,t)for i,d,t in q[lane]['draw']if i in items]
        assert all(d==1 for i,d,t in draw)
        assert sum(d for i,d,t in draw)==expected['calls'] and sum(t for i,d,t in draw)==expected['tri']
        calls.append(Counter(i for i,d,t in draw));tri.append(expected['tri'])
    assert not q['mirrorShadow']['draw']
    return items,owners,calls,tri
views=[view(q,ref)for q,ref in zip(shots,baseline['records'],strict=True)]
first,owners,original,_=views[0]
stable={i for i,v in first.items()if all(a.get(i)==v and v[15]for a,r,c,t in views)}
def simple(v):
    return (v[3]=='Mesh' and not v[4] and v[5] and v[8] and v[14] is not None and not v[18] and
            v[16] in ('MeshBasicMaterial','MeshStandardMaterial','MeshLambertMaterial') and
            v[19]==1 and not any(v[20:23]))
ordinary={i for i in stable if simple(first[i])}
changed={i for i in first if any(i in a and not a[i][15] for a,r,c,t in views[1:])}
def groups(keys,fn):
    m=defaultdict(set)
    for i in keys:m[fn(i)].add(i)
    return list(m.values())
def components(ids,a,r):
    # Intentionally generous: connect any members in one top root OR using
    # the exact same material anywhere. No actual cross-region batching.
    reachable=defaultdict(set)
    links=lambda i:(('root',r[i]),('material',a[i][12]))
    for i in ids:
        for edge in links(i):reachable[edge].add(i)
    left=set(ids);result=[]
    while left:
        todo=[left.pop()];part=set(todo)
        while todo:
            for edge in links(todo.pop()):
                added=reachable.pop(edge,set())&left
                todo.extend(added);left-=added;part|=added
        result.append(part)
    return result
def ceiling(ids,a,c,strict=False,freeShadow=False):
    def cost(visible):
        return len({(a[i][11],a[i][12]) if strict else a[i][12] for i in visible})
    return sum(sum(visible[i] for i in ids)-(0 if freeShadow and k==2 else cost(ids.intersection(visible))) for k,visible in enumerate(c))
def history(ids):
    return dict(members=len(ids),owners=len({owners[i] for i in ids}),materials=len({first[i][12]for i in ids}),
        geometries=len({first[i][11]for i in ids}),moved=len(ids&changed),
        calls=[[sum(lane[i] for i in ids)for lane in c]for a,r,c,t in views],
        byMaterial=[ceiling(ids,a,c)for a,r,c,t in views],
        strict=[ceiling(ids,a,c,True)for a,r,c,t in views],
        evenIfShadowFree=[ceiling(ids,a,c,False,True)for a,r,c,t in views])
parts=components(first,first,owners)
hot=max(parts,key=lambda p:ceiling(p,first,original))
cave=max(groups(first,lambda i:owners[i]),key=lambda p:sum(sum(c[i]for i in p) for c in original))
assert len(hot)==154 and len(cave)==110
anchor=next(v[1] for v in shots[0]['nodes'] if v[2]=='s4/crystal-spring-stock')
assert all(owners[i]==anchor for i in cave)
assert len(hot&changed)==67 and hot-changed==hot&stable
def cohort(members,kind):
    return {i for i in members if first[i][16]==kind}
lum=cohort(cave,'MeshBasicMaterial')
bySize={len(s):s for s in groups(lum,lambda i:first[i][12])}
assert set(bySize)=={1,4,14,76}
chosen=bySize[14]|bySize[76]
assert len(chosen)==90 and chosen<=ordinary
assert all(first[i][6] and first[i][7]for i in chosen)
rotating=groups(hot&changed,lambda i:first[i][12])
assert sorted(map(len,rotating))==[7,60]
for ids in rotating:
    assert all(first[i][10]=='OctahedronGeometry' for i in ids)
    assert len({owners[i] for i in ids})==(30 if len(ids)==60 else 7)
    for a,r,c,t in views[1:]:assert all(not a[i][15] for i in ids)
    radii=Counter(round(first[i][14][3],6) if first[i][14] else None for i in ids)
    if len(ids)==60:assert radii==Counter({0.38:27,0.5548:27,None:6})
    else:assert radii==Counter({0.969:7})
octa={i for i in ordinary if first[i][10]=='OctahedronGeometry'}
rows=[]
for q,(a,r,c,t)in zip(shots,views):
    def maximum(parts,free=False):
        return max(ceiling(ids,a,c,freeShadow=free)for ids in parts)
    assert all(n==1 or (n==2 and a[i][16]=='MeshStandardMaterial' and a[i][18])for lane in c for i,n in lane.items())
    connections=components(a,a,r)
    noCollectibles=components(set(a)-(hot&changed),a,r)
    noMotion=components(set(a)-changed,a,r)
    same=components(stable,a,r)
    kept=components(ordinary,a,r)
    byShape=groups(ordinary,lambda i:a[i][10])
    away=groups(ordinary-cave,lambda i:a[i][10])
    # A class name is not a source, a material or a shared stream.
    rows.append(dict(x=q['x'],calls=[sum(l.values())for l in c],distinct=list(map(len,c)),triangles=t,unique=len(set().union(*c)),newIds=len(set(a)-set(first)),
        oneRoot=maximum(groups(a,lambda i:r[i])),oneMaterial=maximum(groups(a,lambda i:a[i][12])),
        allStrict=ceiling(set(a),a,c,True),stableStrict=ceiling(stable,a,c,True),
        largestConnected=maximum(connections),withoutStarsAndMarkers=maximum(noCollectibles,True),withoutKnownMotion=maximum(noMotion,True),
        stableConnected=maximum(same,True),ordinaryConnected=maximum(kept,True),
        maxSameShape=maximum(byShape,True),maxSameShapeOutsideCave=maximum(away,True),
        shadowWithObservedMotion=sum(c[2][i]for i in changed)))
assert all(max(u['withoutStarsAndMarkers'],u['withoutKnownMotion'],u['allStrict'],u['maxSameShapeOutsideCave'])<200 for u in rows)
out=dict(record=h,web=env['web'],members=len(first),stable=len(stable),ordinary=len(ordinary),moved=len(changed),
    changedInAllLaterShadows=sum(all(i in a and not a[i][15] for a,r,c,t in views[1:])for i in original[2]),
    rows=rows,largestMixed=history(hot),rotatingStars=history(max(rotating,key=len)),
    animatedMarkers=history(min(rotating,key=len)),residualMixed=history(hot&stable),
    ordinaryOctahedra=history(octa),ordinaryOctahedraOutsideCave=history(octa-cave),
    cavern=history(cave),cavernLamps=history(chosen),neon=history(bySize[76]),amberArch=history(bySize[14]),
    originalTime={k:baseline['advance'][k]for k in ['wallSec','steps','advanceSec']})
print(json.dumps(out,separators=(',',':')))
