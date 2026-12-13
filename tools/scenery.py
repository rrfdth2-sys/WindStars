"""Build a self-contained GLB subset from the two indexed, pinned CC0 ZIPs.
Run python3 tools/scenery.py /path/to/downloads with ImageMagick installed.
"""
from pathlib import Path
from hashlib import sha256
from struct import pack
import json, sys, subprocess, zipfile, shutil, urllib.request
from tempfile import NamedTemporaryFile

sources = [
    ("Nature", "e471872c817bb65187d7a7e6e4e6bdd5eb14b0d964e5e2e8504de04ec00613ec",
     "CommonTree_1 Pine_2 TwistedTree_1 Bush_Common_Flowers Flower_3_Group Fern_1 RockPath_Round_Wide Rock_Medium_1 Rock_Medium_3"),
    ("Medieval_Village", "1ba882b4db12cad92d6f56fa8e56378b89b02a3f69631ffefe5370b21dde1f60",
     "Prop_Wagon Prop_Crate Prop_Vine1 Prop_WoodenFence_Single"),
]
data = bytearray()
out = {k: [] for k in ["nodes", "meshes", "materials", "textures", "images", "accessors", "bufferViews"]}
out["asset"] = dict(version="2.0", copyright="Quaternius / CC0 1.0",generator="WindStars scenery subset")
images = {}

def append(blob):
    offset = len(data)
    data.extend(blob)
    data.extend(bytes(-len(data)%4))
    return offset

def texture(z, uri):
    if uri not in images:
        img = z.read('glTF/'+uri)
        # Keep leaf alpha and linear normal/roughness maps. No external references.
        if shutil.which("convert") and int.from_bytes(img[16:20], "big") > 1024 and not uri.startswith("Leaf_"):
            img = subprocess.run(["convert","png:-","-resize","1024x1024>","-strip","png:-"],
                                 input=img, capture_output=True, check=True).stdout
        view = len(out["bufferViews"])
        out["bufferViews"].append(dict(buffer=0,byteOffset=append(img),byteLength=len(img)))
        images[uri] = len(out["images"])
        out["images"].append(dict(name=uri,mimeType="image/png",bufferView=view))
        out["textures"].append(dict(source=images[uri]))
    return images[uri]

for pkg, digest, models in sources:
    fetch=sys.argv[1]=="--fetch"
    path = (Path.home()/".cache"/"windstars" if fetch else Path(sys.argv[1]))/f"WindStars_Quaternius_{pkg}_CC0_glTF.zip"
    if fetch and not path.exists():
        tag=("asset-quaternius-nature-gltf-e471872c817b" if pkg=="Nature"
             else "asset-quaternius-medieval-village-gltf-e60dea67c10f")
        url="https://github.com/rrfdth2-sys/WindStars/releases/download/"+tag+"/"+path.name
        path.parent.mkdir(parents=True,exist_ok=True)
        print("Fetching pinned CC0 release",path.name)
        with NamedTemporaryFile(dir=path.parent) as tmp, urllib.request.urlopen(url,timeout=90) as response:
            raw=response.read(56000000)
            if sha256(raw).hexdigest()!=digest:
                raise ValueError("Unexpected release data")
            tmp.write(raw)
            tmp.flush()
            path.hardlink_to(tmp.name)
    if sha256(path.read_bytes()).hexdigest()!=digest:
        raise ValueError("Invalid release hash: "+pkg)
    with zipfile.ZipFile(path) as z:
        license = z.read("License_Standard.txt").decode()
        assert "CC0 1.0" in license
        Path(f"public/licenses/Quaternius-{pkg}.txt").write_text(license.replace("\r\n","\n"))
        for name in models.split():
            m = json.loads(z.read(f"glTF/{name}.gltf"))
            assert len(m["buffers"])==len(m["nodes"])==len(m["meshes"])==1
            assert set(m["nodes"][0])=={"mesh","name"}
            offset = append(z.read("glTF/"+m["buffers"][0]["uri"]))
            base = len(out["bufferViews"])
            for v in m["bufferViews"]:
                v["byteOffset"] = offset + v.get("byteOffset",0)
                out["bufferViews"].append(v)
            acc = len(out["accessors"])
            for a in m["accessors"]:
                a["bufferView"] += base
                out["accessors"].append(a)
            mat = len(out["materials"])
            for material in m["materials"]:
                for block in [material,material["pbrMetallicRoughness"]]:
                    for key, val in block.items():
                        if key.endswith("Texture"):
                            source = m["textures"][val["index"]]["source"]
                            val["index"] = texture(z,m["images"][source]["uri"])
                out["materials"].append(material)
            mesh = m["meshes"][0]
            for prim in mesh["primitives"]:
                prim["indices"]+=acc
                prim["attributes"] = {k:v+acc for k,v in prim["attributes"].items()}
                prim["material"]+=mat
            out["nodes"].append(dict(name=name,mesh=len(out["meshes"])))
            out["meshes"].append(mesh)
out.update(scene=0,scenes=[dict(nodes=list(range(len(out["nodes"]))))],buffers=[dict(byteLength=len(data))])
header=json.dumps(out,separators=(",",":")).encode()
header+=b" "*(-len(header)%4)
glb=pack("<4sIIII",b"glTF",2,28+len(header)+len(data),len(header),0x4e4f534a)+header+pack("<II",len(data),0x004e4942)+data
Path("public/scenery.glb").write_bytes(glb)
print(len(out["nodes"]), "models", len(images),"textures",len(glb),"bytes",sha256(glb).hexdigest())
