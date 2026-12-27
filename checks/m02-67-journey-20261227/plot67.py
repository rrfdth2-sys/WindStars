"""Plan views use equal scale X/Z. World Y and line distance are independent traces."""
from measure67 import *
from xml.etree import ElementTree as ET
from html import escape
def svg(rows,a,m):
 n=len(rows);assert a['ticks']==n and a['project']==m['projectionsSha256']
 dark='#102e42';grey='#506879';green='#007c72';gold='#b66812';blue='#3162b2';red='#b84232';lineColor='#d8e3e5'
 out=['<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1120" viewBox="0 0 1440 1120" role="img" aria-labelledby="title desc">',
  '<title id="title">银岭至潮汐廊 · 同一原生会话实测</title>',
  '<desc id="desc">左图是角色脚点与银岭客车，右图是潮汐矿车实体。两图分别等比投影。下方按同一固定步标出实际沿轨坐标、角色与车辆世界高度。只画至已核实末步。</desc>',
  '<rect width="1440" height="1120" fill="#f2f6f6"/>','<g font-family="Noto Sans CJK SC,Microsoft YaHei,sans-serif">']
 emit=out.append
 def txt(x,y,s,size=17,c=dark,align='start',w=400):
  emit(f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" text-anchor="{align}" font-weight="{w}" fill="{c}">{escape(str(s))}</text>')
 def line(x1,y1,x2,y2,c=lineColor,w=1,dash=''):
  dash=f' stroke-dasharray="{dash}"'if dash else ''
  emit(f'<path d="M{x1:.1f},{y1:.1f}L{x2:.1f},{y2:.1f}" stroke="{c}" stroke-width="{w}"{dash}/>')
 def box(x,y,width,height,col='#fff',r=18):
  emit(f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="{r}" fill="{col}"/>')
 def dot(x,y,c,r=6,stroke=2):
  emit(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r}" fill="{c}" stroke="white" stroke-width="{stroke}"/>')
 def trace(points,c,w=4,dashed=False):
  if len(points)<2:return
  keep={0,len(points)-1};stack=[(0,len(points)-1)]
  while stack:
   i,j=stack.pop()
   if j<=i+1:continue
   x,y=points[i];dx,dy=points[j][0]-x,points[j][1]-y;L=math.hypot(dx,dy)
   if L<1e-6:err,t=max((math.dist((x,y),points[k]),k)for k in range(i+1,j))
   else:
    def errDist(z):
     a,b=z[0]-x,z[1]-y;u=(a*dx+b*dy)/L**2
     return math.hypot(a,b)if u<=0 else math.hypot(a-dx,b-dy)if u>=1 else abs(a*dy-b*dx)/L
    err,t=max((errDist(points[k]),k)for k in range(i+1,j))
   if err>.24:keep.add(t);stack.extend([(i,t),(t,j)])
  pts=' '.join('%.2f,%.2f'%points[k]for k in sorted(keep))
  dash=' stroke-dasharray="7 6"' if dashed else ''
  emit(f'<polyline points="{pts}" stroke="{c}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"{dash}/>')
 def grid(x0,z0,pts):
  width,height=568,386
  xs=[p[0] for p in pts];zs=[p[2]for p in pts]
  s=min(width/(max(xs)-min(xs)+6),height/(max(zs)-min(zs)+6))
  xm=(max(xs)+min(xs))/2;zm=(max(zs)+min(zs))/2
  X=lambda x:x0+width/2+s*(x-xm);Z=lambda z:z0+height/2+s*(z-zm)
  box(x0,z0,width,height,'#f5f9fa',5)
  inc=10 if s<9 else 5
  for v in range(-300,0,inc):
   x=X(v);z=Z(v)
   if x0+4<=x<=x0+width-4:line(x,z0,x,z0+height);txt(x,z0+height+22,v,14,grey,'middle')
   if z0+4<=z<=z0+height-4:line(x0,z,x0+width,z);txt(x0-8,z+5,v,14,grey,'end')
  txt(x0-16,z0-8,'Z',14,grey,'end',600);txt(x0+width+13,z0+height+22,'X',14,grey,'start',600)
  return lambda p:(X(p[0]),Z(p[2]))
 def badge(pos,k,c):
  x,y=pos;dot(x,y,c,12,2.5);txt(x,y+5,k,14,'white','middle',700)
 def key(x,y,c,label):
  line(x,y-6,x+27,y-6,c,4);txt(x+36,y,label,16,c,'start',600)
 box(0,0,1440,114,dark,0)
 txt(44,49,'银岭至潮汐廊  /  联运实测',32,'white','start',700)
 txt(45,87,'M02-67     ·     准确 M02-63     ·     原生物理 60 Hz     ·     世界坐标以米计，北向为 −Z',18,'#c1d6dc')
 txt(1394,49,f'第 {n:,} 步',28,'white','end',700)
 state='已在潮汐廊安全下车'if a['fullJourney']else '固定步间暂停  ·  全线待验'if a['kind']=='suspended'else '已核实记录  ·  全线待验'
 txt(1394,86,state,18,'#ffdd9b','end',600)
 box(32,137,677,572);box(729,137,679,572)
 txt(58,176,'01   银岭客车与地面换乘',23,dark,'start',700)
 txt(756,176,'02   潮汐矿车实体轨迹',23,dark,'start',700)
 key(58,209,green,'角色步行');key(203,209,gold,'客车往返');key(350,209,red,'角点离地 1 步')
 key(756,209,blue,'空车召回')
 if a['mounted']:key(911,209,gold,'载人反向')
 txt(1375,209,'两图各自等比',15,grey,'end')
 av=[q['p']for q in rows[:7134]];cb=[coach(q)for q in rows[:4141]if coach(q)]
 f=grid(102,235,av+cb)
 trace([f(p)for p in cb],gold,6)
 trace([f(p)for p in av[:1558]],green,3.8)
 trace([f(p)for p in av[3812:]],green,4.5)
 for i,lab,col in [(24,1,green),(666,2,gold),(2685,3,gold),(5253,4,green),(6010,5,green),(6581,6,red),(7086,7,green)]:
  badge(f(av[i-1]),lab,col)
 txt(57,674,'1 起点　2 银岭泊位　3 东端　4 车场北侧　5 高地',16,grey)
 txt(57,697,'6 步道东角　7 松岭南站　　　安全位起步行 %.3f 米'%a['walk']['transfer']['metres'],16,grey)
 vehicle=[q for q in rows if q['n']>=7134 and body(q)]
 g=grid(800,235,[body(q)for q in vehicle])
 trace([g(body(q))for q in vehicle if not q['post']],blue,5.5)
 if any(q['post']for q in vehicle):trace([g(body(q))for q in vehicle if q['post']],gold,3.4,True)
 badge(g(body(vehicle[0])),'A',blue)
 if a['tide']['up']['moving']:badge(g(body(rows[a['tide']['up']['ranges'][0][0]-1])),'B',dark)
 if n>=17405:badge(g(body(rows[17404])),'C',green)
 last=g(body(rows[-1]))
 overlap=any(math.dist(last,g(body(rows[i])))<21 for i in [7133,9248,17404] if i<n)
 if overlap:emit(f'<circle cx="{last[0]:.2f}" cy="{last[1]:.2f}" r="15.2" fill="none" stroke="{red}" stroke-width="3"/>')
 else:dot(*last,red,6.6)
 txt(755,674,'A 潮汐廊原泊位　'+('B 升降井　' if a['tide']['up']['moving']else '')+('C 松岭南　'if n>=17405 else '')+('红圈为实测末位' if overlap else '红点为实测末位'),16,grey)
 txt(755,697,'车体末位 XYZ　'+' / '.join(f'{q:.3f}'for q in body(rows[-1])),16,grey)
 box(32,729,1376,350)
 txt(58,769,'03   同一时间轴上的沿轨坐标与高程',22,dark,'start',700)
 key(801,770,blue,'矿车沿轨 s');key(986,770,green,'角色脚点 Y');key(1173,770,gold,'矿车车体 Y')
 X=lambda k:139+1210*(k-1)/(n-1)
 Y=lambda v:907-97*v/135
 H=lambda v:1031-102*(v+30)/67
 for v in [0,36.083307585810985,90,131.10034580084422]:
  line(139,Y(v),1349,Y(v));txt(122,Y(v)+5,f'{v:.2f}',14,grey,'end')
 for v in [-25,0,30]:
  line(139,H(v),1349,H(v));txt(122,H(v)+5,v,14,grey,'end')
 txt(59,813,'s',16,blue,'start',700);txt(59,944,'Y',16,grey,'start',700)
 ticks=[1,1588,3783,7134,9249,12267,15837,17449]
 for pair in a['tide']['down']['ranges']:ticks+=pair
 selected=[1]
 for k in sorted(set(ticks)):
  if 1<k<n and X(k)-X(selected[-1])>=62 and X(n)-X(k)>=62:selected.append(k)
 for k in selected+[n]:
  line(X(k),804,X(k),1037,'#bdd1d7',1,'4 5');txt(X(k),1059,f'{k:,}',15,grey,'middle')
 trace([(X(q['n']),Y(q['t']['train'][0]))for q in rows],blue,3.7)
 trace([(X(q['n']),H(q['p'][1]))for q in rows],green,3.4)
 trace([(X(q['n']),H(body(q)[1]))for q in rows if body(q)],gold,3,True)
 txt(45,1106,'横轴为固定步号。只绘本会话已核实的采样。高程取世界 Y，升降量由井台逐步位移独立累计。',16,grey)
 txt(1392,1106,'会话  '+m['session']['id'][:8],16,grey,'end')
 emit('</g></svg>')
 s='\n'.join(out)+'\n';ET.fromstring(s);return s
if __name__=='__main__':
 d=Path(sys.argv[1])if len(sys.argv)>1 else here
 rows,m,e=evidence(d/'raw')
 (d/'route.svg').write_text(svg(rows,read(d/'audit.json'),m))
