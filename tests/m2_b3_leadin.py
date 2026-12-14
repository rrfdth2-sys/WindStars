"""One physical lead-in hypothesis cut from the pinned v6 turnout, not a replacement rail.

Cuts the diverging blade's gauge face only; never changes the switch rig,
the wheel or drive. Generated glTF stays private.
"""
import copy
import json
from math import expm1, sqrt
from pathlib import Path
import struct
import sys

import numpy as np

from m2_b3_contract import close, digest, read_glb, require

BASE = "f0fb2754e543c2854dd81df1b0aafee818433524a3863631627dba7dd13fcc0a"
NAME = "switch_blade_str_side"
CODE = ".gauge-lead-in-v1"
Z_START, Z_BLEND, Z_JOIN = 1.30, 1.60, 1.965
RADIUS, LEAD = 8.50, 1.0    # Underside/upper gauge face at .53 m - .03 m offset.
# Rolling-18 archived physical contact at tick 118/5; game +X := local +Z + 4.
WITNESS = (5.68610128, .180, -.47228822)


def geometry(doc):
    n = next(n for n in doc["nodes"] if n["name"] == NAME)
    p, = doc["meshes"][n["mesh"]]["primitives"]
    root = doc["nodes"][doc["scenes"][0]["nodes"][0]]
    require(n["extras"]["headSpans"] == 13, "unexpected moving blade span count")
    return n, p, root


def rows(v, shift):
    z = np.unique(v[:312, 2])
    require(len(z) == 14, "blade station count")
    return np.array([[(w := v[:312][v[:312, 2] == t, 0]).min()+shift[0],
                      w.max()+shift[0], t+shift[2]] for t in z])


def relief(z, width):
    """Tangent to the V6 gauge arc at Z_JOIN, eased near tip.

    A tangent lies outside this concave plan arc. The upper running plane
    is not ramped; rounding the high corner itself is not this hypothesis.
    Cap removal smoothly at 40% of the *local* measured blade width.
    """
    if z <= Z_START+2e-6 or z >= Z_JOIN-2e-6:
        return 0.
    base = sqrt(RADIUS**2-(z-LEAD)**2)
    join = sqrt(RADIUS**2-(Z_JOIN-LEAD)**2)
    tangent = join - (Z_JOIN-LEAD)/join*(z-Z_JOIN)
    u = min(1., (z-Z_START)/(Z_BLEND-Z_START))
    cut = (tangent-base)*u*u*(3-2*u)
    max_cut = .40*width
    return -max_cut*expm1(-cut/max_cut)


def generate(base):
    require(digest(base)==BASE, "unreviewed baseline")
    doc, geom = read_glb(base)
    n, p, root = geometry(doc)
    v0, _ = next(geom(n))
    v = v0.copy().astype("<f4")
    norm = np.empty_like(v)
    shift = n["translation"]
    trace = rows(v0, shift)
    for lo,hi,z in trace:
        # Comparing float32 position to a float64 translated value is
        # brittle. Identify the exact duplicated section corner instead.
        s = np.abs(v0[:312,2]+shift[2]-z)<1e-7
        mask = s & (v0[:312,0]==v0[:312][s,0].min())
        v[:312,0][mask] += relief(float(z),float(hi-lo))
    # Keep the render mesh and physical solid based on identical positions.
    # Each quad has four local vertices; the trailing pin is not touched.
    for i in range(0,312,4):
        ps = v[i:i+4].astype(float)
        u = np.cross(ps[1]-ps[0],ps[2]-ps[0])
        require(np.linalg.norm(u)>1e-9,"degenerate candidate surface")
        norm[i:i+4] = u/np.linalg.norm(u)
    start = 28+struct.unpack_from("<I",base,12)[0]
    body = bytearray(base[start:])
    for key, a in [("POSITION",v),("NORMAL",norm)]:
        index = p["attributes"][key]
        accessor = doc["accessors"][index]
        view = doc["bufferViews"][accessor["bufferView"]]
        require(accessor["componentType"]==5126 and accessor["count"]==len(v) and
                accessor["type"]=="VEC3" and view["byteLength"]==v.nbytes and
                "byteStride" not in view and view["buffer"]==0,"candidate buffer layout")
        begin = view["byteOffset"]+accessor.get("byteOffset",0)
        body[begin:begin+312*12] = a[:312].tobytes()
        if key=="POSITION":
            accessor.update(min=v.min(0).tolist(),max=v.max(0).tolist())
    root["extras"]["asset"] += CODE
    doc["scenes"][0]["name"] += CODE
    meta = json.dumps(doc,separators=(",",":"),allow_nan=False).encode()
    meta += b" "*((-len(meta))%4)
    return (struct.pack("<5I",0x46546c67,2,28+len(meta)+len(body),len(meta),0x4e4f534a)+meta+
            struct.pack("<II",len(body),0x004e4942)+body)


def verify(base, candidate):
    d, meshes = read_glb(base)
    c, machined = read_glb(candidate)
    n,p,root = geometry(d)
    q,p2,root2 = geometry(c)
    require(p==p2 and n==q, "poly topology or mount drift")
    mesh_id = p["attributes"]["POSITION"]
    ref = copy.deepcopy(c)
    _,_,r0 = geometry(ref)
    require(r0["extras"]["asset"].endswith(CODE) and ref["scenes"][0]["name"].endswith(CODE),
            "candidate identity")
    r0["extras"]["asset"] = r0["extras"]["asset"][:-len(CODE)]
    ref["scenes"][0]["name"] = ref["scenes"][0]["name"][:-len(CODE)]
    ref["accessors"][mesh_id] = d["accessors"][mesh_id]
    require(d==ref, "unexpected glTF change")
    byte_base=base[28+struct.unpack_from("<I",base,12)[0]:]
    byte_new=candidate[28+struct.unpack_from("<I",candidate,12)[0]:]
    changed = sorted([d["bufferViews"][d["accessors"][p["attributes"][k]]["bufferView"]]["byteOffset"]
                      for k in ("NORMAL","POSITION")])
    lims = [0, changed[0],changed[0]+312*12,changed[1],changed[1]+312*12,len(byte_base)]
    unchanged = all(byte_base[a:b]==byte_new[a:b] for a,b in zip(lims[::2],lims[1::2]))
    require(len(byte_base)==len(byte_new) and unchanged, "nonblade buffer drift")
    v,u = next(meshes(n))[0],next(machined(q))[0]
    require(np.array_equal(v[:,1:],u[:,1:]) and np.array_equal(v[312:],u[312:]),
            "running plane, longitudinal cuts or link drift")
    original,final = rows(v,n["translation"]),rows(u,q["translation"])
    cuts = final[:,0]-original[:,0]
    require(np.array_equal(final[:,1:], original[:,1:]), "far face drift")
    require(float(cuts.min())==0 and np.all(cuts<=.40*(original[:,1]-original[:,0])+2e-7)
            and float(cuts.max())<.007, "removed too much steel")
    for i, (lo,hi,z) in enumerate(original):
        s=np.abs(v[:312,2]+n["translation"][2]-z)<1e-7
        a=v[:312,0][s]+n["translation"][0]
        b=u[:312,0][s]+n["translation"][0]
        require(np.all((a==hi)|(a==lo)) and np.all(b[a==lo]==final[i,0])
                and np.all(b[a==hi]==hi),"inconsistent joined gauge face")
    # Eight vertices define the same convex through-y prism. Moving its
    # gauge face inside the original polygon makes every swept hinge pose
    # a subset of the old steel (same body mount). No new stock interference.
    require(not np.any(cuts[(original[:,2]<=1.300002)|(original[:,2]>=1.964998)]),"join or toe drift")
    z = WITNESS[0]-4.
    old_gauge = float(np.interp(z,original[:,2],original[:,0]))
    new_gauge = float(np.interp(z,final[:,2],final[:,0]))
    close(old_gauge,-WITNESS[2],"nominal face does not match archived impact",tol=.0005)
    require(.003<new_gauge-old_gauge<.007 and new_gauge+WITNESS[2]>.003,
            "no meaningful relief at archived contact")
    return {"schema":"m2.b3.gauge-lead-in.geometry.v1","baseSha256":digest(base),
            "sha256":digest(candidate),"asset":root2["extras"]["asset"],"changedRole":NAME,
            "widthAtWitnessM":[float(np.interp(z,original[:,2],original[:,1]))-x for x in [old_gauge,new_gauge]],
            "zSectionsM":original[:,2].tolist(),"cutsM":cuts.tolist(),
            "maxCutM":float(cuts.max()),"oldGaugeXM":old_gauge,"newGaugeXM":new_gauge,
            "archiveContactGameM":WITNESS,"archiveClearanceDeltaM":new_gauge-old_gauge,
            "minRemainingFraction":float(np.min((final[:,1]-final[:,0])/(original[:,1]-original[:,0]))),
            "steelHeightM":.06,"headStations":len(cuts),"sameUpperPlaneAndUndersideY":True,
            "allOtherBuffersUnchanged":True,"authority":"HOLD","android":"NOT RUN"}


if __name__=="__main__":
    source, out = map(Path,sys.argv[1:])
    old=source.read_bytes()
    candidate=generate(old)
    print(json.dumps(verify(old,candidate),indent=2,sort_keys=True,allow_nan=False))
    # Refuse accidental overwrite of an archived comparator or candidate.
    with out.open("xb") as f:
        f.write(candidate)

