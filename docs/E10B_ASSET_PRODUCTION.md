# E10-B · 授权素材生产与审批隔离

恢复基线 E10 `27247fb56216b49358f090b9db5b95bf6c6503e8`，Git 树
`15e859cd5bd738051ee29b548aa81dc4b8d69528`。独立分支，正式世界、现有
E09 15 款运行适配件、协议、安装包与存档保持原样。E10-B 规范化产物用于开发送审，
既不是内容更新包，也不因检查通过就获得正式准入。

## M1 · 可追溯源库存

| 来源 | 已核对模型 | 许可证 | 备注 |
| --- | ---: | --- | --- |
| Quaternius Nature | 68 | CC0-1.0 | 复用既有 E09 子包 |
| Quaternius Medieval Village | 176 | CC0-1.0 | 复用既有 E09 子包 |
| KayKit Dungeon (Free) v1.1 | 211 | CC0-1.0 | Library 已有原包 |
| KayKit Resource Bits (Free) v1.0 | 76 | CC0-1.0 | Library 已有原包 |

531/531 原始条目通过 ZIP CRC、SHA-256、作者许可证、glTF 2.0 与本地
缓冲/贴图依赖校验。E10 两个原包还逐条对照早先的 Library 整理包，287 个模型和
所有依赖的原包、整理包、清单三方字节一致。不存在新增的运行准入。已有 15 款的
准入只对原 E09 适配版本有效，任何 E10-B 原件或归一产物均不可直接发布。

再查两个 Library 的完整 Standard 归档：Nature 104,088,529 B 与 Village
161,003,471 B，外层 ZIP 和 E09 瘦包不同，但 156/374 个 glTF 目录文件、
68/176 份模型所有引用及两份许可分别逐字节相同，不重复加入资产数。原包中的
非 glTF 备选格式不另当模型。网页 .mht、未知权利的 Archery、没有描述文件的
BirchTree .bin 仍隔离，`WindStars_AI_Resources.zip` 无 glTF/GLB。

```sh
# 原包、E09 瘦包、KayKit 历史整理包放在现有下载目录。不同目录可重复 --source。
# 目录必须在游戏的 public/dist/src/android 与 Git 之外。
python3 tools/e10b-intake.py --source /path/to/existing/archives \
  --cache /path/to/e10b/raw --require-proof > /path/to/e10b/intake.json
python3 -B tests/e10b-intake.py
```

脚本不联网，不盲解压，不读取用户存档；对未验证归档、丢失依赖、许可变化、
非法 URI、软链接和非有限值拒绝。输出每条原包路径、SHA、许可证与依赖；
可用字节先按 SHA 归档。当前 531 个完整原始路径/依赖签名未发现完全重复，
实际有 565 个不同缓冲/纹理对象；几何同形或配色变体不同于原始字节相同。
普通生产与游戏审计不加载这个缓存。自动测试仅表示技术检查，艺术审批另列。

## M2 · 去重开发缓存与几何审阅

e10b-normalize.py 解出实际顶点、法线/UV 等属性及索引，检查物件各节点
变换，生成每件资产的真实边界、三角面、绘制 primitive 数、材质因子、透明模式、
贴图尺寸与色域角色、触地中心参考和碰撞建议。原作 glTF 为 Y 轴向上，保留原比例、
局部轴、枢轴、配色、材质和像素，不臆测是否符合场景真实比例；建筑与连接组件
不自动居中，通行物件不自动用整箱代理。所有建议仅供送审。

531 件都已完成规范化（不等于正式可用），逐文件独立重跑一致。436 个保留当前
朝向与尺寸的几何签名，38 个同形组含 133 件。配色、UV 和材料仍分开保留，不能
因为同形把贴图变体删掉。565 个 SHA 内容对象总计 109,862,421 B。若每个模型
都把相同依赖重新嵌入，其引用字节总和约 24.73 亿 B；因此优先共用依赖的
glTF，只有确有需要才单件导出 GLB。这个数字不是游戏包大小或实际安装节省量。

    python3 tools/e10b-normalize.py /path/e10b/intake.json /path/e10b/raw /path/e10b/staged
    python3 tools/e10b-glb.py /path/e10b/staged kaykit:dungeon:banner_blue /path/e10b/banner-preview.glb
    python3 -B tests/e10b-normalize.py /path/e10b/staged /path/e10b/second-clean-build

四个不同源包的样例 GLB 通过两次一致性及顶点/索引/纹理封装检查；
需渲染与优化审核后的阶段见后续记录。Git 上只存工具和紧凑报告。

## M3 · 真模型取景、中文筛选和同机位送审

    node tools/e10b-review.mjs /path/e10b/staged /path/e10b/visual/thumbs
    CHROMIUM=/path/browser node tools/e10b-render.mjs /path/e10b/staged /path/e10b/visual

在浏览器访问终端输出的 127.0.0.1 地址即可看卡片、中文标签、实际源像素、三维
拖动、尺寸、面数、授权与 SHA。图库只监听本机，素材页不加载到游戏。分类/中文
标题按名称识别和源包标注；正式用途仍由画面、碰撞和用户风格审核决定。
一枚公用 WebGL2 取景相机和同一套光源，不失真地保留项目源材质（包括玻璃）。
实际 531/531 件通过真实可见像素、端侧模型和几何面数校验；36 件 S6-B 送审图，
另有全库分页图。第一次误把 7 件双面透明材质的额外绘制当几何不符，
留存原失败原因，区分网格三角面与实际渲染遍数后仅重拍这 7 件并验证前 524 件
哈希，没改玻璃透明或原包。图和完整清单在开发证据包，不进入 Git 或游戏包。

## M4 · 未来素材包的增量入口

命令行与工坊共用 e10b-incremental.py。导入后保留活动清单、对象哈希、
来源、规范化版本和配置、同 ID 历史修订以及每次回执。重复提交不用重新转换
旧模型；未在本次清单的条目仍引用旧哈希，不假设外部文件会静默修改。真实共享
依赖变更要为受影响的已入库条目一起给出当前 revisionOf 指纹，冲突条目不会
覆盖既有版本。不同 ID 的完全同源用别名簇，几何签名相同则仅作变体簇。

    python3 tools/e10b-incremental.py import /path/new.zip /path/developer-assets
    python3 tools/e10b-incremental.py provenance /path/developer-assets qtn:nature:Rock_Medium_1
    npm run assets
    npm run studio -- --port 5173
    # 另开一个终端，只启动本机桥；不要公开绑定地址。
    node tools/e10b-bridge.mjs /path/developer-assets http://127.0.0.1:5173

打开 http://127.0.0.1:5173/studio.html?v2=1 → 资源库 → 导入候选素材包。
选 ZIP，点击「校验并导入」；逐项结果可保存为 JSON。Bridge 仅监听回环，
限定用户选择的 Studio origin、会话 token、128 MiB 请求上限及固定本地数据目录。
支持自包含 GLB 和静态 glTF 2.0；首版只处理可核验 CC0 文本，其它授权安排须走独立
人工核实。不联网跟随来源 URL，不执行素材里的任何内容。CLI 部分成功返回 2，
回执分别列健康写入、已复用、隔离；整个包不安全、许可无效或开不了返回 3。
暂无新正式准入。要看新增模型的开发目录，可单独运行审阅器，传入这个数据目录。

ZIP 根目录放 e10b.manifest.json，结构如下；SHA256 为文件实际 SHA，不是范例字面值：

    {
      "schema":"windstars.e10b.pack.1",
      "source":{"namespace":"qtn","pack":"nature","author":"Quaternius",
        "url":"https://quaternius.com/","license":"CC0-1.0",
        "licensePath":"License_Standard.txt","licenseSha256":"<SHA256>"},
      "assets":[{"key":"Rock_Medium_1","path":"glTF/Rock_Medium_1.gltf",
        "sha256":"<SHA256>","dependencies":[{"uri":"Rock_Medium_1.bin",
          "sha256":"<SHA256>","bytes":1234}]}]
    }

glTF 清单还须列所有实际贴图；自包含 GLB 的 dependencies 可为空。源 URI 不允许
远程、绝对路径或目录穿越。用户换图或更新二进制，增加相应条目的 revisionOf
（从 provenance 命令取 current.fingerprint），仍需重新送审。

实测不是复制同一 ZIP 演示：先用 Nature 原库的两款；第二份增量引入另两款真模型、
另一个同源别名、一条已入库 ID、还有一条故意不含缓冲的测试记录。CLI 和真实工坊
独立从空缓存运行，相同产物、回执字段、来源和 state/index 文件。第二包写入 3、
复用 1、隔离 1；再次运行写入 0、复用 4、隔离 1。之后只改变测试副本的一张共享
纹理的无视觉元数据，得到 3 个受影响 ID 和 1 个新增依赖对象；无关模型字节未变，
旧修订仍保留，再次运行 0 写入。未声明的同 ID 修订拒绝。用错 origin/token 和
请求未列路径均阻断。原始步骤与时间见 checks/e10b/incremental.txt，不等于联网
发布、正式准入、小游戏地图验收或安卓测试。

    CHROMIUM=/path/chromium node tests/e10b-incremental.mjs /path/to/pinned/Nature.zip


## M5 · 可选减面、真实取景及正式包隔离

保留项目锁定版 Meshoptimizer。基于来源纹理和真实 UV/法线，有限误差减面并锁定原
边界，原有透明片不处理。默认核对较昂贵的非建筑陈设、植被、岩石；不自动简化门窗、
遗迹或结构模组。50 件进入诊断，15 件产生减面候选并通过两角度 WebGL 剪影与色差检查，
35 件在误差限制内收益不足则保留原样。已产候选合计 35,244 → 27,784 面；这不是原
地图或真机性能数据。贴图/材质仍复用确切原像素，颜色空间和透明仍需独立审核；
不会自动压缩混合用途或薄边透明材质。原 E09 的可审 KTX2 路径仍可复用，不随素材导入
改变世界或发布美术。碰撞包围建议和 LOD 视觉判断不同，候选一律不进入物理世界。

    node tools/e10b-lod.mjs /path/e10b/staged /path/e10b/new-lod
    CHROMIUM=/path/chromium node tests/e10b-lod.mjs /path/e10b/staged /path/e10b/new-lod
    npm run build
    node tests/e10b-runtime.mjs /path/e10b/staged /path/e10b/new-dev-subset

最后一项使用真实 E09 运行注册表拒绝 516 个未获准入的 ID。现有 15 个原版
适配模型仍被正常识别；栖灯谷用名字和稳定 ID 编译的区域完全一致。开发按需包为
77 次摆放、6 个模型与两个远景替代，不能安装到游戏。正式 Web 仍为 21 项、五个
原艺术 SHA 不变、原 scenery.glb 含十五个原模型，零新候选、零编辑器或接口进入游戏。
Android 构建/设备试验未运行。没有测试或修改真实玩家记录，也不发 APK。

恢复续做先核对本分支实际 HEAD、四个源归档、生成索引及检查日志；源实物仍在用户
原有资料空间或已审核公开来源。不要复制库存到正式包，先人工复核风格、比例、交互
碰撞和设备负担，再按对应地图开发授权决定是否准入。旧图和 S6-B 生产不在本阶段。

## M6 · 原生 CC0 ZIP 同样一次导入

不需要事先手写每款清单。对于没有 E10-B manifest 的原始供应商 ZIP，在同一
工坊导入面板展开「原始 CC0 ZIP 无清单？填写来源」，填前缀、系列、实际作者
和发布地址，再选文件、点击导入。ZIP 中只有一份有效许可证可自动识别；多份则
填清楚实际许可路径。自动从模型读取并验证依赖，其他非模型格式不执行也不计数。
正式版权来源仍须人工核实；这里只核实本地对应的 CC0 许可证文本，不联网沿路径
下载新文件。若原包已有 E10-B 清单，请留空来源栏以保留它的确切版本。

    python3 tools/e10b-incremental.py import KayKit_ResourceBits_1.0_FREE.zip workbench-e10b --source-json '{"namespace":"kaykit","pack":"resource-bits","author":"Kay Lousberg","url":"https://kaylousberg.itch.io/resource-bits"}'

在同一端到端测试的 Nature 增量后，原生 Resource Bits（76 款且无特制清单）
独立经真实工坊与 CLI 导入：76 写入、0 隔离；重导 0 写入、76 复用，两端
活动状态/产物与来源回执逐字节一致。只改配置/工具版本而未改来源内容时允许重新
技术适配；来源内容修改仍需 revisionOf。已有模型与共享依赖在复用前都验 SHA。
另测一份真实授权 GLB（顶点签名同旧 glTF）、同批超预算/畸形隔离及错误许可证、
不安全 ZIP 结构不改已提交状态。完整可复核记录在 checks/e10b/bring-your-own-pack.txt。

    CHROMIUM=/path/chromium node tests/e10b-incremental.mjs /path/Nature.zip /path/qa /path/ResourceBits.zip
    python3 -B tests/e10b-import-guards.py /path/Nature.zip /path/e10b/staged

隔离 ZERO 正式准入，资源库及工具不上游戏包；这里没有生成地图、替换发行或制作 APK。

## M7 · 送审色彩和可查证据

更换审阅灯光曝光以避免原模型色被漂白；没有改原材质或贴图。逐个核对 531 份
模型文件、位置/顶点指纹和共享对象地址，复拍前后全部一致。六类 36 个手选样本
仅用于 S6-B 选材：移除错误归类的装饰武器和不适合水下的树，矿样不是晶簇，
暗河一行仅作干岸石材。是否贴合游戏、是否可以碰撞及是否进入正式区仍待分别验收。
全库 531 件在新中性灯光下重新生成带尺寸/实际三角面验证的 WebGL 取景，13 张
联系图，零退出失败，不是实机游玩截图。单独送审图与全库联系图分别实拍、候选
相同，不把截图字节当模型哈希。最终工具下再次核对 Studio/CLI 原包与修订流程、
4 源 GLB、现有 Web 和候选拒绝；记录见 checks/e10b/refinement.json。

    node tools/e10b-query.mjs /path/e10b/staged '{"text":"矿物 Copper","maxTriangles":800}'
    CHROMIUM=/path/chromium node tools/e10b-render.mjs /path/e10b/staged /path/e10b/priority --s6-only
    python3 tools/e10b-evidence.py /path/e10b/staged /path/e10b/full-review /path/portable-evidence

证据 ZIP 仅含索引、日志和图片，不重复打包整个授权源库存、不发布到正式游戏。
先从主说明复现，核对 Git 源与证据清单，再选个别样本做人工光照、碰撞与设备审核。

### M14：工坊和 CLI 共用结构化技术预算

原有“资源库 → 导入候选素材包”增加「自定技术预算」。输入单资源三角面、单张纹理边长和含依赖的字节上限，不新增上传端点或运行时解析器。保存导入回执会提供策略和工具指纹、源依赖前后哈希、每条记录的变化原因、被拒条目的保留原因；这是技术收件，不会批准美术或改地图。

```sh
python3 -B tools/e10b-incremental.py import <本地CC0包.zip> <开发缓存> \
  --profile custom \
  --policy-json '{"schema":"windstars.e10b.ingest-policy.1","maxTriangles":12000,"maxTextureEdge":2048,"maxModelBytes":6000000}'
```

上限必须是整数且不能超过标准预算；最小值依次 12、64 和 2048，最大值 150000、4096 和 24000000。原始无清单包仍需同时提供真实本地授权参数。纯回执/UI 变更不会改变已有规范化指纹；当归一化转换代码或已声明的策略语义实际改变时才进入技术复核，其旧版本产物仍留存。新增、无变化、单贴图依赖变化、修改预算和单条隔离四类，从真实 Studio 和同一 CLI 双验证（见 M14 策略回执）。新资产的稳定 ID 由来源＋键确定，不由预算、显示名或 ZIP 文件名确定。

### M17：图集缓存独立于模型变化

处理阶段按原文件 SHA、贴图通道、目标尺寸、罩值或滤镜规约、实现与编码器版本核对图集复用记录。只改尺寸、落地锚点之类的单模型参数，不会对未变的底色/法线/粗糙度图再次降采样；只改一张真实共享源贴图时，仅该贴图变体重新计算，各影响模型的来源仍逐件追踪。若规范产物完全同字节，就只更新审核记录，不再占一个新纹理/模型对象。技术缓存出现在开发目录 `texture-records/`，永不跟随引用式游戏发布；原有核心和已批准的素材不变。

- 可恢复验证：`python3 -B tests/e10b-atlas-cache.py <已有的Village原版ZIP> <E10来源回执> <规范化目录> <新试验父目录>`。不下载或更改原包，测试用副本只修改一张 PNG 的辅助注释；公开测试结果见 `checks/e10b/production-m17-atlas-cas-proof.json`。
- 冷处理真实六件各三图，仅计算三个图集；相同重跑 0 模型/0 图集，只改一个转角尺寸 1 模型/0 图集（该次 0.104 秒）。同一源图集一份字节变化同时影响两个独立村庄模型时，仅重算一张图集，旧产物字节不重复写；无效位置先拦截，0 媒体和 0 缓存回执落盘。
- 可把该方式用于 `production-m16-inventory-plan.json` 中最大 58 款的同源组，先共享贴图开销再分多批验证尺寸、造型、实际碰撞和通行。透明混合、移动装置、高位结构及真实地面仍使用各自独立门禁。

## Forge 1.1 · 统一批次（只做开发侧加工，不发布）

在 E10-B 生产分支根目录调用，使用已有 Node 依赖与 Python 3.11+/Pillow。
指定 `PYTHON` 选择解释器；预览需要 `CHROMIUM` 指向可用的 Chromium。
计划内路径相对计划文件，缓存必须在任何源码检出目录之外。

```sh
npm run -s forge -- asset-batch /work/plan.json /work/cache
```

```json
{
  "schema":"windstars.forge.asset-batch.1",
  "batch":"village-bank", "scope":"v01.dry-bank.local", "role":"static",
  "stage":"normalized-neutral", "evidence":"e10b-intake.json",
  "indexSha256":"替换为已知来源的 index.json 文件 SHA-256",
  "ids":["qtn:nature:Pebble_Round_1","qtn:nature:Mushroom_Laetiporus","qtn:village:Prop_Wagon"],
  "roles":{"qtn:village:Prop_Wagon":"mechanical"},
  "review":"/checkout/tools/e10b-production-reviews.json",
  "preview":true, "lod":true
}
```

- 只读库存模式使用 M1 原始接收回执或 M4 配套 state.json，复查所选模型及依赖闭包。
  新包模式把 `stage/evidence/indexSha256/ids` 换成 `"zip":"new.zip"`；M4 清单包无需额外字段。
  无清单包按 M4 传 `source:{namespace,pack,author,url,licensePath?}`，不代写或覆盖原授权。
  仅支持可核对的 CC0 glTF 或自包含 GLB；外部贴图 GLB、机械行为等仍走各自专审。
  预算 `profile` 与 `policy` 复用原 M4 review/low/custom，不代表发行预算。
- `role` 或逐项 `roles` 可选 static/structural/interior/interactive/mechanical。
  只有显式指定审阅单的静态 test 记录才交 M8 复核源指纹，适配材质、落点及既定代理。
  原人工 HOLD 不会因未传审阅单而消失。结构/室内/交互/机械不自动套静态碰撞或减面；
  按用途列必测项。旧 E09/已批准 ID 仅提供引用，不自动跨版本、跨用途继承准入。
- `preview` 和 `lod` 默认关闭；启用时每批最多 60 个健康条目、450 MiB 引用字节。
  预览使用原 M3 双视角验像，非真实游戏；仅向 M5 传静态适配范围内的复杂模型。
  两项同开时复用 M5 的双视角差异诊断。明确要求渲染/减面时重跑该项；
  断点复用限已有 M4/M8 内容寻址产物，不复用不明设备或失败的画面、物理、发行回执。
- 退出码 0 表示技术阶段结束，2 有独立 HOLD（其他项仍处理），3 整批无效或工作区被占用。
  输出 JSON 给出唯一 `runs/*/receipt.json`，按 `holdByCategory` 中的下标定位条目。
  重跑同一批次保留历次回执；改源须按 M4 给出旧指纹 `revisionOf`，不得用旧成功替代本次失败。
  出现遗留锁时先核对是否仍有批次执行，不能自动抢锁。回退可停用新命令并保留外部缓存，
  不涉及地图、运行注册表、APK 或存档更新。

复验入口：`python3 -B tests/e10b-batch.py <原版 Nature 瘦包> <M2 目录> <M1 回执> <全新外部目录> --preview`。
紧凑实测见 `checks/e10b/forge-v11-asset-batch.json`。同包 M4 比较包含进程启动，
新入口额外校验来源、依赖与用途；M8 冷/热耗时是原有适配缓存的实测，不代表全流程提速。
