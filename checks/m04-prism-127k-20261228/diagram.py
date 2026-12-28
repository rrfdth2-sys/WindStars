"""Measured top and side view of the short detour. No game image is rendered."""
import csv,gzip,json,math
from pathlib import Path
d=Path(__file__).resolve().parent
e=json.loads((d/'evidence.json').read_text());view=e['view'][0]
with gzip.open(d/'walk.csv.gz','rt') as f:t=list(csv.DictReader(f))
o=['<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="684" viewBox="0 0 1160 684" font-family="DejaVu Sans,sans-serif">','<title>Prism atrium, 386 measured positions and original lamp column</title>','<rect width="1160" height="684" rx="20" fill="#101f2c"/>']
a=o.append
gold='#fbc873';jade='#81ddd3';snow='#ebf5f6';gray='#adc0d1';grid='#314957'
def text(x,y,s,c=gray,k=14):
 a(f'<text x="{x}" y="{y}" font-size="{k}" fill="{c}">{s}</text>')
def path(pts,c=grid,w=1):
 a('<polyline points="'+' '.join('%.2f,%.2f'%p for p in pts)+f'" fill="none" stroke="{c}" stroke-width="{w}"/>')
def dot(x,y,r,c):a(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>')
def box(x,y,u,v,c):a(f'<rect x="{x}" y="{y}" width="{u-x}" height="{v-y}" stroke="{c}" stroke-width="1.5" fill="{c}" fill-opacity=".17"/>')
text(44,48,'PRISM ATRIUM    /    L−1',jade,14);text(44,92,'The lamp keeper’s bottle',snow,33)
text(44,123,'01   /   Floor plan  ·  X east, Z south  (m)',gray,16)
text(593,123,'02   /   Sight lines at step 188  ·  height Y  (m)',gray,16)
X=lambda x:86+(x+116)*44
Z=lambda z:157+(z+94)*44
for x in range(-116,-105,2):
 path([(X(x),157),(X(x),596)])
 text(X(x)-15,617,x)
for z in range(-94,-83,2):
 path([(86,Z(z)),(526,Z(z))])
 text(42,Z(z)+5,z)
a('<defs><clipPath id="floor"><rect x="86" y="157" width="440" height="440"/></clipPath></defs><g clip-path="url(#floor)">')
for r in [3.48,3.81,4.73]:
 a(f'<circle cx="{X(-113)}" cy="{Z(-91)}" r="{r*44}" fill="none" stroke="{gold}" stroke-opacity=".28"/>')
a('</g>')
dot(X(-107),Z(-85),.62*44,'#5a7486')
text(440,503,'Pillar',snow)
for series,c in [(t[23:188],jade),(t[235:],gold)]:
 path([(X(float(q['x'])),Z(float(q['z']))) for q in series],c,3)
for k,name,c,dx in [(23,'Start',jade,-68),(187,'Look up',snow,16),(385,'Back',gold,-68)]:
 u,v=X(float(t[k]['x'])),Z(float(t[k]['z']))
 dot(u,v,4,c);text(u+dx,v+(18 if k==385 else -4),name,c,16)
l,h=e['bounds']
box(X(l[0]),Z(l[2]),X(h[0]),Z(h[2]),jade)
path([(X(view['p'][0]),Z(view['p'][2])),(X(-108.123),Z(-84.133))],snow,1.3)
text(305,575,'Shelf',jade)
Y=lambda y:171+73*(-6-y)
for y in range(-6,-11,-1):
 path([(634,Y(y)),(1103,Y(y))])
 text(596,Y(y)+4,y)
eye=view['camera'];p=view['p'];target=[-108.123,-6.885508,-84.133]
U=lambda v:644+65*math.dist(eye[::2],v[::2])
for mark,c in [(target,gold),([-108.69,-6.54,-84.13],jade)]:
 path([(644,Y(eye[1])),(U(mark),Y(mark[1]))],c,2);dot(U(mark),Y(mark[1]),5,c)
dot(644,Y(eye[1]),5,snow);text(638,Y(eye[1])+25,'Camera',snow)
box(U(p)-19,Y(p[1]+1.8),U(p)+19,Y(p[1]),gray)
text(U(p)-24,Y(p[1])+23,'Player')
text(925,197,'Crystal',jade,16);text(1010,266,'Bottle',gold,16)
text(594,533,'13.853 m',jade,26);text(785,533,'2.704 m',gold,26)
text(594,561,'Round trip');text(785,561,'Closest gap to full player box')
text(594,607,'No solid obstruction on either camera ray.',snow,16)
path([(42,640),(1118,640)])
text(42,666,'60 Hz   /   measured geometry and inputs   /   386 steps   /   no new physics bodies or live lights')
a('</svg>')
print('\n'.join(o))
