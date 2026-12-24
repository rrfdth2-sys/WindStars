# 43 · D19 与 E21 云端兼容核验

**限定 PASS，推广 HOLD。** 保留原 A 独立 ZIP。D19、C18、A 不覆盖。E21 仅供隔离验证。未修改游戏运行文件，未并入 P0-22 或新的水面实验。

## 可复用输入

- 基线为 [D19 7387e8d](https://github.com/rrfdth2-sys/WindStars/commit/7387e8d36029b6c9b4d21c3d268114db566dcc23)，采用 [E21 3257976](https://github.com/rrfdth2-sys/WindStars/commit/3257976338e12587c9eaee20b5abc39606ad9490) 的 [四文件差分](42-runtime.patch)。SHA-256 `aa5f2b9db831e08f0bde00744a7751629301d3991e1669bd8d8d28794f4e5696`。已有此差分时不要再次应用两个上游补丁。
- 保留 D19 的静态合批 `VITE_WS_PRIVATE_M03_STATIC_SUBMIT=1`，不设置镜面合批。仅在实验副本增加 `VITE_WS_PRIVATE_P0_LOCAL_RAYS=1` 和 `VITE_WS_PRIVATE_M03_FRAME_MATRICES=1`。同时移除两项并重建可退至 D19。还原源码先检查 `git apply -R --check` 再对该差分逆向应用。
- [41 个文件的提交、路径、Git blob](43-inputs.json) 包括 P0-21 `ebb8962`、M03 `e47e999`、原 D19 与 E21。对工作区归档的 SHA-256 和这些 Git blob 做逐项校验。独立夹具只提取源文件、测试数据与原有区域 JSON。没有替代模型或重新拼装整图。

## 已通过

1. [源文件回执](43-cloud-source.json) 记录四个 D19 前像和 E21 后像。按两种顺序应用两份上游补丁，再独立应用 E21 四文件差分，三个结果逐字节一致。三次逆向应用都恢复了完整前像。主入口只有一个 `mountRidge`。M03 上游主入口与 D19 整文件不同，合流后的完整 SHA-256 与 [第 42 阶段](42-stage.json) 一致。
2. [模块与原生回执](43-cloud-checks.json) 记录四个模块分别在未设置新增开关时的处理结果。esbuild 转换、Rollup 消除无用代码、esbuild 压缩后，四个模块与 D19 对应文件字节一致。单独检查中间语法产物时，local-index 仍留一条未使用的 `let playerRay` 声明，最终模块已消除。模块依赖按外部引用处理。完整 Web 的 103 个文件、28,151,778 字节关态一致来自 [Windows 第 42 阶段回执](42-off.json)，云端仅复核清单。
3. 在该源码夹具执行原始 `tests/p0-ray-native.mjs`，Rapier 0.17.3 共 10 组开关对照，命中、时间与原回执一致。仅限定站台和相机射线的即时重建从 1 变为 0。移动物体进出、超长、方向超限、角色未排除、自定义过滤、静态编辑和登记角色均保留重建。跨越顺序沿用原始测试，两组都在第 20 步完成 20 次求解、19 次索引重建和 52,211 项全唤醒，双挡架断言保留。全部 64 步、25 项检查与 [原 D19 唤醒回执](39-wake.json) 深比较通过。
4. 从已验证源码直接截取同步反射和主提交函数体，使用 Three.js r180 真实场景矩阵及渲染器测试替身。13 种情况覆盖启用、异常退出、两种合批开关、Q0、Q2、水面边界、远区、父相机、XR、已有渲染目标及原先禁用自动更新。每次只提交一次主画面，退出保留原开关值，启用与异常两例均验证天空矩阵回到相机位置。没有执行 GPU 绘制。

## HOLD 与 NOT RUN

云端原始归档含 797 个源文件，其整体表摘要与 [第 23 阶段](23-source.json) 不一致。原 Windows 主机清单的 Open-Preview.mjs、Start-Preview.cmd 和 node_modules/.package-lock.json 缺失或摘要不符。只能确认上述实际用到且已核验的文件。云端完整构建、真实图像、Edge、WebView2、真实召车与乘降联锁、8 个合成旧键终读、连续帧率、跨层和 Android 均为 **NOT RUN**。

Windows 离线前两版均观察到 route-intervals，E21 车站最后可见 finite-approach。进程退出状态与最终原始回执未取回。接地、同车退出、联锁、旧键、画面和整机性能均 **HOLD**。不根据部分日志推广。恢复时先只读 M02 原目录 `evidence/map-p021/edge-5XIHIS/receipt.json`，核对三段、脚本与构建摘要、两张原 PNG 和退出状态，避免重复整图基准。对 D/A 事件按同一固定步、同一松键步及同一中立时长比较，原 +24 断言保留，并检查 +60、+120、接触对象、控制器支撑与竖向速度。无法配对或数据缺失时维持 HOLD。32 m 地形换块的 66,225 → 66,219 → 66,225 计数变化本身不足以判断碰撞丢失。P0-22 的石块接触证据仅供判读，不能替代 E21 的原始路线。

## 复验

在新隔离目录使用原始归档及既有同版本依赖。按 43-inputs.json 将 GitHub 文件放在 `refs/<ref>/<path>` 或按其 name 放在 `refs/`。在脚本所在目录执行以下两行。输出目录 out 必须为新目录。第二个脚本发现已有原生回执时只校验该回执。

```sh
python 43-cloud.py WindStars-Local-Workspace-20261223.zip refs /path/to/node_modules out
node 43-guards.mjs out refs
```

正式地图、R20 角色、B25/B26、原 G、主干、PR、存档、0–5.8 m 挡架和封存线路保持原样。新轨 0 m。未签发或制作 APK。未推送私有素材、构建包或截图。
