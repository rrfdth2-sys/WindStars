"""Plot native foot samples in XZ. Dashed segments may retrace the outward path."""
import json,math,sys
from pathlib import Path
from xml.sax.saxutils import escape
root=Path(__file__).resolve().parent
walk=json.loads((root/'walk.json').read_text())
legs=walk['path']
assert len(legs)==4
pts=[[r['xyz'] for r in row] for row in legs]
assert all(len(leg)>=2 for leg in pts)
def f(q):return '  '.join(f'{x:.2f}' for x in q)
def length(leg):return sum(math.dist(a,b) for a,b in zip(leg,leg[1:]))
def xz(pt):return 75+(pt[0]+24.4)*72,120+(pt[2]-70.7)*72
def position(pt):return '%.2f,%.2f'%xz(pt)
out=sum(pts[:2],[]);back=sum(pts[2:],[])
start=out[0];west=walk['west'];end=back[-1]
teal='#197873';red='#b45339';ochre='#af6e29';ink='#183746'
parts=['<svg xmlns="http://www.w3.org/2000/svg" width="1240" height="680" viewBox="0 0 1240 680" role="img" aria-labelledby="title desc">',
'<title id="title">镜月湖南岸 · 双鲤衔月实走轨迹</title>',
'<desc id="desc">俯视朝北。实线去西灯，虚线回东灯。浅红色为原风车提示范围。灯旁虚圆是观景及交回区域。</desc>',
'<defs><clipPath id="plot"><rect x="62" y="116" width="775" height="466" rx="6"/></clipPath></defs>',
'<rect width="1240" height="680" fill="#fbfaf6"/>',
'<g font-family="Noto Sans CJK SC,Microsoft YaHei,sans-serif">']
add=parts.append
def label(x,y,s,n=17,color=ink,w=400,anchor="start"):
 add(f'<text x="{x}" y="{y}" font-size="{n}" font-weight="{w}" text-anchor="{anchor}" fill="{color}">{escape(s)}</text>')
def line(x,y,u,v,c,w=1):
 add(f'<path d="M{x},{y} L{u},{v}" stroke="{c}" stroke-width="{w}" fill="none"/>')
def disc(pt,r,fill,stroke='none',dash='none',w=1.5):
 x,y=xz(pt)
 add(f'<circle cx="{x:.3f}" cy="{y:.3f}" r="{r:.3f}" fill="{fill}" stroke="{stroke}" stroke-dasharray="{dash}" stroke-width="{w}"/>')
label(62,48,'镜月湖南岸 · 双鲤衔月',30,ink,700)
label(62,82,'星图步行导航    /    实际脚点采样    /    北朝上，单位为米',17,'#576f77')
label(835,83,'↑  北  ·  湖面',17,teal,600,'end')
add('<g clip-path="url(#plot)"><rect x="62" y="116" width="775" height="466" fill="#edf2ee"/>')
disc([-24,0,85],792,'#f8e7df','#cd9480','7 5')
for x in range(-24,-13):
 xx=xz([x,0,0])[0];line(xx,116,xx,582,'#d1dbd7')
for z in range(71,78):
 y=xz([0,0,z])[1];line(62,y,837,y,'#d1dbd7')
for p in [(-21.35,1.72,73.08),(-15.5,2,75.5)]:
 disc(p,1.08*72,'#e4efe9','#87a998','4 5')
for p in [(-22.86,0,71.36),(-14.18,0,73.96)]:
 disc(p,9,'#e3a946','#fcf2d9','none',4)
for points,color,dash in [(out,teal,'none'),(back,red,'7 7')]:
 coords=' '.join(map(position,points))
 add(f'<polyline points="{coords}" fill="none" stroke="{color}" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="{dash}"/>')
 for pt in points:disc(pt,3.6,'#fff',color)
for pt,c in [(start,teal),(west,teal),(end,red)]:disc(pt,7,c,'white','none',2.5)
add('</g>')
for i in range(-24,-13,2):label(xz([i,0,0])[0],608,str(i),14,'#60757b',400,'middle')
for i in range(71,78):label(47,xz([0,0,i])[1]+5,str(i),14,'#60757b',400,'end')
label(43,108,'Z',15,ink,600)
label(845,608,'X',15,ink,600)
label(211,173,'西灯',16,ochre,600)
label(740,332,'东灯',16,ochre,600)
label(388,255,'停步望湖，选择放灯',18,teal,700)
label(90,539,'原风车提示区域',17,'#9c503d',600)
label(90,565,'保留原 F 键交互',14,'#9c503d')
label(719,552,'起点与回程',16,ink,600,'middle')
line(875,129,920,129,teal,4);label(935,135,'A、W  去西灯',18,teal,700)
for x in [875,891,907]:line(x,166,x+9,166,red,4)
label(935,172,'S、D  回东灯',18,red,700)
label(875,223,'关键脚点     X    Y    Z',18,ink,700)
for i,(name,pt) in enumerate([('东灯出发',start),('西灯观景',west),('东灯收录',end)]):
 label(875,258+i*65,name,15,'#61777c')
 label(875,284+i*65,f(pt),19,ink,600)
line(875,440,1180,440,'#cad6d4')
label(875,479,'去程约 %.2f 米'%length(out),19,teal,600)
label(875,512,'回程约 %.2f 米'%length(back),19,red,600)
label(875,558,'首尾间距 %.2f 米'%math.dist(start,end),17,ink,600)
label(62,652,'连线按相邻采样点估算路长。虚圆为判定范围，金色标记为莲灯。图中没有新增地形、碰撞或道路。',16,'#536f74')
add('</g></svg>')
result='\n'.join(parts)+'\n'
if '--check' in sys.argv:assert result==(root/'route.svg').read_text()
else:(root/'route.svg').write_text(result)
print('Sampled metres',length(out),length(back),math.dist(start,end))
