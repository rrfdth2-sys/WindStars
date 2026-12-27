"""Offline plot of actual XYZ, pinned reference geometry and the native Rapier survey."""
from verify66 import *
from html import escape
B=BASE
r,m=readrun(B/'one');v,m3=readrun(B/'three')
a=load(B/'audit.json');q=load(B/'clearance.json');old=load(B/'baseline62.json')['steps']['forward']
_,s=survey(B/'one');geo=q['overview']
R=r[47:3001];F=r[3048:5993];V=v[47:3004]
def series(t):
 p=[u['p']for u in t];return [0]+list(itertools.accumulate(math.dist(i,j) for i,j in zip(p,p[1:])))
df=series(F);dr=series(R)
navy='#173446';muted='#4e6573';pale='#dae5e7';green='#017a70';gold='#bd641a';blue='#28589e';red='#ae3947';bg='#f4f7f5'
svg=['<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" viewBox="0 0 1560 1240" width="1560" height="1240" role="img" aria-labelledby="t d">',
 '<title id="t">银岭客车安全位到松岭南站 · 实测步行图</title>',
 '<desc id="d">M02-63 既有场地坐标。第一轮正向 107.937 米，离地一物理步。反向 107.988 米，无离地。右侧展示真实 2.5 厘米网格与旧离地点。下方为向松岭南站行走时的实测高度。</desc>',
 '<style>text{font-family:"Noto Sans CJK SC","Microsoft YaHei",sans-serif} .mono{font-family:"DejaVu Sans Mono",monospace} .label{paint-order:stroke;stroke:#fff;stroke-width:5;stroke-linejoin:round}</style>']
emit=svg.append
def text(x,y,w,size=18,color=navy,bold=False,at='start',cls=''):
 emit(f'<text x="{x:.1f}" y="{y:.1f}" fill="{color}" font-size="{size}" font-weight="{700 if bold else 400}" text-anchor="{at}" class="{cls}">{escape(str(w))}</text>')
def box(x,y,w,h,c,rr=0,line='none'):
 emit(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" rx="{rr}" stroke="{line}"/>')
def path(p,c,w=2,dash='',fill='none',close=False,attrs=''):
 if not p:return
 d='M'+' '.join(f'{x:.2f},{y:.2f}'for x,y in p)+('Z'if close else '')
 dash=f'stroke-dasharray="{dash}"' if dash else ''
 emit(f'<path d="{d}" fill="{fill}" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round" {dash} {attrs}/>')
def circ(x,y,c,R=5,edge='white',sw=2):
 emit(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{R}" fill="{c}" stroke="{edge}" stroke-width="{sw}"/>')
def clip(k,x,y,w,h):
 emit(f'<defs><clipPath id="{k}"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8"/></clipPath></defs><g clip-path="url(#{k})">')
def thin(p,t=.7):
 a=[p[0]]
 for e in p[1:-1]:
  if math.dist(e,a[-1])>t:a.append(e)
 return a+[p[-1]]
def mark(P,Pt,id,dx,dy,c=navy):
 x,y=P(Pt);circ(x,y,c,6)
 path([(x,y),(x+dx*.74,y+dy*.85)],c,1.25)
 text(x+dx,y+dy+5,id,17,c,True,'start'if dx>0 else'end','label')
def arrow(a,b,c,size=10):
 x,y=b;dx,dy=x-a[0],y-a[1];l=math.hypot(dx,dy);dx*=size/l;dy*=size/l
 path([(x-dx-dy*.55,y-dy+dx*.55),(x,y),(x-dx+dy*.55,y-dy-dx*.55)],c,3)
box(0,0,1560,1240,bg);box(0,0,1560,132,navy)
text(50,42,'WINDSTARS   /   M02-66     •     2026.12.27',18,'#b1ddd6',True,cls='mono')
text(48,99,'银岭客车安全位  →  松岭南站',39,'white',True)
text(1507,52,'既有地表 · 原生 60 Hz 实测',21,'white',True,'end')
text(1507,96,'正向 107.937 m  /  离地 1 步      反向 107.988 m  /  离地 0 步',19,'#d2eae9',False,'end')
box(36,158,711,762,'white',18,pale);box(772,158,752,762,'white',18,pale)
text(64,204,'01   同一角色往返',24,navy,True);text(720,202,'世界坐标   X / Z（米）',16,muted,False,'end')
def main(p):return 113+(p[0]+98)*11.8,247+(p[2]+230)*11.8
box(113,247,566.4,590,'#f0f6f4',8)
clip('overview',113,247,566.4,590)
for z in range(-230,-179,5):
 y=main([0,0,z])[1];path([(113,y),(679.4,y)],'#dde9e6',1)
for x in range(-95,-49,5):
 u=main([x,0,0])[0];path([(u,247),(u,837)],'#dde9e6',1)
for k in ('common','surface','store','mineStore','high','silver'):
 p=[main(t)for t in geo[k]]
 path(p,'#b6c2c8',5);path(p,'#f0f6f4',2)
for k in ('platform','apr'):
 path([main(t)for t in geo[k]],'#b8b293',1.4,fill='#e5dfc5',close=True)
pf=thin([main(t['p']) for t in F],1.55);pr=thin([main(t['p'])for t in R],1.55)
path(pr,'white',8);path(pr,blue,4,'8 4');path(pf,'white',6);path(pf,green,3.6)
path(pr,blue,1.8,'5 5')
for i in (238,650,1590,2060,2630):
 arrow(main(F[i-5]['p']),main(F[i]['p']),green,10)
emit('</g>')
for z in range(-230,-179,10):
 y=main([0,0,z])[1];text(101,y+5,z,14,muted,False,'end','mono')
for x in range(-95,-49,10):
 u=main([x,0,0])[0];text(u,859,x,14,muted,False,'middle','mono')
text(136,278,'北',17,muted,True);path([(144,320),(144,290)],muted,2);arrow((144,320),(144,290),muted)
path([(531,809),(649,809)],navy,2);path([(531,803),(531,815)],navy,2);path([(649,803),(649,815)],navy,2)
text(590,797,'10 m',15,navy,True,'middle')
for n,tag,dx,dy,c in [(3049,'银岭安全位',-22,38,green),(3251,'坡脚',16,26,muted),(3957,'绕过车场北端',-82,-16,navy),(4917,'外侧高地',-16,-30,navy),(5488,'东侧角点 ↗',46,25,gold),(5993,'松岭南站',18,-31,green)]:
 mark(main,r[n-1]['p'],tag,dx,dy,c)
text(539,472,'车场',15,muted,False,'middle','label')
for x,c,l,ds in [(67,green,'正向',''),(204,blue,'反向','5 4'),(337,'#96a5ad','既有轨道参考线',''),(556,'#b8b293','站台与步道','')]:
 path([(x,891),(x+28,891)],c,3.2,ds);text(x+37,897,l,16,muted)
text(801,204,'02   靠步道东侧角点通过',24,navy,True);text(1494,202,'2.5 cm 网格 · 局部放大',16,muted,False,'end')
# True horizontal metres. Each of the square survey samples occupies 6.5 px.
def zoom(p):return 846+(p[0]+86.55)*260,247+(p[2]+185)*260
zx,zy,zw,zh=846,247,637,429
clip('detail',zx,zy,zw,zh)
palette=['#dce7ee','#d9edeb','#e1efde','#eff0d4','#f7e9cd','#f5dfc1','#e2c8ab','#f4bec0']
def pattern(i,j):
 y,ny,shape,block,wet,g=s[i,j]
 return 7 if block else min(6,max(0,int((y-29.385)/.035)))
bins=collections.defaultdict(list)
for j in range(32,99):
 for k,group in itertools.groupby(range(38,137),lambda i:pattern(i,j)):
  cells=list(group);x=zx+(cells[0]-38)*6.5-3.25;y=zy+(j-32)*6.5-3.25;w=6.5*len(cells)
  bins[k].append(f'M{x},{y}h{w+.3}v6.8h{-w-.3}Z')
for k,shapes in bins.items():emit('<path fill="'+palette[k]+'" d="'+''.join(shapes)+'"/>')
for x in [-86.5,-86,-85.5,-85,-84.5]:
 u=zoom([x,0,0])[0];path([(u,zy),(u,zy+zh)],'#ffffff',1.15)
for z in [-185,-184.5,-184,-183.5]:
 y=zoom([0,0,z])[1];path([(zx,y),(zx+zw,y)],'#ffffff',1.15)
path([zoom(t) for t in geo['apr']],'#807034',2,'5 4',close=True)
path([zoom(t[1:])for t in old['localTrack']],red,2.5,'5 6')
for t,c,ds in [(R[295:650],blue,'6 4'),(F[2250:2610],green,''),(V[2270:2620],gold,'10 6')]:
 path(thin([zoom(p['p']) for p in t],1.6),c,3.2,ds)
for i in [2455,2386]:
 arrow(zoom(F[i-3]['p']),zoom(F[i]['p']),green,13)
emit('</g>')
for x in [-86.5,-86,-85.5,-85,-84.5]:
 u=zoom([x,0,0])[0];text(u,699,x,14,muted,False,'middle','mono')
for z in [-185,-184.5,-184,-183.5]:
 y=zoom([0,0,z])[1];text(838,y+4,z,14,muted,False,'end','mono')
mark(zoom,old['example']['p'],'旧停点  6642',-46,48,red)
mark(zoom,r[5487]['p'],'新路线 · 第 5488 步判离地',58,-71,green)
mark(zoom,r[5448]['p'],'转向处',-41,41,green)
text(871,287,'原步道内侧',17,navy,True,cls='label')
text(1419,277,'外坡地形',17,navy,True,'end','label')
for x,c,l,ds in [(802,green,'正向',''),(926,blue,'反向','5 4'),(1051,gold,'换角复核','8 4'),(1236,red,'旧路线','5 5'),(1384,'#807034','步道边','5 4')]:
 path([(x,733),(x+26,733)],c,3.2,ds);text(x+34,739,l,16,muted)
text(803,788,'绕开旧停点，沿较低的东侧角点连续走入原步道。',20,navy,True)
text(803,827,'相邻测点高差 5.21 cm。红色区域表示静态测绘姿态下胶囊有重叠。',17,muted)
text(803,857,'其余底色按实测高度分组，蓝低黄高。转向点与离地点均来自实走轨迹。',17,muted)
text(803,889,'正向一次判离地持续 16.7 ms，至恢复接地最大下降 1.02 mm。',17,green,True)
box(36,938,1488,255,'white',18,pale)
text(64,979,'03   正向实走高程',23,navy,True)
text(1490,978,'X 轴为累计三维步行距离（米）   /   Y 轴为世界脚点高度（米）',16,muted,False,'end')
def elev(s,y):return 113+s*12.4,1142-(y-25)*14
for y in [26,28,30,32,34]:
 cy=elev(0,y)[1];path([(113,cy),(1453,cy)],'#dce5e5',1);text(99,cy+5,y,14,muted,False,'end','mono')
for x in [0,20,40,60,80,100,107.937]:
 cx=elev(x,0)[0];path([(cx,1000),(cx,1145)],'#e4eceb',1)
 text(cx,1171,x,14,muted,False,'middle','mono')
z=thin([elev(d,t['y'])for d,t in zip(df,F)],1.6)
path([elev(0,25)]+z+[elev(df[-1],25)],'none',0,fill='#dff2ee',close=True)
path(z,green,3)
for n,l,dx,dy,c in [(3049,'银岭',12,-19,green),(3957,'北端低处',10,-34,navy),(4917,'外侧高地',30,33,navy),(5488,'外坡接缝',-18,-30,gold),(5993,'松岭南',-7,-23,green)]:
 u=n-3049;pt=elev(df[u],F[u]['y']);x,y=pt;circ(x,y,c,5)
 text(x+dx,y+dy,l,16,c,True,'start'if dx>0 else'end','label')
text(47,1224,'M02-63 地图   ·   合成站位恢复后仅方向输入   ·   不含初始 48 步与终点 48 步静置   ·   车辆静止   ·   未新建道路或轨道',16,muted)
text(1510,1224,'实测示意图  /  非游戏截图',16,muted,False,'end')
emit('</svg>')
(B/'route.svg').write_text('\n'.join(svg)+'\n')
