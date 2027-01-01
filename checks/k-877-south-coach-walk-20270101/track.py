"""A measured XZ track for the report. No game graphics, rail placement or terrain inferred."""
from pathlib import Path
import hashlib,json,lzma,math
p=Path(__file__).resolve().parent
raw=lzma.decompress((p/'joined.jsonl.xz').read_bytes())
assert hashlib.sha256(raw).hexdigest()==json.loads((p/'cpu-streams.json').read_bytes())["joined"]["rawSHA"]
rows=[json.loads(line)for line in raw.splitlines()]
q={r['n']:(r['p'][0],r['p'][2])for r in rows if r['event']=='solve'}
stats=json.loads((p/'cpu.json').read_bytes())['candidate']
cuts=stats['poses']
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
print('<svg xmlns="http://www.w3.org/2000/svg" width="1060" height="716" viewBox="0 0 1060 716" role="img" aria-labelledby="title desc">')
print('<title id="title">松岭南站至银岭站台的步行换乘轨迹</title>')
print('<desc id="desc">自松岭南站向东出站，转身上东坡，经坡脊绕过车场北端，沿车场外坡向南抵达银岭站台。三段水平步程共 119.759 米。</desc>')
print('<rect width="1060" height="716" rx="18" fill="#f5f8f6"/><g font-family="Noto Sans CJK SC,Microsoft YaHei,sans-serif">')
def text(x,y,label,size=18,color=ink,weight=500):
 print(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{color}">{label}</text>')
def dot(n,col,r=7):
 x,y=pt(n)
 print(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{col}" stroke="#fff" stroke-width="2.5"/>')
def arrow(i,j,c):
 x,y=pt(i);a,b=pt(j)
 deg=math.degrees(math.atan2(b-y,a-x))
 print(f'<path d="M-9,-8 L10,0 L-9,8 L-5,0Z" fill="{c}" stroke="white" stroke-width="1.2" transform="translate({x:.1f},{y:.1f}) rotate({deg:.1f})"/>')
text(38,54,'从松岭南站换乘银岭客车',31,ink,700)
text(39,86,'877 换乘候选   /   原生实走轨迹   /   北向上',18,muted)
print('<rect x="38" y="109" width="558" height="552" rx="12" fill="#fff" stroke="#ccdbd6"/>')
for x in range(136,537,100):print(f'<path d="M{x} 121 V649" stroke="#ecf0ee"/>')
for y in range(150,651,100):print(f'<path d="M50 {y} H584" stroke="#ecf0ee"/>')
for i,c in enumerate(colors):
 n,m=cuts[i:i+2]
 assert abs(sum(math.dist(q[u],q[u+1])for u in range(n,m))-stats['segmentsXZ'][i])<1e-8
 points=' '.join(f'{x:.1f},{z:.1f}'for x,z in map(pt,thin(n,m)))
 print(f'<polyline stroke="{c}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" points="{points}"/>')
for a,b,i in [(317,333,0),(745,765,1),(1112,1132,1),(1662,1680,1),(1910,1935,2),(2222,2232,2),(2340,2352,2)]:arrow(a,b,colors[i])
for n,i in [(78,0),(564,1),(966,1),(1752,2),(2538,2)]:dot(n,colors[i],9 if n in (78,2538)else 7)
text(61,457,'松岭南站',20,colors[0],700)
text(212,614,'站坪东口',18,colors[0],600)
text(135,378,'坡脊',18,colors[1],600)
text(396,187,'车场北端',18,colors[1],600)
text(305,412,'银岭站台',20,colors[2],700)
text(75,166,'北',18,muted,600)
print('<path d="M84 211V180 M77 189L84 178L91 189" stroke="#425c65" stroke-width="3" fill="none"/>')
print('<path d="M449 625V635H549V625" fill="none" stroke="#425c65" stroke-width="2"/>')
text(477,619,'10 米',16,muted)
text(630,142,'实际水平步程',18,muted)
text(630,203,f'{stats["metresXZ"]:.3f} 米',47,ink,700)
text(630,243,f'两站直线相距 {stats["chordXZ"]:.3f} 米，切勿穿轨。',18,'#923b1a',600)
for i,(title,note) in enumerate([('沿站坪走向东口','在轨端外侧转身，向北上东坡。'),('过坡脊，绕车场北端','走双石东侧，从轨端外向东转。'),('沿车场外坡回到站台','向南再右转，走上银岭站台。')]):
 y=312+i*102
 print(f'<circle cx="648" cy="{y-7}" r="16" fill="{colors[i]}"/>')
 text(642,y,str(i+1),18,'white',700)
 text(677,y,title,20,colors[i],700)
 text(923,y,f'{stats["segmentsXZ"][i]:.3f} 米',17,ink,600)
 text(677,y+36,note,18,muted)
print('<path d="M630 593 H1018" stroke="#c6d4cf"/>')
text(630,628,'站稳后，等面板显示「召唤客车」。',19,ink,700)
text(630,659,'由玩家点按，导航不会自动召车。',17,muted)
text(39,695,'图线取自连续物理步的 XZ 坐标，仅显示实走路径。距离按全部采样累计。',16,muted)
print('</g></svg>')
