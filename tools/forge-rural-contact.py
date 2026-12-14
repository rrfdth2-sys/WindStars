"""Small, opt-in contact corrections on top of pinned V01-G builders. No new generator."""
from windstars_rural.generators import ASSET_BUILDER_REGISTRY as registry
from windstars_rural.mesh_ops import add_box, add_cylinder

# Version only changed families. Existing plots, crops and décor retain their cache.
VARIANTS = {"fence_gate": "gate-pivot.1", "cupboard": "front-clear.2",
            "sluice_gate": "sluice-travel.1", "irrigation_trough": "open-section.1"}


def require(ok, why):
    if not ok:
        raise ValueError(why)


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
