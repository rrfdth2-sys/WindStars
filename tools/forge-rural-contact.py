"""Small, opt-in contact corrections on top of pinned V01-G builders. No new generator."""
from windstars_rural.generators import ASSET_BUILDER_REGISTRY as registry
from windstars_rural.mesh_ops import MeshCollector, add_box, add_cylinder, add_oriented_box
import math
import numpy as np

# Version only changed families. Existing plots, crops and décor retain their cache.
VARIANTS = {"fence_gate": "gate-pivot.1", "cupboard": "front-clear.2",
            "sluice_gate": "sluice-travel.1", "irrigation_trough": "open-section.1",
            "stone_well": "windlass-tangent.1",
            "crop_cabbage": "trim-poles.1", "fruit_tree": "trim-poles.1",
            "farm_plot":"seated-furrows.1", "wooden_fence":"open-rails.1"}

if globals().get("RURAL_SHELVES"):
    VARIANTS["cupboard"] = "shelves.3"


def require(ok, why):
    if not ok:
        raise ValueError(why)


def well_contact(builder, mc, boxes, lod, nodes, solid):
    """Adapt the actual upstream windlass; open a dry shaft; separate rope and pail.
    A variant with no aquifer binding is deliberately not a source of water.
    """
    (name, wind, pivot, motion), = nodes
    require(name == "well_windlass" and tuple(pivot) == (0.,1.33,0.),"windlass datum")
    w, h, L = builder.W, builder.H, builder.L
    r, curb = boxes[0][1][:2]
    post_x = .5*(boxes[2][0][0]+boxes[2][1][0])
    require(.54 <= r <= .77 and h >= 1.95 and max(w,L) <= min(w,L)*1.2, "well seat range")
    require(abs(post_x-r*.88)<1e-6 and abs(curb-.78)<1e-6, "well shed geometry drift")
    axle = pivot[1]
    interior = r*.74
    require(post_x-.05 >= interior and post_x+.05 <= r, "post off curb")
    wood, stone, iron = builder.wood_mat, "stone_masonry", "dark_iron"
    # The original opaque, filled stone cylinder covers its own recessed water.
    # Four real contiguous curb solids leave the bore open. No artificial water.
    del mc.buckets["stone_masonry"], mc.buckets["water_clear"]
    del mc.buckets[wood]
    boxes.clear()
    solid((-r,0.,-r), (r,curb,-interior), "rim-n", stone)
    solid((-r,0.,interior), (r,curb,r), "rim-s", stone)
    for sign, side in ((-1,"l"),(1,"r")):
        x = sign*post_x
        a, b = sorted((sign*r,sign*interior))
        solid((a,0.,-interior), (b,curb,interior), "rim-"+side, stone)
        # Upstream Ø70 mm axle, seated along a timber saddle with upper clearance.
        solid((x-.05,curb,-.065), (x+.05,axle-.035,.065), "pier-"+side, wood)
        solid((x-.05,axle+.037,-.065), (x+.05,h,.065), "stem-"+side, wood)
        for edge,z0,z1 in (("n",-.065,-.037), ("s",.037,.065)):
            solid((x-.05,axle-.035,z0), (x+.05,axle+.037,z1), "bearing-"+side+edge,iron)
    solid((-r,h,-.06), (r,h+.12,.06), "ridge", wood)
    # Correct the inward V, hold the underside at the outer edges of the ridge.
    pitch, reach = .48, .26
    roof_y = h+.12+.04/math.cos(pitch)-(reach-.06)*math.tan(pitch)
    for side in (-1,1):
        add_oriented_box(mc,(0.,roof_y,side*reach),(w*.95,.08,.52/math.cos(pitch)),
                         (side*pitch,0.,0.),wood)
    # Original shaft was short of the crank at small diameters. Extend the
    # actual axial vertices only. Keep upstream handle, pivot and bearing span.
    iron_mesh = wind.buckets[iron]
    require(len(iron_mesh.positions)==2, "axle topology")
    shaft = iron_mesh.positions[0]
    shaft[:,0] *= (post_x+.12)/float(shaft[:,0].max())
    timber = wind.buckets["wood_timber"]
    require(len(timber.positions)==3 and len(timber.indices[-1])==96, "bucket topology")
    # Preserve the provider's drum. Clear the support backs by 8 mm each.
    drum = timber.positions[0]
    drum[:,0] *= (post_x-.058)/float(drum[:,0].max())
    # Preserve the sides and true bottom of the upstream eight-sided pail,
    # but remove its sealed top, add a matching interior and a load-bearing bail.
    pts, ns, uv, idx = [getattr(timber,k).pop() for k in ("positions","normals","uvs","indices")]
    timber.vert_count -= len(pts)
    idx = idx.reshape(-1,3)-timber.vert_count
    require(len(pts)==50 and np.allclose(pts[32],(0.,-.36,0.)), "bucket cap")
    pts[:,1] += .25  # side y = [-.35, -.11] from the eye
    pail = MeshCollector()
    outer = np.concatenate([idx[:16],idx[24:]])
    pail.add_raw("wood_timber",pts,ns,uv,outer.reshape(-1))
    inner = pts*np.array([.90,1.,.90])
    inner[inner[:,1]<-.25,1] += .012
    pail.add_raw("wood_timber",inner,-ns,uv,outer[:,::-1].reshape(-1))
    for j in range(8):
        i = j*4+2
        ring = np.array([pts[i],pts[i+1],inner[i+1],inner[i]])
        pail.add_raw("wood_timber",ring,np.tile([0.,1.,0.],(4,1)),ring[:,(0,2)],
                     np.array([0,1,2,0,2,3]))
    for x in (-.134,.134):
        add_box(pail,(x-.008,-.132,-.009),(x+.008,-.005,.009),iron)
    add_box(pail,(-.142,-.014,-.009),(.142,0.,.009),iron)
    # Centreline just outside the original drum. A narrow winding band
    # removes any gap between a polygonal drum and the moving tangent rope.
    tangent, rope_radius = .106,.008
    add_cylinder(wind,(0.,0.,0.),.102,.042,"x",20,"bamboo_weave")
    rope = MeshCollector()
    drop, travel = .61,.30
    add_cylinder(rope,(0.,-drop/2,0.),rope_radius,drop,"y",8 if lod==0 else 5,"bamboo_weave")
    motion.update(drop_m=drop,stroke_m=travel,tangent_m=tangent,rope_radius_m=rope_radius)
    builder.anchors.mechanical_pivots[0].metadata.update(
        drop_m=drop,stroke_m=travel,tangent_m=tangent,rope_radius_m=rope_radius,bore_half_m=interior,
        post_x_m=post_x)
    nodes += [("well_rope",rope,(0.,axle,tangent),{"length_axis":[0.,-1.,0.]}),
              ("well_bucket",pail,(0.,axle-drop,tangent),{"travel_axis":[0.,1.,0.]})]


def trim_repeated_faces(mesh):
    """Only repeated position indices at provider ellipsoid poles. Preserve every
    vertex, normal, UV, material, winding and the order of surviving triangles.
    E10-B signature quantizes positions relative to the visible scene minimum.
    """
    floor = np.minimum.reduce([p.min(0) for b in mesh.buckets.values() for p in b.positions])
    for b in mesh.buckets.values():
        require(len(b.positions) == len(b.indices), "mismatched crop geometry")
        offset = 0
        for i, (points, indices) in enumerate(zip(b.positions, b.indices)):
            tri = indices.reshape(-1,3)
            require(np.all(np.isfinite(points)) and np.all(tri>=offset) and
                    np.all(tri<offset+len(points)), "bad crop mesh")
            local = tri-offset
            quantized = np.rint((points.astype(np.float64)-floor)*100000)
            corners = quantized[local]
            duplicate = np.any(np.all(corners == np.roll(corners,1,axis=1),axis=2),axis=1)
            if np.any(duplicate):
                # Never silently remove a narrow but intentional sliver.
                actual = points[local[duplicate]].astype(np.float64)
                gap = np.linalg.norm(actual-np.roll(actual,1,axis=1),axis=2)
                require(np.all(gap.min(axis=1)<1e-8) and not duplicate.all(), "nonzero crop triangle")
                b.indices[i] = tri[~duplicate].reshape(-1)
            offset += len(points)
        require(offset==b.vert_count,"crop vertex offset")


class Contact:
    def build_geometry(self, mc, boxes, lod, sub_nodes):
        super().build_geometry(mc, boxes, lod, sub_nodes)
        w, h, d = self.W/2, self.H, self.L/2
        kind = self.p.asset_type

        def solid(lo, hi, key, material=None):
            require(all(b > a for a,b in zip(lo,hi)), "invalid contact: "+key)
            if material:
                add_box(mc, lo, hi, material)
            self._add_col(boxes, lo, hi, key)

        if kind == "wooden_fence":
            # Preserve the two posts and rail centres. Mate the outer faces to
            # the real snap anchors. Replace the upstream full solid wall proxy.
            timber=mc.buckets[self.wood_mat]
            require(len(timber.positions)==4 and self.W>=.45 and h>=.6, "fence topology")
            posts,rails=timber.positions[:2],timber.positions[2:]
            boxes.clear()
            for i,p in enumerate(posts):
                sign=(i*2-1)
                p[p[:,0]*sign>w-.01,0]=sign*w
                solid(tuple(p.min(0)),tuple(p.max(0)),"fence-post-"+str(i))
            timber.vert_count-=sum(len(p) for p in rails)
            for attr in ("positions","normals","uvs","indices"):
                del getattr(timber,attr)[2:]
            for i,p in enumerate(rails):
                y=float(p[:,1].mean())
                solid((-w+.04,y-.04,-.0225),(w-.04,y+.04,.0225),"fence-rail-"+str(i),self.wood_mat)
            return
        if kind == "farm_plot":
            # The provider places outer furrow *centres* at the timber margin,
            # extending the raised soil through the frame. Bring the edges in;
            # keep slot ids and y, z. Recover every timbers' and ridge's contact.
            soil,frame=mc.buckets["soil_furrow"].positions,mc.buckets[self.wood_mat].positions
            n=len(soil)-1
            require(n==self.p.furrow_count and len(frame)==4 and d>=.60 and
                    float(soil[0][:,1].min())<0 and w>=.14+n*.14,"infeasible furrow layout")
            width=float(np.ptp(soil[1][:,0]))
            limit=w-.09-.035-width/2
            require(.12<=width and (n==1 or 2*limit/(n-1)>width+.01),"furrow clearance")
            target={i:round(float(x),3) for i,x in enumerate(np.linspace(-limit,limit,n) if n>1 else [0.])}
            for i,p in enumerate(soil[1:]):
                p[:,0]+=target[i]-float(p[:,0].mean())
            for a in self.anchors.mount_anchors:
                require(a.id.startswith("crop_slot_"),"farm anchor type")
                a.pos[0]=target[int(a.id.split("_")[2])]
            boxes.clear()
            labels=["farm_soil_base"]+["ridge-"+str(i) for i in range(n)]+["border-"+str(i) for i in range(4)]
            for p,k in zip(soil+frame,labels):
                solid(tuple(p.min(0)),tuple(p.max(0)),k)
            return
        if kind in ("crop_cabbage", "fruit_tree"):
            require(not sub_nodes,"expected static vegetation")
            return trim_repeated_faces(mc)
        if kind == "stone_well":
            return well_contact(self,mc,boxes,lod,sub_nodes,solid)
        if kind == "irrigation_trough":
            require(self.W >= .28 and self.L >= .68 and h >= .14, "trough has no usable channel")
            # S4 owns water; remove the sealed decorative strip. Extract exact floor,
            # sides and four legs from the seven upstream axis-aligned primitives.
            del mc.buckets["water_clear"]
            pieces = mc.buckets[self.wood_mat].positions
            require(len(pieces) == 7, "unexpected trough body")
            boxes.clear()
            names = ("bed","wall-left","wall-right","foot-nw","foot-ne","foot-sw","foot-se")
            for geom, tag in zip(pieces, names):
                solid(tuple(geom.min(0)), tuple(geom.max(0)), tag)
            return

        name, mesh, pivot, motion = sub_nodes[0]
        if kind == "fence_gate":
            require(name == "gate_leaf" and 1.16 <= self.W <= 1.8 and .91 <= h <= 1.32,
                    "gate intake size range")
            posts = mc.buckets[self.wood_mat].positions
            require(len(posts) == 2, "post count")
            boxes.clear()
            # Keep the outer span and the entire original leaf. Move only the inner
            # post faces: 40 mm hinge offset, 20 mm clearance at the handle tip.
            for idx, sign in enumerate((-1,1)):
                pts = posts[idx]
                mask = abs(pts[:,0]) < w - .05
                pts[mask,0] = sign*(w-.08)
                solid(tuple(pts.min(0)),tuple(pts.max(0)),("gate_post_l","gate_post_r")[idx])
            for y in (.18,.8*h):
                add_box(mc,(-w+.07,y-.025,-.012),(pivot[0],y+.025,.012),"dark_iron")
                add_cylinder(mc,(pivot[0],y,0),.017,.102,"y",8,"dark_iron")
        elif kind == "cupboard":
            require(name == "cupboard_door" and w >= .32 and d >= .16 and h >= .65,
                    "cupboard intake size range")
            # The shipped full-depth proxy occupied the movable front even when open.
            boxes.clear()
            if VARIANTS[kind] == "shelves.3":
                # Keep the upstream moving leaf, handle, pivot and external span.
                # A 60 mm stile and an 80 mm rail surround the supplier's opening.
                timber = mc.buckets[self.wood_mat]
                require(len(timber.positions) == 1 and len(boxes) == 0, "cupboard topology")
                del mc.buckets[self.wood_mat]
                front, back, rail, inside = d-.04, -d+.025, .08, w-.06
                solid((-w,0,-d),(w,rail,front),"plinth",self.wood_mat)
                solid((-w,h-rail,-d),(w,h,front),"cap",self.wood_mat)
                solid((-w,rail,-d),(-inside,h-rail,front),"left-stile",self.wood_mat)
                solid((inside,rail,-d),(w,h-rail,front),"right-stile",self.wood_mat)
                solid((-inside,rail,-d),(inside,h-rail,back),"back",self.wood_mat)
                for level in (1,2):
                    y = rail + level*(h-2*rail)/3
                    solid((-inside,y-.0125,back),(inside,y+.0125,front-.018),
                          "shelf-"+str(level),self.wood_mat)
            else:
                solid((-w,0,-d),(w,h,d-.04),"cupboard-case")
            self.anchors.interaction_anchors[-1].pos[0] = round(w-.10, 6)
            motion.update(swing_angle_deg=-90.)
            self.anchors.mechanical_pivots[-1].metadata.update(swing_angle_deg=-90.)
        elif kind == "sluice_gate":
            require(name == "sluice_gate_leaf" and self.W >= .45 and self.L >= .25 and h >= .97,
                    "sluice intake size range")
            # Do not let the screw pass through a solid beam. Leave 6 mm clearance on
            # all four sides of the 60 mm square shaft; seat the blade on a sill.
            require(len(mc.buckets[self.wood_mat].positions) == 1,"sluice lintel")
            del mc.buckets[self.wood_mat]
            solid((-w+.14,0,-.09),(w-.14,pivot[1],.09),"sill","stone_masonry")
            a = .036
            for tag,x1,z1,x2,z2 in (("left",-w-.04,-.10,-a,.10),("right",a,-.10,w+.04,.10),
                                    ("rear",-a,-.10,a,-a),("front",-a,a,a,.10)):
                solid((x1,h-.12,z1),(x2,h,z2),"lintel-"+tag,self.wood_mat)
            # At default 1.15 m height the upstream .45 m throw penetrated the lintel.
            throw = round(min(motion["max_lift_m"],h-.12-pivot[1]-h*.52-.01),6)
            require(throw > .1, "insufficient travel")
            motion["max_lift_m"] = throw
            self.anchors.mechanical_pivots[-1].metadata["max_lift_m"] = throw


for family in VARIANTS:
    registry[family] = type("Contact_"+family, (Contact, registry[family]), {})
