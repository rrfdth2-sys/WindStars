# 复验与计时边界

[Q1 正序与回退](README.zh-CN.md) · [Q1 独立 GPU 反序](GPU.zh-CN.md) · [Q2 代表角](Q2.zh-CN.md)

## 固定输入

使用同机历史 61 的原解压目录，候选 61-R 单独解压，测试前后同时校验 ZIP 字节、成员名、成员内容、实际 Web 清单、运行时和启动器。旧目录内的全部 121 个成员与 ZIP 一致。候选目录的 126 个成员也一致，另有复测入口自动新建的 6 份脱敏 turn 报告。两个版本均有 17 个相同运行组件，原生 `play.mjs --verify` 分别返回 OK 98 和 OK 99。

| 项目 | 61 | 61-R |
| --- | --- | --- |
| 依据 | [原机 61](https://github.com/rrfdth2-sys/WindStars/commit/e31aa010d58233e21ed461803ca4614e9080f89e) | [61-R](https://github.com/rrfdth2-sys/WindStars/commit/28d64a9ec9acc41109662c53c182246453dd0d27) |
| ZIP 字节数 | 17788888 | 17802781 |
| ZIP SHA-256 | `8f8d080a34fe7556e3e644f89116e278ea5cd2f1bff10ceb8e8235e875a9e1f9` | `42fd76cc8e526bfb884e56abdaf7fa373b0d6cb810df9df8d2babcbbf0079f29` |
| Web 文件数及字节 | 98，28047213 | 99，28051685 |
| Web 清单 SHA-256 | `8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e` | `e80cf126f4fd41af935e9f488ead40f6c829f030dd77b74e895079ce259c251c` |

两版按路径及字节一致的 Web 文件为 83 个。内容哈希改名也会改变引用文件。[来源、选项与可逆补丁](../61-r8-first-turn/DESIGN.zh-CN.md) 和[原打包回执](../61-r8-first-turn/package-proof.json) 供核对。未改动任一包的 Web、运行时、入口或探针。

## 顺序与隔离

所有浏览器测试本机串行，保持 Windows、系统和驱动缓存，其他应用及个人资料不动。每次由原生启动器创建新的离线 Edge 测试资料与独立 V2，保留旧槽为空的检查。使用包内运行时和原地址 `https://appassets.androidplatform.net/index.html`，原生默认后端，不请求实验选项。每次只关闭本轮测试上下文。以下为 UTC，时间精确到秒。

| 入口 | 起止 | 结果 |
| --- | --- | --- |
| 61-R Q1 prefix | 08:21:56–08:22:48 | [前三点](q1-prefix-r.json) |
| CMD 指向原 61 | 08:23:14–08:24:28 | [基准](q1-61.json) |
| CMD 无参数 | 08:24:35–08:25:44 | [候选](q1-61-r.json) |
| CMD 再指向原 61 | 08:26:02–08:27:15 | [回退](q1-back-61.json) |
| GPU 61-R | 08:27:53–08:29:06 | [候选](gpu-61-r.json) |
| GPU 61 | 08:29:16–08:30:33 | [原版](gpu-61.json) |
| 61 Q2 detail | 08:30:50–08:32:08 | [原版](q2-61.json) |
| 61-R Q2 detail | 08:32:17–08:33:40 | [候选](q2-61-r.json) |

首次尝试在自选的较深临时目录中启动 prefix，存档保护报“候选存储不可写”，加载即停止，未形成计时报告。恢复包内默认短临时路径后成功，未绕过保护。路径长度与 IndexedDB 写入失败的因果关系未独立证实。另一次 GPU 辅助脚本在进入浏览器之前因 Node 的 Windows 模块路径格式停止，改用 file URL 后成功。两次均不计作样本。

## 复跑

持有私有包时，将原 61 完整解压到单独的 original 父目录，将 61-R ZIP 放在新的 candidate 父目录。以下命令在本证据目录执行。已存在候选解压目录时省略 `--unpack-candidate`。Windows 的命令文件结束时会暂停，本次脚本仅给暂停传入换行。

```powershell
python .\packages.py .\original .\candidate --unpack-candidate
$old = (Resolve-Path .\original\WindStars-R8-61).Path
$new = (Resolve-Path .\candidate\WindStars-R8-61-R).Path
node "$old\play.mjs" --verify
node "$new\play.mjs" --verify
node "$new\retest.mjs" 1 prefix
& "$new\Check-First-Turn.cmd" "$old"
& "$new\Check-First-Turn.cmd"
& "$new\Check-First-Turn.cmd" "$old"
node .\gpu-run.mjs "$new" "$new" new-gpu-r
node .\gpu-run.mjs "$new" "$old" new-gpu-a
node "$new\retest.mjs" 2 detail "$old"
node "$new\retest.mjs" 2 detail
python .\packages.py .\original .\candidate
```

普通试玩入口 Start-WindStars.cmd 运行 `play.mjs --high`，会使用试玩资料。这里实际执行用户的复测入口 Check-First-Turn.cmd 和同一启动器的离线测试路径，Q2 调用原高画质设置逻辑。没有打开个人试玩资料或验证可见桌面窗口。没有使用模拟 KHR、手工关闭着色器错误检查、重跑常规 FPS 窗口或测试 Android。

仅复算本目录的已脱敏结果不需要游戏或浏览器。

```powershell
python -B .\verify.py
python -B .\verify-gpu.py
python -B .\verify-q2.py
```

## 计时说明

- 参考[包内测量方法](../61-r8-first-turn/METHOD.zh-CN.md)、[probe.mjs](../61-r8-first-turn/probe.mjs) 与 [report.mjs](../61-r8-first-turn/report.mjs)。按各自 Columns 解释数组。Q1 和 Q2 均设为 1280 × 720、DPR 1，画布实际 1280 × 720。自适应、镜头晃动、模糊与时间流动均关闭，固定时钟 10.35、天气 0。通过右键从 (820, 340) 拖动，每步至少两个动画回调，实际偏航为 −0.005 × 水平像素偏移。固定步自然推进，未强制各次浏览器调度相同。
- 分别记录游戏就绪、第一条可信事件发出和处理、主画面 render 返回、下一帧起点。主画面返回未包含后处理和显示器呈现。launcherReturn 另有 Node 起点，不能与页面时间直接相减。起拖时刻有差异。没有在收到输入前设置等待队列完成的屏障，未测试就绪即刻抢转。
- 逐帧 CPU 提交与游戏记录的 rAF 采用相邻帧配对。第 n 帧的提交对应第 n+1 帧的 prevRAF。最大间隔对两次移动之间全部非移动帧一起取值，包含每圈最后一次移动之后的间隔。另查起拖前和二圈后的采样尾部。阶段手势总耗时包含输入排队、脚本步进和渲染。
- 按程序键 SHA-256、通道、uniform 和属性数量匹配首用。准备帧的 prepMirror / prepScreen 对应绘制时的 mirror / screen。取真实完成标记的返回时刻，要求严格早于首次日志开始时刻，即 trueAt 小于 logAt 减 logMs。不存在同毫秒排序歧义。时钟分辨率内的 0.0 ms 仍有实际调用。程序完成与链接成功分别验证。
- 每轮均由包内断言检查无错误、无碰撞全量回退、步数一致、关闭的接收端及双挡架。脱敏报告保留 52211 个 Forge 部件、10 区、65 骨骼、28 动作、7784 个受控对象与 106 个活动对象。GPU 组另查无 62 钩子。只上传上述数值、程序哈希和脚本，不上传原始追踪、个人路径或浏览器资料。
