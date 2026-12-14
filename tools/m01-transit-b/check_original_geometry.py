"""Static, read-only M01 preflight against the original B unpacked delivery."""
import collections
import hashlib
import json
import math
from pathlib import Path
import sys

HASHES = {
    'RAIL_ASSET_MANIFEST.json': '7e008cad2a81e44a8d6e92fd3c95f6316277db23208604d1b1e2a9f420536ec3',
    'TRANSPORT_LAB_SCENES.json': '3936ead0942c5784bf4bf029a31a70a8fd1224e5fc2b80ec6deee8622b7b8f8c',
    'schematics/proxy_buffer_stop.obj': 'a1c31286f4364103c75f1e1e3f78b81531f3fe9ce39be7e7686878d618b43088',
    'schematics/proxy_lift_platform.obj': '135bd40bb2996823ed1a08dfb6af5e75019c55041eba1443a25b0541d1991fdf',
    'schematics/proxy_minecart_std.obj': 'ada944b44201d4d846c280b4333dfb788ac1cae398ae481f56ff1f4f48c95614',
    'schematics/proxy_rail_straight_4m.obj': 'f1d2561e5a96cb3626a7aec0632626250c77c16bd5d5c3c87697151c244b52eb',
}
ROOT = Path(sys.argv[1])
def read(name):
    b = (ROOT / name).read_bytes()
    if hashlib.sha256(b).hexdigest() != HASHES[name]:
        raise ValueError(f'original revision mismatch: {name}')
    return b.decode('utf-8')
def obj(name):
    verts, faces = [], []
    for row in read(name).splitlines():
        parts = row.split()
        if not parts:
            continue
        if parts[0] == 'v':
            v = tuple(map(float,parts[1:]))
            if len(v)!=3 or not all(map(math.isfinite,v)):
                raise ValueError('unsupported vertex')
            verts.append(v)
        if parts[0] == 'f':
            ids = [int(i.partition('/')[0])-1 for i in parts[1:]]
            if len(ids)<3 or min(ids)<0 or max(ids)>=len(verts):
                raise ValueError('unsupported face')
            faces.extend((ids[0],ids[i],ids[i+1]) for i in range(1,len(ids)-1))
    return verts, [[verts[i] for i in f] for f in faces]
models = {}
for name in HASHES:
    if name.endswith('.obj'):
        v,f = obj(name)
        models[Path(name).stem] = {'tris':len(f),'bounds':[(min(c),max(c)) for c in zip(*v)]}
raw, tri = obj('schematics/proxy_rail_straight_4m.obj')
tops = sorted({x for x,y,z in raw if y==.18})
def hits(x,z,delta):
    yy = []
    for (ax,ay,az),(bx,by,bz),(cx,cy,cz) in tri:
        az+=delta
        bz+=delta
        cz+=delta
        k=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
        if abs(k)<1e-12:
            continue
        w=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/k
        u=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/k
        v=1-w-u
        if min(w,u,v)>=-1e-9:
            yy.append(w*ay+u*by+v*cy)
    return yy
seams={}
for gap in (0,.02):
    rows=[]
    for x in (-.53,0,.53):
        for k in range(-5,11):
            z=4+k/1000*5
            allh=hits(x,z,0)+hits(x,z,4+gap)
            rows.append((x,round(z,5),round(max(allh),6) if allh else None))
    misses=sum(y is None for _,_,y in rows)
    seams[f'{gap:.2f}']={'rows':rows,'unsupported':misses}
assert seams['0.00']['unsupported']==0
assert seams['0.02']['unsupported']==9

assets={r['asset_id']:r for r in json.loads(read('RAIL_ASSET_MANIFEST.json'))['assets']}
scenes=json.loads(read('TRANSPORT_LAB_SCENES.json'))['scenes']
summaries={}
for s in scenes:
    layout=s['layout']
    counts=collections.Counter()
    for p in layout['segments']+layout['rolling_stock']:
        n=p['count']
        if not isinstance(n,int) or n<=0:
            raise ValueError('invalid BOM count')
        counts[p['asset_id']]+=n
    summaries[s['scene_id']]={'sumNominalLod0':sum(n*assets[k]['lod_tris_budget']['lod0'] for k,n in counts.items()),'declaredRise':layout['elevation_delta_m'],'declaredLength':layout['total_length_m'],'bom':dict(counts)}
b=summaries['LAB_B']['bom']
arc=b['rail_curve_r6_45']*6*math.pi/4+b['rail_curve_r8_45']*8*math.pi/4
riseB=b['rail_slope_12pct_4m']*.48+b['rail_slope_trans_2m']*.12
stationRunB=b['station_platform_8m']*8
runB=b['rail_slope_12pct_4m']*4+b['rail_slope_trans_2m']*2+arc+b['rail_brake_zone_4m']*4
f=summaries['LAB_F']['bom']
print(json.dumps({
 'scope':'original B only, static mesh/geometry, game NOT RUN',
 'meshes':models, 'rail':{'topY':.18,'topEdges':tops,'innerGap':tops[2]-tops[1],'centerSpacing':(tops[2]+tops[3]-tops[0]-tops[1])/2},
 'seams':seams, 'scenes':summaries,
 'checks':{'B':{'riseLinearGradeHypothesis':riseB,'trackRunWithoutStation':runB,'standaloneStationAdditiveRun':runB+stationRunB,'hold':'no explicit station overlap or grade closure'},
 'F':{'slopeRiseWithoutUndeclaredEasements':f['rail_slope_12pct_4m']*.48,'hold':'8m lift return not closed'},
 'E':{'riseIfHorizontalRun':28*.35,'riseIfSlopedLength':28*.35/math.sqrt(1+.35**2),'hold':'datum ambiguous'},
 'physical':'NOT RUN','production':'NOT APPROVED'},
},ensure_ascii=False,indent=2,sort_keys=True))
