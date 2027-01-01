"""Read the single observed trace, including only radar pixel masks returned before cutoff."""
import sys,gzip,base64,math,hashlib,json
from pathlib import Path
from collections import Counter
from math import hypot,sin,cos,atan2,pi
here=Path(__file__).resolve().parent
def get(p):return json.loads((here/p).read_bytes())
s=gzip.decompress(base64.b64decode((here/'events.jsonl.gz.b64').read_bytes())) if len(sys.argv)==1 else Path(sys.argv[1]).read_bytes()
data=[json.loads(x)for x in s.splitlines()]
def tagged(tag):return [x for x in data if x['tag']==tag]
ref=get('diff.json')
assert all(x==y for x,y in ref['referenceAndCurrent'].values())
mark=ref['referenceBoard']
assert mark['id']=='ring-west'and mark['normal']==[1,0,0]
sx,sy,sz=mark['pose']
boot,=tagged('boot')
assert boot['source']==get('source.json')['source']and boot['web']==get('build.json')['manifest'] and boot['main']==get('build.json')['indexSHA']
assert tagged('opened')[0]['entry']and not tagged('opened')[0]['fresh']
def sound(f):
 return f['ground']and f['health']=='100%'and f['capsule']=='true' and f['ready']and f['webgl'] and f['quality']==2 and not f['adaptive']and f['viewport']==[1280,720,1280,720,1]and f['actor']==[65,28]and f['guard']==[7784,5,2]and all(f['buffers'])and f['closeBoth']and not f['unsafe'] and f['solver']==[f['n'],f['n'],0]and min(f['drawn'])>0
def visible(f):
 x,y,w,h,sw,sh,v,o=f['hud']
 return f['shown']and f['display']!='none'and v=='visible'and float(o)>0 and 0<f['textWidth']<=w+0.5 and 0<h and x>=0 and y>=0 and x+w<=1280 and y+h<=720 and sw<=w+.5 and sh<=h+.5
frames=tagged('frame');inside=[f for f in frames if not f['open']and f['level'].startswith('L-1')and math.dist(f['p'],mark['pose'])<10]
near=[f for f in inside if f['route'].startswith('✧ ')and'矿梯'in f['route'] and visible(f)]
events=tagged('input')
assert len(events)>=5 and all(x['trusted'] for x in events)
assert [e['event']for e in events[:5]]==['keydown','keyup','pointerdown','pointermove','pointerup']
assert all(e['control']=='KeyD'for e in events[:2])and all(e['control']=='world'for e in events[2:5])
assert len(near)>0
def sample(f):
 return {k:f[k]for k in ('n','p','route','hud','textWidth','level','shown')}
def fit(mask):
 # White stroke is 4 px wide. Compare the fully filled interior to the measured blue pixels.
 import numpy as np
 assert len(mask)==2601
 original=np.array([c=='1' for c in mask])
 y,x=np.indices((51,51)).reshape((2,-1))-24.5
 best=(0.,0.)
 for deg in np.arange(-180.,180.,.5):
  a=math.radians(deg);u=abs(x*cos(a)+y*sin(a));v=y*cos(a)-x*sin(a)
  model=(v>(38/15)*u-23+2.3*hypot(1,38/15))&(v<9+.4*u-2.3*hypot(1,.4))
  best=max(best,(float((model&original).sum()/(model|original).sum()),a))
 return best
def delta(a,b):return abs(atan2(sin(a-b),cos(a-b)))
measured=[]
for v in tagged('view'):
 iou,a=fit(v['radar'])
 target=atan2(sx-v['p'][0],v['p'][2]-sz)
 f=next(r for r in near if r['n']==v['n'] and r['route']==v['route'])
 measured.append(dict(label=v['label'],lastFrameBeforeRead=f['n'],maskPixels=v['radar'].count('1'),iou=round(iou,4),yawDegrees=round(math.degrees(a),1),aimErrorDegrees=round(math.degrees(delta(a,target)),2),matchesInput=delta(a,v['intendedYaw'])<.12 and iou>.83,route=v['route']))
turns=[]
for t in tagged('turn'):
 obs=[f for f in near if f['n']>=t['n']and f['n']<=t['n']+12]
 turns.append(dict(n=t['n'],degreesFromInput=round(math.degrees(t['intendedYaw']),2),hudObserved=[o['n']for o in obs]))
result=dict(sha256=hashlib.sha256(s).hexdigest(),bytes=len(s),records=len(data),msLast=data[-1]['ms'],counts=Counter(r['tag']for r in data),trusted=len(events),stepsObserved=[frames[0]['n'],frames[-1]['n']],note='DOM plus recorded events. Sides use player position and prior verified geometry. Radar masks measure yaw only when available. No sign occlusion or scene pixels inferred.',entry=tagged('config'),reference=mark['id'],distance3D=[round(fn(math.dist(v['p'],mark['pose'])for v in inside),4)for fn in(min,max)],inCave=len(inside),guards=sum(map(sound,inside)),visibleDirections=len(near),negativeX=sum(x['p'][0]<sx for x in near),positiveX=sum(x['p'][0]>sx for x in near),text=Counter(v['route']for v in near),start=sample(near[0]),stop=sample(next(f for f in near if f['n']==tagged('move')[0]['stop'])),lastCave=sample(near[-1]),turns=turns,radar=measured,settings=tagged('switch'),afterSwitch=tagged('afterSwitch'),clear=tagged('clear'),complete=tagged('complete'),hold=tagged('hold'),closed=tagged('closed'))
print(json.dumps(result,ensure_ascii=False,indent=1))
