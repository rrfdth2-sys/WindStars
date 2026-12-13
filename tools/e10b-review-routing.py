#!/usr/bin/env python3
"""Routing for the normalized licensed inventory. No rendering, download, or promotion."""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
from pathlib import Path
import re
from time import perf_counter

ROOT=Path(__file__).resolve().parents[1]
LANES=[
 "已有或已批准，保护字节和 ID",
 "低风险实心装饰：共用真实样片，仍逐件取舍",
 "不透明表面/低矮植被：验证落地、LOD、图集",
 "遮罩细叶/花瓣：实像素阴影验证",
 "透明混合：需要单独透明排序和显材质验证",
 "建筑、脚步表面及可碰物：单独扫形／原物理",
 "灯具、运动、机构：单独场景，禁止自动赋行为",
 "重资源：先做纹理/密度预算或保留",
 "题材敏感/未判类：先选择方向，不自动进入图",
]
STATUS=["基础已用","增量已批","改过但仍候选","首批暂缓","只归一化","独立设计原型"]
COLORS=r"blue|green|red|yellow|purple|black|white|brown|orange|gray|grey|gold|silver|copper|iron|bronze|pale|dark|light"
STRUCTURE=r"(^|_)(wall|floor|door|doorframe|roof|window|beam|pillar|column|fence|barrier|bench|bridge|step|stairs|ground|arch|chimney|railing|rubble|rock_medium|barrel|chest|crate)(_|$)"
DEVICES=r"(^|_)(torch|lamp|flame|fireplace|candle|grate|lever|trap|switch|crank|fountain|wagon|gate|lift|portal|bell)(_|$)"
RESERVED=r"(^|_)(weapon|sword|shield|helmet|skull|bone|bow|arrow|axe|blade|dagger|trap)(_|$)"
def jsonfile(path):return json.loads(path.read_bytes())
def family(row):
    name=row["name"].lower()
    orig=name
    if re.match("^(copper|iron|silver|gold|tin|bronze|ore)_",name):
        name=re.sub("^(copper|iron|silver|gold|tin|bronze|ore)_","metal_",name)
    name=re.sub(r"_(?:"+COLORS+r"|weathered|labeled|broken)$","",name)
    name=re.sub(r"_(?:"+COLORS+r"|weathered|labeled|broken)$","",name)
    name=re.sub(r"_(\d+|[a-e])$","",name)
    if name==orig and re.match(r"^(rockpath_|pebble_|petal_)",name):
        name=re.sub(r"_[0-9]+$","",name)
    return row["pack"]+":"+name
def lane(r,status):
    if status<2:return 0
    n=r["name"].lower()
    alpha={m["alpha"] for m in r["materials"]}
    if re.search(RESERVED,n):return 8
    if re.search(DEVICES,n):return 6
    if "BLEND" in alpha:return 4
    if re.search(STRUCTURE,n) and not (n.startswith("rockpath_") or n.startswith("pebble_")):return 5
    if r["triangles"]>2500 or any(t["pixels"] and max(t["pixels"])>1024 and
       any(k!="albedo-srgb" for k in t["roles"]) for t in r["textures"]):return 7
    if "MASK" in alpha:return 3
    if r["category"] in ("植被","岩石","道路"):return 2
    if r["category"]=="待分类":return 8
    if r["triangles"]>1200 or r["artifactBytes"]>1400000:return 7
    return 1
def project(source, approved, priority, adapted_dirs):
    begin=perf_counter()
    tab=jsonfile(source)
    assert tab["schema"]=="windstars.e10b.stage.1" and len(tab["rows"])==531
    rows=sorted(tab["rows"],key=lambda r:r["id"])
    assert len({r["id"] for r in rows})==531 and all(r["license"]=="CC0-1.0" for r in rows)
    old={f"qtn:{pack}:{r['name']}" for pack,raw in jsonfile(ROOT/"src/resources/e09-data.json").items() for r in raw["models"] if r["approved"]}
    prod={r["id"] for r in jsonfile(approved)["rows"]}
    held={r["id"] for r in jsonfile(priority)["rows"] if r["decision"]=="hold"}
    work={r["id"] for d in adapted_dirs for r in jsonfile(d/"stage.json")["rows"]}
    archetype="kaykit:dungeon:wall_doorway_sides"
    bygeo=defaultdict(list)
    byfam=defaultdict(list)
    byatlas=defaultdict(list)
    full_roles={("albedo-srgb",),("normal-linear",),("metal-rough-linear",)}
    for r in rows:
        bygeo[r["geometrySha256"]].append(r["id"])
        byfam[family(r)].append(r)
        maps=r["textures"]
        if len(maps)==3 and {tuple(t["roles"]) for t in maps}==full_roles and all(m["alpha"]=="OPAQUE" for m in r["materials"]):
            signature=tuple(sorted((tuple(t["roles"]),t["sha256"],t["bytes"],tuple(t["pixels"])) for t in maps))
            byatlas[signature].append(r)
    groups=sorted((sig,sorted(ids)) for sig,ids in bygeo.items() if len(ids)>1)
    gp={k:i for i,(k,_) in enumerate(groups)}
    fms=sorted(byfam)
    indexes={z:i for i,z in enumerate(fms)}
    statuses=Counter()
    lanes=Counter()
    entries=[]
    proofed=old|prod
    for r in rows:
        i=r["id"];fam=family(r)
        status=0 if i in old else 1 if i in prod else 5 if i==archetype else 3 if i in held else 2 if i in work else 4
        l=lane(r,status)
        statuses[STATUS[status]]+=1
        lanes[LANES[l]]+=1
        entries.append([i,l,status,indexes[fam],gp.get(r["geometrySha256"],-1)])
    ids={row[0]:row for row in entries}
    # Mechanical first choice for what to examine, not an aesthetic decision
    # and not a reason to discard useful variations.
    candidates=[]
    for f in fms:
        options=byfam[f]
        if any(a["id"] in proofed for a in options):continue
        ready=[r for r in options if ids[r["id"]][1] in (1,2,3) and ids[r["id"]][2] in (2,4)]
        if ready:
            chosen=min(ready,key=lambda r:(ids[r["id"]][1],r["artifactBytes"],r["triangles"],r["id"]))
            candidates.append(chosen["id"])
    # Shared bytes are a batching aid, never authority to reuse geometry,
    # collisions or an approval on a sibling with the same material.
    atlas_cohorts=[]
    for signature, siblings in sorted(byatlas.items(),key=lambda t:(-len(t[1]),t[0])):
        if len(siblings)<2:continue
        group=[r["id"] for r in siblings]
        atlas_cohorts.append({
            "models":len(group),"ids":group,"alreadyAdmitted":sorted(set(group)&proofed),
            "technicallyAdapted":sorted(set(group)&work),
            "lanes":dict(sorted(Counter(LANES[ids[i][1]] for i in group).items())),
            "sourceCompressedBytes":sum(v[2] for v in signature),
            "sourceUncompressedBaseRGBABytes":sum(v[3][0]*v[3][1]*4 for v in signature),
            "textures":[{"role":v[0][0],"sha256":v[1],"bytes":v[2],"pixels":v[3]} for v in signature],
        })
    result={
        "schema":"windstars.e10b.review-route.1","count":len(entries),
        "note":"Name families are provisional; same-geometry groups are measured normalized pose/tessellation only. This is a planning aid, NOT proof of visual approval, market fit or physics.",
        "intakeIndexSha256":hashlib.sha256(source.read_bytes()).hexdigest(),
        "laneLabels":LANES,"statusLabels":STATUS,
        "rowColumns":["id","lane index","status index","name family index","measured same geometry group index or -1"],
        "rows":entries,"nameFamilies":fms,"sameGeometryGroups":groups,
        "suggestedNextRepresentatives":sorted(candidates),"statusCounts":dict(statuses),"laneCounts":dict(lanes),
        "sharedPBRAtlasCohorts":atlas_cohorts,
        "sharedPBRNote":"Identical source triplets allow one texture adaptation per cohort. Geometry, fit, artistic scope and packing approvals still remain per ID."
    }
    return result,round(perf_counter()-begin,3)
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("normalized",type=Path,help="existing M7 staged index.json")
    p.add_argument("output",type=Path)
    p.add_argument("adapted",type=Path,nargs="+",help="one or more pre-existing adaptation caches")
    p.add_argument("--approved",type=Path,default=ROOT/"src/resources/e10b-approved.json")
    p.add_argument("--priority",type=Path,default=ROOT/"tools/e10b-production-reviews.json")
    spec=p.parse_args()
    value,seconds=project(spec.normalized,spec.approved,spec.priority,spec.adapted)
    with spec.output.open("x",encoding="utf-8") as f:
        f.write(json.dumps(value,ensure_ascii=False,separators=(",",":"),sort_keys=True)+"\n")
    print(json.dumps({"rows":value["count"],"seconds":seconds,"families":len(value["nameFamilies"]),
        "measured":len(value["sameGeometryGroups"]),"representatives":len(value["suggestedNextRepresentatives"]),
        "status":value["statusCounts"]},ensure_ascii=False,sort_keys=True))
