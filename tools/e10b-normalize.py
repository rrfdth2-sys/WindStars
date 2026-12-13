#!/usr/bin/env python3
"""Deterministic developer-side glTF normalization, geometry and material audit.

Never replaces the player's GLB/registry; canonical records preserve source pose,
pivots, materials and pixels. GLB views can be materialized on request.
"""
import argparse
from collections import defaultdict
import hashlib
import importlib.util
import itertools
import math
from pathlib import Path
import re
import struct
import sys
import time

here = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("e10b_intake", here/"e10b-intake.py")
intake = importlib.util.module_from_spec(spec)
spec.loader.exec_module(intake)
sha, encode, need, read_json = intake.sha, intake.encoded, intake.need, intake.read_json
KEY = re.compile(r"[a-z0-9-]+:[a-z0-9-]+:[a-zA-Z0-9_.-]+")
HEX = re.compile(r"[0-9a-f]{64}")
IDENTITY = (1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1)
# Geometry tolerance 0.01 mm in authored glTF scene units. Identifies matching
# tessellation in the local orientation, not perceptual similarity/approval.
QUANTIZE = 100000
COMPONENT = {5120:"b", 5121:"B", 5122:"h", 5123:"H", 5125:"I", 5126:"f"}
NCOMP = {"SCALAR":1, "VEC2":2, "VEC3":3, "VEC4":4}
CATEGORIES = [
    (r"^(?:ore|copper|iron|gold|tin|silver|coal|crystal|gem|ingot|nugget|pearl|quartz|diamond|ruby|sapphire|emerald)(?:_|$)", "矿物", "矿料与晶体", ["矿洞","矿脉","晶洞","矿样"]),
    (r"rock|pebble|stone_chunk|rubble", "岩石", "块石", ["天然岩洞","山地","矿洞"]),
    (r"ruin|altar|statue|tomb|gravestone|coffin|sarcophagus|column|pillar|plinth", "遗迹", "遗迹构件", ["地下遗迹","石刻"]),
    (r"mine|rail|wagon|cart|cage|trap|grate|gate|torch|candle|chandelier|dungeon|barrier", "地下设施", "地下设施", ["矿道","洞室"]),
    (r"fern|vine|flower|mushroom|clover|bush|grass|tree|pine|plant|leaf|leaves|hedge|petal", "植被", "植被", ["天然岩洞","地表"]),
    (r"fence|roof|chimney|floor|stair|wall|door|window|balcony|support|corner|arch|beam|pillar|tile|frame|overhang|holecover|brick|border", "建筑", "建筑构件", ["村落","建筑轮廓"]),
    (r"chest|barrel|crate|chair|table|cabinet|shelf|shelv|bench|bed|container|jug|basket|rack|keg|bag|bookcase|pot|box|stool|trunk", "家具", "陈设与储物", ["村落","矿道","房间"]),
    (r"banner|flag|carpet|rug|bottle|cup|skull|bone|book|scroll|chain|weapon|sword|shield|coin|food|bread|apple|plank|key|plate|textile|fabric|cloth", "装饰", "装饰与杂物", ["布景"]),
]

def category(id, name):
    n = name.lower()
    for pattern, group, title, tags in CATEGORIES:
        if re.search(pattern,n):
            if group == "岩石" and "path" in n: return "道路","石质路面",["村落","路面"]
            return group, title, tags
    if id.startswith("kaykit:resource-bits:"):
        return "装饰","资源小件",["资源陈设","待细分"]
    return "待分类","待人工归类",[]

def product(a, b):
    return tuple(sum(a[k*4+i]*b[j*4+k] for k in range(4)) for j in range(4) for i in range(4))

def num(values, n):
    need(isinstance(values,(list,tuple)) and len(values) == n and
         all(type(v) in (int,float) and math.isfinite(v) for v in values),"invalid transform")
    return values

def local(node):
    if "matrix" in node:
        need(not ({"translation", "rotation", "scale"} & node.keys()),"mixed matrix and TRS")
        m = num(node["matrix"], 16)
        need([m[3],m[7],m[11],m[15]] == [0,0,0,1],"non-affine transform")
        return m
    tx,ty,tz = num(node.get("translation",(0,0,0)),3)
    x,y,z,w = num(node.get("rotation",(0,0,0,1)),4)
    sx,sy,sz = num(node.get("scale",(1,1,1)),3)
    q = x*x+y*y+z*z+w*w
    need(abs(q-1) < 0.001 and sx*sy*sz != 0,"invalid quaternion or zero scale")
    return (
        sx*(1-2*(y*y+z*z)),sx*2*(x*y+z*w),sx*2*(x*z-y*w),0,
        sy*2*(x*y-z*w),sy*(1-2*(x*x+z*z)),sy*2*(y*z+x*w),0,
        sz*2*(x*z+y*w),sz*2*(y*z-x*w),sz*(1-2*(x*x+y*y)),0,
        tx,ty,tz,1,
    )

def idx(items, key, why):
    need(type(key) is int and 0 <= key < len(items),why)
    return items[key]

def proj(m, p):
    x,y,z=p
    return tuple(m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12] for i in range(3))

def checked_bytes(cas, key):
    need(isinstance(key,str) and HEX.fullmatch(key),"invalid object hash")
    file = cas / key
    need(file.is_file() and not file.is_symlink(),"missing source object " + key)
    data = file.read_bytes()
    need(sha(data) == key,"corrupt source object " + key)
    return data

def accessor(doc, key, buffers):
    a = idx(doc.get("accessors",[]),key,"missing accessor")
    need("sparse" not in a and "bufferView" in a,"sparse/implicit accessors need separate review")
    view = idx(doc.get("bufferViews",[]),a["bufferView"],"missing bufferView")
    form = COMPONENT.get(a["componentType"])
    lanes = NCOMP.get(a["type"])
    need(form and lanes, "unsupported accessor format")
    fmt = struct.Struct("<"+form*lanes)
    buffer = idx(buffers,view["buffer"],"missing buffer")
    start = view.get("byteOffset",0)
    end = start + view["byteLength"]
    pos = start + a.get("byteOffset",0)
    stride = view.get("byteStride",fmt.size)
    count = a["count"]
    need(all(type(x) is int for x in [start,end,pos,stride,count]) and 0 < count <= 2_000_000
         and 0 <= start <= pos and fmt.size <= stride <= 252
         and pos+(count-1)*stride+fmt.size <= end <= len(buffer),"accessor outside validated extent")
    return a, (fmt.unpack_from(buffer,pos+i*stride) for i in range(count))

def shape(doc, buffers):
    need(not (doc.get("animations") or doc.get("skins") or doc.get("cameras") or doc.get("extensionsRequired")),
         "not static core glTF; dynamic/extension review required")
    scene = idx(doc.get("scenes",[]),doc.get("scene",0),"missing default scene")
    nodes, meshes = doc.get("nodes",[]),doc.get("meshes",[])
    display = []
    visited=set()
    def traverse(i, parent, active):
        n = idx(nodes,i,"bad scene node")
        need(i not in active and i not in visited and not n.get("weights") and not n.get("extensions"),
             "cyclic/multi-parent/model animation scene")
        visited.add(i)
        m = product(parent, local(n))
        if "mesh" in n:
            mesh=idx(meshes,n["mesh"],"bad mesh index")
            need(not mesh.get("weights"),"morph targets require separate review")
            for p in mesh["primitives"]:
                need(p.get("mode",4)==4 and not p.get("targets") and not p.get("extensions"),
                     "model is not a plain static triangle-list")
                attrs=p["attributes"]
                positions, raw=accessor(doc,attrs["POSITION"],buffers)
                need(positions["type"]=="VEC3" and positions["componentType"]==5126,
                     "position must be noncompressed xyz")
                xyz=[proj(m,a) for a in raw]
                need(all(math.isfinite(y) and abs(y)<100000 for p0 in xyz for y in p0),
                     "non-finite or dishonest model extent")
                for semantic,key in sorted(attrs.items()):
                    if semantic=="POSITION":continue
                    description,data=accessor(doc,key,buffers)
                    need(description["count"]==len(xyz),"vertex attribute count mismatch")
                    if description["componentType"]==5126:
                        need(all(math.isfinite(u) for t in data for u in t),"nonfinite attributes")
                if "indices" in p:
                    dd, raw_indices=accessor(doc,p["indices"],buffers)
                    need(dd["type"]=="SCALAR" and dd["componentType"] in (5121,5123,5125),
                         "bad index format")
                    triangle_ids=[t[0] for t in raw_indices]
                else:
                    triangle_ids=list(range(len(xyz)))
                need(len(triangle_ids)%3==0 and all(0<=j<len(xyz) for j in triangle_ids),"invalid triangle indices")
                if "material" in p:
                    idx(doc.get("materials",[]),p["material"],"bad primitive material")
                display.append((xyz,triangle_ids,p["material"] if "material" in p else -1))
        for child in n.get("children",[]):traverse(child,m,active|{i})
    for i in scene.get("nodes",[]):traverse(i,IDENTITY,set())
    need(display,"no active drawable geometry")
    floor=[min(p[k] for xyz,_,_ in display for p in xyz) for k in range(3)]
    top=[max(p[k] for xyz,_,_ in display for p in xyz) for k in range(3)]
    extent=[b-a for a,b in zip(floor,top)]
    need(max(extent)>0.00001,"degenerate geometry")
    tris=[]
    degenerate=0
    for xyz,ii,_ in display:
        qp=[tuple(round((v-u)*QUANTIZE) for u,v in zip(floor,p)) for p in xyz]
        for j in range(0,len(ii),3):
            pts=sorted((qp[ii[j]],qp[ii[j+1]],qp[ii[j+2]]))
            if len(set(pts))<3:degenerate+=1
            tris.append(hashlib.sha256(struct.pack("<9q",*itertools.chain(*pts))).digest())
    need(len(tris)>degenerate,"all triangles degenerate")
    return display,floor,top,extent,len(tris),degenerate,sha(b"".join(sorted(tris)))

def dimensions(data):
    if data.startswith(b"\x89PNG\r\n\x1a\n") and len(data)>24 and data[12:16]==b"IHDR":
        return "png",list(struct.unpack_from(">II",data,16))
    if data.startswith(b"\xff\xd8\xff"):
        i=2
        while i+6<len(data):
            need(data[i]==255,"malformed JPEG marker")
            while i<len(data) and data[i]==255:i+=1
            code=data[i]; i+=1
            size=struct.unpack_from(">H",data,i)[0]
            if code in (192,193,194,195):
                h,w=struct.unpack_from(">HH",data,i+3)
                return "jpg",[w,h]
            need(size>=2,"invalid JPEG block")
            i+=size
    raise ValueError("not a supported lossless review texture header")

def material_info(doc, mats):
    rows=[];roles=defaultdict(set)
    for i in sorted({r for r in mats if r>=0}):
        m=doc["materials"][i]
        p=m.get("pbrMetallicRoughness",{})
        base=num(p.get("baseColorFactor",[1,1,1,1]),4)
        row={"name":m.get("name",f"Material {i+1}"),"baseColorLinear":base,
             "alpha":m.get("alphaMode","OPAQUE"),"twoSided":m.get("doubleSided",False),
             "metallic":p.get("metallicFactor",1),"roughness":p.get("roughnessFactor",1)}
        for owner,key,role in [(p,"baseColorTexture","albedo-srgb"),(p,"metallicRoughnessTexture","metal-rough-linear"),
                               (m,"occlusionTexture","occlusion-linear"),(m,"normalTexture","normal-linear"),
                               (m,"emissiveTexture","emission-srgb")]:
            if key in owner:
                t=idx(doc.get("textures",[]),owner[key]["index"],"invalid texture index")
                u=idx(doc.get("images",[]),t.get("source"),"invalid image index")
                need(isinstance(u.get("uri"),str),"embedded texture needs separate review adapter")
                roles[u["uri"]].add(role)
        rows.append(row)
    return rows,roles

def render_name(slug):
    need(KEY.fullmatch(slug), "invalid catalog ID")
    return sha(slug.encode())[:24]

def stage(d, source, out):
    id=d["id"]
    name=render_name(id)
    doc=read_json(checked_bytes(source,d["sourceSha256"]))
    deps={a["uri"]:(a,checked_bytes(source,a["sha256"])) for a in d["dependencies"]}
    need(len(deps)==len(d["dependencies"]),"duplicate dependency URI")
    used_records=[(u,b[0]["sha256"],len(b[1])) for u,b in sorted(deps.items())]
    need(sha(encode([d["sourceSha256"],used_records]))==d["sourceSetSha256"],"intake modified")
    bins=[deps[b["uri"]][1] for b in doc["buffers"]]
    for b,buf in zip(doc["buffers"],bins):
        need(b["byteLength"]==len(buf),"buffer extent changed")
    display,lo,hi,extent,faces,broken,geometry=shape(doc,bins)
    mats,roles=material_info(doc,[m for _,_,m in display])
    variants=[]; objects={}
    for typ in ("buffers","images"):
        for b in doc.get(typ,[]):
            uri=b["uri"]
            dep,payload=deps[uri]
            if typ=="buffers":
                ext="bin"
            else:
                ext,pixels=dimensions(payload)
                need(0<max(pixels)<=8192 and min(pixels)>0,"texture exceeds pixel budget")
                variants.append({"sha256":dep["sha256"],"bytes":len(payload),"pixels":pixels,
                                 "roles":sorted(roles[uri]),"policy":"source pixels; only optimize with reviewed comparison"})
            addr=dep["sha256"]+"."+ext
            objects[addr]=payload
            b["uri"]="../objects/"+addr
    category_name,title,tags=category(id,d["name"])
    author_color=("手绘风格源包" if id.startswith("qtn:") else "低多边形源包")
    if category_name in ("建筑","遗迹","道路","地下设施"):
        pivot="keep-authored modular anchor"
        collider={"kind":"manual-review", "reason":"walkable openings or attachment surfaces must not be boxed automatically"}
    elif category_name in ("矿物","岩石","家具"):
        pivot="keep-authored; floor-center suggestion for free placement only"
        collider={"kind":"box-suggestion","size":[round(x,5) for x in extent]}
    else:
        pivot="keep-authored"
        collider={"kind":"none-suggestion","reason":"decorative until approved; no runtime allocation"}
    artifact=encode(doc)+b"\n"
    for addr,content in sorted(objects.items()):
        p=out/"objects"/addr
        if not p.exists():
            with p.open("xb") as f:f.write(content)
        else:
            need(not p.is_symlink() and intake.hashfile(p)==addr.split('.')[0],"staging object corrupted")
    (out/"models"/(name+".gltf")).write_bytes(artifact)
    anchors=[(lo[0]+hi[0])/2, lo[1], (lo[2]+hi[2])/2]
    return {"id":id,"name":d["name"],"titleZh":title+" · "+d["name"],"labelBasis":"name-rule not manual approval",
      "category":category_name,"tags":[*tags,category_name,author_color],"pack":d["pack"],"license":d["license"],
      "sourceSha256":d["sourceSha256"],"sourceSetSha256":d["sourceSetSha256"],"geometrySha256":geometry,
      "sourceArtReview":d["artReview"],"artReview":"pending","runtimeApproved":False,"mapReference":"not-scanned",
      "technicalStage":"normalized-awaiting-render", "preview":{"path":"models/"+name+".gltf","sha256":sha(artifact)},
      "bounds":{"min":[round(x,5) for x in lo],"max":[round(x,5) for x in hi],"size":[round(x,5) for x in extent]},
      "unitBasis":"glTF Y-up nominal metres; authoring scale retained, physical scale not art approved",
      "pivot":{"authored":[0,0,0],"floorCenterSuggestion":[round(x,5) for x in anchors],"policy":pivot},
      "triangles":faces,"repeatedVertexTriangles":broken,"vertices":sum(len(xyz) for xyz,_,_ in display),
      "primitiveDraws":len(display),"materials":mats,"textures":variants,"collision":collider,
      "artifactObjects":sorted(objects), "artifactBytes":len(artifact)+sum(len(b) for b in objects.values()),
      "lod":{"level0":faces,"review":"evaluate optional derivative after measuring render/collider budgets"}}

def main():
    a=argparse.ArgumentParser()
    a.add_argument("intake",type=Path)
    a.add_argument("raw",type=Path)
    a.add_argument("output",type=Path)
    args=a.parse_args()
    begin=time.perf_counter()
    doc=read_json(args.intake.read_bytes())
    need(doc["schema"]=="windstars.e10b.intake.1" and doc["base"]==intake.PINS["base"],"wrong intake schema")
    need(not args.output.exists(),"use a new output directory for a reproducible build")
    dest=intake.prepare_cache(args.output)
    (dest/"models").mkdir()
    (dest/"objects").mkdir()
    ids=set();rows=[];failures=[]
    for d in doc["rows"]:
        need(d["id"] not in ids and d["runtimeApproved"] is False and d["license"]=="CC0-1.0"
             and d["technicalStage"]=="source-verified","invalid intake claim")
        ids.add(d["id"])
        try:rows.append(stage(d,args.raw,dest))
        except (ValueError,KeyError,TypeError,IndexError,OverflowError,struct.error) as e:
            failures.append({"id":d["id"],"stage":"normalize","reason":str(e)})
    geo=defaultdict(list)
    for row in rows:geo[row["geometrySha256"]].append(row["id"])
    digests=sum(f.stat().st_size for f in (dest/"objects").iterdir())
    index={"schema":"windstars.e10b.stage.1","sourceBase":doc["base"],"sourceIntakeSha256":sha(encode(doc)),
           "listed":doc["listed"],"staged":len(rows),"geometrySignatures":len(geo),
           "matchingGeometryGroups":[v for v in geo.values() if len(v)>1],
           "objects":len(list((dest/"objects").iterdir())),"objectBytes":digests,
           "totalReferenceBytes":sum(r["artifactBytes"] for r in rows),
           "rows":rows,"rejected":[*doc["rejects"],*failures]}
    (dest/"index.json").write_bytes(encode(index)+b"\n")
    print(f"normalized {len(rows)}/{doc['listed']}; geometric signatures {len(geo)};"
          f" {len(failures)} rejects; {time.perf_counter()-begin:.3f}s", file=sys.stderr)
    return bool(failures)

if __name__=="__main__":
    raise SystemExit(main())
