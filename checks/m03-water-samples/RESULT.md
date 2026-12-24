# M03 水面反射提交实验

**交付结论为 HOLD，供核心审阅，暂不启用。** 本阶段只用 Q1 的单采样反射通道测试远处站场构件。开关默认关闭。此前的反射材质合批 `299805f` 保持 HOLD 和关闭。此前矩阵复用与静态合批保持开启。

## 来源与动机

基线为 `e47e9999281e6e4115305f9a882214ffbfaa4eee`，包含 P0-14、`5c06ce2`、`e47e999`。此前实测帧见 `../m03-frame-matrices/measurements.json`。按通道统计如下。

| Q1 草甸第 31 步 | 绘制 | 占总调用 | 三角形 | 占总三角形 |
| --- | ---: | ---: | ---: | ---: |
| 反射 | 4280 | 64.51% | 2188349 | 41.56% |
| 阴影 | 163 | 2.46% | 519081 | 9.86% |
| 主画面 | 2192 | 33.04% | 2558618 | 48.59% |

反射中站场 Lambert 盒体有 2,614 次调用、41,520 个三角形，占该通道调用的 61.07%，仅占其三角形的 1.90%。这里只解决其中一部分 CPU 提交，不能代表远区植被或 Forge 面数优化。

## 最小接入与回退

- 已回读的源码与构建提交为 `c5347dea969f403c19121474da65a3d5f39b49bc`。在独立候选上执行 `git apply --check checks/m03-water-samples/runtime.patch`，通过后应用同一文件。补丁只改 `src/sky.ts` 和 `src/world/yard-samples.ts`，共 4,304 字节，SHA256 为 `35a9f2d0548d8dfa72c5f7d2860410e4d06259b78f7bfdadaf987d8c552bb6b2`。使用 `revision.json` 核对前后文件摘要。旧版 `checkpoint.json` 仅保留早期 Windows 记录，曾出现的错误固定视角断言和首版打包差异均未作为通过依据。
- 保留原 `samples` 组合与 `VITE_WS_PRIVATE_M03_STATIC_SUBMIT=1`、`VITE_WS_PRIVATE_M03_FRAME_MATRICES=1`、`VITE_WS_PRIVATE_P0_YARD_SAMPLES=1`。仅在受控复验中增加 `VITE_WS_PRIVATE_M03_WATER_SAMPLES=1`。不设置 `VITE_WS_PRIVATE_M03_MIRROR_SUBMIT`。回退可去掉水面开关并重新构建，或先用 `git apply --reverse --check` 检查再反向应用。没有地图、物理、灯、联锁、档案、挡架、签名或正式版本变更。
- 每次按反射相机自己的模型视图矩阵与目标视口重新计算。仅考虑已验证的站场独立静态单位盒体，最近深度至少 96 米，每边留 1/8 像素余量。仅当投影包围范围至少在一个轴上覆盖不到任何像素中心时，才在该次反射中临时跳过。主画面前通过 `finally` 恢复，转向不依赖上一帧。近景、投接阴影、多重采样、裁剪、不同目标、非标准投影等走原路径。
- 云端实测使用 `tools/m02-unified-web.mjs` 和原项目私有输入。30 个 P0 运行文件、两目标文件和相关入口摘要通过，14 份 P0 与两份 M03 前置补丁逐段检查。810 项源码清单与 Windows 整体摘要不一致，具体文件尚未定位，整树同源性 HOLD。Windows 未提交目录没有在切换后改写，更新版未在 M02 联合版复验。
- TypeScript、原生、补丁双向验证均通过。原生固定 56° 正向、转身、转回、近看跳过数依次为 1,816、0、1,816、0，正向复核 14,528 个角点，主视口同视角原版和候选均为 1,604。原生用模拟 GL 回调验证了 17 种保护分支。真实帧的视角随游戏动态调整。
- 原始未打补丁、修订版默认 OFF 与 Windows 基线的 93 项产物均为 27,974,041 字节，逐文件清单 SHA256 为 `641b0356fbd979aab3d822a83127ba2701fa4125b3dda3afa10f30f7bc57d51b`。ON 比 OFF 增加 361 字节，全部构建的 70 项非代码文件完全一致。正常 ON 包无审计回放。首版因运行时导入改变共享导出顺序，OFF 差 1 字节，已改为纯类型导入。首版已标记为废弃。

## 实际运行结果

**PASS · 独立站场几何覆盖。** 取真实站场网格的顶点、索引和模型视图矩阵，在 Mesa llvmpipe 单线程离屏 GLES 上按 512×320 的反射视口绘制，视角固定为 56°。保留每个盒体独立的索引绘制，单采样，关闭面剔除和深度拒绝，以恒定颜色检查任何可能的片元覆盖。分别读取原始、过滤后和仅被跳过三组覆盖掩码。所有坐标仅在本地管道中传递。这个测试不复现原游戏明暗、材质、镜面合成或阴影。

| 视角 | 子集绘制 | 子集三角形 | 覆盖像素 | 被跳过部分单独覆盖 | 差异像素 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 朝前 | 2549 → 733 | 30588 → 8796 | 52 → 52 | 0 | 0 |
| 转身 180° | 0 → 0 | 0 → 0 | 0 → 0 | 0 | 0 |
| 立即转回 | 2549 → 733 | 30588 → 8796 | 52 → 52 | 0 | 0 |
| 近看 | 2523 → 2523 | 30276 → 30276 | 29912 → 29912 | 0 | 0 |

上述朝前绘制减少 1,816 次，子集三角形减少 21,792 个。转身时该组已在视锥外。转回后原始与过滤后掩码均恢复，近看保留所有可见盒体。不能从此前 6,635 次全帧调用直接减去这个独立试验的 1,816 次。两者的相机视角和渲染范围不同。

**PASS · 云端完整世界启动。** 从本地构建入口生成审计 Web 包，使用 Chromium 158.0.8127.0、WebGL2 SwiftShader 和合成 v2 存档运行 `paired/meadow/1`。启动耗时 169442 ms，实际分辨率 760×420，10 区 52,211 个封闭构件、3 个所有者、两端缓冲均启用。接收端封闭、无路由授权。启动时核对 8 个合成旧键。启动耗时只记录本次观察。

**HOLD · 整帧验收。** 只执行了一次整帧测试。410 秒保护时限到达时，`__p0Snapshot` 尚未返回，驱动记录了 `GPU stall due to ReadPixels`，没有足够信息认定唯一原因。测试已退出，临时锁已释放。整帧 ON 与 OFF 的绘制数、三角形、CPU 与 GPU P50/P95、主图、反射图、打包阴影逐像素对照、转身回放及结束时旧键复验均无有效整帧结果。不报告性能增益。先前的 6,635 次调用和 5,266,048 个三角形仅供归因。

**NOT RUN** 包括修订版 Windows Edge、RX 7700S 实机、持续 FPS、触控、Android、APK、签发及与 M02、P0 新版的联合运行。只有原始平台取得合格的整帧对照后，才有依据重新评估默认开关。

阶段回读依次为 `98fd3f93d01822235ac40dd67293f80949baacce`、`dcf41120c554c07e7591ad81dc8c8a4bc7969484`、`c5347dea969f403c19121474da65a3d5f39b49bc`、`1b967f58c6a3f764705755be8e207c2ebcdbc0e4`。最后一项包含 `coverage.json` 与 `cloud-web-hold.json`。测试脚本不进入正常构建。

## 复核范围与重放

`cloud-chain.json` 记录前置补丁摘要与两套源码树摘要。`cloud-native.json` 是修订版原生结果。`revision.json` 记录修订版补丁和被替换的首版差异。`builds.json` 含未打补丁、默认关闭、开启与审计四组产物的摘要。

在空的独立副本中重放。仅复制该目录的脚本、`runtime.patch`、`revision.json`、`checkpoint.json` 和 `.gitignore`，不要预放生成的 JSON。保留 `checks/m03-frame-matrices/{measurements,live}.json` 和 `checks/m03-render-batch/screen.json`。准备用户已授权的原始离线包、本地 `inputs` 和锁定依赖，缺少任何原件应停止相应测试。仓库不含私有输入、浏览器、产物、图片和存档。

1. 从 P0 `7ee4e106d897eaca7d7da8b48dea2b1641c50a6f` 的 `checks/p0-local-20261224/<阶段>/` 读取前 14 份原始 `manifest.json` 与 `changes.patch`，按 `cloud-chain.json` 的标签存为 `checkout/<阶段>.json` 和 `checkout/<阶段>.patch`。把从基线取出的两份前置 `runtime.patch` 放在 `checkout/m03-render-batch.patch` 和 `checkout/m03-frame-matrices.patch`。
2. 从隔离目录根运行下列命令。所有私有输出仅放本地。浏览器参数指向这次使用的相同云端二进制，执行前核查 P0 与核心锁。离屏几何验证可以先独立执行。完整浏览器命令仅供有独占测试条件的复核。

```sh
d=checks/m03-water-samples
mkdir "$d/private"
node "$d/cloud-replay.cjs" "$ARCHIVE"
node "$d/cloud-run.cjs" native
node "$d/cloud-control.cjs" control=off
node "$d/cloud-run.cjs" build tsc inactive=off live=on paired=audit
node "$d/cloud-attest.cjs"
node "$d/coverage.cjs"
cp "$d/private/paired.json" "$d/paired.json"
nice -n 10 node "$d/cloud-web.cjs" "$CLOUD_CHROMIUM" "$P0_LOCK" "$M02_LOCK"
```

测试成功后用 `node "$d/report.cjs" water` 严格检查原视角、帧内重复、物理摘要、主图、反射图、阴影和计时。只有遇到本次相同的超时条件才使用 `cloud-hold.cjs` 生成脱敏回执。完整网页原始日志只留本地。
