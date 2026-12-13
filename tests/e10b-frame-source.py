#!/usr/bin/env python3
"""Measure real source apertures, including shallow thresholds and round exclusions."""
import argparse
import importlib.util
import json
from pathlib import Path
here=Path(__file__).resolve().parent
s=importlib.util.spec_from_file_location("sections",here/"e10b-aperture-source.py")
sections=importlib.util.module_from_spec(s);s.loader.exec_module(sections)
norm=sections.normalize
IDS=("DoorFrame_Flat_WoodDark","DoorFrame_Flat_Brick","DoorFrame_Round_WoodDark","DoorFrame_Round_Brick","Wall_Arch")
def run(directory):
    inventory={r["id"]:r for r in json.loads((directory/"index.json").read_bytes())["rows"]}
    output=[]
    for name in IDS:
        item=inventory["qtn:village:"+name]; p=item["preview"]
        binary=(directory/p["path"]).read_bytes(); assert norm.sha(binary)==p["sha256"]
        model=norm.read_json(binary); buffers=[]
        for dep in model["buffers"]:
            k=dep["uri"].split("/")[-1];b=(directory/"objects"/k).read_bytes()
            assert norm.sha(b)==k.split(".")[0];buffers.append(b)
        meshes,lo,hi,ext,tri,_,hash=norm.shape(model,buffers)
        assert hash==item["geometrySha256"] and tri==item["triangles"]
        c=(lo[0]+hi[0])/2
        shifted=[([(x-c,y-lo[1],z) for x,y,z in p],t,m) for p,t,m in meshes]
        samples={str(round(.11+j*.02,2)):sections.aperture(sections.section(shifted,.11+j*.02)) for j in range(96)}
        threshold_sweep=[(j/1000,sections.aperture(sections.section(shifted,j/1000))) for j in range(1,101)]
        closed_low=[dy for dy,value in threshold_sweep if value==0]
        heads={str(y):sections.aperture(sections.section(shifted,y)) for y in (1.99,2.01,2.06,2.11,2.17,2.24,2.31)}
        if "Flat" in name:
            assert all(type(d) in (int,float) and d>1.08 for d in samples.values())
            assert .03<max(closed_low)<.078 and heads["2.24"]==0
        output.append({"id":item["id"],"triangles":tri,"sourceSetSha256":item["sourceSetSha256"],"extents":ext,
            "minClearWidthAt96HeightSlices":min(v for v in samples.values() if v is not None),
            "lastClosedAtLowThreshold":max(closed_low,default=0),
            "headWidth":heads,
            "candidateCompound":("four deliberate boxes eligible for real keyboard test" if "Flat" in name else "curvature/depth not approved by flat-frame test")})
    return {"scope":"physical geometry projection evidence; only actual game can verify movement","records":output}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("normalized",type=Path);p.add_argument("result",type=Path)
    args=p.parse_args()
    with args.result.open("x") as f:
        f.write(json.dumps(run(args.normalized),ensure_ascii=False,indent=2)+"\n")
