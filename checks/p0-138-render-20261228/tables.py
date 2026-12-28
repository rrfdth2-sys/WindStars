"""Generate the human-readable timing appendix from the anonymized observations."""
from stats import summary,spans,union,stats
def tables(data):
    out=[]
    def line(s=''):out.append(s)
    def table(header,rows):
        line('| '+' | '.join(header)+' |')
        line('|:---|'+'---:|'*(len(header)-1))
        for row in rows:line('| '+' | '.join(map(str,row))+' |')
        line()
    def ms(us):return '—' if us is None else f'{us/1000:,.3f}'
    def sec(us):return '—' if us is None else f'{us/1e6:.4f}'
    def pair(q):return ms(q[0])+' / '+ms(q[1])
    labels=dict(phases='阶段',detail='阴影细分',control='轻量对照')
    ss={k:summary(d)for k,d in data.items()}
    line('# P0-138 实际时序')
    line()
    line('三场均为原交付。按阶段、阴影细分、轻量对照的顺序独立启动。数值只用于定位软件后端的停顿。各场有不同的中间回调，切勿用总时长之差当成优化收益。')
    line()
    line('## 连续区间与推进')
    line()
    line('转镜从首次 49 像素至回正，步行为 W1 到 W7。全窗也包含松开右键到按 W 之间的过渡帧。每个区间含最后一帧到下一帧的时间。推进按实际求解步数除以 60 后再除以 RAF 累计秒数。')
    line()
    table(['会话和区间','帧','固定步 / 求解','模拟秒','RAF 秒','回调入口差累计秒','模拟秒 / 墙钟秒','RAF P95 / 最大 ms'],
        ([labels[k]+' · '+title,v['n'],str(v['steps'])+' / '+str(v['solver']),f"{v['steps']/60:.1f}",sec(v['raf'][3]),
          sec(v['actualEntry'][3]),f"{v['rate']:.8f}",pair(v['raf'][1:])] for k,s in ss.items()for name,title in
          [('allTurn','转镜'),('walk','步行'),('full','全窗')] for v in [s[name]]))
    line('## 原始输入与连续窗口的分位数')
    line()
    line('单位为毫秒。每格依次为中位数和最近秩 P95。八个转镜输入与七个步行帧中，P95 就是最大值。模拟为游戏墙钟，渲染和回调 CPU 仅计 CrRendererMain。')
    line()
    table(['会话和样本','模拟墙钟','渲染 CPU','回调 CPU','回调墙钟','后续 RAF'],
        ([labels[k]+' · '+title,pair(v['sim']),pair(t['render'][1]),pair(t['cb'][1]),pair(t['cb'][0]),pair(v['raf'])]
         for k,s in ss.items()for name,title in [('turn','转镜输入'),('walk','步行'),('full','全窗')] for v in [s[name]]for t in [v['stages']]))
    phases=[('pre','回调开始至镜面'),('mirror.matrix','镜面世界矩阵'),('mirror.prepare','镜面相机及准备'),
           ('mirror.project','镜面遍历与入列'),('mirror.sort','镜面排序'),('mirror.shadow','镜面阴影入口'),
           ('mirror.color','镜面阴影返回至结束'),('main.matrix','主视图世界矩阵'),('main.prepare','主视图相机及准备'),
           ('main.project','主视图遍历与入列'),('main.sort','主视图排序'),('main.shadow','主视图阴影'),
           ('main.color','主视图阴影返回至结束'),('grade','调色'),('render','整个渲染窗口'),('cb','完整回调')]
    for k in ('phases','detail'):
        s=ss[k]['full']['stages']
        line('## '+labels[k]+'会话逐段统计')
        line()
        line('取全窗连续帧。CPU、墙钟各列为中位数 / P95，单位毫秒。后两列为整个窗口的累计秒数。命令等待是该段与 WaitForGetOffset 的交集。总项包含分项，各列分位数也不能相加。')
        line()
        table(['阶段','CPU ms','墙钟 ms','墙钟合计 s','其中命令等待 s'],
            ([title,pair(s[name][1]),pair(s[name][0]),sec(s[name][0][3]),sec(s[name][2][3])]for name,title in phases))
    for k,d in data.items():
        measured=k!='control'
        line('## '+labels[k]+'会话逐帧')
        line()
        line('单位为毫秒。序号沿用游戏帧计，空输入行也计入连续窗口。入口差取实际回调开始至下次回调开始。等待按所在阶段列出，包含于墙钟。轻量对照没有打开图形事件和渲染内部分段。')
        line()
        ww=union((x[0],x[0]+x[1])for x in d['waits'])
        headers=['序号','输入','回调 CPU','回调墙钟','后续 RAF','入口差']
        if measured:headers+=['镜面等待','阴影墙钟','阴影等待','主颜色等待']
        rows=[]
        for f in d['frames']:
            name='W'+str(f['walk'])if f['walk']else '—' if f['point'] is None else str(f['offset'])+' px'
            st=spans(f,ww)
            row=[f['i'],name,ms(f['callback'][1]),ms(f['callback'][0]),ms(f['rafNext']),ms(f['nextStart'])]
            if measured:row+=[ms(st['mirror'][2]),ms(st['main.shadow'][0]),ms(st['main.shadow'][2]),ms(st['main.color'][2])]
            rows.append(row)
        table(headers,rows)
    line('## 阴影实际提交')
    line()
    line('在阴影细分会话按物体类别取每帧第一个及少量大网格进行独立时标采样。下表为选中样本提交的中位数 / P95。计时含标记成本，时间较短时线程时钟和墙钟有量化差。无法据此推断各自的光栅化时间。')
    line()
    d=data['detail'];rows=[]
    for kind,title in [('instance','实例网格'),('skinned','蒙皮'),('color','无索引带顶点色'),('indexed','其他有索引'),('plain','其他无索引')]:
        calls=ss['detail']['drawGroups'][kind]
        costs=[[b-a for a,b in zip(f['clock']['main.draw'+str(e[0])],f['clock']['main.done'+str(e[0])])]
          for f in d['frames'] for e in f['detail']['stamped']if e[2]==kind]
        rows.append([title,f'{calls[1]:,}',f'{calls[2]:,}',calls[4],len(costs),pair(stats(c[1]for c in costs)),pair(stats(c[0]for c in costs))])
    table(['种类','实绘次数','三角面','世界矩阵变动次数','标记抽样数','抽样 CPU ms','抽样墙钟 ms'],rows)
    line('## 进程和资源')
    line()
    line('浏览器亲和性统一为 6 / 9 核，每次仅一个临时配置。主机繁忙和内存是操作系统级估算，不能代表共享账户剩余额度。所有会话退出码为 0，均无临时配置残留。')
    line()
    table(['会话','用时 s','主机采样数','浏览器进程峰值','主机平均繁忙 %','主机峰值内存占用 %'],
           ([labels[k],u[0],int(u[1]),int(u[2]),u[5],u[6]]for k,d in data.items()for u in [d['usage']]))
    return '\n'.join(out)
if __name__=='__main__':
    from pathlib import Path
    import json
    print(tables({k:json.loads(Path(k+'.json').read_bytes())for k in ('phases','detail','control')}),end='')
