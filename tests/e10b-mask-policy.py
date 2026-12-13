#!/usr/bin/env python3
"""Measure only actually filtered mask textures and their paired WebGL renders."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p):return json.loads(p.read_bytes())
def safe_transcript(image0,image1):
    first,second=[Image.open(q).convert("RGBA") for q in (image0,image1)]
    assert first.size==second.size and first.getpixel((0,0))[3]==second.getpixel((0,0))[3]==0
    a,b=first.get_flattened_data(),second.get_flattened_data()
    common=total=err=0
    for x,y in zip(a,b):
        if x[3]>127 or y[3]>127:total+=1
        if x[3]>127 and y[3]>127:
            common+=1
            err+=sum(abs(x[k]-y[k]) for k in range(3))
    assert common>=200 and total<first.width*first.height
    iou,delta=round(common/total,6),round(err/(3*common),5)
    return {"renderAlphaIou":iou,"foregroundMeanRgbDelta":delta,"passesRasterAppearanceGate":iou>=.98 and delta<=10,
            "beforeSha256":sha(image0.read_bytes()),"afterSha256":sha(image1.read_bytes())}
def check(normalized,stage,pairs):
    comparison=read(pairs/"paired-review.json")
    authored=read(stage/"stage.json")
    before={r["id"]:r for r in comparison["before"]}
    after={r["id"]:r for r in comparison["after"]}
    assert len(before)==len(after)==len(authored["rows"])
    unique={}
    records=[]
    for r in authored["rows"]:
        ident=r["id"];n=r["name"]
        assert before[ident]["tris"]==after[ident]["tris"]==r["triangles"]
        row={"id":ident,"triangles":r["triangles"],"textures":r["textures"],**safe_transcript(pairs/"before"/(n+".webp"),pairs/"after"/(n+".webp"))}
        assert row["beforeSha256"]==before[ident]["sha256"] and row["afterSha256"]==after[ident]["sha256"]
        assert all(t["policy"]=="reviewed mask coverage downsample" and t["rasterMaskIou"]>=.91 for t in r["textures"])
        for t in r["textures"]:
            if t["path"] in unique:
                assert unique[t["path"]]==t;continue
            raw=normalized/"objects"/(t["sourceSha256"]+".png")
            dst=stage/"objects"/t["path"]
            assert sha(raw.read_bytes())==t["sourceSha256"]
            assert sha(dst.read_bytes())==t["path"].split(".")[0]
            original,out=Image.open(raw),Image.open(dst)
            src=original.info.get("icc_profile")
            assert src==out.info.get("icc_profile")
            assert t["sourceColorProfileSha256"]==(sha(src) if src else None)
            assert tuple(t["pixels"])==out.size and tuple(t["sourcePixels"])==original.size
            unique[t["path"]]=t
        records.append(row)
    originalBytes=sum(t["sourceBytes"] for t in unique.values())
    resultBytes=sum((stage/"objects"/p).stat().st_size for p in unique)
    originalRGBA=sum(t["sourcePixels"][0]*t["sourcePixels"][1]*4 for t in unique.values())
    resultRGBA=sum(t["pixels"][0]*t["pixels"][1]*4 for t in unique.values())
    return {"schema":"windstars.e10b.mask-visual-review.1","actualWebGLPairCount":len(records),
            "note":"Appearance gate constrains technical adaptation only. No blanket art or Android approval.",
            "uniqueAtlases":len(unique),"uniqueOriginalEncodedBytes":originalBytes,"uniqueOutputEncodedBytes":resultBytes,
            "uniqueOriginalBaseRGBABytes":originalRGBA,"uniqueOutputBaseRGBABytes":resultRGBA,"records":records}
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("normalized",type=Path)
    p.add_argument("stage",type=Path)
    p.add_argument("pairs",type=Path)
    p.add_argument("output",type=Path)
    a=p.parse_args()
    x=check(a.normalized,a.stage,a.pairs)
    with a.output.open("x") as f:f.write(json.dumps(x,indent=2,ensure_ascii=False)+"\n")
    print(json.dumps({**{k:v for k,v in x.items() if k!="records"},
      "passed":[r["id"] for r in x["records"] if r["passesRasterAppearanceGate"]]},ensure_ascii=False))
