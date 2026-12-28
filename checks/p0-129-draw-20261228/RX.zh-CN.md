# RX 7700S 地表复测入口

**此处没有新的 RX 7700S 测量结果。** [P0-127 的真机数据](https://github.com/rrfdth2-sys/WindStars/blob/6ce476cb0b40461c05024777d8dda78b591aaf29/checks/r8-63-rx7700s-surface-20261228/README.zh-CN.md)只描述旧版。以下入口为复测准备，Windows 上的正向运行尚未验证。

## 运行条件

在受控机器按 [构建步骤](BUILD.zh-CN.md) 得到与 [on.json](on.json) 匹配的 runner。原版的普通启动器不含实验开关，不能代替。使用交流电、空闲桌面、与 P0-127 同一驱动及浏览器，保持原有空闲、用户输入、GPU 和进程组监控。有其它前台活动时停测。脚本只检查操作系统、可用内存、WebGL 设备、视口和游戏内守卫，无法代替系统级监控。

在本目录用 PowerShell 指定 `$Runner` 和 `$Private` 两个现有绝对目录。后者应为独立的本地诊断目录，与个人游戏配置隔离。每次运行需要新的子目录。命令中的 `-` 指示由脚本在新目录下创建专属空白配置。

```powershell
node .\bench.mjs "$Runner" "$Private\r1" - rxclock 1912x948 ABBABAABBAABABBAABBABAABBAABABBA still,sweep,walk
node .\bench.mjs "$Runner" "$Private\r2" - rxclock 1912x948 BAABABBAABBABAABBAABABBAABBABAAB still,sweep,walk
python -B .\score.py --rx7700s .\on.json "$Private\summary" "$Private\r1" "$Private\r2"
```

每条命令完成且环境重新满足要求后再进行下一步。任一轮未完成时保留诊断，避免拼接残缺数据。不要把局部成绩当作完整地图或持续游玩的表现。

## 独立进程复测

另将 `$Stock` 指向原版完整交付目录，与 `$Runner` 的实验构建分开。A 要求原版 Web 与启动器指纹并拒绝任何已安装的实验控制开关，B 要求候选指纹和默认开启的优化。每次在新的浏览器配置下只运行一条路径，按 A、B、B、A 排列。每次结束核实运行环境仍然适合测量，再手动执行下一条命令。两路保持相同输入长度。

```powershell
$A = 'A' * 24
$B = 'B' * 24
node .\bench.mjs "$Stock" "$Private\stock1" - rxblock 1912x948 $A still,sweep,walk
node .\bench.mjs "$Runner" "$Private\on1" - rxblock 1912x948 $B still,sweep,walk
node .\bench.mjs "$Runner" "$Private\on2" - rxblock 1912x948 $B still,sweep,walk
node .\bench.mjs "$Stock" "$Private\stock2" - rxblock 1912x948 $A still,sweep,walk
python -B .\block.py --rx7700s .\on.json "$Private\blocks" "$Private\stock1" "$Private\on1" "$Private\on2" "$Private\stock2"
```

结果 `rx-block.json` 分开报告受信输入触发的采样帧和连续帧区间。各场景的 `contiguous.intervalFps` 使用该场景内首个到最后一个采样帧之间的全部实际帧间隔，包括事件间未插桩的帧。此项仍是浏览器 RAF 节拍，显示器的真实呈现时间需结合独立系统记录确认。

## 检查范围

- 通过原启动模块 `openWorld({high:true})`，使用其离线资源校验与菜单。测试参数隔离配置并固定视口。外部观察器在启动前显式恢复有窗口桌面与浏览器沙箱，使用原启动器选定的已安装浏览器，不设置软件渲染参数。
- 运行前可用内存低于 6 GiB 拒绝启动。浏览器运行中每秒检查一次，低于 4 GiB 时关闭本次测试上下文并拒绝形成完整记录。要求 WebGL 报告 RX 7700S 和 D3D11，4× MSAA、24 位深度、DPR 1。拒绝软件设备和非 Windows 环境。
- 保持 1912 × 948、高、关闭自适应、晴天 9.10 停流、默认震动打开、动态模糊关闭。A 回到原提交函数，B 使用合批和细剔除。交错路径共用已预热的同一程序，检测稳态差异。右键拖动往返同一角度时交换路径，按 W 时使用相邻配对。没有倒带物理或设定相机矩阵。
- 结果 `rx-score.json` 与 `rx-samples.csv` 和软件记录分开。渲染 CPU 与回调 CPU 来自 Chromium 线程时间戳。游戏内 render、frame 和 sim 是墙钟。raf 对齐本帧开始到下一帧开始的间隔。每臂 `intervalFps` 按各自帧数除以间隔总秒数。交错测试可能受到异步提交和排队影响，不能独立证明持续帧率。需配合整段原版与候选独立运行、首次转镜、地下和载人路线复测，并检查 GPU 和输入记录。
- 私有结果和浏览器配置留在受控环境。提交证据前复核文件清单和脱敏范围，禁止上传配置、原始轨迹或素材。
