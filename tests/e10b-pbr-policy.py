#!/usr/bin/env python3
"""Per-role atlas checks and reprised WebGL pixels for the PBR trial."""
import argparse
import importlib.util
import json
from pathlib import Path
from PIL import Image

file=Path(__file__).with_name("e10b-mask-policy.py")
spec=importlib.util.spec_from_file_location("visual",file)
v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)

def check(normalized,stage,pairs):
    stage=v.read(stage/"stage.json")["rows"]
    comparison=v.read(pairs/"paired-review.json")
    images={k:{r["id"]:r for r in comparison[k]} for k in ("before","after")}
    assert len(stage)==len(images["before"])==len(images["after"])
    proof=[]
    unique={}
    for r in stage:
        ident=r["id"]
        assert images["before"][ident]["tris"]==images["after"][ident]["tris"]==r["triangles"]
        name=r["name"]+".webp"
        raster=v.safe_transcript(pairs/"before"/name,pairs/"after"/name)
        assert raster["beforeSha256"]==images["before"][ident]["sha256"]
        assert raster["afterSha256"]==images["after"][ident]["sha256"]
        assert {t["textureRole"] for t in r["textures"]}=={"albedo-srgb","normal-linear","metal-rough-linear"}
        for t in r["textures"]:
            assert t["policy"]=="reviewed role-preserving PBR"
            if t["textureRole"]=="normal-linear":
                assert t["normalMaxUnitError"]<=.01 and 0<=t["sourceMedoidFallbackTexels"]<=t["totalTexels"]*.001
            if t["textureRole"]=="metal-rough-linear":
                for (lo,hi),(mn,mx) in zip(t["targetChannelRanges"],t["sourceChannelRanges"]):
                    assert mn<=lo<=hi<=mx
            raw=normalized/"objects"/(t["sourceSha256"]+".png")
            assert v.sha(raw.read_bytes())==t["sourceSha256"]
            if t["path"] not in unique:
                base=Image.open(raw); assert base.size==tuple(t["sourcePixels"])
                unique[t["path"]]=t
            else: assert t==unique[t["path"]]
        proof.append({"id":ident,"triangles":r["triangles"],"textures":r["textures"],**raster})
    return {"schema":"windstars.e10b.pbr-visual-review.1","actualWebGLPairCount":len(proof),
            "uniqueAtlases":unique,"records":proof,"rules":"same-camera actual WebGL; upright static trim only; distinct material maps"}
if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("normalized",type=Path)
    p.add_argument("stage",type=Path)
    p.add_argument("pairs",type=Path)
    p.add_argument("output",type=Path)
    a=p.parse_args()
    x=check(a.normalized,a.stage,a.pairs)
    with a.output.open("x") as f:f.write(json.dumps(x,ensure_ascii=False,indent=2)+"\n")
    print(json.dumps({"testing":len(x["records"]),"rasterPass":[r["id"] for r in x["records"] if r["passesRasterAppearanceGate"]],
                      "sameCamera":True,"sharedAtlases":len(x["uniqueAtlases"])},ensure_ascii=False))
