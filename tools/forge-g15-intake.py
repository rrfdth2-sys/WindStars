#!/usr/bin/env python3
"""Read-only G15 archive adapter over the checked E10-B geometry gate.

No archive extraction, no execution of supplied code and no registry mutation.
The receipt records actual buffers, independent triangle angles, LOD relationships
and recipe references. Archive declarations are evidence, not publication grants.
"""
import argparse
from collections import Counter
import hashlib
import importlib.util
from io import BytesIO
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import stat
import struct
import unicodedata
from zipfile import ZipFile
import numpy as np
from PIL import Image

digest = lambda b: hashlib.sha256(b).hexdigest()
expected = {
    "architecture": ("WindStars_G15_Batch1_Architecture.zip", "791e63edb4630149dadb45b047fcce478c1ec4fd775b482a3ad5609b723e1768"),
    "nature": ("WindStars_G15_Batch2_Nature.zip", "c0f0dca44cf4335529a22736e00a159ab4687383b6cc9411ad5493fdca397891"),
    "village-props": ("WindStars_G15_Batch3_VillageProps.zip", "4d00bdf6012c825f5710acbe0d5d751c7d6a7fe6f67682e6f50ea83d6cf7dc57"),
    "snow-reserve": ("WindStars_G15_Bonus_SnowDLC.zip", "162700011373605fa5a8238be529aa394b30dc2f67b2c3af373ddeeca2ce2bad"),
}
pins = {
    "e10b-normalize.py":"25f741478368f8e518b9f83d376a232f758dd25b51d1b5b53533568b24c796dd",
    "e10b-intake.py":"cc99355f6a984c0b2ddd8987b544b3c5afa6acdd8cf93c766c721bb54fafde68",
}
identity = "WindStars_Y_Up_Metric"
safe_id = re.compile(r"[A-Za-z][A-Za-z0-9_]{2,67}\Z")

def demand(x, why):
    if not x:
        raise ValueError(why)

def normalized(n):
    demand(n and not n.startswith("/") and not any(c in n for c in "\\:%?#") and not any(ord(c)<32 for c in n),
           "absolute, escaped or control-bearing path")
    bits = n.rstrip("/").split("/")
    demand(all(b not in ("", ".", "..") and b==b.strip(" .") for b in bits), "non-portable path")
    return unicodedata.normalize("NFC", "/".join(bits)).casefold()

def safe_members(z):
    infos = z.infolist()
    demand(len(infos)<=512 and sum(i.file_size for i in infos)<=16*1024*1024, "expanded data budget exceeded")
    all_keys, names = set(), set()
    for i in infos:
        n=i.orig_filename
        k=normalized(n)
        mode=stat.S_IFMT(i.external_attr >> 16)
        demand(k not in all_keys and mode in (0,stat.S_IFREG,stat.S_IFDIR) and not i.flag_bits&1,
               "duplicate, encrypted, link or special entry")
        demand(i.file_size<=5*1024*1024 and i.file_size<=max(4096,i.compress_size*1800),"unsafe member expansion")
        demand(not n.lower().endswith((".zip",".tar",".gz",".7z",".rar")), "nested archive")
        all_keys.add(k)
        if not i.is_dir(): names.add(n)
    demand(z.testzip() is None,"ZIP CRC mismatch")
    roots={p.split("/")[0] for p in names}; demand(len(roots)==1,"mixed archive roots")
    root=next(iter(roots))
    for n in names:
        demand(n.startswith(root+"/"),"loose root member")
    return root,names,sum(z.getinfo(n).file_size for n in names)

def relative(owner, uri, root, names):
    demand(isinstance(uri,str) and uri and not uri.startswith("/") and not any(c in uri for c in "\\:%?#")
           and not any(ord(c)<32 for c in uri),"external or malformed texture URI")
    resolved=posixpath.normpath(posixpath.join(posixpath.dirname(owner),uri))
    demand(resolved.startswith(root+"/") and resolved in names,"dependency escapes package or is missing")
    return resolved

def split_glb(blob):
    demand(len(blob)>=28 and struct.unpack_from("<4sII",blob)==(b"glTF",2,len(blob)), "bad GLB header")
    count,tag=struct.unpack_from("<I4s",blob,12)
    demand(tag==b"JSON" and count%4==0 and 20+count+8<=len(blob), "bad GLB JSON chunk")
    doc=json.loads(blob[20:20+count])
    n,t=struct.unpack_from("<I4s",blob,20+count); b=blob[28+count:]
    demand(t==b"BIN\0" and n==len(b) and n%4==0,"bad GLB BIN chunk")
    want=doc["buffers"]; demand(len(want)==1 and "uri" not in want[0],"external GLB buffer")
    used=want[0]["byteLength"]
    demand(0<=n-used<=3 and not any(b[used:]),"GLB buffer size disagrees with BIN chunk")
    return doc,b[:used]

def asset(engine,z,name,row,lod,root,names):
    raw=z.read(name); g,b=split_glb(raw)
    draw,*_,faces,_repeat,geometry=engine.shape(g,[b])
    demand(g["nodes"][0]["extras"]["coordinate_system"]==identity,"coordinate system mismatch")
    demand(g["nodes"][0].get("name") in {row["asset_id"],row["asset_id"]+"_"+lod.upper()},
           "GLB logical asset ID mismatch")
    declared=row[f"{lod}_triangles"]
    materials, roles=engine.material_info(g,[m for _,_,m in draw])
    wanted=root+"/"+row["shared_texture"]
    actual={relative(name,uri,root,names) for uri in roles}
    demand(len(actual)==1 and wanted in actual and len(g.get("images",[]))==1,"wrong shared atlas binding")
    tex=z.read(wanted)
    kind,dims=engine.dimensions(tex)
    demand(kind=="png" and max(dims)<=2048,"unsupported or oversized atlas")
    Image.open(BytesIO(tex)).verify()
    valid_faces=[]; areas=[]; points=[]; edge=Counter()
    deg=[0,0]; missing_normals=0
    for mesh in g["meshes"]:
        missing_normals+=sum("NORMAL" not in p["attributes"] for p in mesh["primitives"])
    for xyz,ids,_ in draw:
        coords=np.asarray(xyz,dtype=np.float64)
        for i in range(0,len(ids),3):
            a,b,c=coords[ids[i:i+3]]
            area=float(.5*np.linalg.norm(np.cross(b-a,c-a)))
            code=tuple(sorted(tuple(round(float(v)*100000) for v in u) for u in (a,b,c)))
            if len(set(code))<3:
                deg[0]+=1; continue
            if area<=1e-10:
                deg[1]+=1; continue
            points.extend((a.tolist(),b.tolist(),c.tolist())); areas.append(area); valid_faces.append(code)
            edge.update([(code[0],code[1]),(code[0],code[2]),(code[1],code[2])])
    demand(points,"no usable triangle")
    lo=np.min(points,axis=0).round(5).tolist(); hi=np.max(points,axis=0).round(5).tolist()
    note=[]
    for issue,t in [("DEGENERATE_FACES",sum(deg)),("MISSING_NORMALS",missing_normals),("COUNT_MISMATCH",faces!=declared)]:
        if t:note.append(issue)
    return {"sha256":digest(raw),"bytes":len(raw),"geometry":geometry,"declaredTriangles":declared,
            "triangles":faces,"degenerateRepeated":deg[0],"degenerateCollinear":deg[1],"missingNormalPrimitives":missing_normals,
            "surfaceArea":round(sum(areas),6),"boundaryEdges":sum(n==1 for n in edge.values()),
            "nonManifoldEdges":sum(n>2 for n in edge.values()),"usedBounds":{"min":lo,"max":hi},
            "draws":len(draw),"issues":note,"material":materials,
            "atlas":{"sha256":digest(tex),"pixels":dims,"bytes":len(tex),"role":"albedo-srgb"},
            "licenseDeclaration":g["asset"].get("copyright"),
            "rootAnchors":[{"name":q.get("name"),"translation":q.get("translation",[0,0,0])}
                           for q in g["nodes"] if q.get("name","").startswith("Anchor_")]},set(valid_faces)

def check_recipe(q, assets):
    part=q["parts"]; demand(isinstance(part,list) and 0<len(part)<=40,"empty or excessive recipe")
    bounds=[]
    for p in part:
        demand(p["asset"] in assets, "unknown prefab part "+p["asset"])
        box=assets[p["asset"]]["lod0"]["usedBounds"]
        scale=np.asarray(p.get("scale",[1,1,1]),dtype=float)
        pos=np.asarray(p.get("pos"),dtype=float)
        heading=float(p.get("yaw",0))*np.pi/180;c=np.cos(heading);s=np.sin(heading)
        demand(scale.shape==pos.shape==(3,) and np.isfinite([*scale,*pos,heading]).all() and min(scale)>0,"bad transform")
        matrix=np.array([[c,0,s],[0,1,0],[-s,0,c]])
        for x in [box["min"][0],box["max"][0]]:
            for y in [box["min"][1],box["max"][1]]:
                for z in [box["min"][2],box["max"][2]]:
                    bounds.append(matrix@(np.array([x,y,z])*scale)+pos)
    lo=np.min(bounds,axis=0); hi=np.max(bounds,axis=0)
    return {"parts":len(part),"declaredFootprintM":q.get("footprint_m"),
            "assembledVisualExtentM":(hi-lo).round(4).tolist(),"lowestY":round(float(lo[1]),4),
            "use":"Saved design recipe with validated references/transforms. Not grounded or construction-approved."}

def one(engine,folder,category):
    filename,pin=expected[category]; p=folder/category/filename
    demand(p.is_file() and not p.is_symlink(),"missing pinned ZIP")
    raw=p.read_bytes(); demand(digest(raw)==pin,"archive fingerprint differs")
    with ZipFile(p) as z:
        root,names,total=safe_members(z)
        manifest=json.loads(z.read(root+"/assets/asset_manifest.json"))
        demand(manifest["coordinate_system"]==identity,"inconsistent declared unit")
        rows={}; declared_files=set()
        for row in manifest["assets"]:
            key=row["asset_id"]; demand(safe_id.fullmatch(key) and key not in rows,"duplicate/invalid asset ID")
            pair=[]
            for lod in ("lod0","lod1"):
                name=root+"/"+row[f"{lod}_glb"]
                demand(name in names and name not in declared_files,"missing/repeated GLB")
                declared_files.add(name); pair.append(asset(engine,z,name,row,lod,root,names))
            (a,af),(b,bf)=pair
            extent_delta=max(abs(a["usedBounds"][e][i]-b["usedBounds"][e][i]) for e in ("min","max") for i in range(3))
            ratio=b["surfaceArea"]/a["surfaceArea"]
            # Decimation by deleting faces, even if linearly cheaper, is not
            # a verified replacement surface. Do not infer acceptable LOD.
            lod_flags=[]
            if b["triangles"]>=a["triangles"]:lod_flags.append("LOD1_NOT_REDUCED")
            if a["geometry"]==b["geometry"]:lod_flags.append("LOD_GEOMETRY_IDENTICAL")
            if bf<af:lod_flags.append("LOD1_STRICT_FACE_SUBSET")
            if extent_delta>.03:lod_flags.append("LOD1_SILHOUETTE_SHIFT")
            if ratio<.75:lod_flags.append("LOD1_AREA_LOSS")
            if b["boundaryEdges"]>a["boundaryEdges"]:lod_flags.append("LOD1_EXTRA_OPEN_EDGES")
            if a["atlas"]!=b["atlas"]:lod_flags.append("LOD_ATLAS_CHANGED")
            if a["rootAnchors"]!=b["rootAnchors"]:lod_flags.append("LOD_ANCHOR_CHANGED")
            rows[key]={"lod0":a,"lod1":b,"lodFlags":lod_flags,"lodAreaRatio":round(ratio,4),
                       "lodExtentChangeM":round(extent_delta,4),"reuse":"Original procedural; not existing CC0 stock reuse",
                       "admission":"HOLD" if category=="snow-reserve" or a["issues"] or b["issues"] or lod_flags else "REVIEW"}
        demand(declared_files=={n for n in names if n.endswith(".glb")},"manifest omits GLBs")
        defs={}
        for f in sorted(n for n in names if "/prefabs/" in n and n.endswith(".json")):
            for key,r in json.loads(z.read(f))["prefabs"].items():
                demand(safe_id.fullmatch(key) and key not in defs,"invalid/duplicate recipe ID")
                defs[key]=check_recipe(r,rows)
        ids=[m[k]["licenseDeclaration"] for m in rows.values() for k in ("lod0","lod1")]
        textures={m[k]["atlas"]["sha256"] for m in rows.values() for k in ("lod0","lod1")}
        demand(len(set(ids))==1 and len(textures)==1,"unexpected license/atlas split")
        docs=[n for n in names if re.search(r"license|licence|provenance|source_audit",n,re.I)]
        return {"name":filename,"sha256":pin,"bytes":len(raw),"expandedBytes":total,"members":len(names),
            "assetCount":len(rows),"glbCount":len(declared_files),"crc":"PASS","archivePathSafety":"PASS",
            "declaredLicense":ids[0],"rightsEvidence":"Embedded project CC0 statement; no independent authority check or release approval.",
            "accompanyingProvenanceNotes":[PurePosixPath(n).name for n in sorted(docs)],
            "thirdPartyCodeExecuted":False,"prefabs":defs,"stableIds":sorted(rows),"rows":rows,
            "degenerateLod0":sum(a["lod0"]["degenerateRepeated"]+a["lod0"]["degenerateCollinear"] for a in rows.values()),
            "degenerateLod1":sum(a["lod1"]["degenerateRepeated"]+a["lod1"]["degenerateCollinear"] for a in rows.values()),
            "explicitSnowReserve":category=="snow-reserve","officialApproval":"NOT GRANTED"}

def stage_lod0(engine,folder,packs,out):
    """Two cleaned terrain candidates and one tiny private prop, never a release."""
    demand(not out.exists() and out.resolve()==out.absolute(),"stage must be a fresh private directory")
    out.mkdir(mode=0o700,parents=True)
    wanted={
        "village-props": ["SM_Prop_FirewoodStack"],
        "nature": ["SM_Nature_CliffStrata","SM_Nature_GravelShoal"],
    }
    result={}
    for category,keys in wanted.items():
        filename,pin=expected[category]
        with ZipFile(folder/category/filename) as z:
            root,names,_=safe_members(z)
            manifest=json.loads(z.read(root+"/assets/asset_manifest.json"))
            for key in keys:
                a=next(r for r in manifest["assets"] if r["asset_id"]==key)
                source=root+"/"+a["lod0_glb"]; orig=z.read(source)
                audited=packs[category]["rows"][key]["lod0"]
                demand(digest(orig)==audited["sha256"],"LODto-stage mismatch")
                g,raw=split_glb(orig)
                demand(all(tuple(engine.local(n))==engine.IDENTITY for n in g["nodes"]),
                       "local sanitizer requires identity mesh and root-anchor transforms")
                buf=bytearray(raw)
                def view(v,target=None):
                    buf.extend(b"\0"*(-len(buf)%4))
                    item={"buffer":0,"byteOffset":len(buf),"byteLength":len(v)}
                    if target:item["target"]=target
                    n=len(g["bufferViews"]);g["bufferViews"].append(item);buf.extend(v)
                    return n
                removed=0
                for mesh in g["meshes"]:
                    for prim in mesh["primitives"]:
                        _,xyz=engine.accessor(g,prim["attributes"]["POSITION"],[raw])
                        _,ix=engine.accessor(g,prim["indices"],[raw])
                        xyz=np.asarray(list(xyz),dtype=np.float64); ix=np.asarray(list(ix),dtype=np.uint32).reshape(-1,3)
                        t=xyz[ix]
                        area=.5*np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)
                        rounded=np.rint(t*100000)
                        eq=(rounded[:,0]==rounded[:,1]).all(1)|(rounded[:,1]==rounded[:,2]).all(1)|(rounded[:,0]==rounded[:,2]).all(1)
                        keep=ix[(area>1e-10)&~eq].reshape(-1)
                        if len(keep)==ix.size:continue
                        demand(len(keep)>0,"sanitizer would delete entire primitive")
                        removed+=(ix.size-len(keep))//3
                        ac={"bufferView":view(keep.astype("<u4").tobytes(),34963),"componentType":5125,"count":len(keep),
                            "type":"SCALAR","min":[int(keep.min())],"max":[int(keep.max())]}
                        prim["indices"]=len(g["accessors"]);g["accessors"].append(ac)
                demand(removed==audited["degenerateRepeated"]+audited["degenerateCollinear"],"repair count disagrees with audit")
                if category=="village-props":
                    demand(not audited["issues"] and audited["triangles"]<=128 and not removed,
                           "prop not cleared for tiny near-only preview")
                for im in g["images"]:
                    tex=z.read(relative(source,im.pop("uri"),root,names))
                    demand(digest(tex)==audited["atlas"]["sha256"],"atlas bytes changed")
                    im.update(bufferView=view(tex),mimeType="image/png")
                buf.extend(b"\0"*(-len(buf)%4))
                g["buffers"]=[{"byteLength":len(buf)}]
                *_,target_count,broken,geo=engine.shape(g,[buf])
                demand(target_count==audited["triangles"]-removed and not broken,"sanitized geometry disagrees")
                if not removed:demand(geo==audited["geometry"],"unchanged prop geometry changed")
                header=json.dumps(g,separators=(",",":")).encode();header+=b" "*(-len(header)%4)
                bits=struct.pack("<4sIIII",b"glTF",2,28+len(header)+len(buf),len(header),0x4e4f534a)+header+struct.pack("<II",len(buf),0x004e4942)+buf
                filename="g15-"+key.lower().replace("_","-")+"-near.glb"
                (out/filename).write_bytes(bits)
                result[key]={"file":filename,"bytes":len(bits),"sha256":digest(bits),"triangles":target_count,"geometry":geo,
                             "sourceArchiveSha256":pin,"sourceGlbSha256":audited["sha256"],
                             "bounds":audited["usedBounds"],"strippedDegenerateFaces":removed,"atlasSha256":audited["atlas"]["sha256"],
                             "licenseDeclaration":audited["licenseDeclaration"],"role":"private decoration, no collision" if category=="village-props" else "offline terrain candidate, no map activation",
                             "lod":"LOD0 only; unaccepted LOD1 excluded"}
    (out/"stage.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    return result


def main():
    p=argparse.ArgumentParser()
    p.add_argument("folder",type=Path)
    p.add_argument("normalizer",type=Path)
    p.add_argument("receipt",type=Path)
    p.add_argument("--private-stage",type=Path)
    a=p.parse_args()
    demand(a.normalizer.name=="e10b-normalize.py","expected existing E10-B normalizer")
    for name,h in pins.items():demand(digest(a.normalizer.with_name(name).read_bytes())==h,"wrong E10-B gate revision")
    spec=importlib.util.spec_from_file_location("forge_e10b_audit",a.normalizer)
    engine=importlib.util.module_from_spec(spec);spec.loader.exec_module(engine)
    for n in ["/empty","../escape","root/../escape","root\\escape","C:/escape","root/a\x00b","root/a%2Fb","root/."]:
        try:normalized(n)
        except ValueError:pass
        else:raise ValueError("unsafe path regression")
    packs={k:one(engine,a.folder,k) for k in expected}
    all_ids=[i for p in packs.values() for i in p["stableIds"]]
    demand(len({i.casefold() for i in all_ids})==len(all_ids),"ambiguous global ID")
    base={"schema":"windstars.forge.g15-intake/1","originals":"Preserved in private Library; audit has no extraction or asset deployment.",
          "e10bEngineCommit":"27233de691835c4131bd32ef6d3c21218dd9d98c","epsilonM2":1e-10,"pathNegativeCases":8,
          "wholeGame":"NOT RUN by this audit","android":"NOT RUN","packs":packs}
    if a.private_stage:base["isolatedStage"]=stage_lod0(engine,a.folder,packs,a.private_stage)
    with a.receipt.open("x") as f:f.write(json.dumps(base,ensure_ascii=False,indent=2)+"\n")
    for k,v in packs.items():
        q={n:v[n] for n in ("assetCount","glbCount","crc","archivePathSafety","degenerateLod0","degenerateLod1")}
        print(k,json.dumps(q),len(v["prefabs"]),"recipes")

if __name__=="__main__": main()
