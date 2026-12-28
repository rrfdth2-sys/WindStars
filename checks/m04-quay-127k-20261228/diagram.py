"""Draw plan views directly from the candidate's foot samples. No generated terrain."""
import csv,gzip,json,math
from pathlib import Path
from xml.sax.saxutils import escape
base=Path(__file__).resolve().parent
with gzip.open(base/'tea-xyz.csv.gz','rt') as f:rows=list(csv.DictReader(f))[23:]
R=json.loads((base/'report.json').read_bytes())
assert R['candidate']['ticks']==len(rows)+23
out=['''<svg xmlns="http://www.w3.org/2000/svg" width="1160" height="684" viewBox="0 0 1160 684">
<title>流灯茶棚 · 实走路线</title>
<desc>东侧下坡，正门入棚，向西找星，回程走大石西侧。两图共用 60 Hz 人物脚点。左边放大镇口，右边显示草原至茶棚全程。</desc>
<style>text{font:16px "Noto Sans CJK SC","Microsoft Yahei",sans-serif;fill:#e8edf3}.small{font-size:14px;fill:#afc0ce}.head{font-size:23px;font-weight:bold;fill:#fde6bc}.big{font-size:26px;font-weight:bold}.gold{fill:#f5cf82}.leaf{fill:#75edd6}.pale{fill:#f0c2ff}</style>
<rect width="1160" height="684" fill="#101e30"/><rect x="16" y="76" width="560" height="586" rx="14" fill="#182f42"/><rect x="590" y="76" width="552" height="586" rx="14" fill="#182f42"/>
<defs><clipPath id="zoom"><rect x="199" y="127" width="367" height="522"/></clipPath></defs>''']
def label(x,y,t,c='',a='start'):
 out.append(f'<text class="{c}" x="{x}" y="{y}" text-anchor="{a}">{escape(t)}</text>')
def ln(x,y,X,Y,color='#73919f',w=1):
 out.append(f'<path d="M{x} {y}L{X} {Y}" stroke="{color}" stroke-width="{w}"/>')
def dot(x,y,r,c,edge='#142737'):
 out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r:.2f}" stroke="{edge}" stroke-width="1.8" fill="{c}"/>')
def road(fn,width):
 for lo,hi,c,dash in [(24,825,'#77dfd4',''),(824,1114,'#f0c2ff',''),(1113,2026,'#f6ca7d','9 5')]:
  pts=' '.join('%.2f,%.2f'%fn(float(q['x']),float(q['z'])) for q in rows if lo<=int(q['n'])<=hi)
  out.append(f'<polyline points="{pts}" fill="none" stroke="{c}" stroke-width="{width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="{dash or "none"}"/>')
label(34,48,'流灯茶棚   /   紫藤寻星','big')
label(1125,46,'L0    ·    北 ↑   −Z      东 →  +X      |      60 Hz 脚点俯视','small','end')
label(39,113,'01   镇口与灯巷','head')
label(549,112,'局部放大','small','end')
label(614,113,'02   回到风语草原','head')
label(1117,112,'%.3f m'%R['candidate']['total'],'gold','end')
z=lambda x,y:(210+(x-31)*21,136+(y-78)*21)
full=lambda x,y:(646+x*9.9,169+(y-78)*9.9)
for x in (32,36,40,44):
 u,v=z(x,78);ln(u,130,u,640,'#29465b')
for y in (80,85,90,95,100):
 u,v=z(31,y);ln(205,v,558,v,'#29465b')
out.append('<g clip-path="url(#zoom)">')
for x in (34.8,41.2):
 for y in (77,80,83,86):dot(*z(x,y),6,'#f77058')
for x in (42,46):
 for y in (83.35,86.65):dot(*z(x,y),6,'#be8b66')
u,v=z(44,83.62)
ln(u-37,v,u+37,v,'#ad775d',13)
for j in range(-2,3):dot(u+j*11.55,v,4.5,'#7addc5' if j%2 else '#ffecde')
dot(*z(38.50286,95.91894),2.332648*21,'#3f5462','#8298a5')
road(z,4)
star=R['candidate']['ledger'][0]['centre']
u,v=z(star[0],star[2])
sp=' '.join('%.2f,%.2f'%(u+math.sin(i*math.pi/5)*(13 if i%2==0 else 5.6),v-math.cos(i*math.pi/5)*(13 if i%2==0 else 5.6)) for i in range(10))
out.append(f'<polygon points="{sp}" fill="#ffe997"/>')
dot(*z(42.37432,90.178),7,'#a487fb','#f4daff')
x,y=z(37.92359,98.4995)
for j in (-1,1):ln(x-6,y-6*j,x+6,y+6*j,'#ff917d',3)
out.append('</g>')
for txt,detail,i,j,h in [('第三盏红灯','原星光 004',34,80.38,178),('茶案','白 · 青 · 白 · 青 · 白',44,83.62,232),('向西穿出','从两根柱子之间走',42,85.56,298),('檐下紫藤','在花丛间看向茶案',42.37,90.18,376),('大石西侧','返程向南绕行',33.7,95,480),('直行触壁','已弃用这条走法',37.92,98.5,569)]:
 u,v=z(i,j)
 label(38,h,txt,'gold' if h==178 else '')
 label(38,h+23,detail,'small')
 ln(182,h-4,u-10,v,'#66859a')
label(368,517,'大石','small','middle')
label(472,493,'↑ 去程','leaf')
label(246,539,'↓','gold')
ln(39,631,144,631,'#a7bbc8',3)
label(92,620,'5 m','small','middle')
for x in (0,10,20,30,40):
 u,v=full(x,78);ln(u,164,u,556,'#29465b')
 label(u,582,str(x),'small','middle')
for y in (80,90,100,110):
 u,v=full(0,y);ln(642,v,1112,v,'#29465b')
 label(632,v+5,str(y),'small','end')
u,v=full(30.65,77.9)
out.append(f'<rect x="{u}" y="{v}" width="168" height="244" rx="5" fill="none" stroke="#a7acc3" stroke-dasharray="4 5"/>')
dot(*full(38.50286,95.91894),2.332648*9.9,'#435866','#8298a5')
road(full,3)
for n,c in [(24,'#fef0c7'),(751,'#ca9af5'),(1101,'#ffcf76')]:
 row=rows[n-24];dot(*full(float(row['x']),float(row['z'])),5.5,c)
label(932,192,'流灯古镇','pale','end')
label(666,513,'风语草原')
label(666,490,'起终点','small')
label(827,445,'缓坡')
label(855,232,'灯下拾星 →','gold')
label(1044,327,'看茶案','pale','end')
for x,c,t in [(632,'#77dfd4','看茶案'),(799,'#f0c2ff','穿棚寻星'),(972,'#f6ca7d','返回草原')]:
 ln(x,624,x+34,624,c,4);label(x+44,630,t)
out.append('</svg>')
(base/'route.svg').write_text('\n'.join(out)+'\n')
