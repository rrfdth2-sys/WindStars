"""Derive a compact comparison for review. No environment paths or scene coordinates."""
from pathlib import Path
import json,sys
from statistics import median
base=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent
def read(k):return json.loads((base/(k+'.json')).read_text())
timing=read('timing')
A,B=timing['A'],timing['B']
a,b=A['turns'],B['turns']
print("""# 生产短测

A 使用原交付入口，B 使用只含 P0-134 的生产构建。两个新建离线配置按 B、A 的顺序单独运行，均从风语草原同一出生点开始。高档、晴天 9.10、4× MSAA、24 位深度，关闭自动画质和日照流动。画布 478 × 237，与原追踪窗口长宽比相同。镜面、阴影与后处理保留。云端 Chromium SwiftShader 仅诊断，真 GPU 和 Android 均为 NOT RUN。

每侧采 1 个静止帧作为起点，再记录 8 次真实右键转镜各自的首帧。每帧只按游戏原顺序绘制一次。非连续采样，按整个连续区间另计实际推进。两侧每个样本的偏航、俯仰和窗口相同。独立会话的物理和粒子相位可能不同。以下 P95 取最近秩，8 帧时等于最大值，不能推断长程分位数。原始统计见 [timing.json](timing.json)。

## 模拟实际推进

| 路径 | 静止起点至末帧 | 连续间隔 | 实际求解步 | 模拟秒 | RAF 合计秒 | 每墙钟秒推进的模拟秒 | RAF P95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|""")
for k,s in [('A',A),('B',B)]:
    t=s['intervals']
    print(f"| {k} | {s['frames'][0]['serial']}–{s['frames'][-1]['serial']} | {t['intervals']} | {t['steps']} | {t['simSeconds']:.3f} | {t['wallSeconds']:.4f} | {t['simulatedPerWallSecond']:.6f} | {t['rafMs']['p95']:.2f} |")
print("""
## 转镜八帧

CPU 取 Chromium 主线程时间戳。渲染段从镜面绘制入口到调色绘制结束，含主视图和阴影。回调 CPU 覆盖所属的完整 FireAnimationFrame。只记缓冲与候选纹理上传参数和渲染入口，不逐次拦截绘制，不调用同步回读、全量场景普查或逐笔堆栈。回调墙钟含等待。程序启动、输入间隙和未采样帧不计入下表。

| 指标 | A 中位 | B 中位 | A P95 | B P95 | B 中位变化 |
|---|---:|---:|---:|---:|---:|""")
def fmt(n):return f'{n:,.3f}'.rstrip('0').rstrip('.') if type(n)==float else f'{n:,}'
for key,label in [('callback','回调 CPU ms'),('render','渲染 CPU ms'),('mirror','镜面 CPU ms'),('main','主视图含阴影 CPU ms'),('wall','回调墙钟 ms'),('draw','DrawCall'),('tri','三角形'),('new','bufferData B'),('sub','bufferSubData B'),('returnIndex','回程索引更新 B'),('table','工坊矩阵数据纹理更新 B'),('allBufferPlusForgeTexture','缓冲与工坊矩阵纹理合计 B')]:
    change=f"{(b[key]['median']/a[key]['median']-1)*100:+.2f}%" if a[key]['median'] else '—'
    print('| '+label+' | '+' | '.join(fmt(s[key][stat]) for stat in ['median','p95'] for s in [a,b])+' | '+change+' |')
print(f"""
渲染 CPU 更快 {timing['faster']['render']}/8 对，完整回调 CPU 更快 {timing['faster']['callback']}/8 对。渲染与回调间的差额包括模拟和其他主线程工作，无法据此把差额归给缓冲改动。

## 实际载荷

转镜 8 帧的工坊重排从 {a['forge']['total']:,} 字节矩阵变成 {b['slots']['total']:,} 字节编号。两侧处理的每一帧按 32∶1 核对。B 同期另向矩阵数据纹理首次提交 {b['table']['total']:,} 字节。所有对象的部分更新总和为 {a['sub']['total']:,} → {b['sub']['total']:,} 字节。合计列只含 WebGL 缓冲和本候选新增的数据纹理，未测其他纹理、uniform、驱动缓存或显存总线。

| 视角输入 px | A / B 序号 | 渲染 CPU ms | 回调 CPU ms | 绘制 | 首分配 B | 部分更新 B | B 新增矩阵纹理 B |
|---:|---:|---:|---:|---:|---:|---:|---:|""")
for i,(x,y) in enumerate(zip(A['frames'],B['frames'])):
    def both(*keys):
        out=[]
        for s in (x,y):
            for k in keys:s=s[k]
            out.append(fmt(s))
        return ' / '.join(out)
    print('| '+' | '.join([str(x['x']) if i else '静止',both('serial'),both('ms','render'),both('ms','callback'),both('draw'),both('bytes','new'),both('bytes','sub'),fmt(y['bytes']['table'])])+' |')
w=B['warm'];e=B['end'];wc=w['control'];ec=e['control']
print(f"""
## 预留与上传

A 在预热结束时工坊实例池已经首次上传 {A['warm']['forgeInitial']:,} 字节。B 的编号池首次上传 {w['slotInitial']:,} 字节。B 另预留矩阵表 {wc['capacity']:,} 字节。预热结束时实传 {w['table']:,} 字节，已准备 {wc['rows']}/438 行、{wc['count']:,}/52,211 个矩阵。会话末累计 {e['table']:,} 字节，{ec['rows']}/438 行、{ec['count']:,}/52,211 个矩阵，其中预测预热 {ec['warmRows']} 行、{ec['warmBytes']:,} 字节。逐次核验 {e['tableCalls']} 个 texSubImage2D 区间，地址连续、互不重复且不跨行。表外仍然保留原行。预测没有命中时只能说明保护路径可用，不能宣称生产预热已节约帧时间。

从创建上下文至测量结束，包含所有预热和中间帧，A 的全场 bufferData / bufferSubData 为 {A['end']['new']:,} / {A['end']['sub']:,} 字节，B 为 {e['new']:,} / {e['sub']:,} 字节。两条时间线帧数可能不同，不以会话总和推断每帧速度。两个会话均完成关闭前 GL 错误、上下文、安全约束、求解步与游戏绘制计数检查。
""")
if (base/'pixels.json').exists():
    px=read('pixels')
    print("""## 同一游戏帧的画面对照

单独运行 A₁ → B → A₂。由同一相机、物理步、时间和旧阴影出发。每侧使用自己的镜面结果，执行主视图、阴影和调色，再读取 RGBA。对每个工坊提交核对原材质引用、顺序、三角索引、位置、法线、UV 及编号展开后的 Float32 原始位。此轮含三次绘制与同步像素读取，不参与上面的时间对比。原后截图仅留在本地。[像素哈希、差异与矩阵对照](pixels.json)中的标签 spawn、yaw 和 east 分别对应 0、49 和 245 像素。

| 视角 | 物理步 | 单侧绘制 | 单侧三角形 | 工坊实例合计 | 镜面差异像素 | 主画面差异像素 | 阴影差异像素 | 调色后差异像素 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|""")
    for v in px['views']:
        ns=[v['label'],v['steps'],v['draw'],v['tri'],sum(o['count'] for o in v['streams'].values())]
        for k in ('mirror','main','shadow','grade'):
            ns.append(' / '.join(str(v['channels'][k]['comparisons'][p]['count']) for p in ['A0B1','A0A2','B1A2']))
        print('| '+' | '.join(map(str,ns))+' |')
    print('\n差异像素依次为 A₁ 对 B、A₁ 对 A₂、B 对 A₂。当前结果只覆盖列出的机位与驱动。')

