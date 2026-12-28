"""A measured plan and sampled rock trajectory. No scene image is generated."""
import gzip,csv,json,sys,math
from pathlib import Path
d=Path(__file__).resolve().parent
e=json.loads((d/'evidence.json').read_text())
with gzip.open(d/'walk.csv.gz','rt') as f:walk=list(csv.DictReader(f))
s=['<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="684" viewBox="0 0 1160 684" font-family="DejaVu Sans, sans-serif">',
'<title>North Quay · measured Rapier spawn conflicts and stone height</title>','<rect width="1160" height="684" rx="22" fill="#121e2b"/>']
a=s.append
ice='#edf2ec';soft='#a4b9c9';old='#ff9878';fresh='#5be1bd';alt='#c9acfc';grid='#324656'
def label(x,y,v,size=14,color=soft,bold=False,anchor='start'):
 a(f'<text x="{x}" y="{y}" fill="{color}" font-size="{size}" font-weight="{700 if bold else 400}" text-anchor="{anchor}">{v}</text>')
def line(x,y,u,v,c=grid,w=1):
 a(f'<path d="M{x},{y} L{u},{v}" stroke="{c}" stroke-width="{w}" fill="none"/>')
def dot(x,y,r,c):
 a(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>')
label(42,49,'NORTH QUAY',13,fresh,True);label(1117,49,'M04    /    127K    ·    RAPier DATA'.upper(),13,soft,True,'end')
label(42,91,'Give the stone solid ground',33,ice,True)
label(42,122,'01    /    Plan view    ·    X east, Z south (m)',16,soft,True)
label(582,122,'02    /    Stone centre Y (m)    ·    fixed step',16,soft,True)
X=lambda x:275+25*(x-43)
Z=lambda z:354+25*(z-70)
for x in range(35,52,2):
 line(X(x),151,X(x),565);label(X(x),584,x,12,soft,False,'middle')
for z in range(62,79,2):
 line(65,Z(z),483,Z(z));label(50,Z(z)+4,z,12,soft,False,'end')
rows=e['art']['spawn'];box=rows[0][0]['conflicts'][0]
cx,_,cz=box['centre'];dx,_,dz=box['half'];r=box['yaw']
points=[(X(cx+u*math.cos(r)+v*math.sin(r)),Z(cz-u*math.sin(r)+v*math.cos(r))) for u,v in ((-dx,-dz),(dx,-dz),(dx,dz),(-dx,dz))]
a('<polygon points="'+' '.join(f'{u:.2f},{v:.2f}' for u,v in points)+'" stroke="#b68773" stroke-width="2" fill="#644843" fill-opacity=".75"/>')
label(275,281,'North house',17,ice,True,'middle');label(275,304,'fixed collider',14,ice,False,'middle')
for k,(row,color,name) in enumerate(zip(rows,(old,fresh,alt),('Initial overlap','Normal spawn','Save reserved'))):
 for i,point in enumerate(row):
  x,_,z=point['xyz'];u,v=X(x),Z(z)
  if i:dot(u,v,25*[.46,.41,.42][i],color)
  else:a(f'<rect x="{u-11.5}" y="{v-11.5}" width="23" height="23" fill="{color}"/>')
  label(u,v+4,str(9+i),11,'#172333',True,'middle')
 label(238 if k else 271,v+5,name,14,color,True,'end' if k else 'start')

tx=lambda n:616+(n-960)*2.54
ty=lambda y:222+(4-y)*17.5
for y in [4,0,-4,-8,-12]:
 line(614,ty(y),1102,ty(y));label(602,ty(y)+4,y,12,soft,False,'end')
for n in (960,990,1020,1050,1080,1110,1150):
 line(tx(n),205,tx(n),510);label(tx(n),533,n,12,soft,False,'middle')
line(tx(1090),172,tx(1090),514,'#a4b9c9',1.4)
label(tx(1090),162,'1090',14,ice,True,'middle')
for series,color in (([(q['n'],q['xyz'][1]) for q in e['original']['referenceRock']],old),([(n,float(walk[n-1]['11y'])) for n in range(960,1151)],fresh)):
 a('<polyline fill="none" stroke="'+color+'" stroke-width="3" points="'+' '.join(f'{tx(n):.2f},{ty(y):.2f}' for n,y in series)+'"/>')
 for n,y in series:
  if color==old or n==1090:dot(tx(n),ty(y),5,color)
label(620,201,'Candidate   +3.619 m',15,fresh,True);label(925,497,'K   −11.411 m   /   1089',14,old,True,'end')
label(582,566,'K samples at 960, 1020, 1080 and 1089 only.',14)
label(582,589,'Candidate recorded every step. No fallback through 1852.',14)
line(42,612,1117,612)
label(42,648,'09   crate      10   barrel      11   stone',14,ice,True)
label(1117,648,'Measurements only   ·   60 Hz   ·   local test',14,soft,False,'end')
a('</svg>')
print('\n'.join(s))
