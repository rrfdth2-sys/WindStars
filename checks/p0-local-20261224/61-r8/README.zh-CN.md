# R8-61 · 完整世界桌面候选

这是 [R8-57.1](https://github.com/rrfdth2-sys/WindStars/tree/c7732ae0147cc84b1a3a935c0deabf012fc68991/checks/r8-unified-20261226) 的独立私有 Web 增量。默认开启 `VITE_WS_PRIVATE_P0_FORGE_58=1` 与 `VITE_WS_PRIVATE_P0_TERRAIN59=1`。未引入 59 预热、60 或额外地图。画质与地图范围不变，保留 shader 原始报错。构建和启动自检通过，正式发布 HOLD。

## 输入及复验

- [58.1 四文件补丁](https://github.com/rrfdth2-sys/WindStars/blob/50eec4443fdb20dc5e750f44ab891354a488a820/checks/p0-local-20261224/58-r8/player58.1.patch)直接作用于 57.1。8,757 字节，不能叠在 58 或 regions-only 上。
- [59 主补丁生成器](https://github.com/rrfdth2-sys/WindStars/tree/a696c13482f9069cfb4bbad714652dc2635f2aa7/checks/p0-local-20261224/59-r8-terrain)与同目录的两份 TS 配套。直接使用其 19,306 字节主补丁，或按下例从同一提交生成。两份补丁均在[新配方](recipe.json)锁定长度与完整 SHA-256。
- [源校验](source.json)沿用原算法。输入 845 项，修改 5 项，增加 2 项，另 840 项仅读取。单独回退两份补丁、两个顺序合流、回到原源树后重放均一致。新源摘要 `7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21`，见[逐文件摘要](source.manifest.json)。
- [生产回执](web-coach.json)沿用原 29 项开关并加上述两项，单独绑定原角色。只运行原 `tools/m02-unified-web.mjs`，保留工具、世界来源、入口、V2 和 49 焦点检查。TypeScript、30 项 V2 检查和 6 项读前拒绝均通过。
- [Web 清单](web.manifest.json)实际 98 项，28,047,213 字节，摘要 `8f3adf48df6422f40712a63c67a6c534116b2094d343194d0ff261708391c78e`。相较 57.1 增加一个独立可达的 p0-terrain59 分块。77 项名称与字节均相同，包括全部 70 项固定资源。除入口 HTML 和脚本外逐字节一致，见[文件变化](web-delta.json)。
- [私有 ZIP](package-proof.json)共 121 项，17,788,888 字节，摘要 `8f8d080a34fe7556e3e644f89116e278ea5cd2f1bff10ceb8e8235e875a9e1f9`。只含 98 项生产 Web、17 项原运行组件和 6 个入口与元数据文件。ZIP 完整性、逐项比对和启动器 `--verify` 通过。工作区验包复用已逐字节核对的 Web，用硬链接避免重复大文件。

Linux 私有重建需预先准备原 57.1 的检查目录 CHECKS57、已验 WORK57（包括 coach、web-coach 和原回执）、REC、上面两个固定提交的补丁及工具。WORK 是与 WORK57 同盘的全新独立兄弟目录，目录内未改文件与旧源共用只读输入，不可直接编辑。使用 Node 24.24.0、Git、Python 3，依赖版本由配方锁定。所有输出均取新地址。

```sh
set -eu
umask 077
node "$CHECKS59/overlay.mjs" "$WORK57/coach" > "$PATCH59"
node compose.mjs "$CHECKS57" "$WORK57" "$CHECKS58/player58.1.patch" "$PATCH59" "$WORK"
node build.mjs "$CHECKS57" "$WORK57" "$WORK" "$REC"
python3 package.py "$CHECKS57" "$WORK" "$NEW_STAGE" "$NEW_ZIP"
```

请完整解压到新目录。Windows 需 Node.js 22 或 24 及本机 Edge 或 Chrome。先用 `node play.mjs --verify` 核验，双击 `Start-WindStars.cmd` 以高画质开始，保留终端。专属资料目录为 `%LOCALAPPDATA%\WindStars\R8-61\Profile`，与 57.1 分开。旧包和旧回执保持不动，回退关闭候选再打开原包即可。未上传游戏、私有素材、种子或个人存档。

原 G、B25、正式地图和 5.8 m NO-GO 双挡架保留，封闭 Forge 不授予通行，新轨 0 m。客车开门授权未解决，全量保护保留。首次转镜仍可能卡顿。未签发或测试 Android，未验证真机帧率。

## 同包复核

[候选实测](candidate-web.json)与[57.1 对照](baseline-web.json)均通过原启动器读取完整生产文件，专属空白资料、无网络、Chromium 158.0.8127.0 和 ANGLE SwiftShader。实际入口为 `https://appassets.androidplatform.net/index.html`。首次高档 640×360、DPR 1、关自适应与时间流动。系统浏览器启动脚本找不到二进制，改用已有的 158 同版二进制。以下为绘制调用和仿真计数，不能换算为硬件帧率。

- 两包从风语草原 L0 出生，站台面板隐藏，未写原 V2。三条原服务、五辆车、两台升降机、双挡架、10 个封闭区段、52,211 个视觉实例、65 根角色骨骼和 28 段动作均在。61 实际加载 87 个资源，含 p0-terrain59、p0-owner53、sealed-cells 和 p0-query56。无页面错误。
- 以原内置绘制统计核实 59 确实接管批次。高档出生两包分别在物理步 90 和 96 取样，全帧 5,324 → 4,685，主相机审计中 Forge 328 → 14。右键向左拖 224 像素（输入 yaw 变化 −1.12 rad），两包均于第 132 步同位置取样，全帧 2,002 → 1,693，Forge 169 → 14。这里的 right 标签指右键拖动，和下表直接改变相机旋转的视角不同。
- 在 61 原始 Web 页面，通过正常按键事件触发 Q。114 步内水平移动 2.8334 m，20 次逐帧采样，活动从 106 达到 2,119。接续 R 飞行并按住 W 和空格，60 步内水平移动 12.6240 m、升高 9.8831 m，11 次采样。2,013 个先前唤醒的碰撞体重新休眠，最后 106 个活动。两段全量回退与求解绕过均为零，双挡架保持实体。此处为同一段连续操作，独立 Q 轨迹见下文。

### 冻结画面对照

[三机位数字回执](frame.json)使用本次合流的同一生产场景，1280×720、Q1、DPR 1。离线诊断仅在内存中记录安装 59 前的原绘制函数与第 3 帧对象，在同一步切换原绘制和已安装的生产绘制函数。没有代替生产模块或注入另一个 Three。仅切换观察相机，未移动角色、未验证穿越全图。每个视角各一次 A/B。

| 视角 | 全帧绘制 | 主画面 | 反射 | 阴影 | RGBA 差异 |
|---|---:|---:|---:|---:|---|
| 相机右转 1.12 rad | 14,647 → 4,869 | 7,222 → 2,364 | 7,262 → 2,342 | 163 → 163 | 反射仅 2 像素，单通道最大 1 级 |
| 回返结构近景 | 3,372 → 2,631 | 3,209 → 2,468 | 未启用 | 163 → 163 | 0 |
| 地下 | 394 → 264 | 231 → 101 | 未启用 | 163 → 163 | 0 |

全部三份主画面及阴影哈希分别相同。主相机原始批次逐一核验深度查询，跳过的 496 批均无可见样本，保留地下 109 批通过样本。保留结构位置、法线与已选矩阵次序。不能据此断言首次转镜提速或全图无差异。

### 物理、车站与保护

[原生短程](native.json)在该 847 项源码及 98 项 Web 输入运行 Node + 真实 Rapier，模拟 DOM，仅用空档或固定合成档。沿用 57.1 已验驱动和断言。三个用例的位置、动作、接触、轨迹摘要与原版一致，全部 892 步均保留双挡架。

- 独立 Q 共 99 步。水平位移 2.831909 m。第 36 步原 7,784 → 1,181，第 40 步活动 2,119，另有 4,670 个非 Forge 物理件仅在求解时屏蔽。全程未绕过，含注册共 12 次完整索引更新。
- 站外 V2 恢复、沿原七级坡道行走 14.282928 m 后召唤客车并紧停，共 766 步。第 734 步速度 0.454294，735 步归零，未前进，保持 30 步，车门关闭，8 个保护键未改。全程活动 106。没有测试开门后的性能，未授予客车门豁免。
- 27 步异常测试。第 24 步后调用胶囊半径修改接口，当场恢复 7,784，原因 `shape-change:setRadius`。恢复原形状后继续三步仍为全量。

```sh
node review.mjs
CHROMIUM_BIN="$CHROMIUM" node launch.mjs "$NEW_STAGE/WindStars-R8-61" "$NEW_BROWSER"
CHROMIUM_BIN="$CHROMIUM" node launch.mjs "$BUNDLE57" "$NEW_CONTROL"
CHROMIUM_BIN="$CHROMIUM" node frame.mjs "$CHECKS57" "$CHECKS59/compare.mjs" "$WORK" "$NEW_FRAME"
node native.mjs "$CHECKS57" "$WORK57" "$WORK" "$REC" "$SYNTHETIC_SEED" "$NEW_NATIVE"
```

`review.mjs` 仅离线检查回执。重测时另设全新输出目录。完整 ZIP 已从个人文件库按固定版本回读，与本地包逐字节相同并再次通过 ZIP 检查。Windows 同机复核时沿用已有 57.1 真实对照，固定图形档位、分辨率、相机、合成档与入口。首次转镜和重访分别记录，独立报告 Q、飞行、客车开门的全量回退及模拟时间。硬件帧率待测。
