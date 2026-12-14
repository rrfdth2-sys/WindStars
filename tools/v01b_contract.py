"""Forge editor/export boundary. Read the reviewed bytes, not nominal or guessed prefab sizes."""
from argparse import ArgumentParser
import json
import math
from pathlib import Path
import zipfile
import numpy as np
from v01b_intake import BASE, EXPECTED, Model, digest, require

def contract(archive, cache):
    require(digest(archive.read_bytes())==EXPECTED,"unreviewed source archive")
    pin=Path(__file__).resolve().parents[1]/"studio/forge/rustic-probe.json"
    source=json.loads(pin.read_bytes())
    require((cache/"index.json").read_bytes()==pin.read_bytes(),"unreviewed cache")
    require(source["base"]==BASE and source["zipSha256"]==EXPECTED,"base")
    lots={}
    with zipfile.ZipFile(archive) as z:
        def read(name):
            return z.read("windstars_v01b/"+name)
        licence=digest(read("LICENSE_AND_PROVENANCE.md"))
        for row in source["rows"]:
            key=row["template"]
            def load(part):
                m=Model(cache/(row["id"]+"_"+part+".glb"))
                require(m.sha==row[part+"Sha"],"candidate hash")
                return m
            visual,hull=load("lod0"),load("col")
            presets=json.loads(read("presets/"+key+"_default.json"))
            a=visual.extras["windstars_v01b"]
            require(hull.extras["windstars_v01b"]==a and row["id"]==a["asset_id"]
                    and len(a["door_anchors"])==1 and not row["approved"],"authority")
            d=a["door_anchors"][0]
            lo,hi=np.array(d["opening_bounds_min"]),np.array(d["opening_bounds_max"])
            hinge=np.array(d["hinge_pos"])
            require(d["wall"]=="front" and d["hinge_axis"]==[0,1,0]
                    and d["swing_angle_deg"]==90 and lo[0]==hinge[0],"left-pivot required")
            centre=round(float((lo[0]+hi[0])/2),4)
            base,step=[next(b for b in a["collision_boxes"] if b["tag"]==tag)
                       for tag in ("foundation_plinth","entry_step_0")]
            require(base["max"][1]==a["floor_y"] and step["min"][1]==base["min"][1] and
                    abs(step["max"][1]-base["max"][1]+.12)<1e-6 and
                    abs(base["max"][0]-presets["width"]/2-.08)<1e-6 and
                    abs(base["max"][2]-presets["length"]/2-.08)<1e-6 and
                    abs(step["max"][2]-presets["length"]/2-.5)<1e-6 and
                    abs((step["max"][0]+step["min"][0])/2-centre)<1e-6,"siting mismatch")
            # Round envelope outward; keep authored pivots and local feet at exact file precision.
            v=visual.vertices()
            step_width=round(step["max"][0]-step["min"][0],4)
            ext=[math.ceil(float(q)*1000)/1000 for q in np.abs(v).max(0)]
            lots[key]=dict(assetId=a["asset_id"],seed=a["seed"],state="HOLD",
                envelope=dict(width=presets["width"],depth=presets["length"],bottom=base["min"][1],
                  floor=base["max"][1],doorX=centre,stepWidth=step_width,visibleX=ext[0],visibleZ=ext[2]),
                base=base,step=step,groundZone=next(x for x in a["walkable_zones"] if x["level"]=="ground"),
                door=d,threshold=[centre,a["floor_y"],hinge[2]],
                approachXZ=[centre,round(step["max"][2]+.15,4)],
                movingLeaf=dict(size=[round(float(hi[0]-lo[0]-.012),4),round(float(hi[1]-hinge[1]-.008),4),.05],
                                minRelativeToPivot=[0,0,0],angleRangeDeg=[0,90],closedByDefault=True),
                collision=dict(proxySha256=hull.sha,visualSha256=visual.sha,
                    staticBoxCount=row["staticBoxes"],pitchedRoofCount=2,movingLeafCount=1,
                    nonClimbableDoorIndices=[i for i,b in enumerate(a["collision_boxes"])
                                              if b["tag"] in ("door_jamb","door_lintel")]+[row["staticBoxes"]+2]))
    return dict(schema="windstars.forge.rustic-seats/1",runtimeBase=BASE,zipSha256=EXPECTED,
                sourceLicense="CC0-1.0 (upstream declaration)",declarationSha256=licence,
                units="m; yawDeg around +Y; +X east; +Z south (front); anchorY is the local origin, not floor",
                identity="use stable plot ID + '/' + door.id; do not key by model or LOD",
                placement=dict(maxSamplePitch=.25,minEmbed=.02,minFreeboard=.01,maxStep=.32),
                lots=lots)

if __name__=="__main__":
    parser=ArgumentParser(description=__doc__)
    parser.add_argument("zip",type=Path)
    parser.add_argument("cache",type=Path)
    a=parser.parse_args()
    print(json.dumps(contract(a.zip,a.cache),indent=2,ensure_ascii=False,allow_nan=False))
