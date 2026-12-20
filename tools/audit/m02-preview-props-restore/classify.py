"""Screen sampled prop-centre bounds, not complete admissible dynamics."""
import argparse,json,math,pathlib
p=argparse.ArgumentParser()
p.add_argument('trace');p.add_argument('forge')
args=p.parse_args()
t=json.load(open(args.trace)); raw=json.load(open(args.forge)); a=raw.get('forge') or raw['after']['forge']
assert len(a)==52211 and sum(q[-1] and q[-3] and not q[-2] for q in a)==2
def box(q):
 _,x,y,z,i,j,k,w,A,B,C,*_=q
 m=[[1-2*(j*j+k*k),2*(i*j-k*w),2*(i*k+j*w)],
    [2*(i*j+k*w),1-2*(i*i+k*k),2*(j*k-i*w)],
    [2*(i*k-j*w),2*(j*k+i*w),1-2*(i*i+j*j)]]
 e=[sum(abs(v)*h for v,h in zip(r,[A,B,C])) for r in m]
 return [[v-h,v+h] for v,h in zip([x,y,z],e)]
def dist(a,b):return math.sqrt(sum(max(0,l-t,s-r)**2 for (l,r),(s,t) in zip(a,b)))
rows=[r for r in t['records'] if r['data']['actors']['bounds']]
assert rows
last=rows[-1]
b=last['data']['actors']['bounds']; assert len(b)==18 and all(v['n']==last['data']['actors']['ticks'] for v in b)
# Original cuboid (0.46m half extents) is the largest circumsphere of three
# allowed prop shapes; 2mm numeric allowance. This bounds sampled orientations,
# not inter-tick plant response or future arbitrarily commanded actions.
radius=max(.46*math.sqrt(3),math.hypot(.59,.41),.42)+.002
props=[[[l-radius,r+radius] for l,r in zip(q['min'],q['max'])] for q in b]
forge=[box(q) for q in a]
nearest=[min(dist(q,e) for e in props) for q in forge]
inside_legacy=sum(q[0][0]>=-248 and q[0][1]<=248 and q[2][0]>=-248 and q[2][1]<=248 for q in forge)
below_normal_restore_surface_ray=sum(q[1][1]<-34.68 for q in forge)
report=dict(status=t['status'],observedPhases=[r['name'] for r in t['records']],props=len(b),physicsSteps=last['data']['actors']['ticks'],awakeStepCount=sum(x['awake'] for x in b),lastObservedStep=last['name'],maxCenterStepM=max(x['maxCenterStepM'] for x in b),maxSpeedMps=max(x['maxSpeed'] for x in b),sampledActorPadM=radius,nearestSampledPropEnvelopeSeparationM=min(nearest),forgeShapesIntersectingSampledBounds=sum(x==0 for x in nearest),forgeWithinLegacyXZ=inside_legacy,forgeBelowLowerNominalFinalRestoreRay=below_normal_restore_surface_ray,caps=2,certifiedGloballyRemovable=0)
print(json.dumps(report,indent=2))
