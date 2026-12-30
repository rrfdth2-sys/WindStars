"""Only reduce the pinned CC0-derived tuft. Keep rooted blades, extrema and winding."""
import math


def simplify(verts, triangles):
    # Coordinates are in Blender space. Remove vertices only by a legal collapse to a
    # neighbour. Retained UVs, normals, colors and positions come from the exact source.
    def sub(a,b):
        return (a[0]-b[0],a[1]-b[1],a[2]-b[2])
    def dot(a,b):
        return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
    def norm(a):
        return max(0,dot(a,a))**.5
    def cross(a,b):
        return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
    def normal(t):
        a,b,c=(verts[v] for v in t)
        return cross(sub(b,a),sub(c,a))
    def length(a,b):
        return norm(sub(verts[a],verts[b]))
    def deviation(v,a,b):
        p,q=sub(verts[v],verts[a]),sub(verts[b],verts[a])
        h=min(max(dot(p,q)/dot(q,q),0.),1.)
        return norm(sub(p,[n*h for n in q]))
    def topology(fs):
        edges,links,border={},{},{}
        for a,b,c in fs:
            for x,y in ((a,b),(b,c),(c,a)):
                k=min(x,y),max(x,y)
                edges[k]=edges.get(k,0)+1
                links.setdefault(x,set()).add(y)
                links.setdefault(y,set()).add(x)
        for (a,b),n in edges.items():
            assert 0<n<=2
            if n==1:
                border.setdefault(a,set()).add(b)
                border.setdefault(b,set()).add(a)
        assert all(len(row)==2 for row in border.values())
        return edges,links,border
    _,links,border=topology(triangles)
    fixed={i for i,p in enumerate(verts) if p[2]<.05}
    for dim in range(3):
        for limit in [min,max]:
            fixed.add(limit(links,key=lambda v:verts[v][dim]))
    for v,neighbours in border.items():
        ds=[verts[q][2]-verts[v][2] for q in neighbours]
        if verts[v][2]>.3 and min(ds)*max(ds)>0:
            fixed.add(v)  # tips and fork valleys
    todo=set(links)
    parts=[]
    while todo:
        found=set()
        stack=[min(todo)]
        while stack:
            v=stack.pop()
            if v in found:
                continue
            found.add(v)
            stack.extend(links[v]-found)
        parts.append(found)
        todo-=found
    assert len(parts)==9 and len(verts)==153 and len(triangles)==155
    out=[]
    ratios=[]
    worst=0
    for part in parts:
        fs=[tuple(t) for t in triangles if t[0] in part]
        orig={f:normal(f) for f in fs}
        capacity={19:12,7:4,24:11}[len(fs)]
        surface=sum(norm(v) for v in orig.values())
        while len(fs)>capacity:
            edges,adj,ring=topology(fs)
            choices=[]
            for a in sorted(set(adj)-fixed):
                if a in ring:
                    left,right=sorted(ring[a])
                    cost=deviation(a,left,right)
                else:
                    cost=0
                incident=[face for face in fs if a in face]
                for b in sorted(adj[a]):
                    degree=edges[min(a,b),max(a,b)]
                    if len(fs)-degree<capacity or len(adj[a]&adj[b])!=degree:
                        continue
                    if a in ring and b not in ring[a]:
                        continue
                    patch=[]
                    penalty=0
                    for f in incident:
                        if b in f:
                            continue
                        t=tuple(b if x==a else x for x in f)
                        before,after=orig[f],normal(t)
                        area=norm(after)
                        if area<1e-7 or dot(before,after)<.63*norm(before)*area:
                            break
                        penalty+=area-dot(before,after)/norm(before)
                        patch.append((t,before))
                    else:
                        if len({tuple(sorted(t)) for t,_ in patch})!=len(patch):
                            continue
                        before=sum(norm(normal(f)) for f in incident)
                        after=sum(norm(normal(t)) for t,_ in patch)
                        score=cost+(.05*abs(before-after)+.25*penalty)/surface+.003*length(a,b)
                        choices.append((score,a,b,incident,patch,cost))
            if not choices:
                break
            score,a,b,incident,patch,cost=min(choices)
            worst=max(worst,cost)
            for t in incident:
                fs.remove(t)
                del orig[t]
            for t,vec in patch:
                assert t not in orig
                fs.append(t)
                orig[t]=vec
        assert len({tuple(sorted(f)) for f in fs})==len(fs)
        ed,ad,bd=topology(fs)
        assert len(ad)-len(ed)+len(fs)==1 and len(ad)>2
        ratios.append(sum(norm(normal(t)) for t in fs)/surface)
        out.extend(fs)
    ids=sorted({v for f in out for v in f})
    assert fixed.issubset(ids)
    remap={old:i for i,old in enumerate(ids)}
    return ids, [tuple(remap[v] for v in f) for f in out], dict(
        blades=len(parts),fixed=len(fixed),rootVertices=sum(v[2]<.05 for v in verts),
        triangles=len(out),vertexCount=len(ids),maxBoundaryChangeM=round(worst,7),
        minBladeAreaRatio=round(min(ratios),6),maxBladeAreaRatio=round(max(ratios),6))

def coverage(verts,faces,reduced,px=96):
    """Binary projected silhouette overlap over eight horizontal views at LOD inspection scale."""
    def mask(xy,tri):
        points=set()
        for f in tri:
            a,b,c=(xy[i] for i in f)
            x0,y0=a
            ux,uy=b[0]-x0,b[1]-y0
            vx,vy=c[0]-x0,c[1]-y0
            det=ux*vy-uy*vx
            if abs(det)<1e-9:
                continue
            xs,ys=zip(a,b,c)
            for y in range(math.floor(min(ys)),math.ceil(max(ys))):
                for x in range(math.floor(min(xs)),math.ceil(max(xs))):
                    s=((x+.5-x0)*vy-(y+.5-y0)*vx)/det
                    t=(ux*(y+.5-y0)-uy*(x+.5-x0))/det
                    if s>=0 and t>=0 and s+t<=1: points.add((x,y))
        return points
    scores=[]
    for i in range(8):
        a=i*math.pi/8
        plane=[((math.cos(a)*x+math.sin(a)*y)*px,z*px) for x,y,z in verts]
        u,v=mask(plane,faces),mask(plane,reduced)
        scores.append(len(u&v)/len(u|v))
    return dict(viewCount=len(scores),pixelsPerM=px,minIoU=round(min(scores),5),
                meanIoU=round(sum(scores)/len(scores),5))
