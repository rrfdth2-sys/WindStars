"""Independent check of WebGL rectangles from the recorded full bounds and camera poses."""
import math,struct
def rectify(box,camera,target):
 assert len(camera)==35 and camera[-2:]==[.07,950] and camera[27]==-1 and camera[31]==0
 assert target[:2]==[0,0] and target[4]==24
 W,H=target[2:4];P=camera[16:32];world=camera[:16]
 assert len(box)==6 and all(math.isfinite(x) for x in box) and all(box[i]<=box[i+3] for i in range(3))
 axes=[world[i:i+3] for i in [0,4,8]]
 dot=lambda a,b:sum(x*y for x,y in zip(a,b))
 assert all(abs(dot(a,b)-(i==j))<1e-10 for i,a in enumerate(axes) for j,b in enumerate(axes))
 pts=[]
 for k in range(8):
  d=[(box[i+3]+.35 if (k>>i)&1 else box[i]-.35)-world[12+i] for i in range(3)]
  x,y,z=[dot(a,d) for a in axes]
  if not 12<=-z<camera[-1]-1:return 'near-or-clipped'
  clip=[x*P[i]+y*P[i+4]+z*P[i+8]+P[i+12] for i in range(4)]
  assert clip[3]>0
  pts.append([(clip[0]/clip[3]+1)*W/2,(clip[1]/clip[3]+1)*H/2,clip[2]/clip[3]])
 u,v,z=zip(*pts)
 lo=math.floor(min(u))-2;bottom=math.floor(min(v))-2;right=math.ceil(max(u))+2;top=math.ceil(max(v))+2
 nearest=struct.unpack('f',struct.pack('f',min(z)-128/16777215))[0]
 if lo<0 or bottom<0 or right>W or top>H or not -1<nearest<1:return 'edge'
 assert min(z)-nearest>126/16777215
 return [lo,bottom,right-lo,top-bottom,nearest]
def check_rectangles(meta,pass_):
 groups=meta['groups']
 actual={r[2] for r in pass_['rows'] if r[2]>=0}
 assert len(actual)==len(pass_['boxes']) and {a[0] for a in pass_['boxes']}==actual
 targets={}
 for i,box,passed in pass_['boxes']:
  group=groups[i]
  if not group['valid'] or i in pass_['invalid']:assert box=='guard'
  elif not pass_.get('target'):assert box=='no-terrain'
  else:assert box==rectify(group['box'],pass_['camera'],pass_['target']),(i,box,rectify(group['box'],pass_['camera'],pass_['target']))
  if isinstance(box,list):
   assert passed in (0,1)
   targets[i]=passed
  else:assert passed is None
 return targets
