#!/usr/bin/env python3
"""Exact transformed-atlas reuse: owned vendor files, disposable source revision."""
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import struct
import subprocess
from tempfile import mkdtemp
from zipfile import ZipFile, ZIP_DEFLATED
import zlib

ROOT=Path(__file__).resolve().parents[1]
IDS=("qtn:village:Prop_Brick1","qtn:village:Prop_ExteriorBorder_Corner")
DIFFUSE="T_RockTrim_BaseColor.png"
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def write(p,data):p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
def execute(*args):return json.loads(subprocess.check_output(args,cwd=ROOT,text=True))
def stage(state,source,review,out):
    return execute("python3","-B","tools/e10b-production.py",str(state),str(source),str(review),str(out),"--require-eligible")
def intake(archive,home):
    return execute("python3","-B","tools/e10b-incremental.py","import",str(archive),str(home))
def report(value):
    return {k: value[k] for k in ('adapted','rebuilt','reused','atlasTransforms','atlasCacheHits','atlasReceiptsWritten','elapsedSeconds','stageSha256','quarantined')}
def manifest(path,stock,vendor_intake,prior=None):
    models={r["id"]:r for r in vendor_intake["rows"]}
    selected=[models[i] for i in IDS]
    files={}
    assets=[]
    with ZipFile(stock) as source:
        licenses=[n for n in source.namelist() if PurePosixPath(n).name.lower() in ("license_standard.txt","license.txt")]
        assert len(licenses)==1
        original_license=PurePosixPath(licenses[0]);prefix=original_license.parent
        license_name=original_license.name;files[license_name]=source.read(str(original_license))
        authority=next(row["license"] for row in vendor_intake["packs"] if row["key"]=="qtn:village")
        assert sha(files[license_name])==authority["sha256"]
        for r in selected:
            mode=PurePosixPath(r["path"])
            metadata=source.read(str(prefix/mode));assert sha(metadata)==r["sourceSha256"]
            files[str(mode)]=metadata
            inp={"key":r["name"],"path":str(mode),"sha256":sha(metadata),"dependencies":[]}
            if prior:inp["revisionOf"]=prior["assets"][r["id"]]["current"]["fingerprint"]
            for d in r["dependencies"]:
                label=str(mode.parent/d["uri"])
                b=source.read(str(prefix/label));assert sha(b)==d["sha256"]
                if prior and d["uri"]==DIFFUSE:
                    assert b[-8:-4]==b"IEND"
                    material=b"Comment\x00WindStars cache test: metadata only, image pixels unchanged."
                    kind=b"tEXt";b=b[:-12]+struct.pack(">I",len(material))+kind+material+struct.pack(">I",zlib.crc32(kind+material))+b[-12:]
                files[label]=b
                inp["dependencies"].append({"uri":d["uri"],"bytes":len(b),"sha256":sha(b)})
            assets.append(inp)
    files["e10b.manifest.json"]=json.dumps({"schema":"windstars.e10b.pack.1","source":{
        "namespace":"qtn","pack":"village","author":"Quaternius","url":"https://quaternius.com/","license":"CC0-1.0",
        "licensePath":license_name,"licenseSha256":sha(files[license_name])},"assets":assets},ensure_ascii=False).encode()
    with ZipFile(path,"x",ZIP_DEFLATED,compresslevel=7) as f:
        for name,b in sorted(files.items()):f.writestr(name,b)
def records(cache):return {p.name:p.read_bytes() for p in sorted((cache/"texture-records").iterdir())}
def snap(cache):return {p.name:sha(p.read_bytes()) for p in (cache/"objects").iterdir()}
def rowmap(cache):return {r["id"]:r for r in read(cache/"stage.json")["rows"]}
def run(stock,source_receipt,normalized,out):
    result={"schema":"windstars.e10b.texture-cas-regression.1",
        "note":"Licensed Village geometries from the cached ZIP; revised copy changes only ancillary PNG metadata, not pixels. No runtime payload or art approval."}
    review=read(ROOT/"tools/e10b-pbr-review.json")
    full=ROOT/"tools/e10b-pbr-review.json"
    cold=out/"place"
    first=stage(normalized,source_receipt,full,cold); assert first["rebuilt"]==6
    assert first["atlasTransforms"]==3 and first["atlasCacheHits"]==15 and first["atlasReceiptsWritten"]==3
    content=snap(cold); receipts=records(cold)
    repeat=stage(normalized,source_receipt,full,cold)
    assert repeat["rebuilt"]==repeat["atlasTransforms"]==repeat["atlasReceiptsWritten"]==0
    assert first["stageSha256"]==repeat["stageSha256"] and records(cold)==receipts
    patch=out/"place_changed.json"
    for row in review["rows"]:
        if row["id"]==IDS[1]:row["scale"]=.96
    write(patch,review)
    place=stage(normalized,source_receipt,patch,cold)
    assert place["rebuilt"]==1 and place["reused"]==5 and place["atlasTransforms"]==0 and place["atlasCacheHits"]==3
    assert records(cold)==receipts and len(snap(cold).keys()-content.keys())==1
    assert all(snap(cold)[k]==v for k,v in content.items())
    result["villageCold"]=report(first);result["unchanged"]=report(repeat);result["placementOnly"]=report(place)

    initial=out/"vendor-real-two.zip";revised=out/"vendor-one-meta-change.zip"
    imported=out/"incoming"; technical=out/"two-by-source"
    vendor_intake=read(source_receipt)
    manifest(initial,stock,vendor_intake)
    imported_first=intake(initial,imported)
    assert imported_first["healthyCommitted"]==2 and not imported_first["quarantined"]
    state=read(imported/"state.json")
    manifest(revised,stock,vendor_intake,state)
    tool=out/"vendor_review.json"
    def bound_review():
        norm={r["id"]:r for r in read(imported/"index.json")["rows"]}
        rows=[]
        for r in review["rows"]:
            if r["id"] in IDS:
                live=norm[r["id"]]
                row={**r,"sourceSetSha256":live["sourceSetSha256"],"sourceSha256":live["sourceSha256"]}
                rows.append(row)
        write(tool,{**review,"rows":rows})
    bound_review()
    adapted=stage(imported,imported/"state.json",tool,technical)
    assert adapted["rebuilt"]==2 and adapted["atlasTransforms"]==3 and adapted["atlasCacheHits"]==3
    old=rowmap(technical); before_objects=snap(technical)
    changed=intake(revised,imported)
    assert changed["healthyCommitted"]==2 and changed["newDependencyObjects"]==1
    assert {q["id"] for q in changed["commits"]}==set(IDS)
    assert all([d["uri"] for d in item["sourceDependencyChanges"]]==[DIFFUSE] for item in changed["commits"])
    bound_review()
    adapted2=stage(imported,imported/"state.json",tool,technical)
    assert adapted2["rebuilt"]==2 and adapted2["atlasTransforms"]==1 and adapted2["atlasCacheHits"]==5
    assert adapted2["atlasReceiptsWritten"]==1 and snap(technical)==before_objects
    revised_models=rowmap(technical)
    assert all(old[q]["model"]==revised_models[q]["model"] for q in IDS)
    assert stage(imported,imported/"state.json",tool,technical)["atlasTransforms"]==0
    result["ownSourceCold"]=report(adapted)
    result["oneSharedSourceDependency"]=report(adapted2)
    result["dependencyCause"]=changed["commits"]
    result["allPriorMediaBytesUnchanged"]=True
    result["approvedCutoutPbrRegistryNotModified"]=True

    # Authored geometry/proxy gates reject invalid placement before decoding
    # or committing a new atlas, even for a compatible source pack.
    invalid=read(full);item=dict(invalid["rows"][0]);item["scale"]=10
    bad_cache=out/"failed-placement";bad_config=out/"failed-placement.json"
    write(bad_config,{**invalid,"rows":[item]})
    rejected=subprocess.run(["python3","-B","tools/e10b-production.py",str(normalized),str(source_receipt),
                str(bad_config),str(bad_cache),"--require-eligible"],cwd=ROOT,capture_output=True,text=True)
    assert rejected.returncode==3
    ledger=json.loads(rejected.stdout)
    assert ledger["atlasTransforms"]==0 and ledger["atlasReceiptsWritten"]==0 and not snap(bad_cache) and not records(bad_cache)
    result["badWholeAsset"]=report(ledger)
    return result
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("village_zip",type=Path);p.add_argument("official_intake_json",type=Path)
    p.add_argument("normalized",type=Path);p.add_argument("output_directory",type=Path)
    q=p.parse_args()
    folder=Path(mkdtemp(prefix="atlas-pipeline-",dir=q.output_directory.resolve()))
    data=run(q.village_zip.resolve(),q.official_intake_json.resolve(),q.normalized.resolve(),folder)
    write(folder/"exact-atlas-cache-proof.json",data)
    print(json.dumps(data,indent=2,ensure_ascii=False))
    print(folder)
if __name__=="__main__":main()
