"""Compare lower lock surfaces against skin, clothing and accessories in R20 poses.
Run inside Blender to use mathutils BVH. No exported asset is loaded into the game.
"""
import sys
import json
import hashlib
from pathlib import Path
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

args=sys.argv[sys.argv.index("--")+1:]
before, after, output=map(Path,args[:3])
assert args[3:] in ([],["--full"])
full = args[3:]==["--full"]
n=91612
def load(dir):
    info=json.loads((dir/"capture.json").read_text())
    poses=(dir/"poses.bin").read_bytes()
    assert hashlib.sha256(poses).hexdigest()==info["poseHash"]
    matrices=np.frombuffer(poses,"<f4").reshape(-1,65,4,4).swapaxes(-1,-2)
    assert matrices.shape[0]==156 and np.isfinite(matrices).all()
    with (dir/"geometry.bin").open("rb") as data:
        pos=np.fromfile(data,"<f4",3*n).reshape(n,3)
        joints=np.fromfile(data,"<u2",4*n).reshape(n,4)
        weights=np.fromfile(data,"<f4",4*n).reshape(n,4)
        indices=np.fromfile(data,"<u4",507606).reshape(-1,3)
        mask=np.fromfile(data,"u1",n)
        bow=np.fromfile(data,"u1",n)
        assert data.read()==b""
    return info,matrices,pos,joints,weights,indices,mask,bow

a,am,ap,ids,w,tri,lock,bow=load(before)
b,bm,bp,ids2,w2,tri2,lock2,bow2=load(after)
for lhs,rhs in zip((ids,w,tri,lock,bow),(ids2,w2,tri2,lock2,bow2)):
    assert np.array_equal(lhs,rhs)
hair=tri[(lock[tri]>0).all(axis=1)]
assert len(np.unique(lock[hair]))==27
# Dominant skin joint per triangle corner. Exclude intentionally joined crown
# and upper hair. Count triangle surface overlaps, not penetration depth.
dominant=ids[np.arange(n),w.argmax(axis=1)]
groups={
    "torsoHemLegs":[0,1,6,9,10,17,18,62,63],
    "armsCuffsHands":[12,13,14,20,21,22]+list(range(30,62)),
    "ribbons":[16,24],
    "tail":[7,8,26,27,28,29],
    "bladeAndScabbard":[25,64],
}
panels={k:tri[np.isin(dominant[tri],g).sum(axis=1)>=2] for k,g in groups.items()}
panels["bowTies"]=tri[(bow[tri]>0).all(axis=1)]
def pose(pos,mat):
    x=np.zeros((n,3),dtype=np.float32)
    for i in range(4):
        take=np.flatnonzero(w[:,i])
        m=mat[ids[take,i],:3]
        x[take]+=w[take,i,None]*(np.einsum("nij,nj->ni",m[:,:,:3],pos[take])+m[:,:,3])
    assert np.isfinite(x).all()
    return x
def surface(v,f):
    used,idx=np.unique(f.flatten(),return_inverse=True)
    return BVHTree.FromPolygons(v[used].tolist(),idx.reshape(-1,3).tolist(),all_triangles=True)
def evaluate(v):
    points=v[hair]
    tree=surface(v,hair)
    low,high=points.min(axis=(0,1)),points.max(axis=(0,1))
    values={}
    for k,faces in panels.items():
        f=faces[~(((v[faces]<low).all(axis=1)|(v[faces]>high).all(axis=1)).any(axis=1))]
        pairs=tree.overlap(surface(v,f)) if len(f) else []
        values[k]=len({i for i,j in pairs})
    # Distinct authored clumps can overlap intentionally. Count only the
    # unique lower triangles crossing another clump, ignoring shared seams.
    values["otherLocks"]=len({i for i,j in tree.overlap(tree) if lock[hair[i,0]]!=lock[hair[j,0]]})
    return values
def normals(v):
    x,y,z=v[hair[:,0]],v[hair[:,1]],v[hair[:,2]]
    return np.cross(y-x,z-x)

frames=[0,5,9,12,14,18,23,27,33,37,39,48,54,60,62,64,69,75,80,86,90,96,99,101,106,116,132,155]
if full: frames=list(range(156))
rows=[]
for k in frames:
    reference=pose(ap,am[k])
    changed=pose(bp,bm[k])
    same_pose=pose(ap,bm[k]) if not np.array_equal(am[k],bm[k]) else reference
    # Separate geometry deformation from the difference in motion itself.
    x,y=normals(same_pose),normals(changed)
    valid=np.linalg.norm(x,axis=1)>1e-9
    flips=int(((np.einsum("ij,ij->i",x,y)<=0)&valid).sum())
    rows.append(dict(frame=k,before=evaluate(reference),after=evaluate(changed),reversals=flips))
def summary(side):
    return {key:dict(frames=sum(r[side][key]>0 for r in rows),
        max=max(r[side][key] for r in rows),sum=sum(r[side][key] for r in rows))
        for key in rows[0][side]}
report=dict(blender=bpy.app.version_string,models=[a["model"],b["model"]],
    motionHashes=[a["poseHash"],b["poseHash"]],lowerHairTriangles=len(hair),
    sampling="Unique lower hair triangles with surface overlaps per selected frame, grouped by dominant joints. Not penetration depth.",
    sampledFrames=len(frames),before=summary("before"),after=summary("after"),
    reversals=sum(r["reversals"] for r in rows),samples=rows)
output.write_text(json.dumps(report,indent=2)+"\n")
print("HAIR",report["before"],report["after"],"REVERSED",report["reversals"])
assert report["reversals"]==0
