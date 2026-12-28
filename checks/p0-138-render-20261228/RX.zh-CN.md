# 一次最小硬件复测

**尚无本轮 RX 7700S 实测。** [旧版硬件基线](https://github.com/rrfdth2-sys/WindStars/blob/6ce476cb0b40461c05024777d8dda78b591aaf29/checks/r8-63-rx7700s-surface-20261228/README.zh-CN.md)里，固定高档地表的 158 帧有 150 帧超过 100 ms，模拟约占帧内计时的 50.19%。首轮转镜有 336.2 ms 绘制峰，次轮没有复现同幅度峰值。它与本轮软件后端的秒级等待分开判读。

## 只启动一次原交付

1. 使用原 5494666 私测包和 [原件指纹](identity.json)。沿用有窗口的 Windows、交流电、RX 7700S、D3D11、旧测同一驱动和 Edge。若版本变化，记录实际版本。按原硬件门槛空闲 20 分钟，独占重 UI，先确认可用内存至少 6 GiB 且没有其他图形负载。继续使用已有的进程组、用户输入和资源监控。有用户活动、明显外部负载或内存跌破 4 GiB 即停。原用户配置和存档不参与。
2. 在同一时钟下记录浏览器跟踪与操作系统呈现、图形队列。若机器已有获准的 ETW 图形跟踪和 PresentMon，按本次浏览器进程树记录提交、队列开始与结束、引擎执行及呈现时间，以进程、线程及单调时间对齐。确认图形进程归属和时间基准后才做交集。没有可用跟踪时逐项标缺失。引擎占用、命令返回和硬件执行是不同量，系统队列若不能对应到特定 pass，也不要按等待出现位置分摊 GPU 时间。
3. [bench.mjs](bench.mjs) 的 rx 模式使用原 play.mjs 离线映射和高档菜单，固定 1912 × 948、DPR 1、4× MSAA、24 位深度、晴天 9.10、关闭自适应与时间流逝、震动开、模糊关。保留原浏览器沙箱和有窗口启动，拒绝软件设备。完成原生预热后，使用与云端完全相同的 49、147、49、147、49、147、49、0 像素右键输入和回正后 W 的前七帧。只启用阶段标记和原生跟踪，不开逐笔阴影探针。

在本目录用 PowerShell 指定已经完整解压的原版目录 $Stock 和独立本地输出目录 $Private。新建的 r1 不能预先存在。程序自动检查 OS、内存、设备、入口、画布和游戏内保护状态，无法替代外部空闲和图形进程监控。下面的运行只在上述条件满足后使用。

```powershell
$run = Join-Path $Private 'r1'
node (Join-Path $Stock 'play.mjs') --verify
if ($LASTEXITCODE -ne 0) { throw 'Stock validation failed' }
node .\bench.mjs "$Stock" "$run" - rx 1912x948 phases
if ($LASTEXITCODE -ne 0) { throw 'Capture incomplete' }
python -B -c "import sys,pathlib,reduce; p=pathlib.Path(sys.argv[1]); p.with_suffix('.json').write_text(reduce.dump(reduce.packed(p)),encoding='utf-8')" "$run"
if ($LASTEXITCODE -ne 0) { throw 'Trace incomplete' }
python -B .\stats.py "$run.json"
```

私有输出包含独立配置目录、页面状态和原始相对标记。留在本地。未经审核不要直接提交。若 Chromium 版本缺少线程时标、原生类别、下一帧或完整回调，保留缺项。空的等待列表需核实事件支持。平台不提供相同的事件名时不能当作零等待。

## 什么结果会改变决定

- 先对齐每个输入及中间帧的实际回调、后续 RAF、呈现间隔、fixed、steps、solverCalls、模拟推进率和查询数。分别列首转、重复回摆和步行，报告最大值及其帧号。八个转镜、七个步行样本只够判断阻塞位置。
- 若首转 GetProgramiv 或 GetShaderiv 内的同步等待复现，检查同帧的首次程序使用、资源上传和更早的队列。若持续等待可写命令条目，先核对硬件执行、队列积压和上下文切换。没有驱动侧重叠证据时只报告浏览器等待。
- 若硬件上没有同类等待，按真实线程 CPU 分开看模拟、矩阵、投影入列、排序、阴影和颜色。同时检查改变的光源和角色。仅当可重复定位到相同输入上的冗余工作并能验证逐步结果时考虑单项变更。保留完整阴影、倒影、物理和视距。
- 本机只验证了 Linux 会在打开浏览器及创建配置前拒绝 rx 模式。没有验证 Windows 正向路径、系统跟踪权限、真实呈现或设备功耗。一次短测不用于放行。
