"""Fuse a small selection from the existing E10-B cache, not a mesh generator."""
from pathlib import Path
from io import BytesIO
from zipfile import ZipFile
from hashlib import sha256
import json
import math
import re
import struct
import sys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
recipe_bytes = (ROOT / "studio/forge/medieval-ridge-kit.json").read_bytes()
recipe = json.loads(recipe_bytes)
p_source, album, seat, out, approvals = map(Path, sys.argv[1:])
assert not out.exists() and out.resolve() == out.absolute(), "use a new private staging directory"
digest = lambda b: sha256(b).hexdigest()
stage = (p_source / "index.json").read_bytes()
assert digest(stage) == recipe["stage"]
tab = json.loads(stage)
assert len(tab["rows"]) == 531
rows = {v["id"]: v for v in tab["rows"] if v["id"].startswith("qtn:village:")}
assert len(rows) == 176
assert digest(album.read_bytes()) == recipe["album"]
registry = {r["id"]: r["role"] for r in json.loads(approvals.read_bytes())["rows"]}
report = {}
payload = bytearray()
doc = {k: [] for k in ("bufferViews","accessors","images","textures","materials")}
doc["asset"] = {"version":"2.0","copyright":"Quaternius / CC0 1.0 + existing WindStars stone seat","generator":"WindStars Forge / curated E10-B module assembly"}
groups = {}
image_keys = {}
types = {5126:"<f4",5125:"<u4",5123:"<u2",5121:"u1"}
width = {"SCALAR":1,"VEC2":2,"VEC3":3}

def view(raw):
    i=len(doc["bufferViews"])
    doc["bufferViews"].append({"buffer":0,"byteOffset":len(payload),"byteLength":len(raw)})
    payload.extend(raw); payload.extend(b"\0" * (-len(payload)%4))
    return i

def read(g, buffers, index):
    a=g["accessors"][index]; v=g["bufferViews"][a["bufferView"]]
    assert not a.get("sparse") and not a.get("normalized")
    typ=types[a["componentType"]]; w=width[a["type"]]; n=a["count"]
    step=np.dtype(typ).itemsize
    start=v.get("byteOffset",0)+a.get("byteOffset",0)
    return np.ndarray((n,w),dtype=typ,buffer=buffers[v["buffer"]],offset=start,
                      strides=(v.get("byteStride",step*w),step)).copy()

def access(a, index=False):
    a=np.ascontiguousarray(a,dtype="<u4" if index else "<f4")
    i=len(doc["accessors"])
    doc["accessors"].append({"bufferView":view(a.tobytes()),"count":len(a),
      "componentType":5125 if index else 5126,
      "type":"SCALAR" if index else f"VEC{a.shape[1]}",
      "min":a.min(0).tolist(),"max":a.max(0).tolist()})
    return i

def verified(uri):
    m=re.fullmatch(r"\.\./objects/([0-9a-f]{64})\.(bin|png|jpg)",uri)
    assert m,"unregistered stage dependency"
    p=p_source/"objects"/(m[1]+"."+m[2])
    assert p.is_file() and not p.is_symlink()
    b=p.read_bytes(); assert digest(b)==m[1]
    return b

def tex(raw, limit):
    key=digest(raw),limit
    if key not in image_keys:
        img=Image.open(BytesIO(raw))
        img=img.convert("RGBA") if "A" in img.mode else img.convert("RGB")
        img.thumbnail((limit,limit),Image.Resampling.LANCZOS)
        buf=BytesIO(); img.save(buf,format="PNG",optimize=True)
        n=len(doc["images"]); image_keys[key]=n
        doc["images"].append({"bufferView":view(buf.getvalue()),"mimeType":"image/png","name":key[0][:12]})
        doc["textures"].append({"source":n})
    return image_keys[key]

def bake(g,buffers,where,angle,scale,role,keep=None):
    a=angle*math.pi/180; c=math.cos(a); s=math.sin(a)
    rot=np.array([[c,0,s],[0,1,0],[-s,0,c]])
    for f in g["meshes"][0]["primitives"]:
        u=f["attributes"]
        pos=read(g,buffers,u["POSITION"]); normals=read(g,buffers,u["NORMAL"])
        uv=read(g,buffers,u["TEXCOORD_0"]); ix=read(g,buffers,f["indices"]).reshape(-1,3)
        if keep:
            if g["materials"][f["material"]]["name"]!="mat_stone_masonry": continue
            use=ix[np.all(pos[ix,1]<=.31001,axis=1)]
            if not len(use):continue
            pick,ix=np.unique(use,return_inverse=True); ix=ix.reshape(-1,3)
            pos=pos[pick]; normals=normals[pick]; uv=uv[pick]
        pos=(pos*np.array(scale))@rot.T+np.array(where)
        n=(normals/np.array(scale))@rot.T
        n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
        p=json.loads(json.dumps(g["materials"][f["material"]]))
        p["name"]=p.get("name","surface")+(":roof" if role=="roof" else "")
        if p.get("alphaMode")=="BLEND":
            # Closed decorative building: use opaque smoked glass, never a
            # visible empty room or order-dependent transparent render layer.
            p.pop("alphaMode")
            p["pbrMetallicRoughness"]["baseColorFactor"]=[.13,.17,.19,1]
        for d in (p,p.get("pbrMetallicRoughness",{})):
            for k,x in d.items():
                if not k.endswith("Texture"):continue
                image=g["images"][g["textures"][x["index"]]["source"]]
                if "uri" in image: raw=verified(image["uri"])
                else:
                    w=g["bufferViews"][image["bufferView"]]; o=w.get("byteOffset",0)
                    raw=buffers[w["buffer"]][o:o+w["byteLength"]]
                x["index"]=tex(raw,recipe["textureEdges"][0 if k=="baseColorTexture" else 1])
                assert x.get("texCoord",0)==0
        key=json.dumps(p,sort_keys=True)
        bucket=groups.setdefault(key,{"material":p,"pos":[],"normal":[],"uv":[],"idx":[],"n":0})
        bucket["pos"].append(pos);bucket["normal"].append(n);bucket["uv"].append(uv)
        bucket["idx"].append(ix+bucket["n"]);bucket["n"]+=len(pos)

with ZipFile(album) as z:
    a=json.loads(z.read("ASSET_INDEX.json"))
    assert a["model_count"]==176 and a["license"]=="CC0-1.0"
    for name,xyz,yaw,scale,role in recipe["parts"]:
        id="qtn:village:"+name; r=rows[id]
        assert not r["runtimeApproved"] and r["license"]=="CC0-1.0"
        source=z.read("glTF/"+name+".gltf")
        assert digest(source)==r["sourceSha256"], "source mismatch: "+name
        b=(p_source/r["preview"]["path"]).read_bytes()
        assert digest(b)==r["preview"]["sha256"]
        g=json.loads(b);assert len(g["nodes"])==len(g["meshes"])==1 and set(g["nodes"][0])=={"name","mesh"}
        buffers=[verified(q["uri"]) for q in g["buffers"]]
        bake(g,buffers,xyz,yaw,scale,role)
        report[id]={"source":r["sourceSha256"],"geometry":r["geometrySha256"],
          "triangles":r["triangles"],"existingApprovedRole":registry.get(id),"admission":"ISOLATED CANDIDATE"}
    license_hash=digest(z.read("License_Standard.txt"))

old=seat.read_bytes();assert digest(old)==recipe["stoneSeat"]
n=struct.unpack_from("<I",old,12)[0]; g=json.loads(old[20:20+n]); raw=old[28+n:]
bake(g,[raw],[0,0,0],0,[1,1,1],"seat",keep=True)
primitives=[]; points=[]; triangles=0; roof=0; bottoms=0
for b in groups.values():
    p=np.concatenate(b["pos"]); i=np.concatenate(b["idx"]).reshape(-1,1)
    n=len(doc["materials"]); doc["materials"].append(b["material"])
    primitives.append({"indices":access(i,True),"attributes":{"POSITION":access(p),
         "NORMAL":access(np.concatenate(b["normal"])),"TEXCOORD_0":access(np.concatenate(b["uv"]))},"material":n})
    triangles+=len(i)//3;points.append(p)
    if b["material"]["name"].endswith(":roof"):roof+=len(i)//3
    if b["material"]["name"]=="mat_stone_masonry":bottoms+=int(np.count_nonzero(np.abs(p[:,1]+.56119671857)<1e-5))
mesh=np.concatenate(points)
doc.update(scene=0,scenes=[{"nodes":[0],"extras":{"windstars_v01b":{"asset_id":recipe["asset"],"lod":1}}}],
   nodes=[{"mesh":0,"name":recipe["asset"]+"_lod1"}],meshes=[{"primitives":primitives}],
   buffers=[{"byteLength":len(payload)}])
h=json.dumps(doc,separators=(",",":")).encode();h+=b" "*(-len(h)%4)
glb=struct.pack("<4sIIII",b"glTF",2,28+len(h)+len(payload),len(h),0x4e4f534a)+h+struct.pack("<II",len(payload),0x004e4942)+payload
assert triangles<=5300 and len(doc["images"])<=21 and len(glb)<3_500_000 and roof>1600 and bottoms>=8
baseline=json.loads((ROOT/"studio/forge/rustic-fronts.json").read_text())["rows"][0]
name=recipe["asset"]+"_lod1.glb"
row={**baseline,"asset":recipe["asset"],"kitFormat":"windstars.forge.qtn-ridge-layout/1","wallHalf":recipe["wallHalf"],
     "eaveY":recipe["eaveY"],"footprintM2":16,"shutters":[],"seatVertices":bottoms,"roofTriangles":roof,
     "limits":{"min":mesh.min(0).round(5).tolist(),"max":mesh.max(0).round(5).tolist()},
     "visual":{"file":name,"sha256":digest(glb),"bytes":len(glb),"triangles":triangles,
      "primitives":len(primitives),"inlinePng":len(doc["images"])}}
doc_report={"recipe":digest(recipe_bytes),"license":"CC0-1.0","licenseSha256":license_hash,
  "album":recipe["album"],"sources":report,"row":row}
out.mkdir(mode=0o700,parents=True)
(out/name).write_bytes(glb)
(out/"assembly.json").write_text(json.dumps(doc_report,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({"geometry":row["visual"],"bounds":row["limits"],"roofFaces":roof,"foundationVertices":bottoms}))
