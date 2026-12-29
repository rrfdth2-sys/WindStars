# 镜月湖双鲤 · 制作与复验

## 依赖与边界

本候选以 [127K Four](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab) 为父版本。沿用其[恢复说明](../k-127-four-20261228/README.zh-CN.md)和有授权的本地输入。使用原版私有源码树 857 项、发布前的离线入口 101 项及运行组件 17 项。这里只存增量、检查程序和脱敏证据。没有完整源码、用户存档、运行包、模型包或可安装文件。

| 校验对象 | SHA-256 |
| --- | --- |
| 私有 Four Web 原始压缩包 | `57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4` |
| Four 源树，排除依赖目录 | `701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae` |
| 原 Web 清单 | `c1c06468ed700c272cf44f0e40394842025030c29c1a4ad5dbe8eb8e4fd59e06` |
| 湖岸增量 | `c11c95703eed7687fbceca1e65ad419becf6af30b5e07640389e699551275cd3` |
| 候选源树 860 项 | `705c445f257002fb47d632ab3b0a0ab7bd8dac81470d8a47cbe729ab0600b245` |
| 候选 Web 清单 | `a4ca0ad8662317219da5af69f9cfbc1b49299d58474346614fd7d92f8c83d05e` |

三份新增内容都在 `src/preview/m04-tour/` 下。`lake-forge.json` 给出坐标、尺度和颜色，`lake-art.ts` 生成几何与姿态，`lake.ts` 提供本次游玩的状态和原星图选项。已有 `tea.ts` 仅接入包装器，`tools/m04-69.mjs` 更新茶棚入口摘要并增加 3 个文件校验。用 `git apply --reverse mirror.patch` 可在隔离源码副本中撤销。构建器实际执行应用、反向还原、重施，并逐字节比对。若撤销整个候选，改回 Four 原目录的启动入口即可。

## 复现

使用 Node 24.24.0、Three 0.180.0、Rapier 0.17.3、TypeScript 5.9.3、Vite 6.4.6 及原版锁定依赖。Python 运行时保持断言开启。这里的环境变量指向已授权材料，均为绝对路径。输出目录必须未创建，放在同一文件系统内以复用固定资源及运行组件的硬链接。不要在硬链接上原地覆盖资源。

- `HERE` 指向本目录。
- `FOUR` 内含父版本恢复出的 `coach/`、`flags.json` 和 `source.json`。依赖已挂入 `coach/node_modules/`。
- `ENTRY` 是已验证的 Four 私有 Web 原目录，含 `play.mjs`、`web/`、`runtime/`。
- `PUBLIC70` 提供原 70 份固定资源。`INPUTS` 含 `field-habitat-v1/districts.json` 和 `flora.json`。
- `OBSERVER` 和 `WALK_CSS` 指向父链的原 `observe.mjs` 与 `walk.css`。构建前校验这两份文件及以上关键输入。
- `CHROMIUM` 为同版离线 Chromium。受控 Web 测试仅在隔离、无网络的云端 Linux 测试环境使用，测试入口使用原 launcher 自带 test 选项。磁盘上的真实用户目录不参与。

```sh
umask 077
python3 "$HERE/build.py" "$FOUR" "$ENTRY" "$PUBLIC70" "$INPUTS" "$OBSERVER" "$WALK_CSS" "$OUT"
node "$HERE/geometry.cjs" "$OUT" "$INPUTS"
blender -b --factory-startup -t 1 --python-exit-code 5 --python "$HERE/forge.py" -- "$OUT"
(cd "$ENTRY" && flock /tmp/windstars-render-serial.lock node "$HERE/web.mjs" "$CHROMIUM" "$OUT/fixture.json" "$OUT/before" before)
(cd "$OUT/runner" && flock /tmp/windstars-render-serial.lock node "$HERE/web.mjs" "$CHROMIUM" "$OUT/fixture.json" "$OUT/koi" trial)
```

`trial` 选择青鲤，`after` 选择朱鲤。每局必须使用新的输出目录。测试使用与高画质启动相同的 `openWorld({high:true,...})` 和正常存档恢复。合成旧键由原迁移器生成，只在浏览器启动前写入独立临时测试资料目录。起点是镜月湖 L0 地区相对偏移 `(-0.5, 1.55, 3.5)`，朝北，固定白天 10:21，视口 992 × 600，高画质，自适应关闭。使用真实 Playwright 键鼠事件。进入后只读取既有的角色、HUD、绘制和完整求解观测值，不写入游戏对象、镜头或时钟。合成旧键按完整字串比对，不提交旧键内容。云端软件渲染只能支持功能和画面核对，不能把墙钟时间换算成硬件 FPS。

## Forge 与 Blender

原创建模复用 M04-D 的 `Ink`、`tube`、珐琅共享材质、逐顶点发光和既有瓦片显示管理。没有外部角色、模型或新纹理。湖面月环与莲花合为一个网格，岸花与两盏小莲灯合为另一个，双色纸鲤各一个网格以便单独转动。四个网格共 3,706 个三角面，顶点缓冲 444,720 字节，含位置、颜色、法线和发光系数。沿用原可见距离，高画质地标 53 米、花岸 40 米，低档地标 37 米、花岸 25 米，原有 1.5 米滞回。地下隐藏整组。超距隐藏仍保留原管理器的四次包围盒距离检查。没有独立更新循环，放灯期间才改变两条鱼的姿态。

| 参数 | 值及含义 |
| --- | --- |
| 坐标 | 米。Three 的 X、Y、Z 对应 Blender 的 X、−Z、Y |
| 月环 | 中心 `(-18.20, 3.52, 64.60)`，半径 2.53 米，56 段双边珐琅镶金 |
| 水面 | 原 `moon-lake` 的 Y = 0。七处浮莲中心均核过水体与底高 |
| 灯座 | 东灯 XZ `(-14.18, 73.96)`，西灯 `(-22.86, 71.36)`，根部高度按现有地形三角面取样 |
| 站位 | 东 `(-15.50, 2.00, 75.50)`，西 `(-21.35, 1.72, 73.08)`。两处接近判定半径 1.08 米，高差小于 0.69 米 |
| 观景 | 须在地表站稳、朝向湖面、组和网格可见、两尾入画，累计 0.24 秒，每显示帧最多计 0.08 秒。菜单暂停不推进 |
| 动画 | 2.6 秒，绕行半径 1.43 米，轴向浮动 0.26 米，朱鲤顺时针，青鲤先转向再逆时针。无常驻逐帧粒子或实时灯 |
| Blender | `geometry.cjs` 输出本地 `paper.json`。导入脚本将分件写成顶点组，保留 `Ink` 与 `fire` 属性、一个日间预览材质。1–79 帧看朱鲤，100–178 帧看青鲤，30 帧/秒是制作时间轴 |

`MirrorStudy.blend` 只在本地生成。重用时可在 Blender 里追加该文件的 `M04 | Mirror Lake` 场景，或修改新的隔离副本中的配方后重新生成，并为任何代码变更更新校验和重新验收。Blender 检查仅回读网格、材质和变换，实际美术以 Three 的游戏内截图为准。离线 Node 导出器载入与构建相同的两份固定目录数据并设置离线来源，单独测试几何。组件测试的 DOM、脚点、镜头是测试输入，不用作实机或 Web 步行证据。
