#!/usr/bin/env python3
"""Pre-screen existing support assets against the four-cuboid gate.

Development geometry only; this neither creates colliders nor approves an ID.
It preserves source metadata and explains why a multi-tread asset should move
to the dedicated playable stairs/bridge lane instead of being box-filled.
"""
import argparse
import importlib.util
import json
from pathlib import Path
from statistics import median

H=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location("normalize",H.parent/"tools/e10b-normalize.py")
norm=importlib.util.module_from_spec(spec);spec.loader.exec_module(norm)
STAIRS=("Stairs_Exterior_Straight_Center","Stair_Interior_Simple","Stair_Interior_Solid","Stairs_Exterior_Sides")
FLOORS=("Floor_WoodDark","Floor_WoodLight")
def top_intersections(g,x,z):
    hits=[]
    for coords,ids,_ in g:
        for j in range(0,len(ids),3):
            (x0,y0,z0),(x1,y1,z1),(x2,y2,z2)=[coords[t] for t in ids[j:j+3]]
            d=(z1-z2)*(x0-x2)+(x2-x1)*(z0-z2)
            if abs(d)<1e-10:continue
            a=((z1-z2)*(x-x2)+(x2-x1)*(z-z2))/d
            b=((z2-z0)*(x-x2)+(x0-x2)*(z-z2))/d
            c=1-a-b
            if min(a,b,c)>=-1e-8:hits.append(a*y0+b*y1+c*y2)
    return max(hits) if hits else None

def features(g,ext):
    groups=[];cur=[];component_n=0
    def end():
        if len(cur)<4:return
        length=cur[-1][0]-cur[0][0]
        if length<.095:return
        groups.append({"localZ":[round(cur[0][0],5),round(cur[-1][0],5)],
                       "length":round(length,5),"height":round(median(v for _,v in cur),5)})
    for i in range(151):
        z=(i/150-.5)*ext[2]; v=[top_intersections(g,ext[0]*o,z) for o in (-.25,0,.25)]
        if len([k for k in v if k is not None])<3 or max(v)-min(v)>.035:
            end();cur=[];continue
        height=median(v);component_n+=1
        # continuous samples remain one tread only when their measured
        # height stays within 16 mm of the first sample's platform.
        if cur and (z-cur[-1][0]>ext[2]/149 or abs(height-cur[0][1])>.016):
            end();cur=[]
        cur.append((z,height))
    end()
    return groups,component_n
def audit(root):
    inp={a["id"]:a for a in json.loads((root/"index.json").read_bytes())["rows"]}
    records=[]
    for name in (*STAIRS,*FLOORS):
        ident="qtn:village:"+name;row=inp[ident]
        mdl=row["preview"];b=(root/mdl["path"]).read_bytes()
        assert norm.sha(b)==mdl["sha256"]
        doc=norm.read_json(b);bins=[]
        for ref in doc["buffers"]:
            key=ref["uri"].split("/")[-1];raw=(root/"objects"/key).read_bytes()
            assert norm.sha(raw)==key.split(".")[0];bins.append(raw)
        shape,lo,hi,ext,count,_,sig=norm.shape(doc,bins)
        assert sig==row["geometrySha256"] and count==row["triangles"]
        c=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
        shifted=[([(x-c[0],y-c[1],z-c[2]) for x,y,z in p],v,mat) for p,v,mat in shape]
        treads,samples=features(shifted,ext)
        rises=[round(abs(x["height"]-y["height"]),5) for x,y in zip(treads,treads[1:])]
        if name in FLOORS:
            assert ext[1]<.03
            reason="authored plank shell is thinner than the permitted cuboid envelope; may remain visual trim, not certified support"
        elif name=="Stairs_Exterior_Sides":
            assert len(treads)<3
            reason="side structure, not a series of matching walkable treads by itself"
        elif len(treads)>4:
            reason="more independent visible levels than the four-box gate; route via a separate grounded stairs/bridge solution and real walkthrough"
        else:
            reason="design pending: fewer measured supports does not by itself prove a safe fit"
        records.append({"id":ident,"sourceSetSha256":row["sourceSetSha256"],"geometrySha256":sig,
            "sourceDimensions":[round(c,6)for c in ext],"triangles":count,"matchedDepthSamples":samples,
            "distinctVisibleTreads":len(treads),"nearCenterTreads":treads,"measuredRiserDiffs":rises,
            "classification":reason,"qualifiedForRuntimeByThisAudit":False})
    largest=next(r for r in records if r["id"].endswith("Straight_Center"))
    assert largest["distinctVisibleTreads"]==5
    return {"schema":"windstars.e10b.support-source.1","scope":"source geometry preview, not gameplay proof",
           "testedSourceVariants":len(records),"nativeStaticBoxesPerAsset":4,"normalStaticMinColliderExtentM":.03,
           "records":records}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("normalized",type=Path);p.add_argument("report",type=Path)
    a=p.parse_args()
    report=audit(a.normalized)
    with a.report.open("x")as f:
        f.write(json.dumps(report,indent=2,ensure_ascii=False)+"\n")
    print(json.dumps([(r["id"],r["distinctVisibleTreads"],r["classification"])for r in report["records"]],ensure_ascii=False))
