"""Translate one accepted screening profile to exact candidate cubic steel.
The host compiler owns final length, grade, curve and gauge validation.
"""
import json,math,sys,hashlib,os
from pathlib import Path
from scipy.interpolate import CubicSpline
import numpy as np
f,w,q=map(Path,sys.argv[1:])
raw=f.read_bytes(); build=json.loads(raw); port=json.loads(w.read_bytes())['port']
assert build['optionalWestPortProof']==hashlib.sha256(w.read_bytes()).hexdigest()
assert build['fromPort']=='m02.ridge-link.run.end' and build['toPort']==port['id']
recipe=build['winners'][int(os.environ.get('WS_STEEL_PROFILE_INDEX','0'))]
assert recipe['family'].startswith('east bore to fern-free receiving curve ')
assert not recipe['roadM'] and recipe['grade']<.16
# Projected stem overlap is only eligible when the complete original root
# zone uses the explicitly surveyed deep-bore rule, never in open cuts.
assert recipe['bodyOverlapM']==0 or (recipe['oldObjectMode']=='offset-and-bore' and recipe['piecesM']['bore']>=recipe['bodyOverlapM'])
h=recipe['horizontal']
smooth=CubicSpline(recipe['elevationS'],recipe['elevationY'],bc_type=((1,recipe['portGrades'][0]),(1,recipe['portGrades'][1])))
span=0.; edges=[]
def shaft(p,q,s):
 start=np.array(p['p'],float)
 direction=np.array(p['x'],float)
 if p['radius'] is None:
  XZ=start+direction*q
 else:
  sign=np.sign(p['turn'])
  phi=math.atan2(direction[1],direction[0])+sign*q/p['radius']
  direction=np.array([math.cos(phi),math.sin(phi)])
  XZ=np.array(p['center'])-sign*p['radius']*np.array([-direction[1],direction[0]])
 return np.array([XZ[0],smooth(s),XZ[1]],float),np.array([direction[0],smooth(s,1),direction[1]],float)
targetBreak=62.75773288393645
bounds=[0.]
for p in h:bounds.append(bounds[-1]+p['d'])
cuts=[0.]
mixed=[]
for a,b in zip(bounds,bounds[1:]):
 cuts.extend(np.linspace(a,b,max(1,math.ceil((b-a)/3.8))+1)[1:].tolist())
i=1
while i<len(cuts)-1:
 if cuts[i]-cuts[i-1]<1.12:
  assert i>=2 and cuts[i-1]-cuts[i-2]>2.12 and cuts[i+1]-cuts[i]>2.12
  # A sub-metre fillet cannot be an independently owned host steel edge.
  # Blend a bounded neighbourhood into one C1 cubic, then use the *same*
  # installed line in all exact native collision and claim calculations.
  cuts[i-1]-=1.;cuts[i]+=1.;mixed.append((cuts[i-1],cuts[i]))
 i+=1
span=bounds[-1]
def at(s):
 j=min(len(h)-1,np.searchsorted(bounds,s,side='right')-1)
 return shaft(h[j],s-bounds[j],s)
for a,b in zip(cuts,cuts[1:]):
 assert 1.01<b-a<5
 U,V=at(a),at(b)
 k=min(len(h)-1,np.searchsorted(bounds,a+1e-9,side='right')-1)
 R=h[k]['radius']
 rr=R if R and b<=bounds[k+1]+1e-9 else None
 handle=(b-a)/3 if rr is None else 4/3*rr*math.tan((b-a)/(4*rr))
 pt=U[0].tolist(),(U[0]+handle*U[1]).tolist(),(V[0]-handle*V[1]).tolist(),V[0].tolist()
 edges.append({'id':'m02.saddle.silver.join.e'+str(len(edges)), 'points':pt,'h0':a,'h1':b})
assert abs(span-recipe['lengthM'])<.00001
assert np.linalg.norm(np.array(edges[-1]['points'][-1])-np.array(port['position']))<.000001
assert np.linalg.norm(np.array(edges[0]['points'][0])-np.array([-129.05,19.68,-149.4]))<.000001
j=min(range(1,len(edges)),key=lambda i:abs(edges[i]['h0']-targetBreak))
data={'schema':'windstars.m02.saddle-silver.steel.v1','from':'m02.ridge-link.run.end','to':port['id'],
 'profile':recipe['family'],'surveySha256':hashlib.sha256(raw).hexdigest(),'terrain':build['nativePins']['terrain'],'toGeometry':port['geometrySha256'],
 'horizLengthM':span,'edges':edges,'innerSplitIndex':j,'innerHorizontalM':edges[j]['h0'],
 'smoothedSubMeterFillet':mixed,'compiledLengthM':None,'productionAuthorized':False}
with q.open('x') as stream:json.dump(data,stream,separators=(',',':'))
print(json.dumps({k:data[k] for k in ['from','to','horizLengthM','innerSplitIndex','innerHorizontalM']},indent=2))
