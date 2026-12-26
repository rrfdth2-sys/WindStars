# R8-57.1 · 完整世界私有试玩

请先看[Windows 交接](PC-HANDOFF.zh-CN.md)和[试玩说明](START-HERE.txt)。私有包共 17,783,629 字节。完整解压后使用专用浏览器资料目录，保留原版所有目录和存档。首次可用高画质。硬件实测与候选功能验收分别记录。

[生产构建](web-coach.json) 与[空档启动](native-survey.json)通过。此候选采用 [P0-56](https://github.com/rrfdth2-sys/WindStars/commit/c6e61934069dfb3be57b28180effd37d9bfe5fb6)、[M02-48](https://github.com/rrfdth2-sys/WindStars/commit/3e5097fc8f43ddb9e1676ced600eff539823afa1)、[C03 联合操作](https://github.com/rrfdth2-sys/WindStars/commit/a6d9b67274b53a4d51b7aee5cf97edc41df17426)，在 joint 完成后加入 [M02-49 的按钮焦点修复](https://github.com/rrfdth2-sys/WindStars/commit/5b7086fc695a6cd5f1036d8f3a252e0368b41948)。另保留所有原版和独立候选。

| 检查 | 实测 |
|---|---|
| 全源码 | 845 份，SHA-256 `83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061` |
| 单一生产 Web | 97 个文件，28,034,021 字节，清单 SHA-256 `115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a` |
| 原 R8 对照 | 70 个固定资源与整份世界来源逐项相同。TypeScript、30 项存档作用域与 6 项读前拒绝通过 |
| 原生模拟 DOM 首启 | 24 步 / 24 次 Rapier，风语草原出生，距站 322.090 m，站台面板隐藏 |
| 挂载 | 3 条原服务、5 辆车、2 台升降机、2 个挡架，Forge 7,784 个碰撞体，起步活动 106 个，56 查询守卫已装载 |

## 来源与边界

[清单](pinned.json) 固定输入提交、文件、Git blob、29 个开关和私有角色路径。共核验 31 项上游输入。构建只继承操作系统必需环境，使用 R8 原生产入口一次构建。生产工具内部生成世界与路径参数。保留真实入口 `https://appassets.androidplatform.net/index.html` 和原 V2 只读复制逻辑，未引入 47 的站台出生、localhost 或旧前缀。

在私有 P0-56 副本反查公共 P0-55，按 M02-48 已验配方只提取 47 的车辆服务。核对原客车摘要再应用不相交的五文件查询补丁。M02-48 收尾提交只更新文档和测试。C03 的 `joint` 导出保留已有输入归属，验证 11 份顺序差分与反向回退，调整九个文件。客车使用 `.m02-coach-panel`，全部 22 条默认站台选择器均排除它，保留 `.coach-actions`。M02-49 的唯一运行差分在这之后应用。指针点按后释放客车按钮焦点，Tab 聚焦后的 Space 与 Enter 保留原生按钮激活。正向、逆向、重放三次内容校验通过。未叠加其他动作美术、地图或误攀实验。

[前一版 57](https://github.com/rrfdth2-sys/WindStars/tree/1721f7ee1776c265394e8f72b60ab42722b830e7/checks/r8-unified-20261226)的合流和原生回执完整保留。最初按 55 分块名查找矿车模块失败，经核对，56 将它编入 `p0-query56`。改为检查可达分块与实际安装点，57.1 从干净目录重新构建，未嵌套专项包装器。回退先反向撤 49，再用 C03 原标记撤 joint。

## 复验

`node review.mjs` 可离线核对生产与启动回执。私有重建使用 Linux、Node 24.24.0、Git、本机匹配依赖、已有完整 P0-56 候选、R8 恢复资料、C03 c8c6189 的 host.ts 与 yard.mjs、专用合成种子。以下目录均在所有专项工作树以外，输出须为新目录。也可按清单分别从对应固定提交取文件至 INPUTS，以清单键名保存并核对 blob。

```sh
set -eu
umask 077
node collect.mjs "$REPO" "$INPUTS"
node prepare.mjs "$P056" "$INPUTS" "$REC" "$WORK"
node build.mjs "$WORK" "$REC"
node native.mjs survey "$WORK" "$INPUTS" "$C03" "$REC" "$SEED" "$WORK/survey"
```

GitHub 只放合流与启动工具、逐文件摘要和裁剪后的回执。私有资源、游戏构建、完整轨迹、种子和存档均留在私有环境。回退只需关闭候选，切回原有独立目录。保留正式地图、原 A、B25、G、5.8 m NO-GO 和 1,040.45 m 封闭 Forge，新增轨道 0 m。未改主分支、develop 或 PR 1–6。未安装、签发或测试 Android，未测 RX 7700S、GT Pro 或用户存档。全网权限保持关闭。

## 同版原生回归

下列均在 57.1 重新运行。Node 原生驱动实际加载完整 R8、Rapier、真实角色与车辆服务，以模拟 DOM 运行原输入处理。只用空档与隔离的合成 V2，原动作和固定物理步。飞至站外使用干燥天气。网页触控、实机与 GPU 性能单列。

| 入口或操作 | 核验结果 |
|---|---|
| [空档](native-spawn.json) | 7,289 步。风语草原，自主飞行两段，中途落地回能，沿原七级坡道步行进站。全程未触发救援传送 |
| [站外 V2](native-ride.json) | 5,037 步。站外 13.104 m 恢复，站台面板隐藏，步行 14.283 m 后选车。8 个保护键保持原值 |
| 两次的客车 | 原矿车未变。客车原 5 个句柄，空驶 18.73929 m，载客往返 37.47858 m。车内拒收板，窗座落座，窗内→观景→窗内，东端禁止下客，同车返站。起身 40 步无攻击或输入排队。站上踏板拒收，离开约 0.709 m 后两次净空通过，再上原车，最终下车走出站。回读安全保存位置 |
| [空车紧停](native-brake.json) | 第 734 步速度 0.454294，下一步归零，无位移，保持 30 步，车门关闭 |
| [矿车](native-mine.json) | 1,388 步。客车禁用，矿车正常开关。8 个部件，碰撞体 1→9→1，重绑两次，活动 106，未降级 |
| [主动 Q](dash-comparison.json) | 原 R8 与合包从草原同点按 Q。两边都是 lunge，位移 2.831909 m，前 35 步六位小数位置摘要相同，第 99 步落点差 0 |
| [公开半径接口](native-fault.json) / [缓存原型接口](native-raw.json) | 两种只在测试施加的异常均在下次求解前恢复 7,784 个碰撞体，还原后仍保留全量。公开接口先触发 shape-change:setRadius，原型路径触发 query56-player-edit。首版测试曾混用两层原因，已拆开复核 |

**性能 HOLD。** 草原飞行第 45 步、正常 Q 第 36 步均进入 out-of-domain-or-motion。站外步行至召车保持 106 个活动碰撞体，客车开门第 1,379 步进入 dock55-owner，恢复全量。矿车证书首开时没有被客车占用。客车第二节刚体与地板、车顶、墙、座椅、踏板仍需独立安全证明。8,192 格上限不变。不推算显卡性能。站外上坡仍测得 1 步误攀、21 步离地。

`node check-native.mjs` 逐项核验。按前述步骤完成 survey 后，使用同一 WORK 运行以下命令。对照需要 829 份原 R8 源码，摘要见 [来源](source.json)。

```sh
for lane in brake ride mine spawn dash fault raw
do
  node native.mjs "$lane" "$WORK" "$INPUTS" "$C03" "$REC" "$SEED" "$WORK/$lane"
done
node dash-reference.mjs "$ORIGINAL_R8" "$WORK" "$REC" "$SEED" "$REFERENCE_OUT"
```

### 焦点修复前后核对

[八组对照](native-regression.json)逐项校验前版 Git blob。只排除源码、Web、驱动三个摘要及显示版本的范围说明，其他字段逐项相同，含全程位置、车体轨迹摘要、输入事件、旧键与首次回退。另在私有环境核对两版生成的每份 host.ts 与 yard.mjs，只有源码摘要、生产清单摘要与版本说明不同。模拟 DOM 下不触发真实浏览器焦点，按钮焦点验收另列。

```sh
node compare-native.mjs "$BASELINE_57_RECEIPTS"
node compare-native.mjs "$BASELINE_57_RECEIPTS" "$WORK_57" "$WORK"
python3 check-package.py
python3 pack.py "$WORK" "$NEW_PRIVATE_ZIP"
python3 check-package.py "$ORIGINAL_DELIVERED_ZIP"
```

跨平台重新压缩时 ZIP 字节可因 zlib 版本改变。原交付包校验 ZIP 完整摘要。生产目录按 97 项清单逐文件核对。解压后还可运行 `node play.mjs --verify`，不启动浏览器。启动器只在自己的离线浏览器上下文映射原 HTTPS 入口，不启动 HTTP 服务。未提供 Android 元数据时设置页走原有“安装版本不可用”路径。首个启动器试验把这个可选请求当作缺件，已修正并实测。

## 解压包实测

[桌面回执](desktop.json)来自独立持久资料目录，Chromium 158.0.8127.0、ANGLE SwiftShader、640×360、DPR 1。在封装后通过游戏内设置选「高」，未向游戏代码注入体验开关。实际解压的 117 个游戏、启动与说明文件均与最终 ZIP 逐字节一致。最终包额外附带三个同级元数据文件，未改变任何运行内容。

- 第一次空档在风语草原，原始存档键不存在。设为离线，服务工作线程未接管。两次各按需读取 86 项。全量清单已逐一校验。
- 实按 W，站稳后位移 1.195152 m。关闭自适应后画布 640×360，仍为高档。保存位置按草原原点换算，水平误差 0.000549 m。退出浏览器，再用同一资料目录打开，位置水平误差 0.000458 m。设置保留，原始存档键仍为空，无页面错误。
- 80×45 采样均可见，3,348 个不同 RGB 值。检查实拍画面中的角色、草原、湖面、瀑布与远景。保留性能记录按钮。未计时，未验证硬件帧率和音频。Windows 有界面启动待本机核验。
- 首版 57 的启动自检原先计划直接比较世界坐标与 V2 区域偏移。读到草原偏移后停止旧试跑，57.1 使用站点标识和草原原点换算后重新检查。自检未修改游戏存储规则。

```sh
# EXTRACTED 为 ZIP 内 WindStars-R8-57.1 所在目录。使用单独的本地 Chromium。
CHROMIUM_BIN="$CHROMIUM" node screen.mjs "$EXTRACTED" "$NEW_BROWSER_DIR"
```

触控回归独立使用原生步行到站后保存的合成 V2，只用于检查站台布局和触控。绘制与输入实测不计入任何硬件帧率对比。

### 站台触控

[同一份生产 Web 的触控回执](touch.json)使用 Chromium 158.0.8127.0 和 DPR 0.5。原生站外 V2 步行至第 686 步后留下的测试位置仅用于回放站台。首次安装和正常空档仍从草原进入。未把站台回放当作 Web 自然到站证明。

- 960×540 与 640×360 各测选车、空车驶来和紧停三种状态。每次仅一个站台面板。选车使用原网格，客车时使用 `.m02-coach-panel`。共检查 98 个控件实例及 239,497 个圆内采样点，未发现遮挡、越界或裁切。
- 18 次受信触控含两次蓄力、禁用按钮、边缘点按与取消。只产生选客车和紧急停车两个点击。确认紧停后焦点位于 BODY。连续观察 222 步，空驶 1.249009 m 时紧停。车速从 1.384173 在下一步归零，位移 0，保持 101 步。原车辆未变，门和封闭权限均保持锁定。
- 原有八键一致，86 份本地内容按需加载，外部请求为 0。实际加载一个 sealed-cells 和一个 p0-query56。控制台有一条旧初始化参数形式警告，无页面错误。
- 此轮浏览器实测止于空车紧停。开门、座位、收板、同车返程来自上述同版原生回归。焦点长按与键盘激活的 DOM 证明见 [M02-49 独立试验](https://github.com/rrfdth2-sys/WindStars/tree/5b7086fc695a6cd5f1036d8f3a252e0368b41948/checks/m02/local-m02-train-ux-20261224/49-input)，没有把该局部试验计作整图长途 Web 测试。

```sh
# 必须先由同版本原生 survey 和 brake 生成站外与步行到台的合成 V2。
CHROMIUM="$CHROMIUM" node touch-web.mjs "$WORK" "$INPUTS" "$NEW_TOUCH_DIR"
node check-web.mjs
```

`review.mjs`、`check-native.mjs`、`check-web.mjs` 和 `check-package.py` 默认检查同目录内已归档的回执。新跑的记录保存在独立输出目录。保留原包即可回退，用户进度不在 ZIP 或 GitHub 中。
