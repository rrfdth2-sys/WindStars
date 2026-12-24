# 风与群星之境 · M02 铁路工程测绘册

**隔离 Web R8 ON · 2026-12-24 · 测绘基线**  
95 个文件，27,962,788 B，清单 `72eaf861ab7037f0e7b4f7d47fc77b2d1f3f3343cebc7b6fa0c3bdb29be5e98d`。实体量、站籍、地图显示和实驾记录分别核算。全网通车 **HOLD**。本分支新增轨道 **0 m**，新增公开站、通车里程、运行闭环、行车授权均为 **0**。Android、签发均未执行。

[原地图与导航接口审查](MAP-AUDIT.md) · 五层地图、三服务、11 个原始站标。地表按注册线扣重后显示 825.749642 m。矿脉层井车默认视窗遮挡已复现，定位后显示。

[离线只读分层图](navigation/preview.html) · [操作与接口](navigation/README.md) · [四幅预览](navigation/sample.png) · [复验数据](data/navigation-check.json)。下载 HTML 后在本地打开，点“开启只读图”。默认关闭，工程层另开。未接入正式地图。

## 同版证据总图

[单页总览 SVG](evidence.svg)把原图登记、工程补层、封闭 Forge 与两份 R8 回执分开着色。主平面和两处放大均以相同的 XZ 纵横比例投影，不同窗口的比例尺各自标注。井下以 open 静态状态留空两种活动岔段。03–05 图的工程轴线与原图登记口径有别。

![世界平面、井口及车场实测区间和归档断点](evidence.svg)

蓝色只标原井高口 H01 和车场 K01、K02、P02 这两份回执所覆盖的区间。K、P 的颜色表示空载召车，不能与原井载车上升合计。低口一侧的推算距离没有着蓝。井轴不补线，H 参照点与 Y 端头之间无连接边。

## 图册

[下载 12 页矢量 PDF](output/pdf/M02-R8-rail-atlas.pdf) · 内含中文书签、可检索桩号和来源。下表各张均可单独打开 SVG。

| 世界与分层 | 施工与断面 | 站籍与对照 |
|---|---|---|
| [01 全世界铁路三维轴测](drawings/01-world-axon.svg) | [05 地下轴测与十区里程](drawings/05-forge-axon.svg) | [09 地表四线纵断面](drawings/09-profiles.svg) |
| [02 地表 L0](drawings/02-surface.svg) | [06 Forge 标高、坡度与横滚](drawings/06-forge-profile.svg) | [10 独立构建与模板](drawings/10-references.svg) |
| [03 地下 L−1](drawings/03-shallow.svg) | [07 12° 典型横断面](drawings/07-bank-section.svg) | [11 站位与设备坐标](drawings/11-stations.svg) |
| [04 地下 L−2](drawings/04-deep.svg) | [08 原井、车场及归档断点](drawings/08-shaft-yard.svg) | [12 历史首环计程](drawings/12-circuit.svg) |

![R8 世界轴测与工程量，含封闭工程](drawings/01-world-axon.svg)

## 工程量

| 层 | 固定中心线 m | 两种岔位全部绘出 m | 归档内既有端头 m | 每组互斥岔位只计一次后的轴线 m |
|---|---:|---:|---:|---:|
| L0 | 1,484.251416 | 37.472861 | 0.800000 | 1,506.724277 |
| L−1 | 206.908248 | 0 | 0 | 206.908248 |
| L−2 | 865.850793 | 10.000000 | 0 | 870.850793 |
| 合计 | **2,557.010457** | **47.472861** | **0.800000** | **2,584.483318** |

* 按原 `rail-line.ts` 每段 192 弦三维弧长桩号累计，图上里程沿中心线量取。固定段为名义中心线，钢头端缝、碰撞体长度、轨材双股展开量和车行距离各有独立口径。地表含局部隧道，按原服务层级归类。
* 六处道岔中，S43、潮汐、车场东、西四组各有两种 5 m 轨位，计量各扣去一个替代位。镜月、深谷两个支线尖轨各用 `ceil(n×3.48/L)×L/n`，`n=ceil(L/0.34)`，原线保留。工程轴线含封闭和试验段。两座可动台的 5.55 m 台轨均另列，19.73 m 与 58.435195 m 的升程均不计入线路里程。
* 联络服务图长 398.716317 m，独有区间 258.493038 m，约 140.223279 m 借用镜月、回程和栖月西岸。按原有轨权归属计一次。S43 西支用已装的 9 m，余下控制曲线不延画。
* [车场几何调查](https://github.com/rrfdth2-sys/WindStars/commit/7bb6b2e0cac7312c8a332bd4f62356d944667070)及[归档门槛](https://github.com/rrfdth2-sys/WindStars/commit/9ad55bf13d8a67eb2a4896302c2d16b981e2a543)覆盖 s=0–5.8 m。工程源在 s=5.0 m 起已有短端头，横挡中心落在 s=5.44 m。整段 **NO-GO**。挡架保留，5.0–5.8 m 仅记既有端头，未建区没有线段或跨车权连边。
* Forge 为 10 区段、1,040.450733 m 封闭实体，两端挡架在位，R8 的 `routable=false`。沿用 [c610305 工程分带规则](https://github.com/rrfdth2-sys/WindStars/blob/c610305a071cfa769ec98f447b8b1a8082414a78/tests/m02-forge-full-length-recovery.local.mjs) 取 Y ≥ −18 m 为 L−1、以下为 L−2。采样间隔 ≤0.02 m，二分定位四个跨带点。此规则仅用于封闭工程测绘，玩家层由游戏判断。原潮汐廊按注册层 L−2。
* 18 条分组轴线、122 个分段节点、104 条中心线边、13 个经坐标和有向切线核验的接触关系。图的边表示测量区间。13 个接触点按原主线、同址、封口和道岔分类，全部 `grant=false`。仅凭投影交叉、同站或同轨距均不能连边。井口之间无斜线跨层。
* 17 个唯一站位含原图 11 个、5 个既有宿主站位和 1 个独立换乘站。原井可见六个站标，井车实装停站表只有五个。沉星廊 S11 留作停用标记。北岸共站按原 ID 去重。公开可乘站和全网通车里程待同版验收，未设覆盖率分母。

## 同构建实测边界

| 独立回执 | 本次复核 | 未证明 |
|---|---|---|
| [R8 车场召车与恢复](https://github.com/rrfdth2-sys/WindStars/commit/ef75f30933ef553dbd5a2f4b44686c6fca0cb0a1) | 原矿车空载召车 16.886921 m，库位与月台 XYZ、桩号复核；落座后刷新后回安全地面 | 载客联运、车场矿车入井 |
| [R8 原井实触](https://github.com/rrfdth2-sys/WindStars/commit/1ac8029b49a7f070cedfc9d74837a7c09718a0a8) | 信号位 s=2.55，低台与高台中心均为 s=36.08331，实升 58.435195 m、3,019 步，带针运行 0。高口外净驶出 4.392302 m，19 个移动采样、864 次轨头读取，s=43.25061 停稳 | R8 下降、换车联运、全世界连续实驾 |
| [另一构建 R4/R5](https://github.com/rrfdth2-sys/WindStars/commit/76e6ccf57a88e25788bd564c5f63df638404afe9) | 原井升降往返的独立记录 | 不计入 R8 |
| [独立 Forge 原生回执](https://github.com/rrfdth2-sys/WindStars/commit/c610305a071cfa769ec98f447b8b1a8082414a78) | 原生夹具终点 s=1034.450733，返回 s=6.021541。起点 s=6 | 不提供 R8 运行授权 |

原井低侧起始桩号与端口差为 31.508308 m，属按已记录站址推算的净区间。不同车次、方向、升程及独立构建均不加总成全网实驾里程。本测绘复核既有 Web 回执，未新跑浏览器、真机或性能测试。

## 独立资料

[手动](https://github.com/rrfdth2-sys/WindStars/commit/b8c2930cbdc50b3a772e3f71ce354a449ad1a58c)与[自动](https://github.com/rrfdth2-sys/WindStars/commit/d014c5035ef558d9456072ce30e628afa5b3569a)各自独立的首环记录对上原站 XYZ 和 694.688185 m 环线行程，其中含 5.55 m 活动台轨，另有 19.73 m 升程。原回程 30 段、29 个内部接缝。R8 采用借轨联络服务且 S43 西口保挡，未重验首环。

[南鞍至银月](https://github.com/rrfdth2-sys/WindStars/commit/c52474602f01ceade7aeed695e0f966ce7b9af7c)的独立 80 文件候选，复算增量 124.998059 + 50.202090 m，另复用西端 15.117783 m，含两端旧站各 3.6 m 后单向实驾 197.51793 m。原 14.659 m 短样互斥，不加总。浮岛湾东端 18.2 m 见[双端试验](https://github.com/rrfdth2-sys/WindStars/commit/92b6a57178298da1a705ea682453a9606362933d)。

[单独客运长样](https://github.com/rrfdth2-sys/WindStars/commit/143fba247bc37e3fc8fffc1f9d828797146f4564)、[独立立体螺旋](https://github.com/rrfdth2-sys/WindStars/commit/ee1369361aeae3fa90db6f64aed976a31ec91498)以及两个地形模板只放在对照资料中。以当前轴线回溯[项目历史总账](https://github.com/rrfdth2-sys/WindStars/blob/handoff/ai-resources/docs/PROJECT_STATUS.md)的跨候选 V8，剔除车场和封闭 Forge，另纳入上述三组独立接线，台轨另列后复算 1,677.871723 m。与账面 1,683.421723 m 相差约 5.55 m。[历史分项复算](HISTORICAL-LEDGER.md)把差额定位到地表。在 V6 前、V6、V7、V8 各自的账面数上，单列一座 5.55 m 台轨均可复现六位小数。缺少当时逐行计量底稿，归因 **HOLD**。保留原值，不据此调整 R8。

## 数据与复核

- [工程节点、边、设备和里程](data/survey.json)、[独立构建](data/comparisons.json)、[输入散列](data/source-hashes.json)、[锁定 Git 对象](data/references.json)。此目录只含派生测量结果及程序，未附原始工程、模型、贴图、网格、角色或存档。
- `surface.json`、`below.json` 以边 ID 索引，`independent.json` 单独存放历史几何。每四个整数表示 Δs、ΔX、ΔY、ΔZ，分段首点相对零，单位 0.1 mm。以原线最大 0.75 m 间距自适应细分，七个段内点控制细分，再对量化结果每段十一点独立比对。全部数据含对照共 9,382 点、102,092 次复核，最大抽样残差 0.749 mm。精度描述只针对数学中心线。坡度与转角半径采用 ≤0.02 m 采样，半径取相邻切线夹角与对应弦长，指标是离散估计。
- Node 24。只校验已发布数据可执行 `node --test tests/geometry.test.mjs`。完整复算需具备授权的原始恢复目录，以及具有 [锁定对象](data/references.json) 的本地 Git 仓库。执行 `node tools/derive.mjs "$RECOVERY" "$LOCAL_GIT"` 逐一比较派生文件的 SHA-256，明确追加 `--write` 才会在此目录重建。也可传由锁定对象挑选字段的 JSON，以每项的 `keys` 顺序及 `subsetSHA256` 验证。
- 输入约定为 `$RECOVERY/review/source-c03-region-r8-yard-occupancy`，同级恢复根目录含 `c03-composite-r8-on`、清单回执、`c03-composite-r8-shaft` 和 `c03-composite-r8-seated-reload`。复用原项目锁定的 esbuild、TypeScript、Three.js。脚本在内存编译线路、区域及 Forge 工法，从两个宿主中仅抽取纯构造函数。未启动游戏、修改地图、重存用户数据或签发任何包。

## 图纸复核

平面统一向右为 +X、向下为 +Z，竖向为 +Y。轴测先将 XYZ 映至 `(√3·(X+Z)/2, (Z−X)/2−Y)`，再等比缩放平移。图 03、04 的坐标窗完全相同。图 06 的 [2,082 对纵坡与横滚](data/forge-profile.json) 按原切线每 ≤0.5 m 采样，极值采用更细的 ≤0.02 m 测量。图 09 各线使用自己的里程原点，不把不同方向拼成运营通路。

| 范围 | 最大绝对纵坡 % | 最小平面半径 m | 最大绝对横滚 ° |
|---|---:|---:|---:|
| 地表 R8 | 15.954669 | 6.038565 | 0 |
| 潮汐下侧 | 0 | 6.249025 | 0 |
| 封闭 Forge | 15.607934 | 15.334614 | 12 |

图 07 使用原安装器 `installUndergroundChain` 的构件描述。只用本地接收器记录中心、半尺寸和姿态，不启动 Rapier 物理世界。52,211 个盒体在区 05、s=427.086581 m 处的局部切面窗口内命中 31 个，保留相邻块搭接。发布的[切面](data/forge-section.json)只存二维交多边形及基向量。以原始 `railFrame` 核定名义双轨顶中心距 1.060 m。局部 +R 减 −R 的图面纵差 −0.220386 m，世界 Y 差 −0.218720 m。此处的俯仰使两值有别。未做动态净空、安全限速或碰撞验收。

在本目录运行以下命令。第一组完全离线且只读，第二组需原始恢复目录，最后一组重建图册。

```sh
node --test tests/*.test.mjs
node tools/draw.mjs --check
node tools/evidence.mjs

node tools/forge-profile.mjs "$RECOVERY"
node tools/forge-section.mjs "$RECOVERY"

node tools/draw.mjs
/usr/bin/python3 tools/atlas-pdf.py
python tools/compact-pdf.py
```

PDF 导出依赖 Pycairo、Noto Sans CJK SC 与 Poppler，压缩复核使用 fontTools、PyMuPDF 与 pypdf。逐页比较压缩前后的渲染像素及文本，再检查 12 个中文书签。此次输出 609,102 B，SHA-256 为 `0639dd10513890cd9916a6eeb942ddcba99a594a7d4db7bbb2434cb642c3c96a`。不同字体版本可能产生不同 PDF 字节，SVG 与数据校验独立。

另可执行 `python tools/review-book.py "$EMPTY_OUTPUT"`，向单独指定的空目录输出总览 PNG 和含首张证据总览的 13 页阅读版。该导出不覆盖原图册，逐页比较压缩和合订前后的像素、文字与书签。所需依赖同上，若更新了底层数据，先用 `node tools/evidence.mjs --write` 明确重建总览。
