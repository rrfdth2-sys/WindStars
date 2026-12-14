"""Developer comparison of V01-G, V01-B and E09/E10-B. Read-only; never an admission."""
from collections import Counter, defaultdict
from hashlib import sha256
import io
import json
from pathlib import Path
import runpy
import struct
import sys
import tempfile
from zipfile import ZipFile

G = "620f135b59fa9f922b4c76920ef5b67434751158947838cda4a83866a3bc5f8e"
B = "63432d37b06271fdc75ab0b853c33f352e9b4617a61e0e901729f32f82161a4e"
PINS = {
    "e10b-intake.py":"cc99355f6a984c0b2ddd8987b544b3c5afa6acdd8cf93c766c721bb54fafde68",
    "e10b-pins.json":"c8390782333425eb587daf5df474b343376072ccecdcc0720590e81094d1e463",
    "e10b-normalize.py":"25f741478368f8e518b9f83d376a232f758dd25b51d1b5b53533568b24c796dd",
}
INDEX = "155f95d1286925fb81b73101a90397ec9e2efdf847ee158864357b2c27eae44d"


def digest(raw):
    return sha256(raw).hexdigest()


def verify(condition, reason):
    if not condition:
        raise ValueError(reason)


def pinned(path, expected):
    data = path.read_bytes()
    verify(digest(data)==expected, path.name+" pin mismatch")
    return data


def catalogue(tools, index, dest):
    # Read exactly the existing developer index and reuse its own normalizer.
    # Never run interchangeable files from an unverified directory.
    rows = json.loads(pinned(index, INDEX))["rows"]
    dest.mkdir()
    for name, checksum in PINS.items():
        (dest/name).write_bytes(pinned(tools/name, checksum))
    helper = runpy.run_path(str(dest/"e10b-normalize.py"))
    verify(helper["QUANTIZE"]==100000, "quantization drift")
    return helper["shape"], rows


def mesh(raw, shape, texture):
    verify(struct.unpack_from("<4sII",raw)==(b"glTF",2,len(raw)), "container")
    n, tag = struct.unpack_from("<I4s",raw,12)
    doc, data = json.loads(raw[20:20+n]), raw[28+n:]
    verify(tag==b"JSON" and struct.unpack_from("<I4s",raw,20+n)==(len(data),b"BIN\0"),"binary")
    for image in doc.get("images",[]):
        if "uri" in image:
            name = image["uri"]
            verify(name.startswith("../textures/") and name.count("/")==2,"shared atlas path")
            texture(name.split("/")[-1],None)
        else:
            view = doc["bufferViews"][image["bufferView"]]
            start = view.get("byteOffset",0)
            texture(None,data[start:start+view["byteLength"]])
    if not any(m["primitives"] for m in doc["meshes"]):
        meta = doc["scenes"][0]["extras"]["windstars_v01g"]
        verify(meta["collision_only"] and not meta["collision_boxes"] and meta["asset_type"].startswith("crop_"),
               "unexplained empty primitive list")
        return {"tri":0,"degenerate":0,"geometry":None,"file":digest(raw)}
    _,_,_,_,tri,bad,key = shape(doc,[data])
    return {"tri":tri,"degenerate":bad,"geometry":key,"file":digest(raw)}


def source(zfile,expected,shape):
    rows = {}
    textures, refs = {}, []
    with ZipFile(io.BytesIO(pinned(zfile,expected))) as z:
        def tex(name,data):
            if name:
                data = z.read("windstars_v01g/dist/textures/"+name)
            key = digest(data)
            refs.append(key)
            textures[key] = len(data)
        for p in sorted(z.namelist()):
            if p.endswith(".glb"):
                rows[p.split("/dist/")[1]] = mesh(z.read(p),shape,tex)
    return rows, textures, refs


def group(rows, field):
    index = defaultdict(list)
    for label,row in rows.items():
        if row[field] is not None:
            index[row[field]].append(label)
    return index


def audit(gfile,bfile,tools,index):
    with tempfile.TemporaryDirectory() as tmp:
        shape,legacy = catalogue(tools,index,Path(tmp)/"tools")
        g,texg,refs = source(gfile,G,shape)
        b,texb,_ = source(bfile,B,shape)
    texold = {t["sha256"] for r in legacy for t in r["textures"]}
    e = {r["id"]:{"geometry":r["geometrySha256"],"file":r["sourceSha256"]} for r in legacy}
    verify((len(g), len(b), len(e), len(texg))==(114,93,531,12),"source counts")
    roles = Counter(k.split(":")[0] for k in e)
    verify(roles=={"qtn":244,"kaykit":287},"E09/E10 split")
    compare = {}
    for label, ref, textures in [("E09_E10",e,texold), ("V01B",b,set(texb))]:
        overlap = {"textureHashes":sorted(set(texg)&textures)}
        for field in ("geometry","file"):
            one,two = group(g,field), group(ref,field)
            overlap[field] = [{"g":one[h],"other":two[h],"sha256":h} for h in sorted(one.keys()&two.keys())]
        compare[label] = overlap
    # Do not classify a common collision cuboid as an interchangeable visual asset.
    top = {k:v for k,v in g.items() if k.endswith("_lod0.glb")}
    same = [v for v in group(top,"geometry").values() if len(v)>1]
    lod = []
    for name,v in top.items():
        other = g[name.removesuffix("0.glb")+"1.glb"]
        lod.append({"name":name.split("/")[-1].removesuffix("_lod0.glb"),"lod0":v["tri"],
                    "lod1":other["tri"],"sameMesh":v["geometry"]==other["geometry"],
                    "savesTriangles":v["tri"]>other["tri"]})
    verify(len(lod)==38,"LOD count")
    return {"schema":"windstars.forge.rural-audit.1","state":"HOLD","approved":0,
            "scope":"original sources only; exact files, authored, translation-invariant 0.01 mm triangle signatures, actual PNG bytes; no semantic equivalence",
            "sources":{"V01G":G,"V01B":B,"index":INDEX,"tools":PINS},
            "references":{"E09":roles["qtn"],"E10":roles["kaykit"],"V01B_allGLB":len(b)},
            "matches":compare, "sameOriginalLod0Groups":same,
            "atlas":{"images":len(texg),"refs":len(refs),"bytes":sum(texg.values()),
                      "unsharedBytes":sum(texg[h] for h in refs)},
            "emptyColExclusions":[name for name,v in g.items() if v["geometry"] is None],
            "levels":lod, "lod1Reduced":sum(row["savesTriangles"] for row in lod),
            "sameLodGeometry":sum(row["sameMesh"] for row in lod),
            "degenerateFaces":sum(r["degenerate"] for r in g.values()),
            "repeatedVertexFacesByFile":{name:r["degenerate"] for name,r in g.items() if r["degenerate"]},
            "game":"NOT RUN (source comparison)","android":"NOT RUN"}


if __name__=="__main__":
    print(json.dumps(audit(*(Path(a) for a in sys.argv[1:])),indent=2,ensure_ascii=False))
