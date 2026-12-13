#!/usr/bin/env python3
"""Fixtures use actual locally supplied CC0 Nature files. The deliberately
damaged and revised copies never touch original archives, E09 or the game."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import struct
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
import zlib

def hash(b):
    return sha256(b).hexdigest()

def write(path, members):
    with ZipFile(path,"x") as output:
        for name,data in sorted(members.items()):
            info=ZipInfo(name,date_time=(2026,12,13,12,0,0))
            output.writestr(info,data,compress_type=ZIP_DEFLATED,compresslevel=5)

def make(source, where, which, prior):
    known={
       "first":[("Rock_Medium_1","Rock_Medium_1"),("Fern_1","Fern_1")],
       "second":[("Rock_Medium_1","Rock_Medium_1"),("Rock_Medium_3","Rock_Medium_3"),
                 ("Rock_reference_alias","Rock_Medium_1"),("Flower_3_Group","Flower_3_Group"),
                 ("missing_buffer_fixture","Bush_Common")],
       "changed":[("Rock_Medium_1","Rock_Medium_1"),("Rock_Medium_3","Rock_Medium_3"),
                  ("Rock_reference_alias","Rock_Medium_1"),("Flower_3_Group","Flower_3_Group")],
    }
    pack={"schema":"windstars.e10b.pack.1","source":{
        "namespace":"qtn","pack":"nature","author":"Quaternius",
        "url":"https://quaternius.com/","license":"CC0-1.0","licensePath":"License_Standard.txt",
    },"assets":[]}
    payload={}
    originals={}
    if which=="changed":
        originals=json.loads((prior/"state.json").read_text(encoding="utf-8"))["assets"]
    with ZipFile(source) as z:
        license_bytes=z.read("License_Standard.txt")
        payload["License_Standard.txt"]=license_bytes
        pack["source"]["licenseSha256"]=hash(license_bytes)
        for key,stem in known[which]:
            path="glTF/"+stem+".gltf"
            raw=z.read(path)
            source_doc=json.loads(raw)
            part={"key":key,"path":path,"sha256":hash(raw),"dependencies":[]}
            payload[path]=raw
            for item in source_doc["buffers"]+source_doc.get("images",[]):
                name=item["uri"]
                data=z.read("glTF/"+name)
                if which=="changed" and name=="Rocks_Diffuse.png":
                    # Ancillary metadata only, valid PNG. All visible pixels stay original.
                    assert data[-8:-4]==b"IEND"
                    text=b"Comment\x00E10-B synthetic import revision only"
                    kind=b"tEXt"
                    frame=struct.pack(">I",len(text))+kind+text+struct.pack(">I",zlib.crc32(kind+text))
                    data=data[:-12]+frame+data[-12:]
                    part["revisionOf"]=originals["qtn:nature:"+key]["current"]["fingerprint"]
                part["dependencies"].append({"uri":name,"bytes":len(data),"sha256":hash(data)})
                if key!="missing_buffer_fixture" or not name.endswith(".bin"):
                    payload["glTF/"+name]=data
            pack["assets"].append(part)
    payload["e10b.manifest.json"]=json.dumps(pack,ensure_ascii=False,sort_keys=True).encode("utf8")
    write(where,payload)

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("nature",type=Path);p.add_argument("output",type=Path)
    p.add_argument("which",choices=["first","second","changed"]);p.add_argument("previous",type=Path,nargs="?")
    a=p.parse_args()
    make(a.nature,a.output,a.which,a.previous)
