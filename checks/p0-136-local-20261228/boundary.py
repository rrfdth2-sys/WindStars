"""Check measured camera endpoint changes separately from a conditional boom model."""
import json,sys,math
from pathlib import Path
from reduce import load
assert __debug__
root=Path(sys.argv[1])
def centre(r):
    m=r['view']
    return tuple(-sum(m[4*i+k]*m[12+k]for k in range(3))for i in (0,2))
def key(p,span):return [math.floor(t/span)for t in p]
def changed(points,span):
    return [sum(abs(a-b)for a,b in zip(key(x,span),key(y,span)))for x,y in zip(points,points[1:])]
pics=load(root/'pictures','paired')
assert [r['label']for r in pics]==['spawn','east','walk']
points=[centre(r)for r in pics]
measured=dict(labels=[r['label']for r in pics],absoluteGridSteps10m=changed(points,10),absoluteGridSteps16m=changed(points,16))
assert measured['absoluteGridSteps10m']==[1,1] and measured['absoluteGridSteps16m']==[0,0]
# Standing still only. The main renderer records angles on each timed sample,
# not boom collision probes. Use the stock initial radius with zero shoulder.
def estimate(r):
    a=r['state']['at']
    length=6.25*math.cos(r['pitch'])
    return (a[0]+length*math.sin(r['yaw']),a[2]+length*math.cos(r['yaw']))
fit=[]
models=[]
for side in ['A','B']:
    rows=load(root/('clock'+side),'timed')[:9]
    assert all(r['state']['ground']for r in rows)
    pts=[estimate(r)for r in rows]
    err=[]
    for i,j in ((0,0),(1,3)):
        # Fit horizontal offset only, relative to each session's observed player.
        origin=[pics[i]['after']['at'][k]for k in (0,2)]
        pose=[rows[j]['state']['at'][k]for k in (0,2)]
        err.append(round(math.dist([x-y for x,y in zip(points[i],origin)],[x-y for x,y in zip(pts[j],pose)]),6))
    assert max(err)<.001
    fit.append(err)
    model=dict(inputs=[r['x']for r in rows],absoluteGridSteps10m=changed(pts,10),absoluteGridSteps16m=changed(pts,16),
        distanceToNearestZBoundary10m=[round(abs((p[1]+5)%10-5),4)for p in pts])
    assert model['absoluteGridSteps10m']==[0,1,0,0,0,0,1,0] and model['absoluteGridSteps16m']==[0]*8
    models.append(model)
print(json.dumps(dict(measuredPictureEndpoints=measured,offsetErrorAt0And245Metres=fit,
    assumingUnobstructedInitialBoomOnly=dict(A=models[0],B=models[1])),indent=1))
