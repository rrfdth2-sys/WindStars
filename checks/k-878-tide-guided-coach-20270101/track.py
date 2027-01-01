"""Regenerate the evidence figure using only the current continuous 878 record.
XZ simplification follows the stand-alone waypoint chart. No earlier route data is loaded."""
from pathlib import Path
import hashlib,json,lzma,math
p=Path(__file__).resolve().parent
streams=json.loads((p/'streams.json').read_bytes())
summary=json.loads((p/'summary.json').read_bytes())
assert summary['completeChain']=='PASS'and summary['navigation']['observedLegs']==13
metres=summary['meters']
def read(k):
 item=streams[k]
 raw=b''.join(lzma.decompress((p/ch['file']).read_bytes())for ch in item['chunks'])
 assert hashlib.sha256(raw).hexdigest()==item['sha']==summary['history']['sha256'][k]
 return [json.loads(b)for b in raw.splitlines()]
st=read('physics')
assert len(st)==summary['steps']and all(x['n']==i for i,x in enumerate(st,1))
q={r['n']:(r['p'][0],r['p'][2])for r in st}
seg=[summary[k]for k in ('outOfStop','yardNorth','toDeck')]
cuts=[s['first']for s in seg]+[seg[-1]['last']]
assert all(s['last']==cuts[i+1]for i,s in enumerate(seg))
assert cuts[0]==summary['navigation']['highStop']and cuts[-1]==summary['navigation']['passengerButton']
assert abs(sum(s['xz']for s in seg)-metres['walkXZ'])<1e-6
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
ink='#172f3b'; muted='#425c65'; colors=['#a14c18','#08736e','#4056a6']

def rect(x,y,w,h,col,r=14):
 print(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{col}"/>')
print('<svg xmlns="http://www.w3.org/2000/svg" width="1130" height="780" viewBox="0 0 1130 780" role="img" aria-labelledby="title desc">')
print('<title id="title">潮汐廊站至银岭客车的原生单局记录</title>')
print('<desc id="desc">左侧只绘制松岭南站与银岭站台间的实际步行轨迹，右侧列出本局两车和井台的独立计量。</desc>')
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

text(38,49,'潮汐廊站  →  松岭南站  →  银岭客车',30,ink,700)
text(39,82,f'878  /  原生 CPU 单局  /  {len(st):,} 个连续物理步',17,muted)
text(632,77,'一次地图选起点，换乘全程步行',20,colors[1],700)
print('<rect x="38" y="109" width="558" height="552" rx="12" fill="#fff" stroke="#ccdbd6"/>')
for x in range(136,537,100):print(f'<path d="M{x} 121 V649" stroke="#ecf0ee"/>')
for y in range(150,651,100):print(f'<path d="M50 {y} H584" stroke="#ecf0ee"/>')
for i,c in enumerate(colors):
 n,m=cuts[i:i+2]
 assert abs(sum(math.dist(q[u],q[u+1])for u in range(n,m))-seg[i]['xz'])<1e-8
 points=' '.join(f'{x:.1f},{z:.1f}'for x,z in map(pt,thin(n,m)))
 print(f'<polyline stroke="{c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" points="{points}"/>')

for i,ratios in enumerate([[.48],[.12,.39,.65,.93],[.3,.77]]):
 n,m=cuts[i:i+2]
 for u in ratios:
  a=round(n+(m-n)*u)
  b=min(m,a+23)
  if math.dist(pt(a),pt(b))>1:arrow(a,b,colors[i])
for i,n in enumerate(cuts):dot(n,colors[min(i,2)],9 if i in (0,3)else 7)
text(61,457,'松岭南站',20,colors[0],700)
text(212,614,'站坪东口',18,colors[0],600)
text(135,378,'坡脊',18,colors[1],600)
text(396,187,'车场北端',18,colors[1],600)
text(305,412,'银岭站台',20,colors[2],700)
text(75,166,'北',18,muted,600)
print('<path d="M84 211V180 M77 189L84 178L91 189" stroke="#425c65" stroke-width="3" fill="none"/>')
print('<path d="M449 625V635H549V625" fill="none" stroke="#425c65" stroke-width="2"/>')
text(477,619,'10 米',16,muted)

text(58,140,'换乘步道  /  北向上',16,muted,600)
text(630,141,'分段里程',23,ink,700)
entries=[('矿车载人','潮汐廊站至松岭南站',metres['mineTrack']),('载车上井','垂直位移，单独计算',metres['lift']),('步行换乘','车场北侧绕行，13 段指引',metres['walkXZ']),('客车载人','银岭至东端往返，扣除空召',metres['coachPassenger'])]
for i,(name,label,d) in enumerate(entries):
 y=161+i*79
 rect(626,y,466,69,'#e8f2eb' if i==2 else '#ffffff',8)
 text(642,y+28,name,18,ink,700)
 text(642,y+53,label,15,muted)
 text(924,y+40,f'{d:.3f} 米',23,ink,700)
text(630,511,'步行换乘的三段水平距离',20,ink,700)
for i,title in enumerate(['沿站坪东行，在轨端外转弯','上东坡，绕到车场北端','沿车场外坡向南回到站台']):
 y=553+42*i
 rect(633,y-15,19,13,colors[i],3)
 text(668,y,title,18,colors[i],600)
 text(949,y,f"{seg[i]['xz']:.3f} 米",18,ink,600)
print('<path d="M38 684 H1092" stroke="#c6d4cf"/>')
text(39,719,f"两站直线相距 {summary['transfer']['xzDirectM']:.3f} 米。请沿步道绕行，站稳后看到「召唤客车」再点按。",20,ink,700)
text(39,752,'图线仅表示实走的换乘步道，不表示铺轨或直通。距离按全部物理步累计。',16,muted)
print('</g></svg>')
