#!/usr/bin/env python3
"""Geometry evidence for actual opening, not the vendor name or a screenshot."""
import argparse
import importlib.util
import json
from pathlib import Path

spec=importlib.util.spec_from_file_location("normalizer",Path(__file__).resolve().parents[1]/"tools/e10b-normalize.py")
normalize=importlib.util.module_from_spec(spec)
spec.loader.exec_module(normalize)
KEYS=[
    "kaykit:dungeon:wall_arched",
    "kaykit:dungeon:wall_doorway",
    "kaykit:dungeon:wall_doorway_scaffold",
    "kaykit:dungeon:wall_broken",
    "kaykit:dungeon:wall_archedwindow_open",
    "kaykit:dungeon:wall_doorway_sides",
    "kaykit:dungeon:wall_doorway_Tsplit",
    "qtn:village:Wall_Arch",
    "qtn:village:DoorFrame_Round_Brick",
]
# Across the whole visible depth, draw the occupancy of each horizontal
# cross-section into the facade plane. All these source materials are opaque.
def section(meshes,height):
    intervals=[]
    for pos,tri,_ in meshes:
        for offset in range(0,len(tri),3):
            a,b,c=(pos[tri[offset+k]] for k in range(3))
            points=[]
            for u,v in [(a,b),(b,c),(c,a)]:
                if u[1]>v[1]:u,v=v,u
                if not(u[1]<=height<v[1]):continue
                points.append(u[0]+(v[0]-u[0])*(height-u[1])/(v[1]-u[1]))
            if len(points)>=2 and max(points)-min(points)>1e-7:intervals.append((min(points),max(points)))
    merged=[]
    for lo,hi in sorted(intervals):
        if not merged or lo>merged[-1][1]+1e-5:merged.append([lo,hi])
        else:merged[-1][1]=max(merged[-1][1],hi)
    return merged

def aperture(intervals):
    if any(lo<=0<=hi for lo,hi in intervals):return 0
    left=max([hi for lo,hi in intervals if hi<0],default=None)
    right=min([lo for lo,hi in intervals if lo>0],default=None)
    if left is None or right is None:return None
    return round(right-left,4)

def load_rows(dir):
    data=json.loads((dir/"index.json").read_bytes())
    listed={r["id"]:r for r in data["rows"]}
    out=[]
    for key in KEYS:
        r=listed[key]
        assert all(t["alpha"]=="OPAQUE" for t in r["materials"])
        payload=(dir/r["preview"]["path"]).read_bytes()
        assert normalize.sha(payload)==r["preview"]["sha256"]
        doc=normalize.read_json(payload)
        buffers=[]
        for b in doc["buffers"]:
            name=b["uri"].split("/")[-1]; data=(dir/"objects"/name).read_bytes()
            assert normalize.sha(data)==name.split(".")[0]
            buffers.append(data)
        meshes,lower,upper,_,tris,_,g=normalize.shape(doc,buffers)
        ys=[.03,.08,.20,.54,.91,1.18,1.44,1.72,1.94,2.18,2.30,2.55,2.81]
        spans={str(y):aperture(section(meshes,y+lower[1])) for y in ys}
        out.append({"id":key,"sourceSetSha256":r["sourceSetSha256"],"geometrySha256":g,
            "triangles":tris,"sourceBounds":r["bounds"],"apertureWidthsM":spans,
            "onlySampling":"opaque projected section across total depth; no gameplay claim"})
    widths={r["id"]:r["apertureWidthsM"] for r in out}
    for key in KEYS[:3]:assert all(v==0 for v in widths[key].values())
    for key in KEYS[3:5]:assert all(widths[key][str(y)]==0 for y in (.03,.08,.20,.54))
    for key in KEYS[5:7]:assert all(widths[key][str(y)]>1.65 for y in (.03,.54,1.44,1.72,2.18))
    assert widths["qtn:village:Wall_Arch"]["0.03"]>1.5
    print(json.dumps({"scope":"development design evidence, no activation or approval","rows":out},
            ensure_ascii=False,indent=2))

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("normalized_dir",type=Path)
    load_rows(p.parse_args().normalized_dir)
