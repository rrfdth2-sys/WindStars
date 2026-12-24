# P0-37 · Windows 完整世界私测包

**PASS** 本机已生成 `WindStars-P0-37.zip`。从新解压副本启动原 Windows 宿主，23.4 秒到达游戏就绪状态。启动器测试完成后自动退出。**HOLD** 持续帧率和连续接地。本阶段没有改变运行代码、地图或画质，也没有新的性能收益声明。

## 启动与回退

把 ZIP 全部解压到新建的短路径可写目录，双击 `WindStars-P0-37\WindStars.exe`。保留同目录的三个 DLL 与 game 文件夹。需要 Windows 和 Microsoft Edge WebView2 运行时。进度保存在本目录的 `desktop-profile`。退出后可重新打开原版的独立目录。请勿覆盖其他版本或移入正式存档。[随包说明](START.zh-CN.txt)

- 文件大小为 16,516,966 字节。ZIP 的 SHA256 为 `9d23d63a3e8e2981263648aac849b7695aed84e60abb6b7476b7312f8fb40dae`。
- 在本机 ZIP 所在目录运行 `Get-FileHash -Algorithm SHA256 .\WindStars-P0-37.zip`，可与同目录的 `WindStars-P0-37.zip.sha256.txt` 比较。包内有 BUILD.json 和 SHA256SUMS.txt。
- GitHub 仅保存脚本、操作说明和脱敏回执。ZIP、游戏文件、原始模型、DLL、可执行文件、个人进度和测试配置均不上传。

## 版本与可复核范围

运行版本为 [P0-35 f853b82 的 opt](https://github.com/rrfdth2-sys/WindStars/tree/f853b82a3d76727992b400f8ae752fe51e89f0f7/checks/p0-local-20261224/35-water)。P0-36 的提交只保留在分支历史中。使用原 P0-35 实测构建，未叠加 P0-36 的 FRAME_MATRICES，未重建或修改原入口。完整开关和校验值见 [archive.json](archive.json)。这些开关只属于该私测包，未改变项目默认设置。

| 内容 | 实测构建中的开关 |
|---|---|
| P0-30 地下普通段和土建碰撞 | P0_FORGE_ORDINARY、P0_FORGE_CIVIL 开 |
| P0-32 玩家查询 | P0_STATION_SELF 开 |
| P0-34 实例和主画面静态提交 | P0_RENDER34、M03_STATIC_SUBMIT 开 |
| P0-35 水面反射站场过滤 | M03_WATER_SAMPLES 开 |
| P0-36 跨通道矩阵复用 | M03_FRAME_MATRICES 关 |

表内省略前缀 `VITE_WS_PRIVATE_`。本机对照了 882 个源码输入及 P0-35 的变更摘要。103 个 Web 文件共 28,169,022 字节，含 70 个非代码文件。Web 清单 SHA256 为 `12a2f4696dfe02a3566dc6b56fcec32708ab666ffbcbe3e5c8698bbd93689897`。原角色、完整地图、渲染设置、材质、光照及铁路逻辑均来自该构建。封闭线路、原挡架及 0–5.8 米禁区不变。

[打包脚本](package.mjs) 复用本机已核验的 Windows-App-Preview 宿主及许可，按清单复制。解压后 112 个文件全部与封装前一致。无现成用户配置、存档或开发依赖。脚本要求本机原输入和全新的输出路径。对照时在原专属工作区从空输出开始，用 `node checks/p0/37-preview/package.mjs`，再用 `powershell.exe -NoProfile -File checks/p0/37-preview/windows.ps1`。这些是开发核验命令，游玩只需解压和启动。不同打包时间可能产生不同 ZIP 摘要，逐文件内容另有独立校验。

## 本轮 Windows 启动验证

[验证脚本](windows.ps1) 从全新解压目录运行原 `WindStars.exe --check`，使用应用的本地离线映射和单独的 check-profile。WebView2 159.0.4402.78、Direct3D 11、AMD Radeon RX 7700S。宿主 3 次轮询遇到渲染忙，随后 ready 为 1，error 为空，性能面板存在，退出码为 0。未创建 desktop-profile。轮询时间包括加载和轮询等待，不能用于估算 FPS。[实机回执](windows.json)

## 沿用的 P0-35 实测边界

以下为同一份游戏文件在 Windows Edge 的[原始对照汇总](https://github.com/rrfdth2-sys/WindStars/blob/f853b82a3d76727992b400f8ae752fe51e89f0f7/checks/p0-local-20261224/35-water/summary.json)，RX 7700S，Q1，1280×720，1 倍分辨率，关闭自适应。此次 Windows 启动验证没有另测 WebView2 帧率，也没有强制改变桌面窗口大小或游戏偏好。

| P0-35 采样 | FPS | 帧间隔 P95 |
|---|---:|---:|
| 草地静止 | 7.175 | 177.0 ms |
| 草地行走 | 7.957 | 162.0 ms |
| 潮汐站行走短样本 | 12.334 | 121.1 ms |

P0-35 草地与水边同帧主画面和反射纹理一致。草地三次越界采样与停止点接地，全程仅 70/87 样本接地，保留 HOLD。潮汐站 64/64 接地，乘降恢复步行及实体，双挡架与接收端保持关闭，八个合成旧键复读一致。这些均为先前证据。没有足够证据支持再加一项会改变画面的优化，本轮只验证交付。

**NOT RUN** 本 ZIP 的人工长时游玩、WebView2 帧率、用户真实存档、全线运营、紧急制动、完整升降和 Android 真机。未签发 APK，未改正式地图、B25、主干或 PR。
