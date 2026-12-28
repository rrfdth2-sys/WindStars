"""Plot the measured XYZ trace. No map data or art assets required."""
from pathlib import Path
import csv,math
from html import escape
here=Path(__file__).resolve().parent
def read(f):
 with (here/(f+'.csv')).open(newline='')as r:return list(csv.DictReader(r))
rows=read('low')[-1:]+read('deep')+read('mine')+read('surface')
p={int(r['n']):tuple(float(r[k])for k in 'xyz')for r in rows}
d={294:0}
for n in range(295,4087):d[n]=d[n-1]+math.dist(p[n],p[n-1])
assert abs(d[4086]-319.83882822935124)<1e-8
ink='#172e3c';muted='#485d68';blue='#17619a';teal='#007566';amber='#ae4d0d';grid='#dce6e7'
print('''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800" role="img">
<title>从潮汐廊经青铜矿梯返回松岭南站</title>
<desc>同局脚下轨迹，左图从上往下，右图从下往上。右栏为高度和召车操作。橙色点是停步绕障与跨越既有轨线的位置。</desc>
<rect width="1200" height="800" fill="#f4f7f6"/>
<g font-family="Noto Sans CJK SC, Microsoft YaHei, sans-serif">''')
def T(x,y,txt,size=15,color=ink,bold=False,anchor='start'):
 w=700 if bold else 400
 print(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{color}" text-anchor="{anchor}">{escape(str(txt))}</text>')
def line(seq,color,width=1):
 pts=' '.join(f'{x:.1f},{y:.1f}'for x,y in seq)
 print(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round"/>')
def dot(x,y,c,r=5):
 print(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{c}" stroke="white" stroke-width="1.7"/>')
def plot(points,c,w):
 kept=[points[0]]
 for pt in points[1:-1]:
  if math.dist(kept[-1],pt)>.95:kept.append(pt)
 line(kept+[points[-1]],c,w)
T(29,48,'潮汐廊 → 青铜矿梯 → 松岭南站',29,ink,True)
T(1170,45,'M02-75    /    同局记录    /    4,195 步',17,muted,True,'end')
T(30,81,'脚下轨迹共 319.84 米，含徒步 300.94 米和矿梯上行 18.90 米。坐标图同一比例，向右为 +X，向下为 +Z。',17,muted)
for x in (22,414,806):
 print(f'<rect x="{x}" y="103" width="372" height="610" rx="12" fill="white" stroke="{grid}"/>')
def loc(n,col):
 x,y,z=p[n];return 86+392*col+(x+106)*4,171+(z+202)*4
for col,(lo,hi,c,title)in enumerate([(294,1930,blue,'01   地下干路，向下读'),(2214,4086,teal,'02   林坡返站，向上读')]):
 off=392*col;T(off+42,139,title,19,c,True)
 for z in (-200,-180,-160,-140,-120,-100,-80):
  y=171+(z+202)*4
  line([(off+74,y),(off+186,y)],grid)
  T(off+67,y+4,str(z),11,muted,False,'end')
 for x in (-106,-96,-86):
  q=off+86+(x+106)*4
  line([(q,162),(q,659)],grid)
  T(q,681,str(x),11,muted,False,'middle')
 T(off+50,681,'X',12,muted)
 plot([loc(n,col)for n in range(lo,hi+1)],c,4)
 for n in ([719,1040,1250,1630] if not col else [2770,3175,3340,3612]):
  x,y=loc(n,col);a,b=loc(n-2,col);u,v=loc(n+2,col);r=math.atan2(v-b,u-a)
  line([(x-7*math.cos(r-.72),y-7*math.sin(r-.72)),(x,y),(x-7*math.cos(r+.72),y-7*math.sin(r+.72))],c,2.6)
def label(col,n,title,yy,c=None):
 x,y=loc(n,col);x1=211+392*col
 if not c:c=blue if not col else teal
 line([(x,y),(x1-28,yy+2),(x1-9,yy+2)],'#91a9b1',1.1)
 dot(x,y,c)
 T(x1,yy,title,15,c,True)
 T(x1,yy+21,f'第 {n} 步  ·  {d[n]:.2f} m',12,muted)
for n,title,y in [(294,'潮汐廊下车后',176),(573,'祭场前岔口',233),(874,'望台岔口',324),(1120,'沉星阶道下坡界',409),(1411,'沉星岔口',502),(1707,'东侧环线岔口',580),(1930,'矿梯甲板按 F',640)]:
 label(0,n,title,y)
for n,title,y in [(4086,'松岭南站站台',176),(3771,'横过既有轨线',239),(3403,'井口西侧',309),(3017,'触壁后向东绕行',420),(2619,'西折后沿坡走',510),(2477,'在障碍前向西折',572),(2214,'银松林站甲板',640)]:
 label(1,n,title,y,amber if n in (3771,3017,2477)else None)
T(828,139,'03   沿途脚下高度',19,ink,True)
def prof(i):return 866+d[i]*.88,272-p[i][1]*3.1
for hh in (-26,0,30):
 y=272-hh*3.1
 line([(865,y),(1150,y)],grid)
 T(855,y+4,str(hh),12,muted,False,'end')
for x in (0,100,200,300):
 xx=866+x*.88;T(xx,381,str(x),12,muted,False,'middle')
for a,b,c in [(294,1930,blue),(1930,2214,amber),(2214,4086,teal)]:
 plot([prof(i) for i in range(a,b+1)],c,3.8)
 dot(*prof(b),c,4.2)
T(990,222,'矿梯',13,amber,True,'end');T(990,241,'+18.90 m',13,amber,False,'end')
line([(993,240),(1009,260)],amber)
T(991,409,'横轴为累计路程，纵轴为 Y，单位为米',13,muted,False,'middle')
line([(828,430),(1154,430)],grid)
T(828,465,'04   高站操作与原车响应',19,ink,True)
for i,(n,title)in enumerate([('4110','点原地换向，保持制动'),('4133','换向完成，继续等 12 步'),('4145','点召唤潮汐矿车'),('4153','低站原车首次移动'),('4177','点紧急停车'),('4183','停在 1.892 米，保持到 4195')]):
 y=503+i*35
 T(830,y,n,15,teal,True);T(895,y,title,15,ink)
T(30,750,'图示为实测路线。橙色点标出绕障或横穿处，横穿时原车停在低站。未测行车中横穿，未测空车驶抵高站。',16,ink,True)
T(30,779,'站点旁标注从第 294 步起的累计三维距离。第 1930–2214 步为同一地点的垂直升降。逐步坐标和接地情况见随附数据表。',14,muted)
print('</g></svg>')
