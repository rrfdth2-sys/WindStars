"""Regenerate this run's Silver-to-South directions from the first 6000 physics solves."""
import math,json,hashlib,lzma
from pathlib import Path
base=Path(__file__).resolve().parent
raw=b''.join(lzma.decompress((base/f'physics-{i}.jsonl.xz').read_bytes())for i in ['010','011','020','021'])
assert hashlib.sha256(raw).hexdigest()=='1a6e2f9a4493a9075ef7140b7d6fd56dda38b64df060d66f07bb465aedc5005f'
steps=list(map(json.loads,raw.splitlines()))
assert [v['n']for v in steps]==list(range(1,6001))
q={v['n']:v['p'][::2] for v in steps}
cuts=[2851,3199,4099,5335]
def metres(i,j):return sum(math.dist(q[n-1],q[n])for n in range(i+1,j+1))
seg=[dict(xz=metres(a,b))for a,b in zip(cuts,cuts[1:])]
assert all(v['ground']and not v['busy']and not v['wet']for v in steps[2850:5335])
def pt(n):
 x,z=q[n]
 return 86+(x+95)*10,150+(z+230)*10
def thin(i,j):
 # Within 0.025 horizontal metres of each stroke. Distance totals always use every solve.
 ax,ay=pt(i);bx,by=pt(j)
 vx=bx-ax;vy=by-ay
 def delta(n):
  x,y=pt(n)
  t=max(0,min(1,((x-ax)*vx+(y-ay)*vy)/max(1e-9,vx*vx+vy*vy)))
  return math.hypot(x-ax-t*vx,y-ay-t*vy)
 d,k=max(((delta(n),n)for n in range(i+1,j)),default=(0,i))
 return thin(i,k)[:-1]+thin(k,j)if d>.25 else [i,j]
ink='#172f3b'; muted='#425c65'; colors=['#a14c18','#08736e','#08736e']

def rect(x,y,w,h,col,r=14):
 print(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{col}"/>')
print('<svg xmlns="http://www.w3.org/2000/svg" width="1130" height="780" viewBox="0 0 1130 780" role="img" aria-labelledby="title desc">')
print('<title id="title">银岭站台回松岭南站的步行路线</title>')
print('<desc id="desc">左侧北向上，橙线为银岭站台离站外坡，绿线沿车场北端至松岭南站。右侧放大银岭站外最初十四米。</desc>')
rect(0,0,1130,780,'#f5f8f6',0)
print('<g font-family="Noto Sans CJK SC,Microsoft YaHei,sans-serif">')
def text(x,y,label,size=18,color=ink,weight=500):
 print(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{color}">{label}</text>')
def dot(n,col,r=7):
 x,y=pt(n)
 print(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}" stroke="#fff" stroke-width="2.5"/>')
def arrow(i,j,c):
 x,y=pt(i);a,b=pt(j)
 deg=math.degrees(math.atan2(b-y,a-x))
 print(f'<path d="M-9,-8 L10,0 L-9,8 L-5,0Z" fill="{c}" stroke="white" stroke-width="1.2" transform="translate({x:.1f},{y:.1f}) rotate({deg:.1f})"/>')


text(38,50,'银岭站台 → 松岭南站',31,ink,700)
text(39,83,f'878  /  原生 CPU 实走  /  水平步行 {metres(2851,5335):.3f} 米',17,muted)
text(628,53,'从银岭离站，先走外坡',24,ink,700)
text(629,84,'两图均为北向上。全程贴外坡走，勿从轨间穿行。',16,muted)
print('<rect x="38" y="109" width="558" height="552" rx="12" fill="#fff" stroke="#ccdbd6"/>')
for x in range(136,537,100):print(f'<path d="M{x} 121 V649" stroke="#ecf0ee"/>')
for y in range(150,651,100):print(f'<path d="M50 {y} H584" stroke="#ecf0ee"/>')
for i,c in enumerate(colors):
 n,m=cuts[i:i+2]
 assert abs(sum(math.dist(q[u],q[u+1])for u in range(n,m))-seg[i]['xz'])<1e-8
 points=' '.join(f'{x:.1f},{z:.1f}'for x,z in map(pt,thin(n,m)))
 print(f'<polyline stroke="{c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" points="{points}"/>')


for a,b in [(3115,3150),(3410,3440),(3610,3640),(4250,4290),(4570,4590),(5150,5170)]:arrow(a,b,colors[0] if a<3199 else colors[1])
for n in (2851,3199,5335):dot(n,colors[0]if n==2851 else colors[1],8)
text(61,457,'松岭南站',20,colors[1],700)
text(216,614,'站坪东口',18,colors[1],600)
text(135,378,'坡脊',18,colors[1],600)
text(396,187,'车场北端',18,colors[1],600)
text(305,412,'银岭站台',20,colors[0],700)
text(75,166,'北',18,muted,600)
print('<path d="M84 211V180 M77 189L84 178L91 189" stroke="#425c65" stroke-width="3" fill="none"/>')
print('<path d="M449 625V635H549V625" fill="none" stroke="#425c65" stroke-width="2"/>')
text(477,619,'10 米',16,muted)

text(58,140,'换乘步道  /  北向上',16,muted,600)

rect(625,109,475,332,'#fff',12)
text(649,143,f'第一段  /  站台至东坡 {metres(2851,3199):.3f} 米',19,colors[0],700)
def pt(n):
 x,z=q[n]
 return 678+(x+61.76)*34,320+(z+202.82)*34
points=' '.join(f'{x:.1f},{z:.1f}'for x,z in map(pt,thin(2851,3199)))
print(f'<polyline stroke="{colors[0]}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" points="{points}"/>')
for u in (2990,3145):arrow(u,u+16,colors[0])
for u in (2851,2929,3079,3199):dot(u,colors[0] if u<3199 else colors[1],6)
text(651,256,'站台外沿',16,colors[0],600)
text(650,350,'车门外',16,ink,600)
text(774,408,'沿外坡向东走',17,colors[0],600)
text(841,188,'东坡接续点',17,colors[1],700)
text(707,217,'在这里打开地图，选「步行导航」',15,muted)
text(629,483,'原版从东坡开始有指引',21,colors[1],700)
text(629,521,'1.  从车门外先走到站台外沿，向东下坡，再折向东北。',16,ink,500)
text(629,556,'2.  到绿点后打开「六境游记」，选「松岭南站 · 东坡绕行」。',15,ink,500)
text(629,591,'3.  绕车场北端回站，进站台中央后松开摇杆。',16,ink,500)
text(629,626,'4.  看到「召唤潮汐矿车」再点按，留在站台等车。',16,ink,500)
print('<path d="M38 684 H1092" stroke="#c6d4cf"/>')
text(39,719,f"两站直线相距 {math.dist(q[2851],q[5335]):.3f} 米。车场阻隔，按图绕行。",20,ink,700)
text(39,752,'橙线为本局靠步行接上的路段，绿线为原版指引开启后的实走路线。图中没有新增轨道或传送点。',16,muted)
print('</g></svg>')
