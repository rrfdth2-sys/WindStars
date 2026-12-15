"""Forge adapter: parameterize the pinned V01-B generator, only exterior GLBs."""
from hashlib import file_digest, sha256
import json
import math
import os
import struct
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent.parent
PRESETS = ROOT / "studio/forge/rustic-cottages.json"
CAT = json.loads(PRESETS.read_bytes())
RECIPE_SHA = sha256(PRESETS.read_bytes()).hexdigest()


def byte_sha(raw):
    return sha256(raw).hexdigest()


def generate(zpath: Path, out: Path, stage: bool):
    assert CAT["schema"] == "windstars.forge.decorative-cottage/1" and CAT["units"] == "m"
    with zpath.open("rb") as stream:
        assert file_digest(stream, "sha256").hexdigest() == CAT["source"]["sha256"], "unverified V01-B source"
    assert out.resolve() == out.absolute() and not out.exists(), "fresh private output directory required"
    with TemporaryDirectory(prefix="windstars-cottage-upstream-") as temp:
        tmp = Path(temp)
        with ZipFile(zpath) as z:
            prefix = "windstars_v01b/"
            original = z.read(prefix + "LICENSE_AND_PROVENANCE.md")
            assert byte_sha(original) == CAT["source"]["licenseSha256"]
            imports = [n for n in z.namelist() if n.startswith(prefix + "windstars_village/") and n.endswith(".py")]
            imports.append(prefix + "schemas/building_params.schema.json")
            assert len(imports) == 18 and len(set(imports)) == len(imports)
            for n in imports:
                f = Path(n.removeprefix(prefix))
                assert not f.is_absolute() and ".." not in f.parts
                target = tmp / f
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(z.read(n))
        sys.path.insert(0, str(tmp))
        try:
            build_all(out, stage)
        finally:
            sys.path.remove(str(tmp))


def build_all(out: Path, stage: bool):
    from windstars_village.buildings.cottage_single import CottageSingleBuilder
    from windstars_village.mesh_ops import add_box, add_oriented_box
    from windstars_village.params import parse_building_params

    class Exterior(CottageSingleBuilder):
        def __init__(self, params, recipe):
            super().__init__(params)
            self.recipe = recipe
            self.contact = {}

        def _build_structure(self, mc, col_boxes, lod, record_anchors):
            assert lod == 1 and not record_anchors, "this adapter must not emit an indoor or collision GLB"
            super()._build_structure(mc, col_boxes, lod=lod, record_anchors=record_anchors)
            w, d, y = self.W / 2, self.L / 2, self.floor_y
            stop = self.p.wall_thickness / 2
            # The source LOD1 has a recessed floor box. Do not export even
            # this hidden indoor surface; verify its authored metres first.
            floor = mc.buckets["wood_timber"]
            base = floor.positions[0]
            assert len(base) == 24
            extents = [2 * (w - stop), .025, 2 * (d - stop)]
            assert all(abs(float(base[:,i].max() - base[:,i].min()) - extents[i]) < .0001 for i in range(3))
            for seq in (floor.positions, floor.normals, floor.uvs, floor.indices):
                seq.pop(0)
            floor.indices[:] = [a - 24 for a in floor.indices]
            floor.vert_count -= 24
            self._build_rafters(mc)
            opening = self.p.doors[0]
            dx = self.W * opening.offset_norm
            left, right = dx - opening.width / 2, dx + opening.width / 2
            top = y + self.recipe["stoneHeight"]
            # A real continuous stone lower wall outside the timber core.
            # Brick courses share the plinth; no fake buoyant accent rocks.
            def wall(a, b, z, sign, face):
                if b <= a: return
                def stone(u, v, h, k, projection):
                    normal = [min(z, z + projection * sign), max(z, z + projection * sign)]
                    if face == "x":
                        add_box(mc,(normal[0],h,u),(normal[1],k,v),"stone_masonry",.85)
                    else:
                        add_box(mc,(u,h,normal[0]),(v,k,normal[1]),"stone_masonry",.85)
                stone(a, b, y - .006, top, .058)
                for course in range(3):
                    bottom, upper = y + course * (top-y) / 3, y + (course+1) * (top-y) / 3
                    cursor = a
                    block = .42 if course % 2 == 0 else .28
                    while cursor < b - .06:
                        end = min(b, cursor + block)
                        stone(cursor + .012, end - .01, bottom + .012, upper - .01, .082)
                        cursor, block = end, .53 if block < .45 else .39
            wall(-w,left,d,1,"z"); wall(right,w,d,1,"z")
            wall(-w,w,-d,-1,"z")
            wall(-d,d,w,1,"x"); wall(-d,d,-w,-1,"x")
            # Worn stone jamb stones and one broad lintel, not a giant barn door.
            course = opening.height / 5
            for n in range(5):
                for a,b in ((left-.19,left-.015),(right+.015,right+.19)):
                    add_box(mc,(a,y+n*course+.005,d-.012),(b,y+(n+1)*course-.006,d+.125),"stone_masonry",.8)
            add_box(mc,(left-.205,y+opening.height-.006,d-.015),(right+.205,y+opening.height+.19,d+.132),"stone_masonry",.8)
            if lean := self.recipe.get("leanTo"):
                a, b = w-.035, w+lean["width"]
                c, d2 = lean["centerZ"] - lean["depth"]/2, lean["centerZ"] + lean["depth"]/2
                low = y + self.H - .52
                pitch = math.radians(lean["pitchDeg"])
                high = low+(b-a)*math.tan(pitch)
                add_box(mc,(a,self.foundation_bot_y,c),(b,y,d2),"stone_masonry",.75)
                add_box(mc,(a,y,c),(b,low,d2),"wood_timber",.7)
                for x in (a+.065,b-.085):
                    for k in (c+.065,d2-.065):
                        add_box(mc,(x-.063,y,k-.065),(x+.063,low+(b-x)*math.tan(pitch),k+.065),"wood_dark",1)
                add_oriented_box(mc,((a+b)/2,(high+low)/2+.01,(c+d2)/2),((b-a)/math.cos(pitch)+.23,.115,d2-c+.25),(0,0,-pitch),self.p.roof_material,.7)
                self.contact["leanTo"] = {"min":[a,self.foundation_bot_y,c], "max":[b,low,d2]}
            b0,b1,_ = next(b for b in col_boxes if b[2]=="foundation_plinth")
            t0,t1,_ = next(b for b in col_boxes if b[2]=="entry_step_0")
            self.contact["plinth"] = {"min":b0,"max":b1}
            self.contact["tread"] = {"min":t0,"max":t1}
            self.contact["stoneHeight"] = round(top-y, 4)
            self.contact["noInteriorFloor"] = True

    rows = []
    assets = {}
    prototype = None
    fronts = []
    for p in CAT["presets"]:
        assert 4 <= p["width"] <= 6 and 4 <= p["length"] <= 6 and p["floors"] == 1
        area = p["width"] * p["length"]
        if lean := p.get("leanTo"):
            assert 0.7 <= lean["width"] <= 1.4 and 8 <= lean["pitchDeg"] <= 18
            area += lean["width"] * lean["depth"]
        assert 20 <= area <= 35 and .55 <= p["stoneHeight"] <= 1 and .9 <= p["pavingWidth"] <= 1.3
        assert .85 <= p["door"]["width"] <= 1.05 and 1.9 <= p["door"]["height"] <= 2.08
        assert p["entryFacing"] == "+z" and p["groundAnchor"] == "plinth-fit-never-grade"
        asset = "ws_v01b_" + p["id"].replace("-", "_") + "_s" + str(p["seed"])
        raw = {k:p[k] for k in ("width","length","height","foundation_height","wall_material","roof_material","roof_pitch_deg","roof_overhang","beam_spacing","windows","seed")}
        raw.update(asset_id=asset, template="cottage_single", slope_deg=5, decoration_density=0,
                   interior_layout="empty", doors=[{"wall":"front", **p["door"]}])
        params = parse_building_params(raw)
        g = Exterior(params,p)
        glb, _ = g.build_lod(1)
        data = glb.build_bytes()
        assert data == Exterior(params,p).build_lod(1)[0].build_bytes(), "nonrepeatable preset"
        row = {"id":p["id"],"form":p["form"],"width":p["width"],"length":p["length"],"area":round(area,3),"bodyHeight":p["height"],
               "asset":asset,"file":asset+"_lod1.glb","sha256":byte_sha(data),"bytes":len(data),
               "supports":g.contact,"doorWidth":p["door"]["width"],"doorHeight":p["door"]["height"],
               "pavingWidth":p["pavingWidth"],"groundAnchor":p["groundAnchor"],
               "admission":"HOLD","placedInProduction":False}
        rows.append(row)
        front = projection(data,p,row)
        fronts.extend(front["rows"])
        if row["id"] == CAT["worldPrototype"]:
            prototype = front
        if not stage or p["id"] == CAT["worldPrototype"]:
            assets[row["file"]] = data
    assert len(rows) == 3 and len({p["sha256"] for p in rows}) == 3
    out.mkdir(mode=0o700,parents=True)
    for name, data in assets.items():
        with (out/name).open("xb") as f: f.write(data)
    assert prototype
    (out/"visual-prototype.json").write_text(json.dumps(prototype,ensure_ascii=False,indent=2)+"\n")
    (out/"visual-cluster.json").write_text(json.dumps({**prototype,"rows":fronts},ensure_ascii=False,indent=2)+"\n")
    (out/"presets.json").write_text(json.dumps({"recipe":RECIPE_SHA,"rows":rows},indent=2)+"\n")
    print(json.dumps(rows,indent=2))


def projection(data, preset, record):
    # Bind the candidate contract to the real indexed GLB geometry, not an
    # artist's nominal footprint or an unchecked LOD spreadsheet.
    n = struct.unpack_from("<I",data,12)[0]
    doc, raw = json.loads(data[20:20+n]), data[28+n:]
    formats = {5123:"H",5125:"I",5126:"f"}
    def read(index):
        a=doc["accessors"][index]
        v=doc["bufferViews"][a["bufferView"]]
        assert not a.get("byteOffset") and not v.get("byteStride")
        fmt = formats[a["componentType"]] * {"SCALAR":1,"VEC3":3}[a["type"]]
        offset=v.get("byteOffset",0)
        return [v[0] if len(v)==1 else v for v in struct.iter_unpack("<"+fmt,raw[offset:offset+v["byteLength"]])]
    eave = preset["height"]+preset["foundation_height"]
    polys=doc["meshes"][0]["primitives"]
    vertices=[]; roof=0; triangles=0
    annex = record["supports"].get("leanTo")
    extra = {}
    bottom_vertices = 0
    for g in polys:
        xyz=read(g["attributes"]["POSITION"]); idx=read(g["indices"]); vertices.extend(xyz)
        triangles += len(idx)//3
        roof+=sum(all(xyz[j][1]>=eave-.36 for j in idx[i:i+3]) for i in range(0,len(idx),3))
        # The annex roof is the last box in its pinned roof material bucket.
        # Verify real bounds; no invisible rectangular apron in the collider.
        name = doc["materials"][g["material"]]["name"]
        if name == "mat_stone_masonry":
            bottom = record["supports"]["plinth"]["min"][1]
            bottom_vertices += sum(abs(v[1]-bottom)<1e-5 for v in xyz)
        if annex and name == "mat_" + preset["roof_material"]:
            ar = [xyz[j] for j in idx[-36:]]
            lo, hi = [min(v[i] for v in ar) for i in range(3)], [max(v[i] for v in ar) for i in range(3)]
            assert len(set(idx[-36:])) == 24 and lo[0] > annex["min"][0]-.18 and hi[0] > annex["max"][0]+.08
            assert lo[1] > annex["max"][1]-.2 and hi[1] < annex["max"][1]+.7
            extra = {"annex":annex,"annexRoof":{"meshMaterial":name,"start":len(idx)//3-12,"count":12,
                     "limits":{"min":[round(v,5) for v in lo],"max":[round(v,5) for v in hi]}}}
            roof += sum(not all(xyz[j][1]>=eave-.36 for j in idx[i:i+3]) for i in range(len(idx)-36,len(idx),3))
    assert bool(annex) == bool(extra)
    assert bottom_vertices == 24 + (12 if annex else 0)
    if annex:
        extra["bottomVertices"] = bottom_vertices
    assert triangles<=3000 and roof<=510 and len(doc["images"])<=5
    halfW,halfD=preset["width"]/2,preset["length"]/2
    t=record["supports"]["tread"]
    f=record["supports"]["plinth"]
    dx = preset["width"]*preset["door"]["offset_norm"]
    leaf = preset["door"]["width"]/2-.07
    bottom=f["max"][1]
    shutter = {"min":[dx-leaf,bottom,halfD-.24],"max":[dx+leaf,bottom+preset["door"]["height"]-.07,halfD]}
    plot, model = {
        "ridge-stone-v1": ("cw-inn","waystation"),
        "bench-farm-v1": ("cw-shop","village_shop"),
        "side-lean-v1": ("cw-store","timber_barn"),
    }[preset["id"]]
    return {"schema":"windstars.creekwind.facade-candidate/1","admission":"HOLD","license":CAT["source"]["license"],
        "copyright":doc["asset"]["copyright"],"archive":{"sha256":CAT["source"]["sha256"],
          "licensePath":"windstars_v01b/LICENSE_AND_PROVENANCE.md","licenseSha256":CAT["source"]["licenseSha256"]},
        "authoredRecipeSha256":RECIPE_SHA,"rows":[{"plot":plot,"model":model,"grammar":preset["id"],
          "asset":record["asset"],"visual":{"file":record["file"],"sha256":record["sha256"],"bytes":record["bytes"],
          "triangles":triangles,"primitives":len(polys),"inlinePng":len(doc["images"])},
          "limits":{"min":[round(min(v[i] for v in vertices),5) for i in range(3)],
                    "max":[round(max(v[i] for v in vertices),5) for i in range(3)]},
          "eaveY":round(eave,5),"wallHalf":[halfW,halfD],"footprintM2":record["area"],"paving":preset["pavingWidth"],
          "foundation":f,"step":t,"shutters":[shutter],"roofTriangles":roof,**extra}]}


if __name__ == "__main__":
    # The original licensed texture module derives its seed with Python's
    # salted hash(). Pin it from process startup, rather than weakening pins.
    if os.environ.get("PYTHONHASHSEED") != "0":
        os.execve(sys.executable,[sys.executable,"-B",*sys.argv],{**os.environ,"PYTHONHASHSEED":"0"})
    assert len(sys.argv) in (3,4) and (len(sys.argv)==3 or sys.argv[3]=="--stage-prototype")
    out = Path(sys.argv[2])
    assert out.resolve() == out.absolute() and not out.exists()
    generate(Path(sys.argv[1]),out,len(sys.argv)==4)
