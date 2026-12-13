# E09 · 星图工坊素材库

开发分支 `feature/s3e-e09-assets`，S2-X `4bae5c6b7f7526780e57d39c0339339836dcccfb` 为唯一基线。独立新增文件，不改五层地图、存档、协议或 APK。远端交接索引 `handoff/ai-resources` 对应 blob `32f9066447ef1608e83455ca649304881f9e4ed3`。

**入口**：在已接入本模块的星图工坊 V2 中打开 `studio.html?v2=1` → **06 资源库**。试搜「木车」，拖动预览，按「在工坊中使用」切到组件摆放，然后单击地图。候选只能预览；附属资源在面板下方展开。独立 E09 分支只增加库、工具、测试和文档，不接管旧编辑器入口。CLI 可直接在独立分支运行。

**验收关键点**：[栖灯谷资源预算](#m4--按需构建资源变化与栖灯谷实测) · [压缩前后画面](../checks/e09/texture-comparison.png) · [真实 Three 场景与 Rapier 核对](../checks/e09/runtime.txt)。首次安装先按下方 M1 准备核心资源；日常不需下载完整库。

## M1 · 可复核目录与统一检索

已从两个已有 CC0 发行包核对 SHA-256、CRC、原作者许可、内附 ASSET_INDEX、所有依赖以及逐顶点边界、索引和材质。68 份 Nature 加 176 份 Medieval Village；15 款已适配模型按实际 scenery.glb 而非改造前树形记录尺寸。其余 229 款仅供检索，不因 CC0 就允许进入正式世界。模型 ID 为 qtn:包名:模型名；sha256 为源 glTF，dependencies 包含该文件、二进制、纹理各自的哈希与字节。坐标按 glTF 米制 Y 向上，origin 是局部包围盒下限。collision 是建议，不是碰撞测试结果。零命中的桥梁、专用地下与天空设施、音效不能当成已有可用资产。

Node 22.18 以上；索引复核使用 Python 3.10 以上。首次构建先按 [现有工程说明](SCENERY.md) 准备 public/scenery.glb。日常查询直接使用已生成元数据，不需下载大包。只在重新核验原包时运行 Python，--cache 可重复，默认还查 ~/.cache/windstars。--preview 只把固定来源的 glTF 及依赖放在 git 已排除且不在 public 的 studio/asset-cache 内。已存在来源不会被重复下载。--check 模式不改工程表；去掉它可重建表。--index 是可选交接文件交叉核验。

```sh
python3 tools/e09-index.py --cache /path/to/zips --index /path/to/CODEX_RESOURCE_INDEX.json --check
node tools/e09-assets.mjs query '{"text":"村庄 木栅栏","approvedOnly":true}'
node tools/e09-assets.mjs select '{"area":"森林","style":"风格化","seed":445,"limit":3,"maxTriangles":9100}'
node tools/e09-assets.mjs get qtn:nature:CommonTree_1
node tools/e09-assets.mjs audit '{"keys":["Prop_Crate","Prop_Crate","CommonTree_1"],"previous":["Prop_Crate"]}'
node tests/e09-catalog.mjs
```

CLI 与 Studio 共享 [registry.ts](../src/resources/registry.ts)，queryAssets 可查候选；selectAssets 默认且始终只用已审核项。text 为多词 AND 搜索，category 为主分类，tags / terrain / area / style 为精确标签交集，预算针对不重复模型的源文件哈希并集、近景三角面数及材质数。auditSelection 按实际放置次数计面数、按源文件哈希去重计字节；不是实际核心包体积。首次需要新增资源时先查现有库，不足再走人工风格、性能、授权、碰撞及核心适配审核。

M1 测试见 [日志](../checks/e09/catalog.txt)。真机 Android 验收不在此日志内。

## M2 · WebGL 真模型缩略图与旋转预览

M1 提交 308d64a。已用 Chromium + SwiftShader 依次渲染 244 个真实模型，预览均有可见像素。缩略图是 88×88 WebP，常用 15 款直接显示已适配核心，其余使用 CC0 源模型；不是正式光影的游戏截图。全量三维素材不写入 git、public 或 Android。开发机需校验原包并生成本地候选缓存；缺缓存时仍有 244 张小图和核心 15 款实时三维。额外的本地模型须经审核才能进入正式目录。

```sh
python3 tools/e09-index.py --cache /path/to/zips --check --preview
# Git 已包含缩略图。仅重制或核验时需要浏览器：
CHROMIUM=/path/to/chromium node tools/e09-thumbnails.mjs
CHROMIUM=/path/to/chromium E09_SHOT=panel.png node tests/e09-panel.mjs
node tools/e09-assets.mjs preview qtn:village:Prop_Wagon
```

接入点：只在工坊模块中导入 studio/asset-panel.ts；传入 mountAssetPanel(host, pick, scenery, renderer)。pick 只返回已批准、现有核心可找到的模型名。复用工坊的 WebGLRenderer 与已加载模型，每次选择或拖动时渲染离屏目标，不启动第二帧循环。选「候选」并单击「查看候选三维」会校验本地 glTF、BIN 和 PNG 的长度与 SHA-256；解析器仅接受这些依赖，不接收外部路径。仅在 localhost 或具有 Web Crypto 的安全上下文使用候选预览。

[三面板组件实测截图](../checks/e09/preview.png) · [测试记录](../checks/e09/preview.txt)。用独立浏览器夹具复核候选不可放置、损坏资源拒绝、旋转画面确实改变、核心模型选择与渲染器恢复。M2 未改动主工坊入口，交由工坊分支接入。多类型索引与按需构建见下文。

## M3 · 发行库、候选和附属资源实查

M2 提交 c77bd9b。2026-12-13 通过 GitHub API 核对 3 个发行标签、5 个发行文件和交接树 ed88766。两个 glTF 子包的 URL、文件名、字节数和 SHA-256 均与交接索引一致。Village 标签末尾 e60dea67c10f 对应原始包，不是 glTF 子包哈希；实用子包为 55,889,551 字节、1ba882…，未把另一份同名 56,138,386 字节的上传记录当作同一文件。Nature 直接复用已上传的 43,347,603 字节副本。没有另取重复的 Standard 全量原包。

- [扫描快照](../src/resources/e09-inspection.json)：handoff 候选目录 C02、F02、F03 合计 49 个文件，无可直接使用的模型或音频实体。已核对资源汇总包 53 项的 SHA-256 与 CRC，多为源码、配置、截图和说明；没有执行归档中的代码。已有 F01、G02 的文件记录不等于美术素材已获准入库。
- 本次找到交接记录中此前缺失的三首 BGM 候选包。包与每首 Ogg 的 SHA-256、字节数、文件头及 ZIP CRC 复核通过。曲长来自清单而非重新解码测量。保留项目候选身份；未发布音频、未替换配乐。四条音效来源记录在所查缓存中均未找到单独的可验文件；不据过往获取记录推定实物在手。
- 5 个当前运行时文件有哈希记录。附属索引按原包和父文件保留 38 条纹理、38 种材质引用、28 条动作轨道、7 条音频记录、4 个核心 GLB。材质名仅表示父文件内的槽位，不能当成外部通用 shader。基础纹理缩放、树冠适配、两级近远树及既有 KTX2 笔触沿用原流程。
- 工坊资源面板下方的「纹理、材质、动画与音效」只读可搜，也可以通过 CLI 调用相同数据。候选音效与素材不可放入地图。对外只交付本项目元数据，不提交私有音频、临时缓存、安装密钥或额外归档。

```sh
# 联网仅取项目 Release、树与两份索引的元数据，不自动下载包。
python3 tools/e09-scan.py --online --cache /path/to/zips --out scan.json
# 限定到手动指定的文件夹，输出只供本地审核；不要把本机私人文件名提交到仓库。
python3 tools/e09-scan.py --candidate /path/to/art --out private-audit.json
node tools/e09-assets.mjs inventory '{"kind":"texture","text":"CommonTree_1"}'
node tools/e09-assets.mjs inventory '{"kind":"animation","text":"swim"}'
node tools/e09-assets.mjs inventory '{"kind":"audio","status":"missing"}'
node tests/e09-inventory.mjs
```

本机候选以内容哈希、文件类型、GLB/glTF 依赖和动画/材质名为主；不假定未经审核的文件都是安全有效素材。外部 URI、路径穿越、软链接依赖和畸形 GLB 拒绝。缺失依赖单列。默认不遍历完整主目录。离线 --snapshot 可提供 releases.json、handoff-tree.json、CODEX_RESOURCE_INDEX.json 和 audio_candidates.json 重演审查。本次离线快照与在线重查输出一致。[测试](../checks/e09/inventory.txt)。

## M4 · 按需构建、资源变化与栖灯谷实测

M3 提交 f03f539。这里的增量是**开发端二进制资源缓存**，不是能直接导入游戏的数据包。兼容内容更新只能按既有协议 1 使用已登记的内容类型；新区域实时地形、外部模型或运行时代码必须走独立核心升级。任何情况下都不能用单区子集覆盖永久地图的 scenery.glb。

```sh
# 提供 Studio 编译好的 District[]，亦可用 src/cartography/world.json 做独立小样。
node tools/e09-pack.mjs build .studio-build/districts.json /tmp/area-full
node tools/e09-pack.mjs restore /tmp/area-full /tmp/area.glb
# 修改地图后，引用第一个完整包。增量仅补齐缺失的 SHA-256 资源块。
node tools/e09-pack.mjs build .studio-build/districts.json /tmp/area-patch /tmp/area-full
node tools/e09-pack.mjs restore /tmp/area-patch /tmp/area-next.glb /tmp/area-full
node tools/e09-pack.mjs adapt Prop_Crate '{"up":"Z","metersPerUnit":0.01,"scale":2,"at":[4,5,6],"tint":65280}'
node tests/e09-pack.mjs .studio-build/districts.json
npm run build
node tools/e09-pack.mjs audit-core dist
```

- 所有输出使用新路径，不向 public、dist、Android 或源码目录写入。依赖包含核心已审核的近景网格、实际远景替代、法线、粗糙度、颜色纹理、索引、顶点、材质和 CC0 许可。相同材质参数与相同二进制内容按语义/哈希复用。清单仅有允许的模型名和资源块摘要，不包含运行时代码。还原时从本地已审核核心独立重算规则、哈希和字节数。不是独立的第三方资源加载器。
- 位置 at 是目标世界米制 XYZ；up 与 metersPerUnit 只校正源模型局部坐标，yaw 为目标世界绕 Y 的角度，tint 按 sRGB 输入转换为线性颜色。adapt 返回变换矩阵、材质槽、近远景关系及树干圆柱/定向盒/无碰撞描述；实际游戏由原 WorldCore、Rapier 和实例系统创建实体，不另起物理世界。
- 不附加资源包也能使用当前正式地图的全部存量对象。若已经内置于核心，本次示范区**不需要再向玩家下发任何模型**。新生成的文件仅用于离线审查与独立场景构建。重复构建即使资源块为零，仍会写小型清单、报告、许可和选择记录。

### 栖灯谷 · 已编译区域 SHA-256 f66bbf1c…03173

[按名称分组和未引用清单](../checks/e09/jade-report.json) · [77 个实例坐标与变换](../checks/e09/jade-placements.json) · [资源块清单](../checks/e09/jade-manifest.json) · [验证记录](../checks/e09/pack.txt)

| 选用项 | 个数 | 近景单个三角面 | 用途 |
| --- | ---: | ---: | --- |
| CommonTree_1 | 16 | 6,265 | 阔叶林，远景 CommonTree_5 |
| Pine_2 | 35 | 3,648 | 山地针叶林，远景 Pine_5 |
| Bush_Common_Flowers | 14 | 1,368 | 低矮灌丛 |
| Flower_3_Group | 6 | 755 | 花丛 |
| Prop_Crate | 3 | 230 | 村落与矿区木箱 |
| Prop_Wagon | 3 | 1,672 | 村落与矿区车具 |

近景合计 257,308 面；按两种树全部切远景估算 137,910 面。按现有 48 米空间批次规则，模型与空间格组合 15 组、近景材质段估计 27 组。树干碰撞 51、盒体 6、无碰撞装饰 20。以上是 77 件模型的静态预算，不含地形、程序建筑、交通与阴影，不是 GPU 帧率或 Rapier 穿模实测。

开发子集 8 款（含 2 款 LOD）、9 张共用贴图、7 个材质；6,864,656 字节，相对整个永久模型库 12,466,784 字节少 5,602,128 字节。独立解码逐个比对原始顶点、法线、索引、UV、颜色、材质标志、纹理字节一致。相同区块再次导出新增资源字节为 0。另用小样添加 Flower_3_Group，新增 1,157,348 字节而非重传 6,176,012 字节。未审核候选、损坏二进制、虚假路径、附带脚本、缺少基包都被拒绝。

S2-X 独立分支发行构建通过、无工坊或素材库特征，保留原 15 模型哈希。整合分支的最终存档、游戏试走、碰撞和截图由 Studio 验收记录给出。本地工具回归不代替实机检查。

## M5 · 纹理压缩审核候选，不替换正式包

M4 提交 52b54d5。项目锁定版 Basis Universal 的可执行文件需要当前系统支持。工具只读取已经批准的饰景，不接受外来模型脚本或外部 URL。沿用既有颜色空间：普通色图 ETC1S，法线与线性通道 UASTC；开启完整 mip 链，回读尺寸与层数，并用编码器验证。遮罩、非 4 像素倍数、混用语义和压缩后反而更大的纹理保留 PNG。避免为了减小体积损失树叶边缘。

```sh
node tools/e09-textures.mjs .studio-build/districts.json /tmp/jade-ktx-review
CHROMIUM=/path/to/chromium E09_SHOT=ktx-review.png node tests/e09-textures.mjs /tmp/jade-ktx-review
```

本次 9 张图中只采用树皮法线和木材底色两张压缩候选。离线审核用 GLB 从 6,864,656 降到 6,191,024 字节（少 673,632 字节，9.81%）。用项目的 KTX2Loader 接到独立测试夹具，逐个模型以相同相机和两种角度实拍比较：8 个模型有效像素上的 RGB 平均绝对误差范围为 0–2.831 / 255，透明度变化像素均为 0。不能据此推断所有光照、设备、远景与运动中视觉均无差异。

[双列同机位对照](../checks/e09/texture-comparison.png) · [逐纹理取舍](../checks/e09/texture-review.json) · [浏览器日志](../checks/e09/texture-review.txt)。这是压缩审查候选，不是替换正式纹理的授权。正式 APK 继续使用原模型与光影；未新增游戏渲染器，未改变内容协议。若未来审核通过，核心加载链需要显式为 glTF 配置 KTX2Loader 后才能采用该审核包。

## M6 · 实例、实体和生产构建复核

上一提交 5bd51a8。对接使用相同的 35 文件版本，另补此处的核验测试。独立 Studio V2 试走副本以相同 ID、种子和编译结果打开栖灯谷，并通过真实游戏调试读口核对，不在测试中补实体。复验须在已接入 Studio V2 的工程根目录、使用干净浏览器上下文执行：

```sh
CHROMIUM=/path/to/chromium node tests/e09-runtime.mjs .studio-build/districts.json
node tools/e09-pack.mjs audit-core dist
```

- [运行记录](../checks/e09/runtime.txt)：77 个近景实例、51 个远景替代的变换矩阵和材质名逐个匹配。共 250 个材质实例段，按名字和格子计近远景合计 24 组。这里的 24 含 LOD；M4 的 15 为近景模型与空间格组合；都不是每帧绘制次数。
- 按适配后的实际尺寸，逐个在 Rapier 碰撞世界检查 51 个树干圆柱的位置、半径、半高与 6 个盒体的位置、尺寸和朝向，全部匹配。20 个草花装饰在工程中明确不要求实体，不能从这里推断所有通道绝无穿模。玩家已落地，区域为 windstars.base.network.jade-valley。连续行走、升降梯往返和存档兼容仍以主工坊分支完整试走日志为准。
- [产物审查](../checks/e09/pack.txt)：独立 E09 构建、无示范的工坊默认构建及将相同区域编译数据写入隔离副本后构建的成品均为 21 项；4 个 GLB 和 1 个 KTX2 均与核心基准哈希一致。发行审查会拒绝未登记素材、缺少核心美术文件、内容变更及工坊目录/索引标志。Vite 对原 Three/Rapier 大块的体积提示仍在，未作全面引擎优化。
- 交付边界：没有自动合并，没有覆盖正式地图或玩家存档，没有提交候选音乐和完整原包。授权或源文件缺口、未批准建筑构件、Android 真机表现、KTX2 视觉采纳仍待人工复核。下一次恢复请先核对本分支 HEAD、交接资源索引和 M4/M6 的输入哈希；若 Studio 修改工程，重新生成区域、运行试走与资源包核对，不沿用旧结果。
