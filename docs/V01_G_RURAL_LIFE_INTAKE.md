# V01-G 农业与生活设施接收 · 2026-12-14

独立原件 WindStars_V01G_RuralLife.zip，2,385,421 B，SHA-256 `620f135b59fa9f922b4c76920ef5b67434751158947838cda4a83866a3bc5f8e`。原始压缩包、源码、参数、证据和许可证保留在私有 Library，未上传原始资产／密钥／用户存档。包内 LICENSE_AND_PROVENANCE.md 声明程序生成原创 CC0-1.0、无第三方来源；声明保留，接入仍须逐项核对。B24 与 M01 保持原分支和测试边界。

独立复验：221 份文件 CRC、路径安全、非符号链接正常；114 个 GLB 2.0 容器以及所有三角形索引不越界；12 张共享 PNG，134 个相对纹理引用均在档案内解析。7,376 是多 LOD + COL 档内三角面总和，不是运行时预算。未修改原包，`PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v` 8/8 通过。26 个资产家族、38 个候选模型变体，114 不是正式合格资产数量。实际游戏／Android 均 NOT RUN，未开准入。

## 可复现的未覆盖缺陷
在原包根目录调用 `from windstars_rural import generate_asset`。连续向同一临时输出目录生成 `{"asset_type":"farm_plot","seed":101,"hydrology_pos":[1,2,3]}` 和 `{"asset_type":"farm_plot","seed":101,"hydrology_pos":[4,5,6]}`。两次都得到 `ws_v01g_farm_plot_w320x240x22_mat_s101_e27b6acc`，且都写同名 anchors 文件；水文元数据先为 [1,2,3]，后被 [4,5,6] 覆盖。旧自动化未覆盖跨场景实例重用。

下一门禁：资产定义不携带场景水文位置；场景 placer 以稳定 instanceId 各自建立机具锚和水端口，检查同形多实例、重跑、顺序、删除或移动单实例、碰撞层不重复注册、跨 E09/E10-B/V01-B 形状和材质去重。重用现有 Forge 离线增量管线，不再另建工坊。后续门/闸独立活动节点的实体同步、井轮与吊桶链、灌溉槽承托、LOD/移动预算、溪风村真实地形落地和通行均 HOLD/NOT RUN；不批量准入。农业阶段只有数据接口，未开发玩法。

## V01-G.1 · 仅离线实例身份修复，未准入

恢复点：接收提交 `2ce93264a4f2f89248cad53876c5029351f59a6a`，宿主 `9f32f9c7f71ad661cac8a64403fdf3426cf46636`。未修改正式注册表、地形、存档、APK、M01 或 F 线。恢复时在此分支检出并准备 B24 原依赖、Python numpy/Pillow/jsonschema，提供首节 SHA 匹配的私有 ZIP。

```sh
npm run --silent forge -- rural-stage "$V01G_ZIP" studio/examples/rural-pair.json pair
python3 -I -B tests/forge-rural.py "$V01G_ZIP"
```

* 在 Forge 原 CLI 走独立候选路径，不调用生产注册。按字节长度和 SHA-256 固定原始包后，临时加载原生成器与原 PNG。只传回规格化模型参数，不由实例控制模型路径。模型键为适配合同、原件指纹和几何签名的完整摘要；上游短 ID 仅用于回查。公共纹理、GLB 各按 SHA-256 唯一存储，保持相对 URI。移除 GLB 内场景专属元数据，保留机件局部节点；视觉端口只从中性的模型清单读取一次。COL 不可同时注册交互。
* 输入用 `district/slot` 显式实例 ID，端口用 `district/slot/localId`。位置和水文参考位置均为世界米制 XYZ，+Y 向上、+Z 向南，yawDeg 按 +Y 旋转，姿态锚点和轴单独变换。可选 terrain_height 必须与 position.y 一致；未绑定水源与显式 [0,0,0] 不同。不把参考坐标当作已验证的真实 W11 流量或管线。
* 输出限于 `.studio-build/v01g/`：objects、textures、recipes、batches/审核名/摘要.json。仅最后一项是本批有效快照，按摘要恢复或切回旧快照；无全局 latest、无删除。端口或顺序变化不重复生产模型；缓存被修改即拒绝。本批有误则不提交新快照，其他审核快照保持原样。
* [独立回执](../checks/v01g/pair.json)：8 正例、17 负例。两笔同规格农田仅生成一次，水文绑定各自保持 [1,2,3]、[4,5,6]；第二次、逆序均零生成且原文件 mtime 不变。移动、移除、解绑一个实例不改另一个；更改坡度只重建一个模型。重复、跨区、未限定 ID，非法输入，替换原件、损坏碰撞或贴图均被拒。
* 案例 LOD0/1 同为 108 三角形且字节相同，故复用同一 GLB，不计作减面。原许可文件是内部 CC0 声明而非 E10-B 要求的完整来源证据，禁止自动准入。其余跨库形材去重、活动碰撞、地形与宿主、真机验证仍待后续。此示例坐标仅复现实例问题，不是村庄选址。

## V01-G.2 · 活动构件和开槽实测（独立 DEV 夹具，不准入）

回退点 G.1 `ec5905a3ba795e8b119a853a0dcd869b6da3b2b4`。插件只在原工坊私有候选路径调用。未改正式源码、地图、旧档、E 注册表或其他分支。原件和授权不变。对需要修正的模型只在规格摘要中添加对应适配版本。改柜门锚后实测仅重建 1、复用 3；[G.1 增量套件](../checks/v01g/pair.json) 重跑通过。

* [源级比对](../checks/v01g/source-matches.json)：复用 E10-B 量化至 0.01 mm 的平移无关三角面签名，与 244 个 E09、287 个 E10 归一化记录、93 个 V01-B 原 GLB 对比，无跨库同文件、同刻面或同 PNG；**不是**外观/用途等价性判定，也不包括后续改型。G 内有 1 对同形农田；不抹掉两套语义。134 个纹理引用对应 12 个 PNG 共 199,511 字节。38 组中只有 18 组 LOD1 减面，17 组形状不变。4 个幼苗的 COL 空图元不计作实体；白菜和果树在 8 个 GLB 中共 204 面含重合顶点，禁止据原 8 项检查自动放行。
* [真实宿主回执](../checks/v01g/rural-host.json)：现有 E 土方版 cw-crop 半径 3.6 m 内逐件挂接和撤销，绝非同时落位或正式选址。每件仅起点设置一次，后续走真实交互、人物、Rapier 和 WebGL；测试以 60 Hz 主循环手动步进，不是 60 FPS。地形与 Rapier 各 114 个根部承托样点，间距 ≤125 mm，入土约 20.62 至 123.43 mm（工装窗口 20–150 mm）。有意悬空 1 m、错误模型和破坏的 GLB 均拒绝。1,931 步，1,096 次构件位移更新，动件渲染与实体中心误差 ≤0.0154 mm。恢复到原区位的最大偏差 14.20 mm；未改真实存档。非冷启动验收。
* 门扇的横木、竖木、斜撑及把手共六个独立活动盒，未用整面墙替代。首次关门冲入复现：反向触发但仅回开至 19.25%，加静态余量后仍只到 66%。加入 155 ms 预测、0.85 m 上限和分方向保护，再测达到 100%。闭门阻挡；触屏 F 开门、W/S 往返、人在门内拒关、20 次开合、关闭中闯入自动回开均通过。柜门独立向外开启后射线深度增加 40 mm。闸门将原横梁分开留轴孔，0.45 m 候选行程撞楣，实测模型改 0.342 m，余 10 mm，闸口闭挡开通。槽体移除装饰水片，按底、两壁、四脚共七个实件建碰撞；实测槽宽 0.33 m，槽内 2.8 m 射线通，底和两壁有实体。未接流量。
* 私有证据 WindStars-V01G-cw-crop-contact-proof.zip，SHA-256 `6fff23201076c07c2381725f44ca01d9b360513f183314b1c5b5d92171e4ef0d`，两张游戏内细部相机图、真实触控视角和运行 JSON。SwiftShader 单帧绘制与门激活 17.4 ms 峰值**不能**当作移动端预算已通过。未测全部组合、角色反向高速冲入、W11 流量、完整室内、冷启动、Android 和性能准入。井体待修；注册和打包均 HOLD。

复跑（真实工坊 CLI；私有输入不进源码仓库）：

```sh
# G 分支，$E10/tools 使用 27233de691835c4131bd32ef6d3c21218dd9d98c 的现有工具；已有 531 份归一化缓存，不重导。
python3 -I -B tools/forge-rural-audit.py "$V01G_ZIP" "$V01B_ZIP" "$E10/tools" "$NORMALIZED/index.json"
npm run --silent forge -- rural-stage "$V01G_ZIP" studio/examples/rural-mechanics.json mechanics
node_modules/.bin/tsc --noEmit
G="$PWD"
# 在同一仓库的 E 版可丢弃检出中，备妥现有依赖、public 生成物、vite.config.ts 及 studio/approved-west，禁止在正式工作树执行。
cd "$THROWAWAY_E_1eafae16"
git show b74e0f4b1d5adee65c5fe48718587892db5e1fae:src/cartography/active.ts > src/cartography/active.ts
git diff 9f32f9c7f71ad661cac8a64403fdf3426cf46636 9b7a8171553c1dbdde195f2923de2708137d516f -- src/physics.ts | git apply
cp "$G/tests/v01g-rural-host.mjs" tests/
cp "$G/studio/forge/rural-contact.ts" studio/forge/
mkdir -p .studio-build/prism
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading
node tools/forge.mjs generate .studio-build/prism/loading-bay.json .studio-build/production-probe
cp .studio-build/production-probe/districts.json b24.json
node tests/v01-e-layout.mjs
node tools/forge.mjs generate .studio-build/v01-e/project.json .studio-build/v01-e/earth
node -e "process.stdout.write(JSON.stringify(require('./.studio-build/v01-e/earth/districts.json')[0]))" > district.json
CHROMIUM=/path/to/chromium WS_NAV_TIMEOUT=180000 node tests/v01g-rural-host.mjs "$G/.studio-build/v01g"
```

E 版土方 `1eafae16231001a67cdc2735e29d2851e3f040a1`，沿用 A 旧边缘保护 active.ts (sha256 `bb0b4ccd6daa744f56ba8733284535ff562c1f727d838e36239b0be405fa8162`)，叠加 B 门分类而不是覆盖 E 的物理文件。主测试在加载前拒绝关键地形/工程/分类指纹不匹配。版本、模型哈希、装载器入口、地形采样和渲染回执见上方 JSON。候选只在 DEV 通过测试挂接，不声称原应用已可体验。

## G.3｜溪风村公共预留地：井筒、辘轳、吊桶（隔离机械样板）

原接收件把井口做成实心石柱，井轮旋转时连同木桶一起翻转。只在 Forge 候选适配层处理：四段砌石保留 0.83916 m 净井口，井栏→柱→轴承→上柱→脊木承托；保留原件轴、摇柄、鼓轮和桶身，延长短轴至摇柄，鼓轮两侧各留 8 mm 间隙。桶口打开，补内壁、桶箍与提梁。非标准比例、上游节点/桶拓扑变化拒绝生成。原档及 G.2 四样件不变。

- 以绳长为单自由度：绳中心半径 0.106 m，放绳 0.61→0.31 m，转轴 -2.83019 rad、桶抬高 0.30 m，不跟着翻转。拆为固定井栏/屋架、转动辘轳、直立木桶三份真实网格和变长绳碰撞，宿主按同一控制量驱动可见节点和 Rapier。**运动学干井**，无地下取水、流量、自由绳动力学和正式交互准入。
- E 的 cw-common 留地中心 [331, 97]，不平整地形；样件宽 1.26 m，朝向 27.5°。114 个 Rapier 实地基础采样，埋入量 23.28–143.96 mm。实际 60 Hz 宿主 1,083 步，角色从井边走近并点击交互，五轮升降；中途反向输入被拒绝，实物阻挡时停于 0.13389 m，清障后不自启，需再次点按。井口、井沿、吊环、摇柄上下两态射线经实际碰撞回读。几何与碰撞最大偏差 0.00517 mm 以内，整桶保持直立，角色离地/攀爬 0，移除 4 碰撞体后无残留，溪风村恢复误差 13.77 mm。
- 本轮复跑 G.2 四件；井控步峰值 1.1 ms，井旁细节镜头包含场景总 2,599–2,604 calls、约 266 万三角形，仅本次 Chromium，**不是手机预算通过**。完整回执 [rural-well.json](../checks/v01g/rural-well.json)，独立私有 4 图证据 WindStars-V01G-windlass-proof.zip SHA256 `befdafa9d66d97d983ffcde8e825cfa48328586ba6641da1f261a0f7309277de`。安卓、W11、整村联放、正式部署 NOT RUN，准入 HOLD / +0。
- 在 G.2 重放步骤上追加：先在 G 目录执行 `npm run --silent forge -- rural-stage "$ZIP" studio/examples/rural-well.json well`（需同时保留 mechanics 快照）；再将 `studio/forge/rural-windlass.ts` 与 `tests/v01g-windlass.mjs` 分别复制到临时 E 的同名目录。按上文运行 tsc --noEmit 和同一宿主入口；井与其他四件先后挂接到同一页，不改变 B24 或 E 仓库。候选一次生成、二次 1/1 命中，G.2 4/4 命中，G.1 8 正 / 17 负复跑。

## G.4｜实体灌溉槽与 W11 影子演算

**两份测试分开**。现场是真实 Rapier 干槽，不是通水截图；W11 仅在 Node 中用同一个已采样的断面演算，不改 S4、玩家运动、正式水网或存档。

- 兼容旧 `windstars.forge.rural-placements.1` 与不可变旧快照。新 `.2` 要求槽实例写 `fallPct`，本次隔离范围 (0, 2] %，按局部 +Z 先绕 X 俯，再绕 Y 偏航；不允许混填 `params.slope_deg`，其他器件禁止加坡。保持同一模型及同一实例 ID，按新姿态重算各自世界端口。示例 0.5% 仅为细小正坡试验，未校准。旧平槽仍能装载但不编成重力明渠。复跑 CLI 11 正 / 25 负，含同物异向、异坡共享原网格、双重坡度和错版本拒绝。
- `studio/forge/rural-frame.ts` 让离线导入和 DEV 渲染/碰撞使用相同姿态，避免离线 SSR 引入浏览器物理模块。`rural-section.ts` 从槽底及两壁内缘反推净断面，逐腿验证位置、承托与接缝；核对两端传感器位置和朝向。标记高于槽底 60 mm，不当床高，另算进出口床面和下游 XZ 长度。传感器 ID、通道及断面均由稳定实例命名。任意水源和去向都必须由调用方声明，决不从 `hydrologyRefWorld` 猜造。
- [现场记录](../checks/v01g/channel-host.json)：同一 E 农地留位，四足 16 点埋入 23.41–128.88 mm；7 件可见网格逐一核对 COL 盒，再以真实 25 道断面射线回读，两取样端相隔 2.58 m 跌落 12.900 mm，净宽 330 mm、槽深 160 mm。可见/实体位置差峰值 0.00642 mm，卸载零残留。36 步站姿与射线测试，不是农田通行。旧版 [G.2/G.3 重放](../checks/v01g/channel-legacy.json) 另列：3,014 步复跑，井控步单次峰值达 20.5 ms，长尾耗时仍须复查，不作性能通过结论。
- [W11 记录](../checks/v01g/channel-w11.json)：域外原件的快照 V2 候选编译器和 HydroSim，C 只读接口 `readHydroReach`。约 2.6 m 槽长，四个求解单元，输入 4 L/s、隔离出水边界、n=0.035 取 W11 默认参数，均非实测。2,400 × 0.025 s，0.2400 m³ 输入，0.19556 m³ 输出，0.04444 m³ 留槽，最大残差 1.41e−15 m³，中心水深约 51.8 mm，平均流速 0.234 m/s。V2 半程恢复一致，异网格拒绝；19 个反例含断腿、短壁、反向端口、抬高端口及平/逆坡。水位只读前后逐字节比较序列化快照；不以 structuredClone 改写 `Object.create(null)` 的原型差异误判状态变更。
- 下游尚未取得真实水源及田渠网络接点，不能把仿真出水量记入溪风村。S4 实际供水、动态灌溉、生产预算和 Android 均 NOT RUN；不准入。

在 G.2/G.3 依赖之外，新快照重放：

```sh
cd "$G"
npm run --silent forge -- rural-stage "$V01G_ZIP" studio/examples/rural-channel.json channel
mkdir -p .studio-build/v01g/c
git show e25bf424de745ed3ab112674885b9fca43a530a7:studio/forge/hydro-preview.ts > .studio-build/v01g/c/hydro-preview.ts
W11_DIST=/path/to/private/snapshot-v2/dist node tests/v01g-channel.mjs
# 保留 G.2/G.3 四件及干井快照；每次更新 contact 与宿主用例后同步到临时 E。
cp studio/forge/rural-{contact,frame,windlass}.ts "$THROWAWAY_E_1eafae16/studio/forge/"
cp tests/v01g-{rural-host,windlass}.mjs "$THROWAWAY_E_1eafae16/tests/"
cd "$THROWAWAY_E_1eafae16"
CHROMIUM=/path/to/chromium WS_NAV_TIMEOUT=180000 node tests/v01g-rural-host.mjs "$G/.studio-build/v01g" --channel
# 去掉 --channel 重放 G.2/G.3
```

## G.5｜七个生长阶段模型的增量修正（离线，+0 准入）

- 仅处理 G.2 发现问题的 7 款：三阶段甘蓝、成熟果树、小麦/玉米/胡萝卜幼苗。沿用供应方 mesh collector，从甘蓝和果树的 8 份视觉 LOD 中去掉 204 个极点重顶点三角形。不按包围盒随意删面：先按 E10-B 相对场景最小值 0.01 mm 量化，再要求实际顶点间距小于 10 nm；有意的极窄面超限拒绝，不静默更改。
- 避免把空 primitive GLB 当成可加载资源。仅限四类种植幼苗，确认无接触盒、无索引/顶点/纹理数据、原碰撞 BIN 为空后，`lods.col` 输出 `{mode:"none", reason:"v01g-seedling.1", bytes:0, triangles:0, primitives:0, textures:[]}`；不下发无效 GLB，不发明隐形阻挡。成年甘蓝和树干等保留原实体。配方变体键仅调整这几类；不可变历史记录可回读，但旧加载器不应将 none 当成 URL。
- [7 款核查](../checks/v01g/growth.json)：E10-B 既有规范化器逐档计数，204→0；原顶点、法向、UV、材质、纹理与剩余绕序逐项一致。4 份空代理排除，17 个有效 LOD/COL 引用共 16 个独立文件，胡萝卜幼苗双 LOD 相同复用；玉米幼苗双 LOD 同为 48 面，**不**计为减面。冷 7/7、热 7/7 命中；[Forge CLI](../checks/v01g/pair.json) 16 正/26 负，阶段变化保留同一实例及收获锚点 ID，伪造幼苗碰撞（即使重签缓存摘要）拒绝。
- 仅保留阶段数据和挂点，不实现经营。示例坐标为离线夹具，非实地种植。机内落地、生态、通行、动态 LOD 与手机性能未由本测试证明，HOLD。复跑（沿用 G.2 的 E10 工具及索引）：

```sh
npm run --silent forge -- rural-stage "$V01G_ZIP" studio/examples/rural-growth.json growth
python3 -I -B tests/v01g-growth.py "$V01G_ZIP" "$E10/tools" "$NORMALIZED/index.json"
python3 -I -B tests/forge-rural.py "$V01G_ZIP"
```

## G.6a · 两层草花局部遮让（DEV，B / F 共用）

实际照片可见原草花穿过菜畦；不能直接禁用整片生态。沿用 `src/nature.ts` 的 10 m 草簇和 `src/eco.ts` 的 16 m 林下层，新增 `src/scatter-trial.ts` 局部遮让。只在 DEV 且已创建场景的散播层时可注册：

```ts
import {reserveMeadow} from "./nature";
const patch = reserveMeadow(scene, {
  bounds: [minX,minZ,maxX,maxZ], // 世界米
  contains(x,z,y) { return insideFootprint(x,z,y); } // 纯函数，不改状态
});
const stats = patch.inspect(); // 相交驻留块；多个遮让统计并集，勿相加重复计数
patch.release(); // 幂等，只撤当前遮让
```

保留原始掷骰次序，按完整簇删顶点、索引，并从原始绘制前缀扣减，而不是额外唤醒其他远处植物。不改地形、碰撞、旧世界永久占地、存档或资源注册。装卸只重建相交驻留块，不用作每帧接口。
[隔离构建](../checks/v01g/garden-prod.json)：B05 `9f09af27d1541dacc1f8ee4cb83d5e58b036686a` 与其只叠加上述 3 个源码的副本，在相同 B24 公共模型、依赖下分别用 `vite build --base=./ --outDir .studio-build/g6-before` 和 `... g6-after`；再执行 `node "$G/tests/v01g-scatter-build.mjs" .studio-build/g6-before .studio-build/g6-after`。两个目录 16/16 文件逐一同哈希；非 APK 验收。真实宿主量测随下节单独记录。

## G.6b · 真实 E 地表菜畦组合（DEV / HOLD）

- [可重复布局](../checks/v01g/garden-layout.json)：使用 [参数模板](../studio/examples/rural-garden.json) 和既有 Forge `rural-stage` 原件锁定链，取 E 的 field 预留点，对四向真实高程估算下坡主轴（本例 10.304846°）；四边界、道路退距、地形、相交、苗槽所有权均检查。不是在运行时改地图。门两翼用分离立柱和横杆，土床修整原垄位，槽口按实例纵坡，苗槽跨阶段保持 ID。原 0.24 m 麦苗在首测有根点超出窄垄，保留失败门禁，改用 0.21 m 模型重测。
- [Chromium 实验](../checks/v01g/garden-host.json)：E 原地形，12 个模型 / 14 个实例（2 畦、8 株、门、2 围栏、1 槽）。320 处地基采样、123 处苗根投射实际土垄，苗根偏差低于 1 mm；5 个实体作物、3 处无碰撞幼苗。单次布点至门外，此后键盘步行、触屏开关、闭门阻挡、穿过 1.2 m 田间路并返回，387 个宿主物理步，0 攀爬/飞行/游水/稳定后离地，门动件峰值偏差 0.016 mm 内；两个 `locate/restore` 同区回读误差均 <15 mm（非冷启动）。拆卸后场景子节点及碰撞体数量还原。冒充准入、重复槽、移动苗根、非法/抛错遮让均拦截。
- 现场发现菜畦穿草：G.6a 只处理接触范围和过道，跨块读取时 3003 簇草花中让出 367、59 簇林下中让出 4；覆盖重叠、卸载重载、低档绘制前缀及回滚后原始顶点、颜色、风摆和索引逐值一致。与 F/B 共享同一层；未处理整图河道。
- 33 个实际哈希文件共 244887 B；工作集 28 GLB，21 张解码后图对象按 5 个内容与采样器组合绑定（非解码前去重）。8 株实际近/远/近切换；按 Three.js `onAfterRender` 单独计数，地块 19 次提交，1132/808/1132 面，42 个新增碰撞不随 LOD 改动。桌面软件渲染一次挂载约 216 ms，首次提交 118 ms、再次近景约 10 ms，非 FPS 或 Android 结论；尚需冷加载优化。相机遮挡、苗株造型及少量裸露地面尚待美术复核。水槽仅实体干槽，W11 驱动、完整村庄、真机、正式准入均未通过，不纳入安装包。
- [既有机械回归](../checks/v01g/garden-legacy.json)：共享装载器复跑栅门、柜、闸、旧槽 1931 步和井轮 1083 步；另有原离线 CLI 16 正/26 负、G.5 七株及本次布局九种拒绝均通过。
- 三幅游戏画面（操作 UI、开启后俯视、畦侧近景）与 JSON 以私有包归档，SHA-256 `490764e6865d982867a8c45f23e4a9c685dff33300a05c010433200fd3b0944e`；回执各自保存 PNG 哈希。压缩包不载资产、密钥或存档。

沿用 G.2 的 E 一次性副本及 G.4 的 `rural-section.ts`。布局回执与缓存必须放在同一 G 工作树。以下为 Bash：

```sh
cd "$G"
node tests/v01g-garden.mjs "$V01G_ZIP" "$THROWAWAY_E_1eafae16/district.json" "$THROWAWAY_E_1eafae16/studio/examples/creekwind-layout.json" > checks/v01g/garden-layout.json
cp src/{eco,nature,scatter-trial}.ts "$THROWAWAY_E_1eafae16/src/"
cp studio/forge/rural-{contact,frame,section,cultivation}.ts "$THROWAWAY_E_1eafae16/studio/forge/"
cp tests/v01g-{rural-host,garden-host}.mjs "$THROWAWAY_E_1eafae16/tests/"
cd "$THROWAWAY_E_1eafae16"
CHROMIUM=/path/to/chromium WS_NAV_TIMEOUT=180000 node tests/v01g-rural-host.mjs "$G/.studio-build/v01g" --garden
```

## G.7 · 两屋一模双实例，真实室内柜门联动（隔离）

在 V01-B06 `b3a7c9adb187d4b1cd7f41d30805ea7a9176c2c5`（tree `306be4037c771c89a8fe1ec372d3be41f4d63ad8`）一次性副本施工，继承 F02 配对地形、B 两户、真实地基及既有门禁。**不用正式地图，不创建通用存档字段。** G.2 柜体 `front-clear.2` 仅作运动验证基线：本次观察到门后仍是实心木箱，储物空间与美术准入 HOLD。

- [离线](../checks/v01g/room-layout.json)：核对两屋实件 GLB 的 LOD0/COL 和锚点，按后墙、窗、既有家具、门口、人物可达性和柜门全转弧自动选位。10 个负例。新旧顺序得到相同快照 `670344a5f103b8400c23622dcd9c847fc602bd75fd5cddc5655377e25bb32e2b`，2 个实例仅 1 个模型。无坡度参数的输入仍是 .1，最初误读为 .2 已纠正，未改旧 ID。
- [运行](../checks/v01g/room-host.json)：从 B24 一侧连续进入村庄，行走、开门、两户各进入柜门扫掠区点按被拒、侧移再点开关、离屋，回原图。Chromium/Rapier 6452 步、284.677 m、两次过界，0 腾空、自动攀爬、飞行、强制位移；两柜依次独立开关，92 运动步跟随误差 ≤0.0154 mm。实地基 90 个射线座点；地面与楼板区分，原土壤规则不变。额外拒绝过期位置、重号房屋、旧档重叠位置输入、缺地基、重复挂载，不遗留物件。两次新开页各 132 步，复原偏差 0.196 / 0 mm，进度与旧槽哨兵保留，均能再开屋门离开。柜门状态不持久化，未替代正式存档回归。
- [菜地回归](../checks/v01g/room-garden.json)：抽取公共模型缓存释放后，G.6b 387 步、42 碰撞、近远近 1132/808/1132，卸载无新增节点或碰撞。真实 DEV 截图两张及运行回执私有包 SHA-256 `6f2dfa56faaffd4f4c65a5b0bcdad3954b9cef95adea4f2a812b9173cc2d58d6`。
- [生产隔离](../checks/v01g/room-prod.json)：早期 G.6a 的 16 文件对照只是同等输入的烟测，缺四个大文件，不能代表完整资源。G.7 首次启动缺 pavilion，补齐已授权相同 public 资源后重新启动；本次完整 Vite 输出对照 F02 排序散列和全部字节一致，20 文件 / 18,435,611 B；这不是 Android 验收。APK、真机 NOT RUN，正式准入 0。

复跑：在 G.2 的 mechanics 快照存在后，先以 B06 自带的真实测试前置条件准备两个地形文件和四个私有 S101 GLB，补齐 B24 public，在一次性 B06 副本执行（G、B 为绝对路径）：

```sh
cd "$G"
node tests/v01g-room.mjs "$V01G_ZIP" "$B" > checks/v01g/room-layout.json
cp studio/forge/rural-{frame,room,contact,pantry}.ts "$B/studio/forge/"
cp tests/v01g-room-host.mjs "$B/tests/"
cd "$B"
test "$(sha256sum tests/v01b-joint.mjs | cut -d' ' -f1)" = f77c4674be44b19d8fffecf5da1a46e745bf2cb709659a427d31a3a156263f46
patch --batch -s -o tests/v01g-pantry-joint.mjs tests/v01b-joint.mjs < "$G/tests/v01g-room.patch"
node_modules/.bin/tsc --noEmit
CHROMIUM=/path/to/chromium WS_NAV_TIMEOUT=180000 V01G_CACHE="$G/.studio-build/v01g" V01_OUT=.studio-build/g7-room node tests/v01g-pantry-joint.mjs
```

先释放家具，再释放住宅；附加物都由测试入口显式开启。移除一次性副本可完全回滚。

## G.8 · 解决开柜仍见实心整板

- [资产及负例](../checks/v01g/shelves-layout.json)：离线入口增量支持 `windstars.forge.rural-placements.3` → `windstars.forge.rural-candidate.3`，继承 .2 水槽落差规则，仅柜类改为 `shelves.3`，.1/.2 和旧快照不变。在原建模器内用连到底座和顶板的两侧框、25 mm 后板、两片 25 mm 层板代替封死内部的实木箱，保留原铰轴、叶片、把手、放置坐标和实例 ID；7 固定 + 2 活动碰撞逐件比对可见几何。新旧候选都可按各自 schema 回放，错配直接拒绝。快照 `2a63454e83cd8404aaee78b8354416c55bb81111a1a95464ded565bc66e08429`。18 个布局负例，包括抽掉侧框、层板脱座 1 mm、柜内加挡板、层板伸出；[原 CLI](../checks/v01g/shelves-legacy.json) 复跑 16 正、26 负。
- [实际 B06 双屋](../checks/v01g/shelves-host.json)：与 G.7 相同路线和原 HUD 操作，6448 步 / 284.344 m，柜门与手柄最大错位 0.0154 mm。每屋三列五行实际物理探测，关门距测点 375 mm；开门后 9 条射线穿三格至后板约 800 mm，另 6 条命中层板前沿约 433 mm；关回恢复原深度。两次独立新页各 132 步，复原误差 0.196 / 0.099 mm，原进度及旧槽哨兵通过。7 类宿主负例。全部 18 个新增碰撞随卸载撤回。
- 本次是物理和触摸联动验收，非物品栏或储物玩法。**视觉 HOLD**：cw-home 柜前相对基准偏 +0.20 rad 时，画面右侧有近处遮挡；已将现场、脚本和坐标转给建筑线。cw-loft 同角度未见同样问题。两张原始截图（保留遮挡，未裁图）及运行回执私有包 SHA-256 `5b9b97daf84627f4019d79281cede2c0e2e007ce63074b52c896730fba9ad0af`。柜内 LOD0 / LOD1 均 108 面，不宣称减面；此候选仅 2 个实例且未接区域流式卸载。[完整生产输出](../checks/v01g/shelves-prod.json) 与 F02 对照仍相同。Android NOT RUN，无正式准入。
- 复跑同 G.7，将离线命令末追加 `--shelves`，浏览器命令前增加环境变量 `V01G_SHELVES=1` 并换用独立的 `V01_OUT`。停用开关且使用原 .1 快照即恢复 G.7。旧缓存不可删除。

## G.9 · 分区共享纹理解码（可选；保持旧调用）

- 在现有 Resources / GLTFLoader 的 LoadingManager 绑定临时的哈希图集加载器。仅 `mountGarden(scene,phys,batch,sockets,buf,height,true)` 启用，默认仍走 G.6 路径。仅复用同一地块同一哈希的 PNG 解码结果，先验二进制，独立保留每个材质的采样器及 UV 状态；不改全局 Three 缓存。无 ImageBitmap 或已开启全局缓存则走原路径。卸载只关掉自有位图。
- [真实 Chromium + E 地块](../checks/v01g/atlas-host.json)：同场控制/候选依次挂载，观测浏览器原生 createImageBitmap 成功调用 **21 → 5**；按宽×高×4 计，像素处理量 1,376,256 → 327,680 B（少 1 MiB，不等于峰值内存节省）。27 处材质引用逐一读取 RGBA、采样、色域、朝向、通道、UV 矩阵，一致签名 `422a86609c9131df711f2f28de4f43d002878ef91902d6c90075c8bb95b35d13`。改写放大采样器后位图共用但采样独立；预热后拒绝坏 PNG 及丢失纹理清单；卸载 5 张位图都归零。实际挂载 134.8 / 51.3 ms 各一次，有先后预热偏差，不作为速度承诺。
- 14 件触屏 / 门 / 通行仍为 387 步，19 次地块提交，近远近 1132/808/1132，卸载物件和碰撞净增均为 0。回执与原图私有归档 SHA-256 `575b80188e39f9dc70769d19620acd7435d3f1ffbfcf949cf92626bba370757a`。Android 真机、内存峰值及全村预算均 NOT RUN，正式准入 HOLD。
- 复跑同 G.6b，额外把 `tests/v01g-textures.mjs` 放入同一测试目录。测试只在观察窗口包装 createImageBitmap 并原样转发、finally 立即还原，不替代浏览器解码。取消末尾 true 即回滚，缓存不跨地块、不写存档。

## G.10｜真实旧支流与田端重力接驳：HOLD
- [独立勘测](../studio/forge/rural-supply.ts)只读查询已挂载的 S4 与灌溉槽，**不写水位、不建水道、不回灌**。F04d `988a9197bea539612819978361481d5491110c4b` 隔离副本，F02→F03 仅在地块副本加桥；水文数据逐项相同，支流 SHA-256 `9c1a2a5958ae16d94edef1b4f7cbd4432a4f4441c9950f48fad4dc792d32781a`。
- [Chromium 真实游戏回执](../checks/v01g/supply-host.json)：村内真实物理世界中，槽床 31 处射线均落在预期干槽，最大偏差 0.002 mm 以内。三时点各采 245 个 S4 支流站位；最高自由水面 16.000 m，入口槽底 19.265 m。即使计入采样流速的理想无损动能水头仍差 3.198 m；最近已采水面平距 53.47 m。两田口与槽末端还相距 2.25 / 3.08 m。故不能直接重力引水。上述距离是对采样点而非整条岸线的最短距离，不外推到所有时刻或其他水源。
- 允许另寻高位水源、调整隔离田址或另审提水方案后复测；当前保留干槽。合成可行输入只进入路线复核，不能直接放行；10 项负例拦截。W11 联动、实际供水、Android 均 NOT RUN。场景和存档哨兵未变。
- 复跑：按 F04d 私有预置步骤准备 B、G 缓存、基线及 F02 输入，将上面模块和 [tests/v01g-supply.mjs](../tests/v01g-supply.mjs) 放入该隔离副本，设 CHROMIUM 后 `node tests/v01g-supply.mjs`。两份工作副本 tsc --noEmit 通过。回滚移除这两个独立文件，生产无调用。

## G.11｜门口视线配对复验（B09 × G8）

- **不改房屋、角色、柜体或镜头运行时代码**。在 B09 `c704ba4e94519ef272ba1cf3425a099f60b300de`（tree `0012f225a7ea33dd3842324fd1896ab433b614bc`）隔离副本上复用 G.8 的 .3 两柜、B09 的 [真实相机探针](https://github.com/rrfdth2-sys/WindStars/blob/c704ba4e94519ef272ba1cf3425a099f60b300de/tests/v01b-camera.mjs)，在户门、柜门均已实际打开时分别检验。未签发安装包。
- 测的是指定站位、每户 0–0.40 rad 的九个相对角度；41×23 条画面射线只检查距镜头 0.7 m 内户门实体及住宅模型，另核对柜门的实际碰撞和截图；不代表所有家具、所有视角或所有美术项目已验收。每 0.05 rad 位移沿用 B09 实测门禁 <0.25 m，不是逐帧抖动指标。

- [实际回执摘要](../checks/v01g/view-summary.json)及[首轮失败现场](../checks/v01g/view-first-hold.json)。对照组未开启 rusticView，单层住宅 +0.20 rad 近侧户门在 943 条射线中同时命中几何和 Rapier 391 条，正中心射线反而未命中。走完 6,565 步和两次 132 步独立重载。开启 B09 后两屋在指定 18 站均无近侧门板遮挡。**组合仍 HOLD**：第一轮在 4,588 步阁楼关户门时查出脚高 18.0379 m（预期地板面 18.145 m）、grounded=true、inside=false，既有恢复门禁拒绝。首轮未留碰撞句柄，不能归罪于相机、门或柜体；不能拿后续通过抵消本次失败。
- 加只读命中源追踪后复测，步骤 4,473–4,589 的实测行均显示向下射线与 KCC 命中同一块 cw-loft:foundation_plinth，脚高约地板面上 12 mm，门口异常未重现；6,565 步的非台阶最大脚差 21.183 mm 内，重载 132+132 步，误差 0.198 / 0.120 mm。对照角度的角色站位最大偏差 4.44 mm 内，护镜的相邻镜位变化最多 171 mm。柜体卸载时 18 个新增碰撞均归还。**B09+G8 不进入联合候选**，保留实际对照与失效轨迹；后续重点补门相序与连续脚点采样。
- [默认生产打包对比](../checks/v01g/view-prod.json)及 tsc 过关，未改生产开关，20 个文件共 18,435,611 B 与 F02 原始包逐字节一致。真实 Android、正式准入 NOT RUN。私有实测存档 `WindStars-V01G-view-proof.zip` 1,982,648 B，SHA-256 `82533fc4d708b528133599acaecc6e33eab6b6a46ef021df1865b73ea5f57451`，含 control（原镜头）、room（首轮 HOLD）、foot（追踪复验）三份原始回执与六张游戏截图。

- 回放：B 为 B09 一次性副本（按 B 说明预置私有输入）；G 为本分支根；B06 为 `b3a7c9adb187d4b1cd7f41d30805ea7a9176c2c5` 的只读测试脚本来源，保证两次路线一致。先按 G.8 准备缓存，导出 CHROMIUM。B09 内原有 B 试走脚本不覆盖。

```sh
cp "$G"/studio/forge/rural-{frame,room,contact,pantry}.ts "$B/studio/forge/"
cp "$G/tests/v01g-room-host.mjs" "$B/tests/"
cd "$B"
src="$B06/tests/v01b-joint.mjs"
test "$(sha256sum "$src" | cut -d' ' -f1)" = f77c4674be44b19d8fffecf5da1a46e745bf2cb709659a427d31a3a156263f46
patch --batch -s -o tests/v01g-pantry-joint.mjs "$src" < "$G/tests/v01g-view.patch"
node_modules/.bin/tsc --noEmit
export WS_NAV_TIMEOUT=180000 V01G_SHELVES=1 V01G_CACHE="$G/.studio-build/v01g" V01G_COMPARE=.studio-build/g11-control
V01G_CONTROL=1 V01_OUT=$V01G_COMPARE node tests/v01g-pantry-joint.mjs
V01G_CONTROL=0 V01_OUT=.studio-build/g11-room node tests/v01g-pantry-joint.mjs
```

首轮非零退出请先保留原始输出。勿用下一次结果覆写。取 G 的 `tests/v01g-foot.mjs` 和 `tests/v01g-view-summary.mjs` 到 B 副本的 tests 目录，再执行：

```sh
patch --batch -s -o tests/v01g-foot-joint.mjs tests/v01g-pantry-joint.mjs < "$G/tests/v01g-foot.patch"
V01G_CONTROL=0 V01_OUT=.studio-build/g11-foot node tests/v01g-foot-joint.mjs
node tests/v01g-view-summary.mjs
```

原始各轮只读，可直接对私有证据中的三份原回执回放摘要检查（对应目录 g11-control / g11-room / g11-foot）。重跑时记录每次结果，不预设必须重现故障。移除试验脚本和一次性副本即可回滚。

## G.12｜B25 私有候选收敛边界（只读盘点，未准入）

- [文件名即 SHA-256 的明细与实例清单](../checks/v01g/private-budget.json)，本清单 SHA-256 `e100b836c4dd4f6c44aa5e0cda9716fce84f905442b688adca94f3c794345cf9`。核对 **Gemini / WindStars** 原件内 `windstars_v01g/LICENSE_AND_PROVENANCE.md`（SHA-256 `788c4e6e491b7198aa7cd67918d74d9de9ce3d5992bf106ba7cc5b5ddec07298`），其声明 CC0-1.0 / WindStars 内部原创程序化资产、零外部素材。28/28 个实际 GLB 保持相同版权元数据；5/5 张实际纹理逐字节对应原 ZIP。声明不是正式游戏使用门禁，不是独立权利审计；本次核对没有改变候选状态。
- 严格限于 G.6b/G.9 的 `05f3667fc89c521396fcf5c731682adc222ecb340199fa4df7a42a099123bf58`，14 实例（2 畦、8 株、1 栅门、2 段围栏、1 干槽），12 个模型定义；28 GLB 共 148,580 B、5 PNG 共 96,307 B、1 JSON 29,947 B。原始文件合计 **274,834 B**，不含代码、封装、B 房屋或压缩开销。按 F04d 的实际请求，植物分远近，结构只需 LOD0 与碰撞，不带未调用的栅栏 LOD1；三株幼苗显式无碰撞。该目录不是独立可发布资源包；依赖已有宿主的哈希纹理解析。**不含柜、井、闸、ZIP 或源工程**。候选状态仍 HOLD，正式准入 +0。
- 原 G9 Chromium 实测：田内 19 次提交，近/远/近 1132/808/1132 面，净增 42 个碰撞体，触屏及通行 387 步后卸载归零。21→5 次 PNG 解码，RGBA 处理量少 1 MiB，并非节省同等峰值内存。完整村庄耗时、设备真实内存、Android 真机及 APK 包体增量均未由本报告测得。不能据此标注移动端通过。
- [脚本](../tests/v01g-private-budget.py)：`python3 -I -B tests/v01g-private-budget.py "$V01G_ZIP" "$F/.studio-build/f04-private"`（F04d 独立预置目录）。真文件核对后，内存中删模型、删植物远级、删纹理、改单个字节流、混入额外压缩包 5 项负例均拒绝。不写公用缓存或候选目录。未启用生产开关。

## G13 | 供水三案只读复核（B25 收敛）

**结论：现地保留旱田与干槽，三案均 HOLD。** 本轮没有挪田、修渠、接泵、引水、加新水面、修改 S4 或改变 B24。只读 [F03 地形与静态筛选](../checks/v01g/water-options.json)，借用 G10 游戏内实测的 3 轮 S4 水面和实槽位置；不是三案的新游戏验收。

1. **高位引水**：原生 L0 两水体基准面最高 0 m，L+2 虽有 36.24 m 水源，但不同楼层未经跨层设计不能混用。溪风涧源头 [358,16,76] 到实槽进水底 [311.034,19.265,112.303] 水平直距 59.361 m，静水至少缺 3.265 m；即使理想回收采样动能仍缺 3.198 m。仅作敏感性参考：若沿线取与槽段相同的 0.5% 坡度，直线供水面下限已是 19.562 m，尚未计实际水深和损失。未发现现有同层可用高位水源。
2. **调整田址**：现有 [310,115] 半径 3.6 m 田块包围方格的全部顶点高程 18.624–19.545 m；实际三角插值不会突破该下界。按 1 m 网格勘测外扩区 16,293 个完整落在轮廓内的圆心，排除满岸、路桥、邻地与植栽点后 10,442 个；其中中心低于 16 m 的 714 点、外包方格全低于 16 m 的 192 点。用 G6b 已有两畦真实外框、当地同一坡向算法，逐畦取四角和中心检查 20–150 mm 埋深窗口。714 点中最平的 [321,47] 仍须容纳 478 mm 高差，现址只需 117 mm；两畦同时满足 130 mm 上限的为 0。未测试亚米偏移、另定朝向、改支座或阶地，不能推断全谷无解。该筛选仅按几何必要条件做保守预选，不取代实际支撑、通行和水文验收。
3. **机械提水**：若保留现址且只用现有同层水源，可优先评估外部做功；按 G10 重力 9.81 m/s² 和最高静水面，最少 32.028 J/kg，等价于每 kg/s 至少 32.028 W 静扬程功率。不是泵选型、可用功率或实供水量。未计吸程、终端水深、损失、效率；未解决供能、输水、槽尾至两畦 2.249/3.078 m 缺口和余水去向。不能用 W11 水轮机功率当作已安装泵。S4 仍是现地水场及角色交互的唯一所有者，C 线 `studio/forge/hydro-preview.ts`（SHA256 10db4ce35af8d35863efd63ee6c34ef02eef8d3e1eeec5809fe529aa8c4d68e7）仅做 W11 旁路观测，G 只保留干槽几何和未接驳端口。

复现：沿 G10 的 F04d 隔离宿主复制 [脚本](../tests/v01g-alternatives.mjs)，运行 `node tests/v01g-alternatives.mjs "$G"`。原 G6b/G10、布局、水网与 F03 均锁定；输出只写入宿主副本的 `.studio-build/f/bridge/options.json`。对照正例为当前两畦，水源、桥头和房中心作为占地拒绝负例。工程实施、跨域转水、Android 全部 NOT RUN，正式准入 +0。

## G14 | B09 × G8 装柜后的脚点回查，非 B25 合入项

**先前 G11 首轮第 4,588 步异常保留 HOLD，归因 UNKNOWN。** 不更改角色控制器、相机、地板、门锁、身份判定或任何阈值。仅在 G11 的隔离 Chromium 游戏宿主挂接 [只读逐步追踪](../tests/v01g-steptrace.mjs)，记录进出目标区时脚底射线、Rapier KCC 接触、门相位和局部脚高；保留稀疏行及深处脚差超过 40 mm 时的上下文。不能由通过的样本反推首次失败时的支撑来源。

- [汇总及散列](../checks/v01g/floor-summary.json)：cw-loft 在开门状态来回 72 次，路线 13,576 步，冷启各 132 步。第二组连续用实际 KeyF 关门再开 192 次，路线 48,302 步，冷启各 132 步；两户柜门仍走实际触屏交互。两组无强制位置、空中帧或攀爬，卸载均归还 18 个柜体碰撞。关门停点脚高均高于地板 11.680–12.130 mm。**不是用户设备实测**。
- 两组分别记录 11 / 50 行地板样本；第二组关紧 9、运动中 10、打开 31 行。射线均落在同一 cw-loft:foundation_plinth。5 行当步无 KCC 接触记录，其余接触均来自该基座。开门组第 7,772 / 11,087 步，法线 Y 为 0.9656 / 0.9577，脚高 16.1 / 16.5 mm，下一采样回落；不能解释先前约 107 mm 下沉。没有复现不等于已修复。初版压力脚本站在原关门位置重复操作，关闭后没有够到开启把手，只跑到第 1 次，原始 HOLD 已保留。改为按原路线走近并验提示后才复测。
- **非游戏辅助排查**：[独立 Rapier KCC 探针](../tests/v01g-flex2.mjs) 复制实测基座与 32 m 局部地形。固定种子 450,000 个独立初态，非连续运动；249 个初态触发向上 >2 mm、向下 >10 mm 或离地之一，向下 >10 mm 为 0，最大观察偏移向上 10.251 mm。没有实测证明相机、柜体或基础碰撞是根因。仍不把双柜带入联合或正式构建；新版本 B10/B11 叠柜、Android NOT RUN。
- 私有档案 `WindStars-V01G-floor-proof.zip` 95,691 B，SHA-256 `ae0112137d99b2bfda9a7a4d423782a91e494a0859b284e899a6056e5e830c55`，仅三份原始走测、隔离输出及测试脚本，未包含模型及贴图。[汇总脚本](../tests/v01g-step-summary.mjs) 在独立解压目录运行 `node tests/v01g-step-summary.mjs --archive` 可复核，不能以汇总重放替代实际游戏。复测沿 G11 的一次性宿主、脚本、私有缓存和环境；不得覆盖原工作区：

```sh
cd "$B"
cp "$G"/tests/v01g-{steptrace,step-summary,flex2}.mjs tests/
patch --batch -s -o tests/v01g-foot-joint.mjs tests/v01g-pantry-joint.mjs < "$G/tests/v01g-foot.patch"
patch --batch -s -o tests/v01g-step-joint.mjs tests/v01g-foot-joint.mjs < "$G/tests/v01g-step.patch"
patch --batch -s -o tests/v01g-cycle-joint.mjs tests/v01g-step-joint.mjs < "$G/tests/v01g-cycle.patch"
V01G_CONTROL=0 V01_OUT=.studio-build/g11-step node tests/v01g-step-joint.mjs
V01G_CONTROL=0 V01_OUT=.studio-build/g11-cycle node tests/v01g-cycle-joint.mjs
node tests/v01g-flex2.mjs
node tests/v01g-step-summary.mjs
```
