"""Two independent measurements on the same fixed-step axis. Only recorded samples are drawn."""
from pathlib import Path
import gzip,json,sys,math,hashlib,xml.etree.ElementTree as ET
here=Path(__file__).resolve().parent
src=Path(sys.argv[1]) if len(sys.argv)>1 else here
report=json.loads((src/'statistics.json').read_bytes());meta=json.loads((src/'raw/run.json').read_bytes())
path=[];h=hashlib.sha256()
for name,*_ in meta['chunks']:
    data=gzip.decompress((src/'raw'/name).read_bytes());h.update(data)
    for line in data.splitlines():
        a=json.loads(line);t=a['t']
        path.append((a['n'],t['train'][0],(t['l']or{}).get('y')))
assert len(path)==report['ticks'] and h.hexdigest()==report['hash']==meta['projectionSha256']
N=report['ticks'];M=report['milestones'];board=M['mounted'];st=meta['station']['st']
assert board and path[-1][0]==N
X=lambda n:110+(n-1)/(N-1)*920
ink='#122b40';grey='#486175';thin='#d7e1e7';teal='#007570';gold='#b05117'
svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 592" width="1100" height="592" role="img" aria-labelledby="title desc">',
    '<title id="title">M02-65 单会话原车轨行与井台升降</title>',
    f'<desc id="desc">至第 {N} 步为止，按固定步排列实际轨行坐标和井台相对高度。蓝绿色表示空车，橙色表示入座后。</desc>',
    '<rect width="1100" height="592" rx="18" fill="#f9fbfc"/>',
    '<g font-family="Noto Sans CJK SC, Microsoft YaHei, sans-serif" font-size="16">']
def text(x,y,label,size=16,colour=ink,anchor='start',weight=400):
    svg.append(f'<text x="{x:.1f}" y="{y:.1f}" fill="{colour}" font-size="{size}" text-anchor="{anchor}" font-weight="{weight}">{label}</text>')
def line(x1,y1,x2,y2,colour=thin,w=1,dash=''):
    opt=f' stroke-dasharray="{dash}"'if dash else ''
    svg.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{colour}" stroke-width="{w}"{opt}/>')
def trace(points,colour):
    # Simplify in SVG screen space, retaining every vertex with >0.15 px error.
    def keep(a,b):
        if b<=a+1:return [a]
        x,y=points[a];dx,dy=points[b][0]-x,points[b][1]-y
        delta,i=max((abs((points[k][0]-x)*dy-(points[k][1]-y)*dx),k)for k in range(a+1,b))
        if delta<=.15*math.hypot(dx,dy):return [a]
        return keep(a,i)+keep(i,b)
    coords=' '.join('%.2f,%.2f'%points[j]for j in keep(0,len(points)-1)+[len(points)-1])
    svg.append(f'<polyline points="{coords}" fill="none" stroke="{colour}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>')
text(44,48,'M02-65　同一辆原车的轨行与升降',27,ink,weight=700)
text(44,80,'原生固定步 60 Hz　·　空车上行与载人回程分别计量',17,grey)
line(730,44,775,44,teal,4);text(785,50,'空车召回',17,teal,weight=600)
line(890,44,935,44,gold,4);text(945,50,'入座后',17,gold,weight=600)
for y,field,caption,maximum,grid,a,b in [
 (153,1,'沿轨坐标 s（米）',140,[1.8,36.083307585810985,80,131.10034580084422],'emptyRailM','loadedRailM'),
 (363,2,'井台相对高度（米）',63,[0,20,40,58.43519482333088],'emptyRiseM','loadedDropM')]:
    Y=lambda v:y+145-145*v/maximum
    text(44,y-17,caption,19,ink,weight=650)
    text(705,y-17,'空车 '+f'{report[a]:.3f} m',17,teal,'end',600)
    text(1030,y-17,'载人 '+f'{report[b]:.3f} m',17,gold,'end',600)
    for v in grid:
        label=('{:.3f}'.format(v)).rstrip('0').rstrip('.')
        text(94,Y(v)+5,label,15,grey,'end');line(110,Y(v),1030,Y(v))
    for lo,hi,col in [(0,board,teal),(board-1,N,gold)]:
        coords=[(X(t[0]),Y(t[field])) for t in path[lo:hi]if t[field]is not None]
        if coords:trace(coords,col)
    line(X(board),y-2,X(board),y+147,grey,1,'4 5')
    svg.append(f'<circle cx="1030" cy="{Y(path[-1][field]):.2f}" r="5.4" fill="{gold}" stroke="white" stroke-width="2"/>')
for n in [1]+[i for i in range(3000,N,3000) if X(i)<941 and abs(X(i)-X(board))>67]+[N]:
    text(X(n),539,f'{n:,}',15,grey,'middle')
text(X(board),539,f'{board:,} 入座',15,gold,'middle',600)
text(44,574,'横轴为固定步，竖虚线为入座步。两条曲线只画至实测末步。',15,grey)
text(1030,574,('已正常下车'if report['complete']else '前缀记录 · HOLD'),16,ink,'end',600)
svg.append('</g></svg>')
s='\n'.join(svg)
ET.fromstring(s)
print(s)
