"""Forge DEV adapter. No new building generator, registration, save or production map writes."""
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory
import inspect
import json
import sys

import numpy as np
from v01b_intake import BASE, EXPECTED, Model, frozen_palette, require, unpack


def prepare(root, dest):
    sys.path.insert(0,str(root))
    from windstars_village import BUILDER_REGISTRY, parse_building_params
    from windstars_village.buildings.base import BaseBuildingBuilder

    class EntranceAdapter:
        """Keep authored jambs; the host needs a moving leaf, not a second baked leaf at 32°."""
        proxy = False
        def _emit_opening_detail(self, *args, **kwargs):
            emit = super()._emit_opening_detail
            call = inspect.signature(emit).bind(*args, **kwargs)
            a = call.arguments
            if a["kind"] == "door" and a["lod"] == 0:
                require(a["axis"] == "z", "side-door adapters are not admitted")
                a["lod"] = 1
                if not self.proxy:
                    # Same exact frame dimensions as the verified 1.0.0 generator.
                    u0,u1,y0,y1,z0,z1 = (a[k] for k in ("u0","u1","y0","y1","c0","c1"))
                    boxes = a["col_boxes"]
                    for x in (u0, u1-.07):
                        self._add_collidable_box(boxes,(x,y0,z0-.02),(x+.07,y1,z1+.02),"door_jamb")
                    self._add_collidable_box(boxes,(u0-.06,y1-.07,z0-.03),
                                              (u1+.06,y1+.04,z1+.03),"door_lintel")
            return emit(*call.args, **call.kwargs)

        def _build_structure(self, mc, col_boxes, lod, record_anchors):
            super()._build_structure(mc,col_boxes,lod,record_anchors and not self.proxy)
            if self.proxy:
                # Use LOD0's complete structural and interior manifest; never register doors twice.
                col_boxes[:] = [(b["min"],b["max"],b["tag"]) for b in self.anchors.collision_boxes]

    dist=root/"dist"
    originals={f:Model(f) for f in sorted(dist.rglob("*.glb"))}
    rows=[]
    with frozen_palette(originals):
        for spec in sorted((root/"presets").glob("*_default.json")):
            p=parse_building_params(json.loads(spec.read_bytes()))
            if p.template not in ("cottage_single","cottage_loft"):
                continue
            base=BUILDER_REGISTRY[p.template]
            require(issubclass(base, BaseBuildingBuilder),"builder API")
            builder=type("HostEntrance",(EntranceAdapter,base),{})(p)
            shell,anchors=builder.build_lod(0)
            id=p.asset_id
            orig=json.loads((dist/"buildings"/f"{id}_anchors.json").read_bytes())
            require(anchors["door_anchors"]==orig["door_anchors"] and
                    anchors["walkable_zones"]==orig["walkable_zones"],"anchor drift")
            builder.proxy=True
            proxy,metadata=builder.build_lod(-1)
            require(anchors==metadata,"duplicate proxy metadata")
            models=[]
            for obj,name in ((shell,"lod0"),(proxy,"col")):
                path=dest/f"{id}_{name}.glb"
                obj.save(path)
                model=Model(path)
                require(model.extras["windstars_v01b"]==anchors,"inconsistent GLB extras")
                models.append(model)
            visual,collision=models
            previous=originals[dist/"buildings"/f"{id}_lod0.glb"]
            require(previous.triangles-visual.triangles==24*len(anchors["door_anchors"]),
                    "expected one box leaf and one handle per door")
            boxes=collision.boxes("mat_collision_proxy")
            # Box hulls followed by exactly two pitched roof colliders from the original builder.
            require(len(boxes)==len(anchors["collision_boxes"])+2,"unexpected shape count")
            for b,actual in zip(anchors["collision_boxes"],boxes):
                require(np.max(np.abs(actual-(b["min"]+b["max"]))) < .00015, b["tag"])
            rows.append(dict(id=id, template=p.template, sourceSha=previous.sha,
                             lod0Sha=visual.sha, colSha=collision.sha,
                             floorAreaM2=anchors["footprint_area_m2"], staticBoxes=len(boxes)-2,
                             doorCount=len(anchors["door_anchors"]), floorY=anchors["floor_y"],
                             lod0Triangles=visual.triangles, proxyTriangles=collision.triangles,
                             approved=False))
    require(len(rows)==2,"dwelling pair")
    return dict(schema="windstars.forge.rustic-probe/1", base=BASE, zipSha256=EXPECTED,
                units="m", handedness="+Y up, +Z front", rows=rows)


if __name__=="__main__":
    parser=ArgumentParser(description=__doc__)
    parser.add_argument("zip",type=Path)
    parser.add_argument("out",type=Path,help="new private, disposable cache outside public/")
    args=parser.parse_args()
    source=Path(__file__).resolve().parents[1]
    require(not args.out.resolve().is_relative_to(source),"stage outside source tree")
    with TemporaryDirectory() as t:
        root=unpack(args.zip,Path(t))
        args.out.mkdir(parents=True,exist_ok=False)
        manifest=prepare(root,args.out)
        text=json.dumps(manifest,indent=2,ensure_ascii=False,allow_nan=False)
        (args.out/"index.json").write_text(text+"\n",encoding="utf-8")
        print(text)
