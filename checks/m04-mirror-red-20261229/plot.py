"""Rebuild the top-down map using only the two redacted Web walks."""
from pathlib import Path
from html import escape
import json, math, sys
root=Path(__file__).resolve().parent
read=lambda label:json.loads((root/(label+'.json')).read_text())
a,d,m=read('approach'),read('desk'),read('touch')
def points(r,i,j):
    return [v['xyz'] for leg in r['path'][i:j] for v in leg]
def length(p):
    return sum(math.dist(a,b) for a,b in zip(p,p[1:]))
guide=[s['xyz'] for s in a['samples'][:a['approachPoints']]]
out=points(d,0,2)
back=points(d,2,4)
sea,ink,gray='#096862','#143947','#4b6870'
amber,coral='#946312','#b44029'
parts=[]
add=parts.append
def label(x,y,t,size=16,fill=ink,weight=400,anchor='start'):
    add(f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{weight}" text-anchor="{anchor}">{escape(str(t))}</text>')
def stroke(x1,y1,x2,y2,c,width=1):
    add(f'<path d="M{x1} {y1}L{x2} {y2}" fill="none" stroke="{c}" stroke-width="{width}"/>')
def coords(p):
    return (round(66+(p[0]+25)*31,2),round(124+(p[2]-70)*31,2))
def poly(ps,color,width,dash='none'):
    pts=' '.join('%s,%s'%coords(p) for p in ps)
    add(f'<polyline points="{pts}" stroke="{color}" fill="none" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="{dash}"/>')
def ring(p,r,c,border='none',w=0,dash='none'):
    x,y=coords(p)
    add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" stroke="{border}" stroke-width="{w}" stroke-dasharray="{dash}"/>')
columns=[888,987,1090]
def xyz(p,y):
    for x,v in zip(columns,p):label(x,y,f'{v:.2f}',18,ink,500,'end')
add('<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="792" viewBox="0 0 1152 792" role="img" aria-labelledby="title desc">')
add('<title id="title">镜月湖 · 朱鲤追霞实走</title><desc id="desc">从风语草原的小径下坡至东灯，往西灯观景放灯后返回。左图源自小径与键盘往返，右侧列出触控对照。</desc>')
add('<rect width="1152" height="792" fill="#fffdf6"/><g font-family="Noto Sans CJK SC,Microsoft YaHei,sans-serif">')
label(58,52,'镜月湖  ·  朱鲤追霞',32,ink,700)
label(60,87,'风语草原小径到湖岸　 /　地表 L0　 /　北 ↑',17,gray)
label(1090,53,'WindStars   /   M04',20,sea,600,'end')
label(1090,86,'原生 Web 脚点　·　单位为米',16,gray,400,'end')
add('<rect x="66" y="124" width="527" height="558" rx="10" fill="#e9f1e9"/>')
for i in range(-24,-8,2):
    x=coords([i,0,0])[0]
    stroke(x,124,x,682,'#cedcd4');label(x,706,i,14,gray,400,'middle')
for j in range(70,89,2):
    y=coords([0,0,j])[1]
    stroke(66,y,593,y,'#cedcd4');label(53,y+5,j,14,gray,400,'end')
label(49,112,'Z',14,ink,600)
label(600,706,'X',14,ink,600)
# Only the original trail's z>86 segment is highlighted.
ps=[[.55*(z-115)+3*math.sin((z-115)*.15),0,z] for z in [86.1+i*.085 for i in range(21)]]
poly(ps,'#e3cc9e',22)
for pos in [[-21.35,1.72,73.08],[-15.5,2,75.5]]:
    ring(pos,33.48,'none',sea,1.5,'5 5')
for p in [[-22.86,0,71.36],[-14.18,0,73.96]]:
    ring(p,8,'#f5b851','#8d5610',2)
for p,c,w,dash in [(guide,amber,5,'none'),(out,sea,6,'none'),(back,coral,4,'8 6')]:
    poly(p,c,w,dash)
    for pt in p: ring(pt,3.3,'#fffdf6',c,1.5)
for p,c in [(guide[0],amber),(out[0],sea),(d['west'],sea),(back[-1],coral)]:
    ring(p,6.6,c,'white',2)
label(156,163,'西灯',17,amber,600);label(453,251,'东灯',17,amber,600)
label(240,206,'停步望湖',17,sea,700)
label(246,231,'地图中选朱鲤',15,gray)
label(236,358,'沿原岸回到东灯',16,coral,700)
label(99,471,'沿粉树西侧下坡',18,amber,700)
label(99,503,'朝北走到花岸后向左转',16,gray)
label(99,596,'原有小径',19,amber,700)
label(99,627,'风语草原  ·  测试起点',16,gray)
gx,gy=coords(guide[0])
stroke(297,622,gx-18,gy,amber,1.5)
for i,(c,a,b) in enumerate([(amber,'进湖　W → A',length(guide)),(sea,'去西灯　A → W',length(out)),(coral,'回东灯　S → D',length(back))]):
    y=146+i*46
    stroke(650,y-6,686,y-6,c,4)
    label(701,y,a,18,c,600);label(1090,y,f'{b:.2f} m',19,c,600,'end')
stroke(650,264,1090,264,'#cad9d2')
label(650,300,'键盘实走',19,ink,700)
for x,k in zip(columns,'XYZ'):label(x,300,k,16,gray,600,'end')
for i,(k,p) in enumerate([('小径起点',guide[0]),('东灯出发',out[0]),('西灯放灯',d['west']),('东灯收录',back[-1])]):
    y=342+i*39
    label(650,y,k,17,gray);xyz(p,y)
stroke(650,487,1090,487,'#cad9d2')
label(650,526,'触控复走',19,ink,700);label(1090,526,'844 × 390',16,gray,500,'end')
for i,(k,p) in enumerate([('东灯出发',m['east']),('西灯放灯',m['west']),('东灯收录',m['notices']['return']['p'])]):
    y=568+i*38
    label(650,y,k,17,gray);xyz(p,y)
ml=length(points(m,0,2))+length(points(m,2,4))
label(650,695,'湖畔往返',17,sea,600)
label(1090,695,'键盘 %.2f m　 /　触控 %.2f m'%(length(out)+length(back),ml),17,sea,600,'end')
stroke(60,727,1092,727,'#cad9d2')
label(60,762,'里程取三维采样折线。左图为 XZ 投影，虚圆为停步范围，金点为灯座。进湖与两次东灯往返分局实测。',16,gray)
add('</g></svg>')
result='\n'.join(parts)+'\n'
if '--check' in sys.argv:assert result==(root/'route.svg').read_text()
else:(root/'route.svg').write_text(result)
