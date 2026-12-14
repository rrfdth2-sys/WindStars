"""Audit only the seven changed crop/tree profiles. No re-ingestion of B or E10."""
import hashlib
import io
import json
from pathlib import Path
import runpy
import struct
import sys
import tempfile
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / ".studio-build/v01g"
SNAP = "efe08267827203d94f2268c0a3756c0e640ff721bf437379699fd96d19b8ed78"
audit = runpy.run_path(str(ROOT/"tools/forge-rural-audit.py"))
digest, verify = audit["digest"], audit["verify"]


def payload(raw):
    n = struct.unpack_from("<I",raw,12)[0]
    return json.loads(raw[20:20+n]), [raw[28+n:]]


def unchanged(raw0, raw1, accessor):
    a, b = payload(raw0), payload(raw1)
    verify(a[0].get("materials")==b[0].get("materials"), "material drift")
    verify(a[0].get("textures")==b[0].get("textures"), "texture index drift")
    verify(len(a[0]["meshes"])==len(b[0]["meshes"])==1, "unexpected crop node")
    left,right = a[0]["meshes"][0]["primitives"],b[0]["meshes"][0]["primitives"]
    verify(len(left)==len(right), "primitive count")
    def vector(pair, index):
        return list(accessor(pair[0], index, pair[1])[1])
    removed = 0
    for p,q in zip(left,right):
        verify(p["material"]==q["material"] and p["attributes"].keys()==q["attributes"].keys(),
               "material/vertex semantics")
        for key in p["attributes"]:
            verify(vector(a,p["attributes"][key])==vector(b,q["attributes"][key]), "changed "+key)
        # Independent of the adapter's rounding: verify exact surviving index order,
        # removing only repeated positions within the 10 nanometre pole tolerance.
        pos = vector(a,p["attributes"]["POSITION"])
        old = vector(a,p["indices"])
        wanted = []
        for i in range(0,len(old),3):
            f = old[i:i+3]
            xyz = [pos[j] for j, in f]
            d2 = min(sum((u-v)**2 for u,v in zip(xyz[k],xyz[k-1])) for k in range(3))
            if d2<1e-16:
                removed += 1
            else:
                wanted.extend(f)
        verify(wanted==vector(b,q["indices"]), "lost face, reordered corner or remaining duplicate")
    return removed


def main(archive,tools,index):
    src = audit["pinned"](archive,audit["G"])
    candidate = json.loads(audit["pinned"](CACHE/"batches/growth"/(SNAP+".json"),SNAP))
    verify(candidate["state"]=="HOLD" and len(candidate["models"])==7,"isolated profiles")
    results,removed,missing,seen = [],0,0,set()
    with tempfile.TemporaryDirectory() as temp, ZipFile(io.BytesIO(src)) as z:
        folder=Path(temp)/"tools"
        shape,_=audit["catalogue"](tools,index,folder)
        accessor=runpy.run_path(str(folder/"e10b-normalize.py"))["accessor"]
        def tex(name,data):
            verify(data is None and name.endswith(".png"),"unexpected texture")
            return audit["pinned"](CACHE/"textures"/name,name[:-4])
        prefix="windstars_v01g/dist/"
        for i in candidate["instances"]:
            model=candidate["models"][i["modelId"]]
            upstream,sig=model["upstreamId"],model["params"]
            local=model["local"]
            stage=sig["growth_stage"]
            is_seedling=stage=="seedling"
            verify(not model["approved"] and local["asset_id"]==upstream,"candidate identity")
            if sig["asset_type"].startswith("crop_"):
                point,=local["interaction_anchors"]
                verify(point["metadata"]["stage"]==stage and
                       i["instanceId"]+"/harvest_crop" in i["anchors"],"growth datum")
            row={"asset":upstream,"stage":stage}
            for lod,l in model["lods"].items():
                original=z.read(prefix+"agriculture/"+upstream+"_"+lod+".glb")
                if lod=="col" and is_seedling:
                    old,_=payload(original)
                    verify(not old["meshes"][0]["primitives"] and not local["collision_boxes"] and
                           l=={"mode":"none","reason":"v01g-seedling.1","primitives":0,
                               "bytes":0,"triangles":0,"textures":[]}, "seedling leaked null GLB")
                    missing+=1
                    row[lod]="none"
                    continue
                new=audit["pinned"](CACHE/"objects"/(l["sha256"]+".glb"),l["sha256"])
                seen.add(l["sha256"])
                def original_tex(name,data):
                    verify(digest(z.read(prefix+"textures/"+name)) in l["textures"],"atlas changed")
                before=audit["mesh"](original,shape,original_tex)
                after=audit["mesh"](new,shape,tex)
                diff=unchanged(original,new,accessor)
                verify(after["tri"]==l["triangles"] and after["degenerate"]==0 and
                       before["degenerate"]==diff==before["tri"]-after["tri"],"triangle budget")
                row[lod]={"tri":after["tri"],"removed":diff,"bad":after["degenerate"]}
                removed+=diff
            row["identical_lod_blob"]=model["lods"]["lod0"]["sha256"]==model["lods"]["lod1"]["sha256"]
            results.append(row)
    verify(removed==204 and missing==4 and sum(x[k]["removed"]>0 for x in results
           for k in ("lod0","lod1"))==8,"unexpected profile coverage")
    return {"schema":"ws.v01g.growth-controls.1","source":audit["G"],"snapshot":SNAP,
            "e10":audit["PINS"],"files":{p:digest((ROOT/p).read_bytes()) for p in [
                "tools/forge-rural-contact.py","tools/forge-rural.py","tools/forge-rural-audit.py",
                "tests/v01g-growth.py","studio/examples/rural-growth.json"]},
            "removed":removed,"invalidSeedlingProxiesSkipped":missing,"distinctBlobs":len(seen),
            "unchanged":"positions, normals, UVs, material and surviving index order; SHA-verified texture bytes",
            "profiles":results,"geometry":"PASS","Android":"NOT RUN","host":"NOT RUN","admission":"HOLD"}


if __name__=="__main__":
    print(json.dumps(main(*map(Path,sys.argv[1:])),indent=2))
