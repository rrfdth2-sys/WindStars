#!/usr/bin/env python3
"""Stage reviewed WindStars art as immutable, independently cacheable model revisions.

Source normalization stays development-only. Physical proxy/editor decisions are
versioned independently; the numeric gate cannot approve artwork. Never fetch.
"""
import argparse
from collections import Counter
import io
import json
from pathlib import Path
import re
import time

from PIL import Image, __version__ as PIL_VERSION
import importlib.util

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
spec = importlib.util.spec_from_file_location("normalize", HERE/"e10b-normalize.py")
norm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(norm)
need, code, sha, read = norm.need, norm.encode, norm.sha, norm.read_json
mask_spec = importlib.util.spec_from_file_location("reviewed_mask", HERE/"e10b-mask-coverage.py")
mask_tool = importlib.util.module_from_spec(mask_spec)
mask_spec.loader.exec_module(mask_tool)
pbr_spec = importlib.util.spec_from_file_location("reviewed_pbr", HERE/"e10b-pbr-atlas.py")
pbr_tool = importlib.util.module_from_spec(pbr_spec)
pbr_spec.loader.exec_module(pbr_tool)
OPAQUE_REVIEW_SEMANTICS_SHA = "ad8171b2c6f618ceae28a7507b661dd735e53ce6619b7dd02f97fea32619d9cf"
ADDRESS = re.compile(r"[a-f0-9]{64}\.(?:bin|png|jpg|gltf)")
MODEL = re.compile(r"models/[a-f0-9]{24}\.gltf")
STOCK = read((ROOT/"src/resources/e09-data.json").read_bytes())
OLD = {f"qtn:{p}:{r['name']}" for p, d in STOCK.items() for r in d["models"] if r["approved"]}
CATEGORIES = {"建筑","植被","岩石","道路","桥梁","地下设施","天空设施","家具","装饰","音效","遗迹","矿物"}
VERSION = "windstars.e10b.production.1"

def rounded(v):
    return [round(x, 6) for x in v]

def verified(path, digest, cap=8000000):
    need(path.is_file() and not path.is_symlink(), f"asset artifact missing: {path.name}")
    need(path.stat().st_size <= cap, f"asset artifact too large: {path.name}")
    b = path.read_bytes()
    need(sha(b) == digest, f"modified artifact: {path.name}")
    return b

def atomic(path, data):
    tmp = path.with_suffix(path.suffix+".partial")
    with tmp.open("xb") as file:
        file.write(data)
    tmp.replace(path)

def row_object(data, ext):
    return {"path":sha(data)+"."+ext, "bytes":len(data)}

def store_object(folder, data, ext):
    obj = row_object(data, ext)
    p = folder/obj["path"]
    if p.exists():
        verified(p, obj["path"].split(".")[0])
    else:
        atomic(p, data)
    return obj

class AtlasCache:
    """Developer-side verified transform receipts, independent of model placement."""
    def __init__(self, out):
        self.objects=out/"objects"
        self.records=out/"texture-records"
        need(not self.records.is_symlink(),"unsafe texture receipt directory")
        self.records.mkdir(exist_ok=True)
        self.built=self.hits=self.committed=0
        self.recipes={}
    def get(self, raw, policy, args, build, claims):
        tool={mask_tool.SCHEMA:"e10b-mask-coverage.py",pbr_tool.SCHEMA:"e10b-pbr-atlas.py"}.get(policy)
        if policy not in self.recipes:
            self.recipes[policy]=norm.intake.hashfile(HERE/tool) if tool else OPAQUE_REVIEW_SEMANTICS_SHA
        recipe={"schema":"windstars.e10b.atlas-receipt.1","sourceSha256":sha(raw),"policy":policy,
                "strategySha256":self.recipes[policy],"processor":PIL_VERSION,"arguments":args}
        fingerprint=sha(code(recipe))
        file=self.records/(fingerprint+".json")
        if file.exists() or file.is_symlink():
            need(not file.is_symlink() and file.is_file() and file.stat().st_size<=8192,
                 "unsafe atlas receipt")
            envelope=read(file.read_bytes());payload=envelope["record"]
            need(payload["recipe"]==recipe and sha(code(payload))==envelope["sha256"],"tracked atlas receipt corrupted")
            obj=payload["artifact"]
            need(ADDRESS.fullmatch(obj["path"]) and obj["path"].endswith(".png"),"invalid cached atlas address")
            data=verified(self.objects/obj["path"],obj["path"].split(".")[0])
            need(len(data)==obj["bytes"],"cached atlas length mismatch")
            self.hits+=1
            return data,payload["textureEvidence"]
        data,stats=build()
        self.built+=1
        claims.append((file,{"recipe":recipe,"artifact":row_object(data,"png"),"textureEvidence":stats}))
        return data,stats
    def publish(self, claims):
        # The caller must have accepted the complete model and written its
        # verified dependencies first. Quarantined models never add receipts.
        for file, payload in claims:
            obj=payload["artifact"];data=verified(self.objects/obj["path"],obj["path"].split(".")[0])
            need(len(data)==obj["bytes"],"atlas receipt cannot bind missing bytes")
            envelope={"sha256":sha(code(payload)),"record":payload}
            if file.exists():
                need(not file.is_symlink() and read(file.read_bytes())==read(code(envelope)),"atlas recipe conflict")
            else:
                atomic(file,code(envelope)+b"\n")
                self.committed+=1

def opaque_reduce(raw, limit):
    with Image.open(io.BytesIO(raw)) as img:
        need(img.mode in ("RGB","RGBA","P") and not img.info.get("icc_profile"),
             "separate color-managed review required")
        rgba=img.convert("RGBA")
        need(rgba.getchannel("A").getextrema()==(255,255),"image has nonopaque pixels")
        ratio=limit/max(img.size)
        image=rgba.convert("RGB").resize(tuple(max(1,round(p*ratio)) for p in img.size), Image.Resampling.LANCZOS)
        target=io.BytesIO()
        image.save(target,format="PNG",compress_level=9,optimize=False)
        return target.getvalue(),{}

def get_object(folder, uri, known):
    need(isinstance(uri,str) and uri.startswith("../objects/"),"not a normalized source reference")
    key = uri.removeprefix("../objects/")
    need(ADDRESS.fullmatch(key) and key in known,"normalized dependency not declared")
    return verified(folder/"objects"/key,key.split(".")[0]),key.split(".")[1]

def official_provenance(stage, receipt):
    if receipt.get("schema") == "windstars.e10b.stage.1":
        raise ValueError("use the source intake receipt, not the normalized development index")
    if "packs" in receipt:
        need(sha(code(receipt)) == stage.get("sourceIntakeSha256"),"intake receipt does not match staged bytes")
        packs={p["key"]:p for p in receipt["packs"]}
        for r in receipt["rows"]:
            pack=packs[r["pack"]]
            auth=pack["license"]
            need(pack["crcAndArchiveDigestVerified"] and auth["spdx"]=="CC0-1.0","no verified license")
            yield (r["id"], {"archiveSha256":pack["sha256"],"licenseSha256":auth["sha256"],
                "author":auth["author"],"license":auth["spdx"],"publisher":auth["origin"],"sourcePath":r["path"],
                "sourceSetSha256":r["sourceSetSha256"],"sourceSha256":r["sourceSha256"],
                "sourceFiles":[{k:d[k] for k in ["sha256","bytes","uri"]} for d in r["dependencies"]]})
    elif receipt.get("schema") == "windstars.e10b.incremental-state.1":
        for ident, r in receipt["assets"].items():
            cur=r["current"]; p=cur["provenance"]; src=p["source"]; staged=r["stage"]
            need(src["license"]=="CC0-1.0","no verified incremental license")
            yield (ident, {"archiveSha256":p["archiveSha256"],"licenseSha256":src["licenseSha256"],
                "author":src["author"],"license":src["license"],"publisher":src["url"],"sourcePath":p["archiveModel"],
                "sourceSetSha256":p["canonicalSource"],"sourceSha256":staged["sourceSha256"],
                "sourceFiles":[{k:d[k] for k in ["sha256","bytes","uri"]} for d in p["sourceDependencies"]],
                "sourceHistory":[previous["provenance"]["canonicalSource"] for previous in r["history"]],
                "normalizedArtifact":cur["normalizedSha256"]})
    else:
        raise ValueError("unsupported origin evidence schema")

def prepare_one(stage, row, decision, source, atlas):
    need(source["license"] == row["license"] == "CC0-1.0"
         and source["sourceSetSha256"] == decision["sourceSetSha256"] == row["sourceSetSha256"]
         and source["sourceSha256"] == decision["sourceSha256"] == row["sourceSha256"],
         "source or license changed: renewed review required")
    need(source.get("normalizedArtifact",row["preview"]["sha256"])==row["preview"]["sha256"],
         "active normalized artifact changed")
    need(re.match(r"^https://[^/?#]+/",source["publisher"]) and
         all(norm.HEX.fullmatch(source[k]) for k in ("archiveSha256","licenseSha256")),
         "missing license/source pins")
    model = row["preview"]
    need(MODEL.fullmatch(model["path"]),"noncanonical model address")
    src = read(verified(stage/model["path"], model["sha256"]))
    original=[]
    pending={}
    deps={}
    atlas_claims=[]
    expected=set(row["artifactObjects"])
    for b in src["buffers"]:
        data, ext = get_object(stage,b["uri"],expected)
        need(ext == "bin" and len(data) == b["byteLength"],"buffer extent does not agree")
        original.append(data)
        ref = row_object(data,ext)
        b["uri"] = ref["path"]
        pending[ref["path"]]=data
        deps[ref["path"]]=ref
    geometry=norm.shape(src,original)
    need(row["geometrySha256"]==geometry[-1] and row["triangles"]==geometry[-3],
         "staged geometry does not match original receipt")
    need(geometry[-3]<=2500 and len(geometry[0])<=4,"production model exceeds mesh/draw budget")
    # Reject impossible placement/collision metadata before expensive atlas work.
    pivot=decision["anchor"]
    s=decision["scale"]
    need(pivot in ("ground","rear") and type(s) in (float,int) and .15<=s<=2,"unknown pivot or nominal size")
    mn,mx=geometry[1:3]
    orig=[(mn[0]+mx[0])/2,mn[1] if pivot=="ground" else 0,
          (mn[2]+mx[2])/2 if pivot=="ground" else mn[2]]
    scene=src["scenes"][src.get("scene",0)]
    children=scene.get("nodes",[])
    src["nodes"].append({"children":children,"name":"WindStars asset anchor",
                         "scale":[s]*3,"translation":rounded([-s*v for v in orig])})
    scene["nodes"]=[len(src["nodes"])-1]
    shape=norm.shape(src,original)
    a,b=shape[1:3]
    need(shape[-3:-1]==geometry[-3:-1] and len(shape[0])==len(geometry[0])
         and all(abs((b[k]-a[k])-(mx[k]-mn[k])*s)<.000025 for k in range(3)),
         "placement changed topology or scale")
    need(abs((a[1] if pivot=="ground" else a[2]))<.00001,"asset cannot contact floor/wall at declared origin")
    limits=decision["placementScale"]
    need(len(limits)==2 and .1<=limits[0]<=1<=limits[1]<=2,"placement scale outside reviewed range")
    lod=decision["lod"]
    need(set(lod)=={"mode","near","far"} and 10<=lod["near"]<lod["far"]<=90
         and lod["mode"] in ("full-mesh","cull"),"invalid distance/LOD contract")
    cols=decision["colliders"]
    need(len(cols)<=4 and (lod["mode"]=="full-mesh")==bool(cols),"solid render/physics parity")
    for c in cols:
        need(c["shape"] in ("cylinder","box") and
            all(v>.03 for v in norm.num(c["size"],3)) and
            all(lo-.006<=p-d/2<=p+d/2<=hi+.006
                for lo,hi,p,d in zip(a,b,norm.num(c["center"],3),c["size"])),
             "collision proxy visibly overshoots asset bounding envelope")
        if c["shape"]=="cylinder":
            need(abs(c["size"][0]-c["size"][2])<.0001,"radial collision must use equal diameters")
    need(decision["category"] in CATEGORIES and 2<=len(decision["title"])<=30
         and 6<=len(decision["reason"])<=100 and
         decision["role"] in ("solid-offpath","floor-decor","mount-decor") and
         (decision["role"]=="solid-offpath")==bool(cols),"incomplete art/physics rationale")
    textures=[]
    texlimit=decision["textureLimit"] or 1024
    need(type(texlimit)==int and 128<=texlimit<=1024,"texture budget outside reviewed envelope")
    texture_policy=decision.get("texturePolicy","opaque-albedo-or-original")
    need(texture_policy in ("opaque-albedo-or-original",mask_tool.SCHEMA,pbr_tool.SCHEMA),"unknown approved review strategy")
    if texture_policy==mask_tool.SCHEMA:
        need(row["materials"] and all(m["alpha"]=="MASK" for m in row["materials"]),
             "mask policy is only for genuinely alpha-tested materials")
    if texture_policy==pbr_tool.SCHEMA:
        need(row["materials"] and all(m["alpha"]=="OPAQUE" for m in row["materials"]),
             "opaque PBR review cannot reinterpret transparent material blends")
        need(len(row["textures"])==3 and {tuple(t["roles"]) for t in row["textures"]}=={(r,) for r in pbr_tool.ROLES},
             "requires explicitly distinct albedo, normal and packed roughness source maps")
    for i,im in enumerate(src.get("images",[])):
        raw, ext = get_object(stage,im["uri"],expected)
        mask_metrics={}
        data=raw
        mime, dims=norm.dimensions(raw)
        need(mime==ext,"texture format mismatch")
        if max(dims)>texlimit and texture_policy==pbr_tool.SCHEMA:
            stored=next((t for t in row["textures"] if t["sha256"]==sha(raw)),{})
            need(ext=="png" and len(stored.get("roles",[]))==1,"PBR roles cannot be ambiguous")
            role=stored["roles"][0]
            data,mask_metrics=atlas.get(raw,texture_policy,[role,texlimit],
                lambda:pbr_tool.pbr_reduce(raw,role,texlimit),atlas_claims)
        elif max(dims)>texlimit and texture_policy==mask_tool.SCHEMA:
            stored=next((t for t in row["textures"] if t["sha256"]==sha(raw)),{})
            need(stored.get("roles")==["albedo-srgb"] and ext=="png","not an opt-in sRGB alpha-mask atlas")
            cutoff=mask_tool.cutoff_for(src,i)
            data,mask_metrics=atlas.get(raw,texture_policy,[cutoff,texlimit],
                lambda:mask_tool.mask_reduce(raw,cutoff,texlimit),atlas_claims)
        elif max(dims)>texlimit:
            # Opaque sRGB only. Never filter a mask implicitly, and never use
            # this path to touch a normal map or packed shader channel.
            stored=next((t for t in row["textures"] if t["sha256"]==sha(raw)),{})
            need(stored.get("roles")==["albedo-srgb"] and
                 all(m["alpha"]=="OPAQUE" for m in row["materials"]),"texture channels need opt-in review")
            data,mask_metrics=atlas.get(raw,"opaque-albedo-or-original",[texlimit],
                lambda:opaque_reduce(raw,texlimit),atlas_claims)
            ext="png"
        mime, pixels=norm.dimensions(data)
        need(mime==ext and max(pixels)<=texlimit,"texture does not fit review budget")
        ref=row_object(data,ext)
        im["uri"]=ref["path"]
        pending[ref["path"]]=data
        deps[ref["path"]]=ref
        textures.append({"path":ref["path"],"sourceSha256":sha(raw),"sourceBytes":len(raw),
                         "sourcePixels":dims,"pixels":pixels,**mask_metrics,
                         "policy":"keep" if data==raw else
                                  "reviewed role-preserving PBR" if mask_metrics.get("policyVersion")==pbr_tool.SCHEMA else
                                  "reviewed mask coverage downsample" if mask_metrics else "reviewed albedo downsample"})
    artifact=code(src)
    item=row_object(artifact,"gltf")
    pending[item["path"]]=artifact
    deps[item["path"]]=item
    need(sum(d["bytes"] for d in deps.values())<=1200000,"encoded model closure exceeds 1.2 MB")
    need(sum(t["pixels"][0]*t["pixels"][1]*4 for t in textures)<=5*1024*1024,
         "decoded texture closure exceeds 5 MiB")
    return {"id":row["id"],"name":row["name"],"title":decision["title"],"category":decision["category"],
            "style":decision["style"],"role":decision["role"],"anchor":pivot,
            "placementScale":limits,"source":source,"sourcePreviewSha256":model["sha256"],
            "normalizedGeometrySha256":row["geometrySha256"],
            "dimensions":{"min":rounded(a),"max":rounded(b),"size":rounded(shape[3])},
            "triangles":shape[-3],"primitiveDraws":len(shape[0]),
            "materials":[p["name"] for p in row["materials"]],
            "textures":sorted(textures,key=lambda t:t["path"]),
            "gpuBaseTextureBytes":sum(t["pixels"][0]*t["pixels"][1]*4 for t in textures),
            "model":item,"dependencies":sorted(deps.values(),key=lambda d:d["path"]),
            "colliders":cols,"lod":lod,"reason":decision["reason"],
            "geometrySha256":shape[-1]},pending,atlas_claims

def stage_assets(normalized, evidence, review, out):
    started=time.monotonic()
    inputs=read((normalized/"index.json").read_bytes())
    need(inputs["schema"]=="windstars.e10b.stage.1","expected normalized development inventory")
    notes=read(review.read_bytes())
    need(notes["schema"]=="windstars.e10b.production-review.1","expected authored review ledger")
    decisions={r["id"]:r for r in notes["rows"]}
    need(len(decisions)==len(notes["rows"]),"duplicate authored review decisions")
    source=dict(official_provenance(inputs,read(evidence.read_bytes())))
    out=norm.intake.prepare_cache(out)
    for key in ("objects","records"):
        need(not (out/key).is_symlink(),"unsafe staging directory")
        (out/key).mkdir(exist_ok=True)
    atlas=AtlasCache(out)
    rows,held,existing,rejected,pending=[],[],[],[],[]
    ids={r["id"] for r in inputs["rows"]}
    need(set(decisions)<=ids,"review references models absent from source evidence")
    reused=0;built=0
    for row in inputs["rows"]:
        ident=row["id"]
        if ident in OLD:
            need(decisions.get(ident,{"decision":"existing"})["decision"]=="existing","refusing to fork or replace old approved asset")
            existing.append(ident);continue
        if ident not in decisions:
            pending.append({"id":ident,"category":row["category"],"sourcePack":row["pack"],
                            "gate":"normalized; techniques, role, author approval and scene evidence not reviewed"})
            continue
        decision=decisions[ident]
        if decision["decision"]=="hold":
            held.append({"id":ident,"reason":decision["reason"]});continue
        try:
            need(decision["decision"]=="test" and ident in source,"missing permitted source for review")
            provenance=source[ident]
            need(provenance["sourceSetSha256"]==decision["sourceSetSha256"]==row["sourceSetSha256"],
                 "asset source revision must be reviewed again")
            # New model-art policies have a separate identity and never
            # invalidate unchanged candidates from the original opaque route.
            route=decision.get("texturePolicy")
            route_tool={mask_tool.SCHEMA:"e10b-mask-coverage.py",pbr_tool.SCHEMA:"e10b-pbr-atlas.py"}.get(route)
            route_hash=sha(code([OPAQUE_REVIEW_SEMANTICS_SHA,norm.intake.hashfile(HERE/route_tool),route])) if route_tool else OPAQUE_REVIEW_SEMANTICS_SHA
            fingerprint=sha(code([VERSION,route_hash,PIL_VERSION,provenance,row["preview"],decision]))
            cache=out/"records"/(fingerprint+".json")
            if cache.is_file():
                need(not cache.is_symlink(),"record cannot be a symlink")
                envelope=read(cache.read_bytes())
                record=envelope["record"]
                need(record["id"]==ident and record["fingerprint"]==fingerprint and envelope["sha256"]==sha(code(record)),
                     "tampered cached record")
                for d in record["dependencies"]:
                    need(ADDRESS.fullmatch(d["path"]),"tampered dependency address")
                    blob=verified(out/"objects"/d["path"],d["path"].split(".")[0])
                    need(len(blob)==d["bytes"],"tampered dependency size")
                reused+=1
            else:
                record, data, images=prepare_one(normalized,row,decision,provenance,atlas)
                record["fingerprint"]=fingerprint
                for loc,b in data.items(): store_object(out/"objects",b,loc.split(".")[1])
                atlas.publish(images)
                atomic(cache,code({"sha256":sha(code(record)),"record":record})+b"\n")
                built+=1
            rows.append(record)
        except (KeyError,TypeError,ValueError,OSError) as e:
            rejected.append({"id":ident,"reason":str(e)})
    result={"schema":VERSION,"batch":notes["batch"],"reviewed":len(decisions),
            "existing":sorted(existing),"held":sorted(held,key=lambda a:a["id"]),
            "quarantined":sorted(rejected,key=lambda a:a["id"]),
            "later":sorted(pending,key=lambda a:a["id"]),
            "rows":sorted(rows,key=lambda a:a["id"])}
    atomic(out/"stage.json",code(result)+b"\n")
    print(json.dumps({"stageSha256":sha(code(result)),"reviewed":len(decisions),"existing":len(existing),
        "adapted":len(rows),"rebuilt":built,"reused":reused,"held":len(held),"quarantined":rejected,
        "later":len(pending),"laterGroups":dict(Counter((r["sourcePack"]+":"+r["category"]) for r in pending)),
        "elapsedSeconds":round(time.monotonic()-started,3),
        "atlasTransforms":atlas.built,"atlasCacheHits":atlas.hits,"atlasReceiptsWritten":atlas.committed,
        "outcome":"none-eligible" if rejected and not rows else "partial" if rejected else "prepared"},ensure_ascii=False,sort_keys=True))
    return result

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("normalized",type=Path)
    p.add_argument("intake_or_incremental_state",type=Path)
    p.add_argument("review",type=Path)
    p.add_argument("cache",type=Path)
    p.add_argument("--require-eligible",action="store_true",help="fail before launch if no reviewed asset can be tried")
    a=p.parse_args()
    result=stage_assets(a.normalized,a.intake_or_incremental_state,a.review,a.cache)
    return 3 if a.require_eligible and not result["rows"] else 0
if __name__=="__main__":
    raise SystemExit(main())
