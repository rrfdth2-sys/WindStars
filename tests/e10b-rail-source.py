#!/usr/bin/env python3
"""Check repeating real rail beams and direct source hashes; no collider creation."""
import argparse
import importlib.util
import json
from pathlib import Path

f=Path(__file__).resolve().parent/"e10b-aperture-source.py"
s=importlib.util.spec_from_file_location("sections",f)
v=importlib.util.module_from_spec(s);s.loader.exec_module(v)
norm=v.normalize
NAMES=("Balcony_Cross_Straight","Balcony_Cross_Corner","Balcony_Simple_Straight","Balcony_Simple_Corner")
def ray(mesh,u,h,turn):
    def map_pos(v):return (v[2],v[1],v[0]) if turn else v
    hits=[]
    for pos,tri,_ in mesh:
        for i in range(0,len(tri),3):
            (x0,y0,z0),(x1,y1,z1),(x2,y2,z2)=[map_pos(pos[t]) for t in tri[i:i+3]]
            den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
            if abs(den)<1e-9:continue
            a=((y1-y2)*(u-x2)+(x2-x1)*(h-y2))/den
            b=((y2-y0)*(u-x2)+(x0-x2)*(h-y2))/den
            c=1-a-b
            if min(a,b,c)>-1e-8:hits.append(a*z0+b*z1+c*z2)
    return [round(min(hits),6),round(max(hits),6)] if hits else None
def run(root):
    catalog={r["id"]:r for r in json.loads((root/"index.json").read_bytes())["rows"]}
    records=[]
    for name in NAMES:
        row=catalog["qtn:village:"+name]; p=row["preview"]
        raw=(root/p["path"]).read_bytes(); assert norm.sha(raw)==p["sha256"]
        doc=norm.read_json(raw);values=[]
        for t in doc["buffers"]:
            key=t["uri"].split("/")[-1]; obj=(root/"objects"/key).read_bytes()
            assert norm.sha(obj)==key.split(".")[0];values.append(obj)
        mesh,lo,hi,dimension,count,_,g=norm.shape(doc,values)
        assert row["geometrySha256"]==g and row["triangles"]==count
        c=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
        mesh=[([(a[0]-c[0],a[1]-c[1],a[2]-c[2]) for a in p],t,s0) for p,t,s0 in mesh]
        parts=[]
        for turn in ([False,True] if "Corner" in name else [False]):
            # Independent continuous bands, not the whole outer hull.
            hits=[ray(mesh,x,y,turn) for x in (-.62,0,.62) for y in (.085,.17,1.194,1.213)]
            assert len(hits)==12 and all(p is not None and p[1]-p[0]>.14 for p in hits)
            middle=[ray(mesh,x,.77,turn) for x in (-.62,0,.62)]
            assert all(q is None or q[1]-q[0]<.105 for q in middle)
            parts.append({"axis":"x" if turn else "z","rigidBeams":hits,"decorOnlyInterior":middle})
        records.append({"id":row["id"],"sourceSetSha256":row["sourceSetSha256"],"triangleCount":count,
            "extents":dimension,"axisEvidence":parts,"lowerFace":.085,"upperFace":1.213,
            "technicalCohort":("low-poly cross" if "Cross" in name else "same-gauge higher-poly comparison, not approved")})
    return {"schema":"windstars.e10b.rail-source.1","records":records}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("normalized",type=Path);p.add_argument("report",type=Path)
    a=p.parse_args()
    with a.report.open("x") as f:f.write(json.dumps(run(a.normalized),ensure_ascii=False,indent=2)+"\n")
