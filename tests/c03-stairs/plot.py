"""Plot the unthinned native steps and the original six-step Web samples."""
from pathlib import Path
import gzip
import json
from matplotlib import use
use("Agg")
from matplotlib.figure import Figure
from matplotlib.font_manager import FontProperties
from matplotlib.backends.backend_agg import FigureCanvasAgg
from matplotlib.patches import FancyBboxPatch

root=Path(__file__).resolve().parents[2]
out=root/'checks/c03-stairs-20261229'
def load(key):
    return json.loads(gzip.decompress((out/(key+'.json.gz')).read_bytes()))
def rows(key):
    return {q['t']:q for q in load(key)['rows']}
d,k,l=[rows('web-'+v) for v in ('D','K','CrestLand')]
j0,j1,j2=[rows('jump-'+v) for v in ('D','K','CrestLand')]
assert k==l
w=load('web-excerpt')['samples']
font,bold=[FontProperties(fname='/usr/share/fonts/opentype/noto/NotoSansCJK-'+s+'.ttc')for s in ['Regular','Bold']]
bg='#f1f5f7'
ink='#162c41'
sub='#425c70'
slate='#8fa4b3'
grid='#e2eaf0'
orange='#ad471f'
teal='#007761'
blue='#2758a0'
fig=Figure(figsize=(13.4,9.2),dpi=128,facecolor=bg)
cv=FigureCanvasAgg(fig)
def title(x,y,s,size,c=ink,heavy=False,**kw):
    fig.text(x,y,s,fontproperties=bold if heavy else font,fontsize=size,color=c,va='center',**kw)
title(.05,.953,'沉星阶道   /   坡沿停步与原地起跳',21,heavy=True)
title(.05,.910,'Four 63de75b    ·    完整场景原生控制回放    ·    60 步 / 秒    ·    下图按动作起点对齐',11,sub)
def panel(box,name,caption,ext,ymin,ymax,yticks,xticks):
    x,y,width,height=box
    fig.patches.append(FancyBboxPatch((x,y),width,height,boxstyle='round,pad=.004,rounding_size=.014',facecolor='white',edgecolor='none',transform=fig.transFigure,zorder=-1))
    title(x+.021,y+height-.041,name,13,heavy=True)
    title(x+.021,y+height-.079,caption,10,sub)
    ax=fig.add_axes((x+.058,y+.061,width-.083,height-.175))
    for sp in ax.spines.values():sp.set_visible(False)
    ax.yaxis.grid(True,color=grid,linewidth=1,zorder=0)
    ax.set_axisbelow(True)
    ax.tick_params(axis='both',length=0,pad=6,colors=sub,labelsize=9)
    ax.set_xlim(*ext)
    ax.set_ylim(ymin,ymax)
    ax.set_yticks(yticks)
    ax.set_xticks(xticks)
    return ax
def line(ax,r,zero,a,b,f,c,style='-',width=2.2):
    t=range(zero+a,zero+b+1)
    ax.plot([i-zero for i in t],[f(r[i]) for i in t],style,color=c,linewidth=width,zorder=3)
def note(ax,x,y,s,c,**kw):
    ax.text(x,y,s,fontproperties=font,fontsize=9.4,va='center',color=c,**kw)
ax=panel((.049,.519,.436,.350),'01   D 松杆后，垂速继续累积','垂直速度（米 / 秒）  ·  横轴为松杆后的步数',(0,258),-35,4,[0,-10,-20,-30],[0,60,120,180,240])
ax.axvspan(138,258,color='#eaf5f4')
line(ax,d,31375,0,258,lambda q:q['v'][1],orange)
line(ax,l,31375,0,258,lambda q:q['v'][1],teal)
note(ax,8,-19.6,'D 误判下落',orange)
note(ax,245,-5.8,'推杆后两候选垂速均为 0',teal,ha='right')
note(ax,244,-25,'D 降至 −32',orange,ha='right')
ax=panel((.513,.519,.438,.350),'02   再推摇杆并按奔跑','沿 Z 轴前进（米）  ·  横轴为再起步后的步数',(0,120),-.8,10.8,[0,3,6,9],[0,30,60,90,120])
for r,col in [(d,orange),(l,teal)]:
    line(ax,r,31513,0,120,lambda q:q['p'][2]-r[31513]['p'][2],col)
ws=[q for q in w if 31513<=q['n']<=31633]
ax.scatter([q['n']-31513 for q in ws],[q['p'][2]-ws[0]['p'][2] for q in ws],s=13,facecolors='white',edgecolors=orange,zorder=4)
ax.scatter([54],[l[31567]['p'][2]-l[31513]['p'][2]],color=teal,edgecolors='white',s=52,zorder=4)
note(ax,7,8.7,'第 54 步最接近岔口中心',teal)
note(ax,113,3.1,'D 仍卡在坡沿',orange,ha='right')
ax=panel((.049,.110,.902,.367),'03   另一次对照，在坡沿停稳后点跳跃','垂直速度（米 / 秒）  ·  横轴为按跳后的步数   /   阴影为铁路候选回落后仍然判空中的 45 步',(0,164),-35,10,[-30,-20,-10,0,5],[0,20,40,60,80,100,120,140,160])
ax.axvspan(83,128,color='#e7eef9')
line(ax,j0,31513,0,164,lambda q:q['v'][1],orange)
line(ax,j1,31513,0,164,lambda q:q['v'][1],blue,'-',2.8)
line(ax,j2,31513,0,164,lambda q:q['v'][1],teal,'--',2.2)
note(ax,7,-12,'D 跳跃输入过期',orange)
note(ax,94,5.2,'CrestLand 普通落地',teal)
note(ax,91,-19.8,'铁路候选走出后触发重落地',blue)
title(.056,.061,'●   原版 D',10,orange,True)
title(.160,.061,'○   网页 D 采样',10,orange)
title(.285,.061,'━   铁路候选 K',10,blue,True)
title(.420,.061,'┄   CrestLand',10,teal,True)
title(.95,.061,'动作恢复后，底层接地严格检查仍未通过',10,sub,ha='right')
cv.print_png(str(out/'crest.png'))
