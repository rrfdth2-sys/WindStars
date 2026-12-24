"""Partition runtime draws without creating, translating, or simplifying the source geometry."""
from artpack import *
from collections import Counter,defaultdict
from math import dist, isfinite, cos, sin, radians
import re

LABELS={
  '10_Terrain':'地表 • 原始地形', '11_Far':'远景 • 备用细节层',
  '12_E09':'地表 • 植被与山石','13_Jade':'栖灯谷 • 村舍与道路',
  '14_Creek':'溪风村 • 建筑与庭院','15_Valley':'流灯古镇 • 地表建筑',
  '16_Highlands':'高程 • 群岛与山脊','17_Ruins':'遗迹 • 地标与装饰',
  '18_Caves':'地下 • 连续岩层与洞穴','19_Water':'水体 • 瀑布河湖与水下',
  '20_Lights':'地下 • 矿灯与陈设','21_Court':'高程 • 天弦星庭',
  '22_Tracks':'铁路 • 原线与路基','23_Stations':'铁路 • 站台和升降设施',
  '24_Vehicles':'铁路 • 矿车与客车','25_Exchange':'铁路 • 换乘场与道岔',
  '26_Tide':'铁路 • 深层斜井','27_Return':'铁路 • 回程桥与地基',
  '28_North':'铁路 • 北段桥隧','29_S43':'铁路 • 溪风段',
  '30_Sealed':'封闭工坊段 • 不授予通行','31_Pass':'山口 • 西段工程',
  '32_Foliage':'草木 • 已加载动态批次','33_Effects':'特效 • 原始可见网格',
  '34_Deep':'地下 • 深层遗迹','35_Transit':'交通 • 索道云舟与天空栈道'
}
def path(r):
    return '/'.join([a['name'] for a in r['ancestors'] if a['name']]+[r['name']]).strip('/')
def mult(a,b):
    return [sum(a[k*4+i]*b[j*4+k] for k in range(4)) for j in range(4) for i in range(4)]
def transforms(p,r):
    if 'transforms' in r:return [mult(r['matrix'],v) for v in p.records(r['transforms'])]
    return [r['matrix']]
def lod(r,geo):
    if any(a.get('lod',0)>0 for a in r['ancestors']):return True
    if (geo.get('original') or {}).get('category')=='Far':return True
    if r['name'].startswith('cc0/'):
        _,variant,primary,*_=r['name'].split('/')
        return variant!=primary
    return r['name'].endswith('/distance')
def classify(p,r,carts,xyz):
    phase=r['phase'];name=path(r);lower=name.lower()
    m=p.materials[r['materials'][0]];g=p.geometries[r['geometry']]
    x,y,z=xyz
    if lod(r,g):return '11_Far'
    if phase=='terrain':return '10_Terrain'
    if phase=='transport':
        if 'closed-survey' in lower:return '30_Sealed'
        if 'vehicle.surface-passenger' in lower or any(a['id'] in carts for a in r['ancestors']):return '24_Vehicles'
        if 'station-sign' in lower or 'platform' in lower or 'landing fixtures' in lower or 'lift-field' in lower:return '23_Stations'
        if 'exchange' in lower:return '25_Exchange'
        if 'shaft' in lower or 'ridge-tide' in lower or 'tide-ledge' in lower:return '26_Tide'
        if '.north.' in lower:return '28_North'
        if any(key in lower for key in ['.s43','.foothill.s43']):return '29_S43'
        if 'return-heavy-sample' in lower:return '27_Return'
        if 'west' in lower or 'saddle' in lower:return '31_Pass'
        return '22_Tracks'
    if phase=='scenery':
        if 'skyline' in lower:return '16_Highlands'
        return '12_E09'
    if phase in ['falls','reef','expedition','optics'] or 's4/lake-and-river' in name:return '19_Water'
    if phase=='sky':return '33_Effects'
    if phase=='court':return '21_Court'
    if phase in ('bloom','meadow','understory'):return '32_Foliage'
    if phase=='peaks':return '16_Highlands'
    if phase=='monuments':return '17_Ruins'
    if phase=='signs':return '20_Lights'
    if phase=='valley':
        if 'ravine' in lower or x>=248:return '14_Creek'
        return '15_Valley'
    if phase=='frame':
        if any(t in lower for t in ('cw-','creekwind','facade:','dev.lot.')) or x>=248:return '14_Creek'
        if any(k in g['attributes'] for k in ('sway','tint')) or 'petals' in lower:return '32_Foliage'
        return '33_Effects'
    if phase=='world':
        if 'network/rock' in lower or 'network/geology' in lower or 'network/west-study' in lower:return '18_Caves'
        if 'metal-cage' in lower or 'glass-lens' in lower or 'torch_mounted' in lower:return '20_Lights'
        if 's4/' in lower or (m['type']=='ShaderMaterial' and not m.get('vertexColors')):return '19_Water'
        if 'cw-brook' in lower:return '14_Creek'
        if 'jade-' in lower or (92<=x<=230 and 100<=z<=230):return '13_Jade'
        if any(t in lower for t in ('cable','ferry','airship','roller','skyway')):return '35_Transit'
        if 'hearth' in lower:return '15_Valley'
        if y>44:return '16_Highlands'
        if y<=-20:return '34_Deep'
        if y<-.5 or x<-65 and z<-50:return '18_Caves'
        return '17_Ruins'
    if phase=='adventure':return '33_Effects'
    return '17_Ruins'

def create():
    receipt=audit();p=Pack();raw=list(rows('rows'))
    assert len(raw)==receipt['summary']['rows'] and len(set(r['id'] for r in raw))==len(raw)
    # The unnamed cart roots are identified by the actual 2.4 x .14 x 1.15 chassis
    # in src/cartography/m02-world-ride.ts plus the 19 original members.
    groups=defaultdict(list)
    for r in raw:
        if r['phase']=='transport':
            for a in r['ancestors']:
                if not a['name']:groups[a['id']].append(r)
    carts=[]
    for key,rr in groups.items():
        if len(rr)!=19:continue
        for r in rr:
            w=r['matrix']
            scale=[sum(x*x for x in w[i:i+3])**.5 for i in (0,4,8)]
            if dist(scale,[2.4,.14,1.15])<1e-6:
                carts.append(key);break
    assert len(carts)==3,carts
    # Reunite multi-material submeshes only when all transform bytes match.
    assemblies=defaultdict(list)
    for row in raw:
        orig=p.geometries[row['geometry']].get('original')
        if not orig:continue
        row['library']='Pavilion_Far' if orig['category']=='Far' else orig['model']
        if orig['parts']==1:continue
        key=(row['phase'],orig['model'],tuple(row['matrix']),row['count'],row['name'] if row['phase']=='scenery' else row['root'])
        assemblies[key].append((row,orig))
    combined={}
    for group in assemblies.values():
        group.sort(key=lambda e:e[1]['primitive'])
        first,orig=group[0]
        if [s[1]['primitive'] for s in group]!=list(range(orig['parts'])) or not all(transforms(p,r)==transforms(p,first) for r,o in group):
            for r,_ in group:r.pop('library')
            continue
        for r,_ in group[1:]:
            combined[r['id']]=first['id']
            first.setdefault('mergedDraws',[]).append(r['id'])
            if 'tints' in r:first['tints']=r['tints']
    districts=get(ROOT.parent/'inputs/field-habitat-v1/districts.json')
    flora=get(ROOT.parent/'inputs/flora.json')
    byModel=defaultdict(list)
    for d in [*districts,{'id':'shaft-flora','features':flora}]:
        for f in d['features']:
            if f['kind']=='model':byModel[f['model']].append((d['id'],f))
    matches={};partitions=defaultdict(list);summary={};alltri=0
    for r in raw:
        if r['id'] in combined:continue
        geo=p.geometries[r['geometry']]
        xyz=r['matrix'][12:15]
        assert all(isfinite(x) for x in r['matrix'])
        part=classify(p,r,carts,xyz)
        r['label']=path(r)
        r['isFar']=part=='11_Far'
        if r['phase']=='scenery' and not r['isFar'] and 'library' in r:
            for k,m in enumerate(transforms(p,r)):
                found=[(d,f) for d,f in byModel[r['library']] if dist(f['points'][0][:3],m[12:15])<.00005]
                assert len(found)<=1
                if found:
                    d,f=found[0];key=f['id'];s=f.get('scale',1);a=radians(f.get('yaw',0))
                    expected=[s*cos(a),0,-s*sin(a),0,0,s,0,0,s*sin(a),0,s*cos(a),0,*f['points'][0][:3],1]
                    error=max(abs(u-v) for u,v in zip(m,expected))
                    assert error<.00005 and key not in matches,(key,error)
                    matches[key]={'draw':r['id'],'slot':k,'owner':d,'error':error,'layer':f['points'][0][3]}
                    r.setdefault('features',{})[k]={'id':key,'owner':d,'layer':f['points'][0][3],'solid':f.get('solid',False)}
        r['cart']=next((a['id'] for a in r['ancestors'] if a['id'] in carts),None)
        partitions[part].append(r)
    assert len(matches)==sum(map(len,byModel.values())),(len(matches),[f['id'] for ls in byModel.values() for d,f in ls if f['id'] not in matches])
    assert all(r['name'] in {x['name'] for x in raw} for r in [{'name':'network/way/'+w['id']} for w in districts[0]['ways']])
    out=ROOT/'private/parts';out.mkdir(exist_ok=True)
    for key,data in sorted(partitions.items()):
        file=out/(key+'.jsonl')
        with open(file,'w',encoding='utf8') as f:
            for r in data:f.write(json.dumps(r,ensure_ascii=False,separators=(',',':'))+'\n')
        summary[key]={'draws':len(data),'logicalInstances':sum(r['count'] for r in data),'mergedSubmeshes':sum(len(r.get('mergedDraws',[])) for r in data),
          'linkedDraws':sum('library' in r for r in data),'maxGroup':max(r['count'] for r in data),'label':LABELS[key]}
    save(ROOT/'private/partitions.json',summary);save(ROOT/'private/feature-map.json',matches)
    tally=Counter(v['owner'] for v in matches.values())
    brief={'entrySHA256':receipt['entry'],'geometrySHA256':receipt['dataSHA256'],'capture':receipt['summary'],
           'decodedTextures':len(receipt['textureHashes']),'missedTextures':receipt['missedTextures'],
           'source':receipt['source'],'sameTransformPrimitivesCombined':len(combined),'approvedInstanceCount':len(matches),
           'matched':dict(tally),'maxTransformError':max(v['error'] for v in matches.values()),'cartRoots':len(carts),
           'partitions':summary,'isolation':'pre-batch visuals and mounted transport, no collision mesh substitution, no rail grant'}
    save(ROOT/'checks/world-inventory.json',brief)
    print('PLAN',len(raw),len(combined),tally,brief['maxTransformError'],len(partitions))
    for k,v in summary.items():print(k,v['draws'],v['logicalInstances'],v['linkedDraws'])
    p.close()
if __name__=='__main__':create()
