"""Independent segmented box/capsule distance check. Uses only archived frame positions."""
from pathlib import Path
import csv,json,math
if not __debug__:raise SystemExit("assertions required")
here=Path(__file__).resolve().parent
r=json.loads((here/'touch.json').read_text())
a=json.loads((here/'geometry.json').read_text())
samples=[v for f in r['frames'] for v in csv.DictReader((here/f).read_text().splitlines(),delimiter='\t')]
obs={v['name']:v for v in r['events']}
seat=obs['back-in-seat']['actor']
# Estimate the straight track heading from two distinct occupied, stopped Web seats.
other=obs['final-park']['actor']
s=obs['back-in-seat']['train'][1]
ds=s-obs['final-park']['train'][1]
f=[(x-y)/ds for x,y in zip(seat,other)]
assert abs(math.hypot(*f)-1)<1e-7 and abs(f[1])<1e-7
left=[f[2],0,-f[0]]
def project(p):
    d=[x-y for x,y in zip(p,seat)]
    return [-.18+sum(x*y for x,y in zip(d,f)),d[1]+.999+.897-1.01,sum(x*y for x,y in zip(d,left))]
# Find the exact closest point on each linear interval after splitting at slab crossings.
half=[1.18,.032+.545,.05]
def gap(u,v,rim):
    p=project(u);p[2]-=rim
    b=project(v);b[2]-=rim
    vel=[z-x for x,z in zip(p,b)]
    points={0.,1.}
    for x,d,h in zip(p,vel,half):
        if d:
            points.update(t for sign in [-1,1] if 0<(t:=(sign*h-x)/d)<1)
    splits=sorted(points)
    for lo,hi in zip(splits,splits[1:]):
        mid=(lo+hi)/2
        slope=curvature=0.
        for x,d,h in zip(p,vel,half):
            y=x+d*mid
            if abs(y)<=h:continue
            slope+=(x-math.copysign(h,y))*d
            curvature+=d*d
        if curvature:points.add(max(lo,min(hi,-slope/curvature)))
    return min(math.hypot(*(max(0,abs(x+t*d)-h) for x,d,h in zip(p,vel,half)))-.287 for t in points)
assert a['edge']=='m02.north-ring.feeder.4'
assert all(q[3:]==[2.36,.064,.10] for q in a['rims'])
assert math.dist(seat,[x+(s-a['s'])*y for x,y in zip(a['seat'],f)])<1e-7
def xyz(q):return [float(q[i]) for i in 'xyz']
def crossing(phase,rev):
    seq=[v for v in samples if v['phase']==phase and int(v['revision'])==rev]
    foot=xyz(seq[-1] if phase=='exit' else seq[0])
    p=seat
    best=(999,None,None)
    for i in range(1,37):
        t=i/36
        q=[(1-t)*x+t*y for x,y in zip(seat,foot)]
        q[1]+=1.6*t*(1-t)
        for sign in (-1,1):best=min(best,(gap(p,q,sign*.58),i,sign))
        p=q
    assert best[0]>.01
    return foot,best
u,down=crossing('exit',2)
v,back=crossing('board',3)
assert abs(project(u)[0]-.02)<1e-7 and abs(project(u)[2]-3.15)<1e-7
assert math.dist(u,v)<.18
peak=max(math.dist(u,xyz(q)) for q in samples if q['phase']=='walk' and int(q['step'])>obs['ground']['step']-1)
assert peak>2.4 and abs(peak-r['maxRange'])<.01
print(json.dumps(dict(outMM=down[0]*1000,backMM=back[0]*1000,returnMM=1000*math.dist(u,v),peakFromLandingM=peak)))
