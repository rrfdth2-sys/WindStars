# RX 7700S 上的 R8-63 与 P0-127 + 127K 短测预检

**HOLD。A₁、K、A₂ 均未启动，各 0 帧。** 本轮没有屏幕呈现或自然 rAF 的新读数。地下、召车、地表均未测，无法判断提速或画面一致性。帧间隔、步数、推进率、整段墙钟、GPU、CPU、绘制调用和三角面数均在 [hold.json](hold.json) 的 `observedNow` 中留空。完整 Web 联程保持 HOLD。[原生 27,983 步](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-128-forge-20261228/journey.zh-CN.md)没有重跑。

## 两项独立阻塞

1. **缺准确的私测源树。** R8-63 收据要求 854 项，整树 SHA-256 为 `c904e5237d2bdf7475369a4d2f63e4f299c8aaa3604ed359727206854fd96513`。在用户已交付的 WindStars 工作区定向检查 5,542 个目录及 18 个 ZIP 索引，未出现读取错误。未找到 `src/world/p0-motion83.ts` 或 `tools/m04-69.mjs`，也未识别出 K 启动器。现有 R8-69 的 849 项重算为 `87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f`，只具备 8 个补丁目标中的 6 个。两份固定提交的递归清单分别为 [5494666](https://github.com/rrfdth2-sys/WindStars/tree/54946666744e73fb7a04f08e4ecc4f8946621537) 的 514 个文件和 [36e04b2](https://github.com/rrfdth2-sys/WindStars/tree/36e04b28b81e6cc9ec053160d3a457e3ad2e146c) 的 604 个文件，均无 TypeScript 源文件。
2. **可用物理内存未达启动线。** 用已校验的原机监控脚本只读查询电源、最近输入和内存。两次均在进入 GPU 竞争采样前停止，不能推断 GPU 空闲。

| 2026-12-28，UTC+8 | 交流电 | 空闲秒 | 可用字节 | 可用 GiB |
|---|---|---:|---:|---:|
| 12:22:03 | 接通 | 9,633.703 | 6,297,812,992 | 5.86530 |
| 12:31:25 | 接通 | 10,195.844 | 5,850,845,184 | 5.44902 |

目录统计只覆盖指定 WindStars 工作区。跳过依赖、Git 元数据、缓存和浏览器配置目录等，详见 [scan.py](scan.py)。ZIP 检查不解包。较早的广泛校验在定向检查完成后主动停止，未用于上述计数。未复制源码树、转移私包、构建、调用玩家存档、启动浏览器、结束用户应用或修改系统设置。AI 和 DeepSeek 内容保持原样。

## 已核对的输入

- 本机原版交付 ZIP、126 项 SHA256SUMS、101 个 Web 文件、17 个运行组件与原版启动器均通过。Web 清单为 `84b734187b5d1213b64965e5cae3a1ad08b603a232fc51af2a4362e9a13f90cb`。原 `guard3.py` 和 `observer.mjs` 的摘要与上次采样日志一致。原版观察器读取的 38 个路线点已独立解析并核对。完整摘要见 [本地核验结果](hold.json)。
- 按 [复核说明](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-127-motion-20261228/replay.zh-CN.md) 读取 [motion.patch](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-127-motion-20261228/motion.patch) 与 [kinematic.patch](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-127-motion-20261228/kinematic.patch)，逐字节 SHA-256 依次为 `3df3ac2c79c28379070b5c0d06153dcf2614c89a1f5348cb42942acf9a944873`、`2ae5e1c455ae62109c1da003968c4c071b556d0a63a8c467415695f3df80a0de`。与 [正反向回执](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-127-motion-20261228/reversal.json) 一致，涉及 7 和 4 个路径，并集 8 个。仅复核了补丁字节和目标路径，未在本机应用或回退。
- 回执中 127 中间树为 `ee12fd6e666a8eaa0afd9ff8323f11cd0c6200f6a7c898011c234d6a24bbd3f2`，K 树为 `3a8ccc194980a9706a8b7b443d3d3ccf09ccb30b82b38595d233e1b09fc1e7c9`。[K 构建记录](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-128-forge-20261228/k-build.json) 给出的 Web 清单为 `ea9cdc2033594a1835f7bce6ebffd2a6a4114c74378d2f351baf99a04af9e209`。本机没有验证到该产物。
- [参考构建器](https://github.com/rrfdth2-sys/WindStars/blob/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-127-motion-20261228/build.py) 另需私测构建根、原观察器与样式、依赖和输入，并固定 Node v24.24.0，使用 `nice`。本机当前 Node 为 v24.14.0。此差异只涉及照搬参考构建流程。原版启动器此前已在此机运行。

## 独立对账的历史地表读数

以下仅为 [6ce476c 旧地表记录](https://github.com/rrfdth2-sys/WindStars/blob/6ce476cb0b40461c05024777d8dda78b591aaf29/checks/r8-63-rx7700s-surface-20261228/README.zh-CN.md)，不属于本轮 A/K/A。将本机上次固定高的 6 个窗口与 [脱敏表](https://github.com/rrfdth2-sys/WindStars/blob/6ce476cb0b40461c05024777d8dda78b591aaf29/checks/r8-63-rx7700s-surface-20261228/trace.json) 分别按同一列序规范化，158 行帧、49 行主机采样和各窗口时长的合并 SHA-256 均为 `c611db27ceea67b96b0f6db9ad78335f26a47b1479b7d3eb6d40597a01bb796c`。排除了自适应高画质的 25 帧。

| 固定高 1912 × 948，DPR 1 | 旧地表值 |
|---|---:|
| 自然 rAF 帧率 | 7.0566 FPS |
| 帧间隔 P50 / P95 | 133.5 / 183.6 ms |
| 模拟 P50 / P95 | 67.4 / 98.2 ms |
| 绘制 P50 / P95 | 52.5 / 81.8 ms |
| 测试进程组 GPU 3D P50 / P95 | 14.3818% / 19.7903% |
| 测试进程组 CPU P50 / P95（全机容量） | 8.511% / 15.046% |
| 绘制调用 P50 / P95 | 4,844 / 5,279 |
| 三角面数 P50 / P95 | 6,694,612 / 6,799,967 |
| 模拟步和模拟时间 | 946 步，15.76667 s |
| 六个采样窗口墙钟合计 | 22.498 s |
| 每墙钟秒推进的模拟秒 | 0.70080 |

帧率等于帧数除以 rAF 间隔之和 22.3904 秒，分位数取最近秩。模拟按 60 Hz 折算，若也用帧间隔之和为分母，推进率约为 0.70417。窗口起止与帧边界有偏差。各窗口之间还有操作时间，不能用这些合计数代表一条连续路线的耗时。GPU 读数是进程组最忙的物理 3D 引擎利用率，无法代替 GPU 时间戳或屏幕呈现帧率。

## 只读复核

使用 Python 3.12。以下命令不会下载文件、启动测试或写入游戏目录。尖括号中的路径指向已有授权本地文件。可单独选择所需检查项。

```sh
python -B verify.py
python -B scan.py "<WindStars 工作区>"
python -B inputs.py --baseline "<含 bin 和 guard3.py 的原测试目录>"
python -B inputs.py --coach "<已有授权的 coach 目录>"
python -B inputs.py --patch-dir "<原回执所在目录>"
python -B inputs.py --candidate "<已获授权的 K runner 目录>"
python -B surface.py --trace "<6ce476c 的 trace.json>"
python -B surface.py --trial "<上次本地 trial03 目录>"
```

[verify.py](verify.py) 只检查归档自洽性及 10 项负控，不认证硬件。[inputs.py](inputs.py) 的 CHECKED 仅指所选输入匹配，无法放行游戏。异版源码返回 HOLD 和退出码 2。现场还验证了用原版代替 K 会被拒绝，历史帧间隔改动 0.1 ms 也会被拒绝。[surface.py](surface.py) 的两种输入都只输出历史摘要。

## 复测起点

- 仅当既有授权原树匹配且参考依赖齐备时，才可在隔离工作树按顺序应用两份补丁。原高画质配置只增加 `VITE_WS_PRIVATE_P0_RAIL_127=1` 和 `VITE_WS_PRIVATE_P0_TIDE_127K=1`。禁止用其他试验、旧源码或改写的打包脚本代替。继续保留 70 项固定资源检查、原启动器完整性检查和全部铁路联锁。
- 每次启动前都需交流电、空闲至少 20 分钟、可用内存至少 6 GiB、GPU 无竞争。原监控脚本采三段 GPU，须有有效计数，外部最高引擎不超过 5%，计算引擎不超过 1%。运行中以原独立进程组监控，检测到用户输入、失去交流电或可用内存不高于 4 GiB 时立即停止本次测试。
- 优先以同一路线、同一视角测地下短段。原观察器的 `route` 跳过地表往返，在路线索引 18 采集地下窗口，然后还会继续到低站乘车。短测应在地下窗口结束后停止。它不包含高站召车。不要把低站步行报告成召车。原监控脚本固定验证基线包，观察器还绑定基线资源名，K 需要分别核验启动器及 Web 清单，复用同一份已校验的路线点。
- A₁、K、A₂ 每轮使用全新隔离配置和有窗口的离线浏览器，确认 RX 7700S / ANGLE D3D11，固定高、1912 × 948、DPR 1、晴天 9.10，保留原震动和模糊设置。记录同段起止状态、镜头、墙钟、每帧计数、主机采样及同视角画面。采用自然时钟，受控回调不计设备 FPS。三轮缺一或画面、路线、联锁失配时不报告增益。

仅保留独立核验分支。B25、G、正式地图、双挡架、NO-GO、main、develop、PR 1–6 和 Android 签发均未改动。
