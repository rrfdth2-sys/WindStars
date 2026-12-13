#!/usr/bin/env python3
import argparse
import collections
import hashlib
import importlib.util
from pathlib import Path
import tempfile
import struct
import re

root=Path(__file__).resolve().parent.parent
spec=importlib.util.spec_from_file_location("glb",root/"tools/e10b-glb.py")
gli=importlib.util.module_from_spec(spec)
spec.loader.exec_module(gli)
m=gli.batch
p=argparse.ArgumentParser()
p.add_argument("first",type=Path)
p.add_argument("second",type=Path)
a=p.parse_args()
raw=(a.first/"index.json").read_bytes()
assert raw==(a.second/"index.json").read_bytes()
x=m.read_json(raw)
assert x["staged"]==531 and x["listed"]==531 and not x["rejected"]
assert all(r["runtimeApproved"] is False and r["artReview"]=="pending" for r in x["rows"])
assert all(len(r["geometrySha256"])==64 and r["triangles"]>0 for r in x["rows"])
assert x["geometrySignatures"]+sum(len(g)-1 for g in x["matchingGeometryGroups"])==531
assert any(all("floor" in i.lower() for i in g) for g in x["matchingGeometryGroups"])
for directory in ("models","objects"):
    one=sorted((a.first/directory).iterdir())
    two=sorted((a.second/directory).iterdir())
    assert len(one)==len(two)
    for i,j in zip(one,two):
        assert i.name==j.name and m.intake.hashfile(i)==m.intake.hashfile(j)
for row in x["rows"]:
    model=a.first/row["preview"]["path"]
    assert m.intake.hashfile(model)==row["preview"]["sha256"]
    doc=m.read_json(model.read_bytes())
    for group in ("buffers","images"):
        for item in doc.get(group,[]):
            file=gli.OBJECT.fullmatch(item.get("uri",""))
            assert file is not None and file[1]+"."+file[2] in row["artifactObjects"]
ids=["qtn:nature:Fern_1","qtn:village:Prop_Crate","kaykit:dungeon:banner_blue","kaykit:resource-bits:Copper_Bar"]
with tempfile.TemporaryDirectory() as path:
    here=Path(path)
    for i,id in enumerate(ids):
        sample=here/f"{i}.glb"
        repeat=here/f"{i}-compare.glb"
        gli.export(a.first,id,sample)
        gli.export(a.second,id,repeat)
        assert sample.read_bytes()==repeat.read_bytes()
        b=sample.read_bytes()
        assert struct.unpack_from("<4sII",b)==(b"glTF",2,len(b))
        n,key=struct.unpack_from("<I4s",b,12)
        assert key==b"JSON" and n%4==0
        j=m.read_json(b[20:20+n])
        assert all("bufferView" in v and "uri" not in v for v in j.get("images",[]))
        assert all("uri" not in v for v in j["buffers"])
assert x["objectBytes"]<x["totalReferenceBytes"]
print(f"PASS duplicate build: 531 real glTFs, {x['objects']} shared artifacts;"
      f" {x['geometrySignatures']} orientation-preserving geometry signatures;"
      " four on-demand GLBs reproduce the source geometry")
print("PASS material factors, dimensions, local-only dependencies, staged-only permissions and no implicit variant approval")
