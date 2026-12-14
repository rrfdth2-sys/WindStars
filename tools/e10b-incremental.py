#!/usr/bin/env python3
"""Shared E10-B incremental CLI; Studio's loopback bridge invokes this file.

A local manifest documents CC0 evidence; it is not authority to approve a model.
Only healthy technical variations enter the durable developer cache.
"""
import argparse
from collections import defaultdict
import contextlib
import importlib.util
import io
import os
from pathlib import Path, PurePosixPath
import re
import stat
import struct
import sys
import tempfile
import time
from urllib.parse import urlsplit
from zipfile import ZipFile, BadZipFile

HERE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("e10b_norm",HERE/"e10b-normalize.py")
norm=importlib.util.module_from_spec(spec); spec.loader.exec_module(norm)
intake=norm.intake
need,sha,encode,read_json=norm.need,norm.sha,norm.encode,norm.read_json
ARCHIVE_MAX=128*1024*1024; MAX_INFLATED=340*1024*1024; MAX_ENTRY=24*1024*1024
MAX_ROWS=1000
HEX=re.compile(r"[a-f0-9]{64}")
STEM=re.compile(r"[a-zA-Z0-9_.-]{1,100}")
NAME=re.compile(r"[a-z][a-z0-9-]{0,39}")
STATE_SCHEMA="windstars.e10b.incremental-state.1"
# Preserve unaffected cache identity when only UI or receipts change. Bump the
# semantic digest with archive-to-normalized input semantics; intake and
# normalizer modules themselves already have content-addressed versioning.
IMPORT_SEMANTICS_SHA="00150489a2df7fb758a1448c6535fd87c4e9e427b2c76a35b53cb2028683eb09"
POLICY_SCHEMA="windstars.e10b.ingest-policy.1"
PROFILES={
  "review":{"maxTriangles":150000,"maxTextureEdge":4096,"maxModelBytes":24000000},
  "low":{"maxTriangles":12000,"maxTextureEdge":2048,"maxModelBytes":6000000},
}
def validate_text(s,n):
    need(isinstance(s,str) and 0<len(s)<=n and all(ord(c)>=32 for c in s),"invalid metadata text")
    return s

def audited_json(path):
    need(path.is_file() and not path.is_symlink(),"missing/replaced local state or index")
    return read_json(path.read_bytes())

def canonical_entry(n):
    need(isinstance(n,str) and 0<len(n)<=550 and not any(c in n for c in ("\\",":","%","\x00"))
         and not any(ord(c)<32 for c in n) and
         all(k not in ("",".","..") for k in n.split("/")),
         "unsafe archive member path")
    return n

def safe_archive(path):
    need(path.is_file() and not path.is_symlink() and path.stat().st_size<=ARCHIVE_MAX,
         "ZIP does not exist or exceeds 128 MiB")
    z=ZipFile(path)
    seen=set()
    info=z.infolist()
    try:
        need(len(info)<=9000 and sum(q.file_size for q in info)<=MAX_INFLATED,"archive expanded budget exceeded")
        for q in info:
            n=q.filename.rstrip("/")
            need(canonical_entry(n)==n and
                 not stat.S_ISLNK(q.external_attr>>16) and not q.flag_bits&1 and
                 n not in seen and q.file_size<=MAX_ENTRY
                 and q.file_size<=max(256_000,q.compress_size*250),
                 "ZIP contains an unsafe or oversized entry")
            seen.add(n)
        return z
    except:
        z.close()
        raise

def read(z,key):
    canonical_entry(key)
    q=z.getinfo(key)
    need(not q.is_dir(),"dependency is not a file")
    return z.read(q)

def atomic(path,b):
    with tempfile.NamedTemporaryFile(prefix=".next-",dir=path.parent,delete=False) as q:
        temp=Path(q.name);q.write(b);q.flush();os.fsync(q.fileno())
    try: os.replace(temp,path)
    finally: temp.unlink(missing_ok=True)

def put(path,b,expected):
    need(sha(b)==expected,"write failed integrity guard")
    if path.exists():
        need(not path.is_symlink() and intake.hashfile(path)==expected,
             "existing cache object corrupted")
        return False
    with path.open("xb") as out:out.write(b)
    return True

def get_origin(source,z):
    need(isinstance(source,dict) and set(source)==
         {"namespace","pack","author","url","license","licensePath","licenseSha256"},
         "unknown or missing provenance fields")
    need(NAME.fullmatch(source["namespace"]) and NAME.fullmatch(source["pack"]),"invalid source namespace")
    need(source["license"]=="CC0-1.0","only auditable CC0-1.0 supported in this importer; others need review")
    who=validate_text(source["author"],120)
    url=validate_text(source["url"],270)
    u=urlsplit(url)
    need(u.scheme=="https" and u.hostname and u.username is None and u.password is None and not u.fragment
         and not u.query and u.port in (None,443),"use an HTTPS provenance address without credentials/query")
    # Never use a provenance URL as a fetch request.
    b=read(z,source["licensePath"])
    license_text=b.decode("utf-8-sig",errors="strict").casefold()
    need(len(b)<65536 and HEX.fullmatch(source["licenseSha256"]) and
         source["licenseSha256"]==sha(b) and "creativecommons.org/publicdomain/zero" in license_text
         and who.casefold() in license_text,"no locally matching author/CC0 license evidence")
    return {k:v for k,v in source.items() if k!="licensePath"}, b

def unpack_glb(raw):
    need(len(raw)>=24 and struct.unpack_from("<4sII",raw)==(b"glTF",2,len(raw)),"bad GLB header")
    n,k=struct.unpack_from("<I4s",raw,12)
    need(k==b"JSON" and n%4==0 and 20+n+8<=len(raw),"bad GLB JSON chunk")
    doc=read_json(raw[20:20+n]); num,t=struct.unpack_from("<I4s",raw,20+n)
    need(t==b"BIN\0" and num%4==0 and 28+n+num==len(raw),"bad GLB BIN chunk")
    need(isinstance(doc,dict),"GLB document must be an object")
    bu=doc.get("buffers",[])
    need(len(bu)==1 and "uri" not in bu[0] and (0<=num-bu[0]["byteLength"]<=3),"unsupported GLB buffer bundle")
    need(all("uri" not in t for t in doc.get("images",[])),"external GLB images require declarative glTF manifest")
    b=raw[28+n:28+n+bu[0]["byteLength"]]
    # Move referenced image views into local image objects. Rebuild the other
    # bufferViews, replacing image-only views with zero-use one-byte padding.
    # This preserves numeric bufferView indices and avoids staging image bytes twice.
    image_views={a["bufferView"] for a in doc.get("images",[])}
    geom={a["bufferView"] for a in doc.get("accessors",[]) if "bufferView" in a}
    need(not image_views.intersection(geom),"shared geometry/image bufferView needs manual migration")
    parts={}
    packed=bytearray()
    for i,v in enumerate(doc.get("bufferViews",[])):
        at=v.get("byteOffset",0); count=v["byteLength"]
        need(v["buffer"]==0 and 0<=at<=at+count<=len(b),"GLB view outside chunk")
        data=b[at:at+count]
        v["byteOffset"]=len(packed)
        if i in image_views:
            kind,_=norm.dimensions(data)
            parts["embedded-image-"+str(i)+"."+kind]=data
            v["byteLength"]=1; packed.extend(b"\0"*4)
        else:
            packed.extend(data + b"\0"*((-len(data))%4))
    for a in doc.get("images",[]):
        i=a.pop("bufferView")
        kind=a.pop("mimeType",None)
        prefix="embedded-image-"+str(i)+"."
        uri=next((x for x in parts if x.startswith(prefix)),None)
        need(uri is not None,"missing GLB image bufferView")
        need(kind in ("image/png","image/jpeg") and uri.endswith(".png" if kind=="image/png" else ".jpg"),
             "GLB MIME and actual image bytes differ")
        a["uri"]=uri
    bu[0]={"uri":"embedded.bin","byteLength":len(packed)}
    parts["embedded.bin"]=bytes(packed)
    return doc,parts

def read_candidate(z,r,origin):
    need(isinstance(r,dict) and {"key","path","sha256","dependencies"}<=set(r) and
        set(r)<={"key","path","sha256","dependencies","revisionOf"},"unknown manifest model fields")
    key=r["key"]
    need(isinstance(key,str) and STEM.fullmatch(key),"invalid model stable key")
    name=r["path"]
    body=read(z,name)
    need(HEX.fullmatch(r["sha256"]) and sha(body)==r["sha256"],"model digest does not match manifest")
    refs=r["dependencies"]
    need(isinstance(refs,list) and len(refs)<=30,"invalid dependency count")
    d={}
    original_model_sha=sha(body)
    if name.lower().endswith(".glb"):
        need(not refs,"GLB must be self-contained")
        doc,d=unpack_glb(body)
    else:
        need(name.lower().endswith(".gltf"),"only glTF 2.0 or self-contained GLB")
        doc=read_json(body)
        for q in refs:
            need(isinstance(q,dict) and set(q)=={"uri","sha256","bytes"} and
                 isinstance(q["sha256"],str) and HEX.fullmatch(q["sha256"])
                 and type(q["bytes"]) is int,"invalid dependency evidence")
            uri=q["uri"]
            place=str(PurePosixPath(name).parent/intake.relative_uri(uri))
            data=read(z,place)
            need(uri not in d and sha(data)==q["sha256"] and len(data)==q["bytes"],
                 "dependency repeated or checksum/size differs")
            d[uri]=data
    need(isinstance(doc,dict) and doc.get("asset",{}).get("version")=="2.0","requires glTF 2.0")
    need(not doc.get("extensionsUsed") and not doc.get("animations") and not doc.get("skins"),
         "unsupported extension or animated model; separate review")
    deps=[]; touched=set()
    for typ in ["buffers","images"]:
        for r0 in doc.get(typ,[]):
            u=r0["uri"]
            need(u in d,"dependency missing from local evidence")
            data=d[u]
            if typ=="buffers":need(len(data)==r0["byteLength"],"incorrect binary extent")
            else: norm.dimensions(data)
            if u not in touched:
                deps.append({"uri":u,"sha256":sha(data),"bytes":len(data),"kind":typ})
            touched.add(u)
    need(touched==set(d),"manifest contains dependencies not used by model")
    canonical=encode(doc)
    dep_list=sorted(deps,key=lambda x:x["uri"])
    fingerprint=sha(encode([sha(canonical),[(q["uri"],q["sha256"],q["bytes"]) for q in dep_list]]))
    id=origin["namespace"]+":"+origin["pack"]+":"+key
    data={"id":id,"name":key,"pack":origin["namespace"]+":"+origin["pack"],
       "license":"CC0-1.0","sourceSha256":sha(canonical),"sourceSetSha256":fingerprint,
       "dependencies":dep_list,"artReview":"pending","runtimeApproved":False}
    return data,canonical,d,original_model_sha

def budget(meta, config):
    need(meta["triangles"]<=config["maxTriangles"] and meta["artifactBytes"]<=config["maxModelBytes"] and
         all(max(z["pixels"])<=config["maxTextureEdge"] for z in meta["textures"]),"model exceeds chosen triangle/byte/texture budget")

def stage_profile():
    return {**{p.name:intake.hashfile(p) for p in [HERE/"e10b-intake.py",HERE/"e10b-normalize.py"]},
            "e10b-incremental.py":IMPORT_SEMANTICS_SHA}

def policy_for(profile,custom=None):
    if profile in PROFILES:
        need(custom is None,"custom policy fields require the custom mode")
        return dict(PROFILES[profile])
    need(profile=="custom" and isinstance(custom,dict) and set(custom)=={"schema",*PROFILES["review"]} and
         custom["schema"]==POLICY_SCHEMA,"custom policy needs an exact windstars.e10b.ingest-policy.1 object")
    limits={"maxTriangles":12,"maxTextureEdge":64,"maxModelBytes":2048}
    cfg={k:custom[k] for k in limits}
    for k,n in limits.items():
        need(type(cfg[k])==int and n<=cfg[k]<=PROFILES["review"][k],"invalid bounded policy field: "+k)
    return cfg

def source_change(previous,next_one):
    old={v["uri"]:v["sha256"] for v in previous["sourceDependencies"]}
    new={v["uri"]:v["sha256"] for v in next_one["sourceDependencies"]}
    return [{"uri":q,"before":old.get(q),"after":new.get(q)}
            for q in sorted(old.keys()|new.keys()) if old.get(q)!=new.get(q)]

def projection(state,folder):
    items=state["assets"]; rows=[items[id]["stage"] for id in sorted(items)]
    groups=defaultdict(list)
    for r in rows:groups[r["geometrySha256"]].append(r["id"])
    output={"schema":"windstars.e10b.stage.1","listed":len(rows),"staged":len(rows),
            "sourceBase":intake.PINS["base"],"rows":rows,"rejected":[],
            "geometrySignatures":len(groups),"matchingGeometryGroups":[v for v in groups.values() if len(v)>1]}
    return encode(output)+b"\n"

def describe_raw(z, details):
    need(isinstance(details,dict) and {"namespace","pack","author","url"}<=set(details)
         and set(details)<={"namespace","pack","author","url","licensePath"},
         "raw pack needs author, namespace, pack and its publisher URL")
    license_file=details.get("licensePath")
    if not license_file:
        options=[n for n in z.namelist() if not n.endswith("/") and
            PurePosixPath(n).name.lower() in {"license","license.txt","license.md","license_standard.txt","licence.txt"}]
        need(len(options)==1,"raw pack: choose an explicit CC0 license path from the archive")
        license_file=options[0]
    license_bytes=read(z,license_file)
    source={**details,"licensePath":license_file,"licenseSha256":sha(license_bytes),"license":"CC0-1.0"}
    # Preflight the whole publisher/license before consuming any model bytes.
    get_origin(source,z)
    paths=sorted(q for q in z.namelist() if q.lower().endswith((".gltf",".glb")))
    need(0<len(paths)<=MAX_ROWS,"no supported raw models or too many")
    keys={}
    for model in paths:
        stem=PurePosixPath(model).stem
        key=re.sub(r"[^A-Za-z0-9_.-]+","_",stem).strip("._")[:78]
        keys[model]=key or "model_"+sha(model.encode())[:14]
    counts=defaultdict(int)
    for key in keys.values():counts[key]+=1
    assets=[];errors={}
    for i,path in enumerate(paths):
        key=keys[path]+("_"+sha(path.encode())[:10] if counts[keys[path]]>1 else "")
        try:
            raw=read(z,path)
            deps={}
            if path.lower().endswith(".gltf"):
                parsed=read_json(raw)
                need(isinstance(parsed,dict) and isinstance(parsed.get("buffers"),list),"missing glTF buffers")
                for q in parsed["buffers"]+parsed.get("images",[]):
                    uri=q["uri"]
                    member=str(PurePosixPath(path).parent/intake.relative_uri(uri))
                    data=read(z,member)
                    deps[uri]={"uri":uri,"sha256":sha(data),"bytes":len(data)}
            assets.append({"key":key,"path":path,"sha256":sha(raw),
                           "dependencies":sorted(deps.values(),key=lambda x:x["uri"])})
        except (ValueError,KeyError,TypeError,IndexError,AttributeError,RecursionError,BadZipFile) as e:
            assets.append({"key":key})
            errors[i]=str(e)[:650]
    return {"schema":"windstars.e10b.pack.1","source":source,"assets":assets},errors

def apply(z,path,workspace,profile,source_info=None,custom_policy=None):
    cfg=policy_for(profile,custom_policy);version=stage_profile()
    parse_errors={}
    if "e10b.manifest.json" in z.namelist():
        need(source_info is None,"do not override an existing ZIP provenance manifest")
        mani=read_json(read(z,"e10b.manifest.json"))
    else:
        need(source_info is not None,"ZIP without manifest: supply author/source/CC0 identification")
        mani,parse_errors=describe_raw(z,source_info)
    need(set(mani)=={"schema","source","assets"} and mani["schema"]=="windstars.e10b.pack.1",
         "requires local e10b.manifest.json schema windstars.e10b.pack.1")
    specs=mani["assets"]
    need(isinstance(specs,list) and 1<=len(specs)<=MAX_ROWS,"manifest model count out of range")
    origin,lic=get_origin(mani["source"],z)
    archive_sha=intake.hashfile(path)
    at_state=workspace/"state.json"
    state=audited_json(at_state) if at_state.exists() else {"schema":STATE_SCHEMA,"assets":{}}
    need(state["schema"]==STATE_SCHEMA,"wrong workspace state")
    assets=state["assets"]
    good, quarantine, unchanged, checked_objects=[],[],[],set()
    source_count=defaultdict(int)
    for r in specs:
        if isinstance(r,dict) and isinstance(r.get("key"),str):source_count[r["key"]]+=1
    normalized=0;new_objects=0;work_ms=0.0
    for ordinal,one in enumerate(specs):
        display=str(one.get("key",""))[:110] if isinstance(one,dict) else ""
        t=time.perf_counter()
        try:
            if ordinal in parse_errors: raise ValueError(parse_errors[ordinal])
            need(source_count[display]==1,"duplicate or invalid key inside pack")
            record,canon,dependencies,raw_hash=read_candidate(z,one,origin)
            id=record["id"]
            prev=assets.get(id)
            row_fingerprint=sha(encode({"id":id,"source":origin,"canonical":record["sourceSetSha256"],
                "profile":cfg,"normalizer":version}))
            provenance={"fileSha256":raw_hash,"archiveSha256":archive_sha,"archiveModel":one["path"],
                        "source":origin,"canonicalSource":record["sourceSetSha256"],
                        "sourceDependencies":record["dependencies"],"profile":profile,"tools":version}
            dependency_changes=[]
            change_cause="new-source"
            if prev:
                old=prev["current"]
                need(old["provenance"]["source"]==origin,
                     "source/stable ID conflict; separate audited namespace required")
                if old["fingerprint"]==row_fingerprint:
                    asset_file=workspace/prev["stage"]["preview"]["path"]
                    need(asset_file.is_file() and not asset_file.is_symlink() and
                         intake.hashfile(asset_file)==prev["stage"]["preview"]["sha256"],
                         "known artifact missing/changed; restore its cache")
                    for obj in prev["stage"]["artifactObjects"]:
                        if obj not in checked_objects:
                            location=workspace/"objects"/obj
                            need(location.is_file() and not location.is_symlink() and
                                 intake.hashfile(location)==obj.split(".")[0],"known dependency missing/changed; restore its cache")
                            checked_objects.add(obj)
                    unchanged.append({"id":id,"fingerprint":row_fingerprint,"observedArchiveSha256":archive_sha,
                                      "sha256":prev["stage"]["preview"]["sha256"],"cause":"identical-source-and-policy"})
                    continue
                if old["provenance"]["canonicalSource"]!=record["sourceSetSha256"]:
                    need(one.get("revisionOf")==old["fingerprint"],
                         "same ID source changed; set revisionOf to exact prior fingerprint after review")
                    dependency_changes=source_change(old["provenance"],provenance)
                    change_cause="acknowledged-source-change"
                else:
                    change_cause="processing-policy-change"
            elif "revisionOf" in one:
                raise ValueError("revisionOf references a nonexistent active model")
            with tempfile.TemporaryDirectory(prefix=".candidate-",dir=workspace) as temp:
                tmp=Path(temp)
                src=tmp/"raw";scene=tmp/"normalized";src.mkdir();scene.mkdir()
                (scene/"models").mkdir();(scene/"objects").mkdir()
                intake.blob(src,record["sourceSha256"],canon)
                for d in record["dependencies"]:
                    intake.blob(src,d["sha256"],dependencies[d["uri"]])
                meta=norm.stage(record,src,scene)
                budget(meta,cfg)
                # Do not make content-addressed outputs durable until the item passes.
                for address in meta["artifactObjects"]:
                    commit=put(workspace/"objects"/address,(scene/"objects"/address).read_bytes(),address.split(".")[0])
                    new_objects+=int(commit)
                file=(scene/meta["preview"]["path"]).read_bytes()
                address=meta["preview"]["sha256"]
                target="models/"+address[:24]+".gltf"
                put(workspace/target,file,address)
                meta["preview"]["path"]=target
                meta["technicalStage"]="normalized-awaiting-render"
                meta["runtimeApproved"]=False
                meta["artReview"]="pending"
                history=[*prev["history"],prev["current"]] if prev else []
                current={"fingerprint":row_fingerprint,"provenance":provenance,
                         "normalizedSha256":address,"normalizedPath":target,
                         "geometrySha256":meta["geometrySha256"],
                         "artifactObjects":meta["artifactObjects"]}
                assets[id]={"current":current,"history":history,"stage":meta}
                normalized+=1
                good.append({"id":id,"kind":"revision" if prev else "new","fingerprint":row_fingerprint,
                             "previousFingerprint":prev["current"]["fingerprint"] if prev else None,
                             "artifactSha256":address,"geometrySha256":meta["geometrySha256"],"cause":change_cause,
                             "sourceDependencyChanges":dependency_changes,
                             "normalizedBytesChanged":not prev or address!=prev["current"]["normalizedSha256"]})
        except (ValueError,KeyError,TypeError,IndexError,AttributeError,RecursionError,OverflowError,struct.error,BadZipFile) as e:
            quarantine.append({"row":ordinal,"key":display,"reason":str(e)[:650],"stage":"isolated; original active revision unchanged"})
        finally: work_ms+=(time.perf_counter()-t)*1000
    exact=defaultdict(list); geometry=defaultdict(list)
    for id,r in sorted(assets.items()):
        exact[r["current"]["provenance"]["canonicalSource"]].append(id)
        geometry[r["stage"]["geometrySha256"]].append(id)
    if normalized:
        for license_path in (workspace/"licenses"/origin["licenseSha256"],):
            put(license_path,lic,origin["licenseSha256"])
        atomic(at_state,encode(state)+b"\n")
    # Rebuild only a missing/corrupt catalog projection from the committed state, not models.
    if at_state.exists():
        want=projection(state,workspace)
        index=workspace/"index.json"
        if not index.exists() or index.read_bytes()!=want:atomic(index,want)
    return {"schema":"windstars.e10b.import-receipt.1","provided":len(specs),
           "healthyCommitted":normalized,"unchangedReused":len(unchanged),"quarantined":len(quarantine),
           "newDependencyObjects":new_objects,"active":len(assets),"runtimeNewApproved":0,
           "archiveSha256":archive_sha,"originEvidence":"locally supplied CC0 text; art/legal publisher identity not auto-approved",
           "commits":good,"reused":unchanged,"quarantine":quarantine,
           "exactAliases":[v for v in exact.values() if len(v)>1],
           "geometryVariantGroups":[v for v in geometry.values() if len(v)>1],
           "policy":{"schema":POLICY_SCHEMA,"profile":profile,**cfg,"configSha256":sha(encode(cfg)),
                     "normalizer":version,"normalizerFingerprint":sha(encode(version))},
           "technicalOnly":True,"stateWasUpdated":bool(normalized),
           "verifiedUnchangedObjects":len(checked_objects),
           "stateSha256":intake.hashfile(at_state) if at_state.exists() else None,
           "perAssetWorkMs":round(work_ms,3)}

def merge(path,state,cfg,source_info=None,custom_policy=None):
    policy_for(cfg,custom_policy)
    start=time.perf_counter()
    # Archive-level constraints are checked before reserve. A bad row thereafter
    # cannot corrupt its peers. Root/staging location is caller-owned.
    with safe_archive(path) as z:
        home=intake.prepare_cache(state)
        for n in ("models","objects","licenses"):
            p=home/n
            need(not p.is_symlink(),"unsafe state directory")
            p.mkdir(exist_ok=True)
        lock=home/".import.lock"
        with lock.open("x") as f: f.write("E10-B import in progress; do not remove during an import.\n")
        try: outcome=apply(z,path,home,cfg,source_info,custom_policy)
        finally: lock.unlink()
    outcome["wallMs"]=round((time.perf_counter()-start)*1000,3)
    return outcome

def main():
    ap=argparse.ArgumentParser()
    aps=ap.add_subparsers(dest="command",required=True)
    cmd=aps.add_parser("import")
    cmd.add_argument("zip",type=Path)
    cmd.add_argument("workspace",type=Path)
    cmd.add_argument("--profile",choices=(*PROFILES,"custom"),default="review")
    cmd.add_argument("--policy-json",help="bounded structured policy object (only with --profile custom)")
    cmd.add_argument("--source-json",help="explicit author/origin for raw CC0 ZIP; JSON object not a path")
    cmd=aps.add_parser("provenance")
    cmd.add_argument("workspace",type=Path)
    cmd.add_argument("id",nargs="?")
    args=ap.parse_args()
    try:
        if args.command=="import":
            result=merge(args.zip,args.workspace,args.profile,read_json(args.source_json) if args.source_json else None,
                         read_json(args.policy_json) if args.policy_json else None)
            print(encode(result).decode())
            return 2 if result["quarantined"] else 0
        state=audited_json(args.workspace/"state.json")
        need(state["schema"]==STATE_SCHEMA,"wrong developer workspace state")
        print(encode(state["assets"][args.id] if args.id else state).decode())
        return 0
    except (ValueError,KeyError,TypeError,BadZipFile,OSError) as e:
        print(encode({"error":str(e)[:650],"runtimeNewApproved":0,"archiveRejected":True}).decode())
        return 3

if __name__=="__main__":raise SystemExit(main())
