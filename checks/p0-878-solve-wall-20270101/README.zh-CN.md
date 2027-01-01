# 878 山麓版 W02S 原生求解计时增量

**离线 PASS，默认关闭。** 已为实发 878 准备独立的 Windows QA 入口。保留原玩家目录和 877 W02。没有启动真实浏览器、运行实景、采集硬件数据、修改产品或另发试玩包。设备测量为 **NOT RUN**。

## 需要补的唯一设备读数

暖机后在原草原出生点保持接地，按原高档、固定尺寸、动态分辨率关闭，原地水平转镜头 10 秒。只读取有效记录中的 `stats.solveWallP95Ms`。单位为毫秒每固定步，测量范围是遮罩全部写完之后、恢复开始之前的原求解调用。该值包含调用边界和可能的线程停顿，不能拆出 15 个网格的维护成本。线程 CPU 和 GPU 字段留空值 null。原始 rAF 时间保留，只作窗口关联，不报告 FPS。

[上轮归因](../p0-878-pair-cost-20270101/README.zh-CN.md)已确认当前 Rapier 缺少按网格的计时。另核了 877 [W02](https://github.com/rrfdth2-sys/WindStars/tree/checks/k-877-journal-straight-w02-20270101/checks/k-877-journal-straight-w02-20270101) 的实际派生入口。其 `physicsPipeline.step` 包装在字符偏移 727377 处将计时累加到帧，在 740211 处写入帧级 `solverMs`，另存调用数。相同帧级和可以对应不同的逐步 P95，且 W02 对应旧游戏。见[字节检查](audit.json)。未从旧数字推算。

## 输入和交付物

|项目|SHA-256|
|---|---|
|原 877 W02 诊断 Web|`df0ae8ce603bb15ffccc67c020e5bd297dabf13fe4c8e64f4c6ae43341c0bd66`|
|原 878 玩家 ZIP，17,942,632 B|`9f78efdfd1883367e07d41b8003871ede28438dc034e4817d6bee4854d60ec1f`|
|原 878 源码，878 项|`60324d9f6141d3f3eec49150504e12092735899e57c7536342d22e2b51e68041`|
|原玩家 Web，101 项|`4599d12e3a3eeb3afeca38e49fab5e29e6da3d33bab5d6d58dc8f2110919608f`|
|W02S 内存响应，101 项|`74ffc887a926cf1ab5320202a5fc32416971d30182f16553ca7fb1d71848393d`|
|插入数据 web.delta，5,542 B|`c26379c51f46cf88314f84478346fd549ec5da6f42f7f3b0d868a2b0e75a39bc`|
|私有增量 ZIP，6 项，21,588 B|`f732b83c884b32514987d0827eb30658468bebb970cf7caed9aa17f770756cca`|

[身份清单](identity.json)包含新旧身份、Profile、两文件插入偏移与前后摘要。只增加主入口 8,305 B 和原求解模块 163 B，其余 99 项逐字节不变，包括 70 项资源。逆向去除插入段后 101 项与玩家版全部一致。没有写入玩家目录。原 W02 的校验、离线请求限制、启动、画质控制与 JSON 回执继续使用。采样数据结构只保留所需项。校验绑定新脚本和清单，拒收旧 W02 或其他版本的 JSON。

[私有压缩包清单](package.json)及[独立留存回读](retention.json)记录大小和摘要。原 ZIP 只读，另一个空目录从相同输入独立生成的小 ZIP 与留存回读逐字节一致。此分支不含游戏、资源、玩家档、设备记录或私有增量 ZIP。

## 设备使用边界

[启动说明](START.zh-CN.txt)随增量一起保存。两个文件夹并排，普通游玩继续走原 `Play-High.cmd`。诊断仅使用独立目录 `Play-Solve.cmd`，无参数启动器只做校验。`--high` 走原设置界面，Profile 和下载目录均独立。无桌面存档桥、旧档导入、浏览器服务端口或自动上传。关窗并移走增量即可回退。

1. 独立新档在草原出生点连续满足高档、缩放 1、自适应关闭、前台接地等条件至少 10 秒后，按钮才可用。开始需真实点击。用鼠标右键水平拖动画面，避免左键触发普攻。首个随后到达的回调开始计时。
2. 每一帧保存 rAF 时间、宿主实际进入时刻、镜头朝向、固定步数和逐步时钟对。原 `b.fixed()` 后、`_a(1/60)` 前登记步骤。求解调用前后使用单调 `performance.now()`。保留原 `finally` 恢复和异常传播。没有网格遍历、接触枚举、新物理查询或 GPU 请求。
3. 以第一帧进入时刻为起点，按求解开始时间取半开区间 [0, 10,000 ms)，纳入最后一次符合条件的完整调用。跨窗的其余时钟仍留在原记录内。首个超过窗口的回调结束采样。按升序第 ceil(0.95×N) 项读取，不求帧均值。10 秒内要求至少 20 个回调、60 个有效步骤，至少 5 个一秒区间有转镜，累计至少 0.5 弧度。这些只用于剔除明显不完整的样本。失焦、超时、原地偏移超过 0.15 m、位置或设置不符、丢步、多次求解等均不输出有效 P95。
4. `size` 依次为画布宽高、CSS 视口宽高、设备像素比、渲染像素比、绘图缓冲宽高。逐帧核对。对比记录须检查整个数组相同，硬件加速状态另行确认。局部状态仅在内存中用于守卫，不导出档案或坐标。保存时原文本与下载内容相同才写盘，冲突另起文件名。
5. 当前没有实机数据。菜单、右键手感、浏览器时钟精度、实际 WebGL 及 Windows 下载目录行为、驱动、GPU 和 Android 均未验。空闲录制不会新增计时读数，但独立 QA 窗口仍执行开关和画质检查。没有声称零运行开销。

## 模拟宿主验证

- [模拟启动](router.json)直接运行派生启动器，替换浏览器启动对象，读取全部 101 个真实响应。6 个不合法请求被拒。原设置选择高档并关闭自适应。8 个错误启动参数、缺包、错版或篡改校验用例被拒。
- [时钟及导出](clock.json)在实际派生的两段 JS 位置用宿主真实时钟包围一次模拟求解，顺序为遮罩写入、读钟、调用、读钟、逆序恢复。关闭和录完后新增读钟均为 0。独立的确定性时钟样例包含 100 帧、99 个相邻帧距、594 步，覆盖 0 步和 6 步帧。预置 P95 与复算均为 2 ms。这个数字只检验统计方法，绝非游戏耗时。
- 17 组中断、错误或不足样本不产出有效 P95。14 组身份、字段、时序、可见文本不符等拒收，另查错误来源和文件名。验证本地回读及重名不覆盖。首轮测试夹具把原 `b.begin` 一并截入，因替代宿主缺该变量退出。修正夹具截取范围后通过。随后加上缓冲尺寸及逐帧计数守卫，对归档解压版和独立重建版再次核对，未启动游戏。
- 原画质、地图、C03、冻结版本、玩家档、联锁、双挡架、0–5.8 m 禁接段均未改，新轨 0 m。无 APK。

## 复核

在本目录离线核对证据。

```bash
sha256sum --check --quiet SHA256SUMS
python3 -B verify.py
```

独立重建需要精确的原 878 源目录 SRC、玩家目录 APP 及其原 ZIP、已校验的旧 W02 运行目录 OLD 和其相邻 877 目录。W02CHECKS 是上方 W02 证据目录，其 SHA256SUMS 摘要为 `e1f7b125b357ee83a6ef97ca800d3296a866674b9f17bbbde23154c58f271297`。OUT 为私有空目录。均使用绝对路径，以 Node 24.24.0 和 Python 3 运行。以下仅执行校验和模拟。

```bash
set -eu
umask 077
D="$OUT/WindStars-South-Foothill-Solve-W02S"
python3 -B build.py "$SRC" "$APP" "$ZIP" "$OLD" "$OUT" > "$OUT/identity.json"
cmp identity.json "$OUT/identity.json"
node "$D/trace.mjs" --verify "$APP"
node audit.mjs "$OLD" "$D" "$APP" > "$OUT/audit.json"
cmp audit.json "$OUT/audit.json"
python3 -B mock.py "$W02CHECKS" "$D" "$APP" "$OUT" > "$OUT/router.json"
cmp router.json "$OUT/router.json"
mkdir "$OUT/meter-home"
HOME="$OUT/meter-home" node checks.mjs "$D" "$APP" "$OUT/meter-home" "$PWD"
cmp clock.json "$OUT/meter-home/report.json"
python3 -B package.py "$APP" "$OLD" "$D" "$OUT/rebuilt" > "$OUT/package.json"
cmp package.json "$OUT/package.json"
```
