# WindStars · M02 交付与回退说明

**当前可玩版本仍是原 A。** 本次交付物包含 D19 到 E21 的四文件源码差分、接入步骤和校验记录，没有新增游戏程序。不要将补丁复制进 A 的 game 目录。E21 未获全图放行，60 FPS 尚未达到。

## 启动已交付的 A

1. 从已保存的文件中取原 `WindStars-R20-FullMap-20261224.zip`。大小 16,508,000 字节。SHA-256 为 `9bb9dc4d0ed713bdef5f7495d2630bed9e27101de6ee12e90fb58dd259a8fa6f`。本轮已从文件库取回核验，没有再次上传。
2. 在装有 Microsoft Edge WebView2 运行时的 Windows 上，将整个 ZIP 解压到新建、可写的短路径，例如 `C:\WS\A`。保留 game 文件夹、三个 DLL 和许可文件，双击解压目录内的 `WindStars.exe`。如已使用 A，直接保留原目录和原 desktop-profile。不要引入正式存档或覆盖原目录。
3. 用 WASD 或左侧摇杆移动，拖动画面转向。银岭换乘站召原车，等停稳后放下踏板，走入车内再落座。离车先起身，沿踏板走回站台再收板。地表客车和矿车独立。自然路肩下车、封存轨接及跨层全程不在验收范围。
4. 原 Windows 启动检查在短路径 30.9 秒进入 READY。长路径曾因 IndexedDB 不可写退出。如看到存档保护提示，关闭该副本，保留原目录，改用新的短路径解压。勿清理现有存档或关闭保护。原 ZIP 的中文说明文件名使用 GBK，部分跨平台解压工具会显示乱码。

## 本轮复核结果

| 对象 | 结论 | 依据 |
| --- | --- | --- |
| 旧 A 安装包 | PASS | [本次校验](44-verification.json) 对上 ZIP 哈希、CRC、111 个文件总清单、110 条内置校验、103 个 Web 文件和 R20 模型摘要 |
| A 原入口及乘降 | 历史限定 PASS | [Windows 短路径](32-windows.json) 与 [Edge 召车](30-touch.json) 对应同一份 Web 清单。原矿车召回 16.887 m，停稳后乘降，车内收板被拒绝，起身后恢复胶囊，刷新后保留原车和泊位。8 个合成旧键逐项一致 |
| A 原草地路线 | 历史限定 PASS | [Q1、1280×720 往返](31-windcomb.json) 共 22 段、93.035 m，终点偏差 0.609 m。122 次采样均接地，未覆盖每个物理步 |
| D19 基线 | HOLD | [原 Windows](41-windows.json) 可启动。[历史性能对照](40-summary.json) 中 D19 静止为 6.152 FPS，短路线为 4.560 FPS，移动帧间隔 P50 / P95 为 205.9 / 319.2 ms。该成绩仅属 D19 的单次短测 |
| E21 源码 | 限定 PASS | 两种差分顺序与合并补丁相同，四个前后像和逆向回退已核实。两项新增开关关闭后，[原 Windows 构建的 103 个文件](42-off.json) 与 D19 一致。[原生夹具](42-native.json) 含 10 组射线和 64 步、25 项核对。第 20 步完成 20 次求解、19 次索引重建、52,211 项全唤醒。[13 项矩阵核对](43-cloud-checks.json) 使用渲染器替身，未测 GPU |
| E21 实际入口 | HOLD | 原 Windows 离线，实测末段、静置接地、同车乘降联锁、8 旧键终读和两张原图未能复核。本轮未启动整图或生成游戏包 |

历史与本次证据严格分开。原 A 的 WebView2 使用临时检查配置，用户实际 desktop-profile 未测。真实存档、手机、Android、签发以及本轮新 Web / Windows 整图构建均为 NOT RUN。游戏仍有低帧率和交互等待，近处草花可能挡住车内视野，部分顶部按钮文字拥挤。

## 源码接入顺序

仅在获得完整原始工作区后，在隔离副本操作。保留原 A、C18、D19 和已存在的 E21。交付包本身不含游戏源码树、模型、私有资产或 node_modules。

1. 基线是 [D19 7387e8d](https://github.com/rrfdth2-sys/WindStars/commit/7387e8d36029b6c9b4d21c3d268114db566dcc23) 对应的本地私有源码树。GitHub 提交保存差分和回执。先核验 [D19 输入](39-d19.json) 的 874 项、12 个宿主输入及 [变更表](42-stage.json) 的四个 before。当前云端原档的 797 项汇总不同，宿主仅 9/12 匹配。Open-Preview.mjs、Start-Preview.cmd 和 source/node_modules/.package-lock.json 缺失或摘要不符。缺任一项即停在 A。
2. 只在干净 D19 源码副本执行一次 `git apply --check /path/to/42-runtime.patch`，通过后执行 `git apply /path/to/42-runtime.patch`。将命令中的 /path/to 换成解压后的补丁所在目录。使用 [合并补丁](42-runtime.patch)，SHA-256 为 `aa5f2b9db831e08f0bde00744a7751629301d3991e1669bd8d8d28794f4e5696`。已含 P0-21 和 M03 矩阵复用。不得再叠加两份上游补丁。核对四个 after、仅一次 mountRidge 和 874 项的 output。按原脚本的路径排序及 SHA-256 算法核对，不得跳过哈希检查。
3. 恢复原 Windows 工作区时，先只读查看现有产物和日志。已有 Map-E21-R20 时，在 M02 根目录按原 [42-build.mjs](https://github.com/rrfdth2-sys/WindStars/blob/3257976338e12587c9eaee20b5abc39606ad9490/checks/m02/local-m02-train-ux-20261224/42-build.mjs) 使用 `--verify` 校验关态，再使用 `--experiment --verify` 校验原双开态。若需在全新独立环境复现完整准备步骤，按 [原始准备脚本](https://github.com/rrfdth2-sys/WindStars/blob/3257976338e12587c9eaee20b5abc39606ad9490/checks/m02/local-m02-train-ux-20261224/42-stage.mjs) 的原始输入要求，从未应用补丁的 D19 开始。该脚本使用原上游补丁，不能接在第二步已应用补丁的副本后运行。
4. D19 的 `VITE_WS_PRIVATE_M03_STATIC_SUBMIT=1` 保留。只在 E21 实验对照启用 `VITE_WS_PRIVATE_P0_LOCAL_RAYS=1` 与 `VITE_WS_PRIVATE_M03_FRAME_MATRICES=1`，默认均不设置。保留全部其余原始开关、固定步、全图与同画质。镜面合批、水面采样实验继续关闭。[P0-22](https://github.com/rrfdth2-sys/WindStars/tree/04ef570b1cf4580e05ffd59bcd45d3540d4f70cc/checks/p0-local-20261224/22-dock) 和 [P0-23](https://github.com/rrfdth2-sys/WindStars/tree/73ddb3e32ed42cdfa07b80fe6457f70aa12cc854/checks/p0-local-20261224/23-leaves) 缺同版联合安全证据。P0-24 至 26 安全 HOLD。均未接入。
5. 程序回退直接关闭试验副本，使用原 A。仅撤回 E21 的实验改动时移除两个新增变量并按同版重建，目标是 D19 关态清单。源码恢复优先使用未改动的 D19 原副本。在已应用合并补丁且无其他修改的副本，可先 `git apply -R --check /path/to/42-runtime.patch`，通过后再 `git apply -R /path/to/42-runtime.patch` 并核对 before。

## 恢复后的验收边界

先读原 `evidence/map-p021/edge-5XIHIS/receipt.json`、d19.png、e21.png 和会话 90829 退出状态。只读核对三段原始结果、脚本和精确构建哈希。保留原 +24 断言，按实按 D/A 按下与松开的同固定步以及等长中立窗口核查 +60、+120 支撑、接触对象、竖向速度和恢复。换块时 66,225 → 66,219 → 66,225 本身不能判定丢失碰撞。缺字段、步号不配对或旧键未复读均维持 HOLD。不得把其他分支的石块接触记录作为 E21 复验。

全程保持 52,211 项封闭碰撞库存、双挡架、0–5.8 m 禁接与新轨 0 m。未修改正式地图、B25/B26、原 G、主干或 PR，未生成 APK。原始提交和材料路径见 [43 阶段输入清单](43-inputs.json)。
