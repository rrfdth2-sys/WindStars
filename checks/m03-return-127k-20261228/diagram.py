"""Draw a downsampled evidence diagram. No exported terrain or game artwork."""
from pathlib import Path
import sys,csv,gzip,math,json,hashlib
here=Path(__file__).resolve().parent
old=here.parent/'m02-75-k-walk-20261228'/'surface.csv'
geom=Path(sys.argv[1])
assert hashlib.sha256(geom.read_bytes()).hexdigest()=='6028ccebc6f9e1dbfc05536427772ccee6387a99187b6725cddc20bd15840cf6'
assert hashlib.sha256(old.read_bytes()).hexdigest()=='f665b444ae602a8b62ae8896e0e90da14ef3187cb12e91f885314d725efe7bae'
with old.open() as f:before=[(float(r['x']),float(r['z'])) for r in csv.DictReader(f) if int(r['n'])>=2289]
with gzip.open(here/'hud.csv.gz','rt') as f:after=[(float(r['x']),float(r['z'])) for r in csv.DictReader(f) if int(r['n'])>=24]
g=json.loads(geom.read_bytes())
navy='#173748';green='#007a66';red='#ae4528';grey='#697d91'
print('<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="838" viewBox="0 0 1100 838" role="img"><title>银松林站到松岭南站 · 实走投影</title><desc>左图从下往上沿东坡走，右图从右边到上边绕车场，再向左下折回站坪。</desc><rect width="1100" height="838" fill="#f8faf8"/><g font-family="Noto Sans CJK SC,Microsoft YaHei,sans-serif">')
def text(x,y,v,c=navy,s=16,b='normal',anchor='start'):
 print(f'<text x="{x}" y="{y}" font-size="{s}" font-weight="{b}" text-anchor="{anchor}" fill="{c}">{v}</text>')
def line(x1,y1,x2,y2,c=navy,w=1):
 print(f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{c}" stroke-width="{w}" fill="none"/>')
text(33,40,'银松林站 → 松岭南站',navy,27,'bold')
for x,c,name in [(408,green,'东坡实走'),(604,red,'75 旧路'),(782,grey,'既有轨线投影')]:
 line(x,33,x+33,33,c,4);text(x+43,39,name,c,16,'bold')
for i,x0,z0,ox,oy,k,w,h in [(1,-116,-239,33,103,4.2,330,651),(2,-104,-239,402,103,10.5,665,651)]:
 def xy(pt):return (round(ox+(pt[0]-x0)*k,1),round(oy+(pt[1]-z0)*k,1))
 def route(v,c,b,step,dash=''):
  keep=[v[0]]
  for pt in v[1:-1]:
   if math.dist(pt,keep[-1])>step:keep.append(pt)
  keep.append(v[-1]);a=' '.join('%g,%g'%xy(pt) for pt in keep)
  print(f'<polyline points="{a}" stroke="{c}" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke-width="{b}" {dash}/>')
 def mark(pt,c,tx,ty,n):
  x,y=xy(pt);line(x,y,tx-5 if x<tx else tx+5,ty-6,c,1.5)
  print(f'<circle cx="{x}" cy="{y}" r="5.4" fill="{c}" stroke="#fff" stroke-width="2"/>')
  text(tx,ty,n,c,15,'bold','start' if x<tx else 'end')
 text(ox,81,'01   林坡全段' if i==1 else '02   车场北端与站坪',navy,19,'bold')
 text(ox+w,81,'北 ↑',navy,16,'bold','end')
 print(f'<clipPath id="view{i}"><rect x="{ox}" y="{oy}" width="{w}" height="{h}"/></clipPath><g clip-path="url(#view{i})"><rect x="{ox}" y="{oy}" width="{w}" height="{h}" fill="#eaf1ed"/>')
 for x in range(-110,-35,10):
  a=xy((x,0))[0];line(a,oy,a,oy+h,'#d9e5e0')
 for z in range(-230,-80,10):
  a=xy((0,z))[1];line(ox,a,ox+w,a,'#d9e5e0')
 for name in ['apr','platform']:
  v=g[name]
  pts=' '.join('%g,%g'%xy(t[::2]) for t in [r[0] for r in v]+[r[1] for r in reversed(v)])
  print(f'<polygon points="{pts}" stroke="#c59853" stroke-width="1.4" fill="#f6daa8"/>')
 for name,v in g['paths'].items():
  route([pt[::2] for pt in v['v']],grey,1.6 if i==1 else 3,.8)
 route(before,red,2.7,.6,'stroke-dasharray="5 5"')
 route(after,'#ffffff',7,.35)
 route(after,green,3.9,.35)
 print('</g>')
 if i==1:
  mark(after[0],green,173,731,'银松林站')
  mark(before[3017-2289],red,120,555,'旧路触壁')
  mark((-56.4,-177.9),green,259,403,'孤树西侧')
  mark((-69.6,-104),green,215,635,'绕过双岩')
  mark(after[-1],green,104,255,'松岭南站')
  line(52,126,136,126,navy,3);text(52,148,'20 m',navy,14)
 else:
  mark((-51,-230.5),green,912,161,'轨端外西折')
  mark((-69,-220),green,725,258,'双石东侧')
  mark((-82.7,-206.1),green,580,403,'翻过坡脊')
  mark(after[-1],green,462,522,'到站')
  mark((-84.53,-182.85),green,575,686,'站坪入口')
  mark((-86.2454,-181.3746),red,699,739,'旧路横穿处')
  line(426,126,531,126,navy,3);text(426,148,'10 m',navy,14)
text(33,793,'从左图下方出发，绕到右图上方，再沿坡脊回到站坪。橙色虚线仅用于复核旧路。',navy,17,'bold')
text(33,820,'世界坐标 X 向右，Z 向下。浅黄为既有站坪和站台。仅示脚下轨迹与轨线投影，未测行车净空。',grey,15)
print('</g></svg>')
