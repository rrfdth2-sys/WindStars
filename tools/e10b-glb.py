#!/usr/bin/env python3
"""Materialize one verified developer-side GLB from the shared glTF cache."""
import argparse
import importlib.util
from pathlib import Path
import re
import struct

spec = importlib.util.spec_from_file_location("batch", Path(__file__).with_name("e10b-normalize.py"))
batch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(batch)
need,sha,read_json,encode=batch.need,batch.sha,batch.read_json,batch.encode
MODEL=re.compile(r"models/[0-9a-f]{24}\.gltf")
OBJECT=re.compile(r"\.\./objects/([0-9a-f]{64})\.(bin|png|jpg)")
TEX={"png":"image/png","jpg":"image/jpeg"}

def content(root, uri):
    m=OBJECT.fullmatch(uri)
    need(m,"cannot use unregistered preview dependency")
    path=root/"objects"/(m[1]+"."+m[2])
    need(path.is_file() and not path.is_symlink(),"missing canonical object")
    b=path.read_bytes()
    need(sha(b)==m[1],"cache object differs")
    return b,m[2]

def padded(b, character=b"\0"):
    return b+character*((-len(b))%4)

def export(data_dir,id,path):
    tab=read_json((data_dir/"index.json").read_bytes())
    need(tab["schema"]=="windstars.e10b.stage.1","expected the development index")
    row=next((r for r in tab["rows"] if r["id"]==id),None)
    need(row is not None and row["runtimeApproved"] is False,"unknown or mislabelled development model")
    uri=row["preview"]["path"]
    need(MODEL.fullmatch(uri),"invalid artifact address")
    artifact=data_dir/uri
    need(artifact.is_file() and not artifact.is_symlink(),"model unavailable")
    raw=artifact.read_bytes()
    need(sha(raw)==row["preview"]["sha256"],"altered normalized model")
    src=read_json(raw)
    pile=bytearray(); offsets=[]; original_buffers=[]
    for b in src["buffers"]:
        data,ext=content(data_dir,b["uri"])
        need(ext=="bin" and len(data)==b["byteLength"],"buffer budget mismatch")
        original_buffers.append(data)
        offsets.append(len(pile))
        pile.extend(padded(data))
    expected=batch.shape(src,original_buffers)
    for view in src["bufferViews"]:
        view["byteOffset"]=view.get("byteOffset",0)+offsets[view["buffer"]]
        view["buffer"]=0
    for image in src.get("images",[]):
        data,ext=content(data_dir,image.pop("uri"))
        if ext not in TEX:raise ValueError("invalid texture format")
        index=len(src["bufferViews"])
        src["bufferViews"].append({"buffer":0,"byteOffset":len(pile),"byteLength":len(data)})
        pile.extend(padded(data))
        image["bufferView"]=index
        image["mimeType"]=TEX[ext]
    src["buffers"]=[{"byteLength":len(pile)}]
    need(batch.shape(src,[pile])[1:]==expected[1:],"GLB geometry changed")
    js=padded(encode(src),b" ")
    payload=(struct.pack("<4sII",b"glTF",2,12+8+len(js)+8+len(pile))
             +struct.pack("<I4s",len(js),b"JSON")+js
             +struct.pack("<I4s",len(pile),b"BIN\0")+pile)
    need(path.suffix.lower()==".glb","must be a .glb")
    batch.intake.prepare_cache(path.parent)
    # Output is not an input source for e09-pack restore or the game world.
    with path.open("xb") as f:f.write(payload)
    print(encode({"id":id,"bytes":len(payload),"sha256":sha(payload),
                  "geometrySha256":expected[-1],"usage":"development only","runtimeApproved":False}).decode())

def main():
    p=argparse.ArgumentParser()
    p.add_argument("stage",type=Path)
    p.add_argument("id")
    p.add_argument("glb",type=Path)
    a=p.parse_args()
    export(a.stage,a.id,a.glb)

if __name__=="__main__": main()
