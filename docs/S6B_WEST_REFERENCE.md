# S6-B 第一批干廊 · 辉晶洞窟与沉钟遗迹

不是全域发布。仅在本仓已有工程中选启的西线试玩，正式世界仍不默认加载。

## 改动范围和美术

- **辉晶洞窟南肩**：旧横剖面 74→79 米之内，仅 74.65–78.35；上部自然弧面配流纹、
  薄层和 8 处垂落，未碰相邻浅溪、旧晶体、旧灯、地面与柱脚。
- **沉钟遗迹北喉**：旧横剖面 103→108 米之内，仅 103.65–107.35；上部是断台阶与
  凿痕，改为锈色带和一处悬挂装配木梁、一个小灯。不向旧水洞扩大。不改斜坡。
- 原轮廓的整个下部 2.23 m 行走截面、原地板、旧顶盖与其它原结构在原程序中使用；
  西线生成器只替换两面墙的高位适配窗口（每处 3.7 m），不重做路网或场景运行时。
  新矿壳由同一组面供 Studio、Three.js 和 Rapier，未加不可见的低位障碍。
- 不更改地表、矿梯、交通、角色、原水体和存档，保守保护原禁止地点；仅用原批准
  运行资源，共用原来的模型、渲染、碰撞与场景灯池。不新增 E10 候选或第三方资源，
  未要求打开、修改或导入玩家真实存档。矿灯与支架为静态，不引入载具。
- 旧地板及顶盖没有翻新，本批没有修复旁边所有旧方块；照片中边界外旧矿壁保留。
  后续矿脉、深水、横向拓展另有范围审批。

## 工坊、编译、查验

在 Studio V2 打开「打开西线干廊试样」，可分别调岩相、浮雕强度和高位支护数；应用后
可撤销/重做，游戏试走启动隔离网页。未在两段用手写逐点替换玩家存档。可从同一
JSON 工作流复现。需要 Node 24 与 Chromium（`CHROMIUM` 可以指定本机路径）。

```sh
mkdir -p .studio-build
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-west-recipe.json .studio-build/west-project.json
node tools/forge.mjs generate .studio-build/west-project.json .studio-build/west-review
node tests/s6b-west-guard.mjs .studio-build/west-project.json
node tests/s6b-west-ui.mjs .studio-build/west-project.json

# 先生成或取回 f96bc6a 冻结的折光样板 districts.json；此文件不能由候选生成器重新定义
node tests/s6b-west.mjs ../windstars-s6b-ref /path/to/frozen-echo-districts.json .studio-build/west-review/districts.json .studio-build/west-result.json
FAST=1 node tools/forge.mjs trial .studio-build/west-project.json studio/examples/s6b-west-tour.json .studio-build/west-review
node tools/forge.mjs trial .studio-build/west-project.json studio/examples/jade-tour.json .studio-build/west-review
node tools/forge.mjs build .studio-build/west-project.json .studio-build/west-review
```

基线远端 `f96bc6ab934687943757fe0d4d5921906a76632e`，tree
`849957c765e1b7762b8ef642160bb2958796b58b`；基线实际渲染/保存脚本确证 3019 合法+
965 负例。针对西线工作流的老三区未启用基线使用原栖灯谷和稳定的老世界。
候选数据规范 SHA256 `4733dae48ba5e6d8c95f595e7d91c0b3c2f610c528630f0d2a0e9af6d1dd111f`。
双逐点比较：3019 / 3019 原合法点可原位，965 / 965 负例仍拒绝（区域、层级和朝向
一致），坐标最大差 0.08133 μm，仅为 Float32 射线/JSON 表示差；3019 地板射线通过。
1796 原生几何面与 Rapier 实际三角网格一一相符。即便试样存在，未选择时原宿主照常。
4 对 1280×720 实机位镜头，原镜头位姿、朝向、角色位姿、FOV、层次、尺寸逐字段完全
相同。未使用生成图或二次图像编辑。照片是实际游戏高质量设置的本地软件 WebGL，
不是手机帧率指标。

西线双向实际行走：1397 次真实 60 Hz 物理步、全程 L-1 及 0 游泳/飞行，从南壁至
北喉原坡边再返程。4 处恢复点，实际重载总偏差 0.0004 m，原正式槽哨兵不动。
另有 Stage 1 旧矿区已冻结的 37,096 条探针、旧 12 例页面真重载、两条湿路线 14,714
步和五层 33,914 步。第一批西线修改没有新增踏入湿区的线路，与旧线路交接仍要测试。

## 工作量，不把 QA 当作地图生成速度

本阶段 2 个墙区配方、2 个生成轮廓、1 项装配次数。一处共享西线截面适配器、
没有新地图专用引擎、没有任一逐坐标修补。范围、参数、构图与数据足尺检查约
15:00:15–15:05:35 UTC（约 5 分 20 秒区间，含夹具/选择位置和共享适配代码、
照片准备及前台调参，并行任务不计独占人工工时）。实际 CLI 创建项目 wall 0.815 s
/ CPU 1.052 s，生成总表 wall 0.841 s / CPU 1.122 s（含未修改栖灯谷）。隔离单区
21 次热机/清空缓存的中位数：

| 地块 | 该段编译 CPU / 墙时 | 同源岩壁+物理壳 CPU / 墙时 | 面数 |
|---|---:|---:|---:|
| 辉晶南肩 | 1.444 / 1.379 ms | 0.608 / 0.541 ms | 928 |
| 沉钟北喉 | 3.153 / 1.715 ms | 2.596 / 1.019 ms | 868 |

基线浏览器墙时 12.350 s；候选三套独立浏览器正负靶点 QA 77.583 s（共享主机负载）；
路线 CLI 36.392 s；工坊通过真界面编辑/撤销/重做/编译/试玩 40.044 s。不要将此
短样板的 1796 面或桌面生成耗时外推为全域、Android 性能。

## 独立交付说明

同名三个文件分别是游戏、审图和源码，不是三个安装包。只要试玩，下 Web ZIP
即可，整包解压，不直接打开 HTML。Windows 用 `Start-Windows.cmd`；
macOS/Linux 用 `python3 Start.py`。由验证过的本地启动器打开地址
`http://127.0.0.1:41664/#showcase=selenite-west-study`，关闭临时标签页不影响
正式存档。无默认试样的入口仍是风语草原。审图 ZIP 内 `对照图.html`
不需要连网，手机和桌面宽度均已实测，原 PNG 同包留存。

源码包按阶段 05 的 Git 树（`0190a62f3e92804193e194098134fa7245bb3c84`）封存
641 个文件，另包含 Web 同 SHA 的 6 个已准入构建依赖，排除 APK、签名密钥、
`node_modules` 和所有玩家存档。解包重新计算运行摘要
`eb6e36a998109977aefd05b435409a0226fd02d8363d3b426205f00b0b6bb8c0`，
与 Web 完全吻合。对应游戏源码的开发验收提交仍是 `060190127835dc8aa18a32ec49898b57111ee711`。
三包及独立视频 SHA 在 `checks/s6b/SHA256SUMS.txt`；后续记录不会重写这些 ZIP。

### 真游戏连续录像（单独的 MP4）

`WindStars-S6B-FirstDry-Walk.mp4` 是 10.65 s / 960×540 / 20 fps 的无声走廊实录。
从辉晶洞窟走向沉钟遗迹，最后原地转镜看高位支护，213 个实际 WebGL 帧，无传送、
飞行、游泳或机位剪切；游戏画面取自真实试玩而非概念图。完整解码并核对起、中、末
三处画面。该录像是单向美术取景，独立 QA 往返仍见 1397 步记录。使用软件 WebGL
高档绘制和逐帧读取，录制墙时 9m25s **不是运行中只有这么多帧率的测量**。需 Node、
Chromium 与 FFmpeg 才能复现录像编码：
```sh
node tests/s6b-west-film.mjs .studio-build/west-review/districts.json s6b-west-walk.mp4
```

可复用核心改动净增减（不含自动生成物）共 +183 / -25 行；其中 West 共用轮廓
适配模块 112 行。工坊/预览/校验 +81 / -8 行，两块区域的工程参数只用一份 47 行 JSON；
实际验收的连续试走和镜头是独立数据，不是地图专用运行时。
