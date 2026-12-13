#!/usr/bin/env python3
"""Generate a non-game, isolated test district from staged approved-art candidates.

Does not write a baseline map. Run before compiling the exact fixture via Forge.
"""
import argparse,json
from pathlib import Path

PINS={
 "kaykit:dungeon:barrel_large":(158, -6, 155.0,"L-1",0),
 "kaykit:dungeon:barrel_large_decorated":(184,-6,165.7,"L-1",28),
 "kaykit:dungeon:pillar":(201,-6,155.5,"L-1",0),
 "kaykit:dungeon:pillar_decorated":(202.5,-6,164.7,"L-1",220),
 "kaykit:dungeon:rubble_half":(188,-6,165.8,"L-1",25),
 "kaykit:dungeon:torch":(192,-6,165.7,"L-1",15),
 "kaykit:dungeon:torch_mounted":(170,-3.75,152.64,"L-1",0),
 "kaykit:dungeon:wall_cracked":(210,-6,152.8,"L-1",0),
 "kaykit:dungeon:wall_pillar":(208.5,-6,167,"L-1",180),
 "kaykit:dungeon:wall_scaffold":(170,-6,152.3,"L-1",0),
 "kaykit:resource-bits:Copper_Nugget_Large":(181,-6,154.6,"L-1",10),
 "kaykit:resource-bits:Iron_Nugget_Large":(182,-6,154.7,"L-1",30),
 "kaykit:resource-bits:Parts_Cog":(186,-6,165.7,"L-1",0),
 "kaykit:resource-bits:Silver_Nuggets":(183,-6,154.6,"L-1",22),
 "kaykit:resource-bits:Stone_Chunks_Small":(181.8,-6,156.6,"L-1",70),
 "qtn:nature:Pebble_Round_1":(164,-6,154.8,"L-1",0),
 "qtn:nature:Pebble_Square_2":(164.4,-6,155.2,"L-1",78),
 "qtn:nature:Pebble_Round_2":(45.2,8,185.8,"L0",0),
 "qtn:nature:Pebble_Round_3":(45.8,8,185.5,"L0",22),
 "qtn:nature:Pebble_Square_1":(46.1,8,186.2,"L0",40),
 "qtn:nature:Rock_Medium_2":(46,8,184.3,"L0",140),
}
def area(id,title,seed,bounds,start):
    return {"id":id,"title":title,"seed":seed,"bounds":bounds,"start":start,
          "strokes":[],"templates":[],"ways":[],"features":[],"structures":[],"atmosphere":[],
          "objects":[],"removed":[],"budget":46000,"sourceByteBudget":1500000}
def run(stage, out, subset=False):
    source=json.loads(stage.read_text())
    a=area("e10b-twilight-hall","暮色矿厅 · 素材评审",2831,[135,126,232,219],[153,-5.98,160,"L-1"])
    a["strokes"]=[{"kind":"level","x":151,"z":160,"end":[217,160],"radius":18,"inner":0.9,"value":9},
          {"kind":"level","x":153,"z":199,"radius":12,"inner":.66,"value":8}]
    a["features"]=[
        {"id":"e10b-proof-passage","title":"独立评审廊道","kind":"tunnel",
         "points":[[152,-6,160,"L-1"],[214,-6,160,"L-1"]],"width":18,"height":7},
        {"id":"e10b-proof-ramp","title":"评审场出口","kind":"portal",
         "points":[[153,-6,160,"L-1"],[153,8,199,"L0"]],"width":6,"height":5},
    ]
    a["atmosphere"]=[{"layer":"L-1","fogColor":5451295,"fog":.011,"ambient":10601952,"strength":.76,
      "lights":[{"at":[x,-2.8,z,"L-1"],"color":color,"range":12,"intensity":26}
            for x,z,color in [(160,157,0xc7d4ff),(170,155,0xffc583),(183,155,0xa8dfff),(193,164,0xffcc83),(207,157,0xc4caff)]]}]
    b=area("e10b-dry-bank","干岸台地 · 素材评审",5719,[27,170,73,217],[49,8,202,"L0"])
    b["strokes"]=[{"kind":"level","x":45,"z":187,"end":[52,203],"radius":13,"inner":.87,"value":8}]
    b["atmosphere"]=[{"layer":"L0","fogColor":10267090,"fog":.0028,"ambient":14015464,"strength":.16,"lights":[]}]
    for r in source["rows"]:
        ident=r["id"]
        pos=PINS.get(ident)
        if not pos: continue
        x,y,z,layer,yaw=pos
        if subset and ident in ("kaykit:dungeon:wall_pillar","qtn:nature:Pebble_Round_3"): continue
        d=a if layer=="L-1" else b
        d["objects"].append({"id":"e10b-"+r["model"]["path"][:12],"title":r["title"],
            "at":[x,y,z,layer],"scale":1,"yaw":yaw,"model":ident,"solid":bool(r["colliders"])})
    # Procedural reference in addition to hand positioning, independent seed
    # with known local surface and a specific approved model set.
    b["templates"]=[{"id":"e10b-foreshore-scatter","kind":"grassland","at":[45,8,189,"L0"],
          "radius":4.4,"seed":389,"count":5,"spacing":.67,"scale":[.65,1.15],"grade":.4,
          "models":["qtn:nature:Pebble_Square_1","qtn:nature:Pebble_Round_2"]}]
    with out.open("x") as f: json.dump({"schema":2,"world":"windstars","prefabs":[],"areas":[a,b]},f,indent=2,ensure_ascii=False)
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("stage",type=Path);p.add_argument("output",type=Path);p.add_argument("--subset",action="store_true")
    a=p.parse_args();run(a.stage,a.output,a.subset)
if __name__=="__main__":main()
