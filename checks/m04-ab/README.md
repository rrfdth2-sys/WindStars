# M04-A+B+D · R8 六区独立预览

风梳双岩、霞荫花湾来自 `1a99603`。折光大矿厅、巡矿环线来自 `c4469dc`。归燕隘和岩台晒染坡由 `6609965` 更新至 `683f1c6`。原入口仅在 Vite 构建时转换。保留碰撞、道路、水系、存档、封闭区与 0–5.8 m 挡架。

## 移交

在本分支的干净 Git 检出中打包。将单个 tar 交给持有 R8 来源的本地集成人，解包后在包根目录运行第二条命令。目标需为独立 R8 副本，可识别同版 A 专项配置。有文件冲突即停止。弃用副本即可回退。

```sh
node checks/m04-ab/attach.mjs --pack ../M04-ABD.tar
node checks/m04-ab/attach.mjs --install /isolated/R8
cd /isolated/R8
node tools/m04-ab-build.mjs /private/recovery /new/off
node tools/m04-ab-build.mjs /private/recovery /new/tour tour
```

末参数省略为 `off`。可选 `a`、`b`、`ab`、`abd`、`tour`。`ab` 只启用 A+B，可用作 D 的回退模式。`abd` 才会加入 D。启动器清空继承的 WS 开关，用原 R8 ON 配置和封闭保护进入现有 Web 构建。无 URL、存档或正式构建开关。

[清单](manifest.json) 列出两版提交、源码、配方、布局、原资产、构建输入哈希及实际包围盒。A 使用已审定双区计划及原回执，B 用原 G04 编译器现场复算并校验两矿区计划。复用 R8 已安装依赖，实测 Node 24.24、Vite 6.4.6、Three 0.180.0、Rapier 0.17.3。原生回放另需 @napi-rs/canvas 和已校验铁路数据。包内不含私有模型、完整世界或 Web 产物。

## 12 月 27 日 · 从风语草原去花湾和矿厅

从 [afffba2](https://github.com/rrfdth2-sys/WindStars/commit/afffba2cee553bdef78784d4b1882e34e3a827ba) 的独立 M04 试游副本开始。默认关闭。没有将这份旧宿主覆盖到后续 R8、铁路或正式地图。

- 在出生地打开地图，进入步行导航，展开「六境游记」。选 **01**，沿指引看双岩，再到花湾。停步转向粉树下的花，等游记提示亮起。沿花丛外圈回营，本次游记到 2/6。
- 再选 **03**。先向营地南侧绕过箱子，从大石西侧下坡，经蕨林斜井到折光大矿厅。转向两盏矿灯之间的青晶脉。此时可打开地图选 **↩** 折返，沿干坡出洞，回到营地时游记为 3/6。继续往东仍可走原矿道。
- 手机横屏可点地图、拖左侧摇杆、在场景上划动转向。靠近时按箭头转身，站稳并让景物在画面中停留片刻。打开地图、只走到附近或仰望天空都不应增加计数。选 **×** 随时结束指引。本次发现保留到会话结束，读档后清零。

[实走回执](walk-back.json) 覆盖一个新角色的两次回营。01 共 141.76 m，03 往返另走 556.61 m，含出生沉降合计 698.37 m。73 个路点，9,689 个固定步。1,611 次沿途站立抽检全部通过，生命最低 100，出发后零碰壁、攀爬、离地、涉水或关闭角色胶囊。出生静置的前 20 步含 3 步初始沉降。跨层识别依次经过草原、银岭地表、蕨林斜井、折光大矿厅并沿原路退出。重启原生进程后，角色从独立 V2 回到营地，可再次选 01 或 03。

原 03 开头沿指引直走会碰壁 44 步，触发攀爬 5 步。改用既有草坡和树石之间的空隙，改动仅在路线和提示。按每段不超过 0.2 m 的步长，对中线与左右各 0.6 m 的站位抽样，段端可重复。中线拒绝数从 88/1,184 降至 0/1,255，两侧合计从 139/2,368 降至 0/2,510。抽样覆盖出生处至斜井内，完整往返另有实走。没有修改障碍、地形、灯光、原生碰撞、存档格式或挡架。

### 重放两段路线

[小配方](../../studio/examples/m04-tour/walk-back.json) 指定入口、路线、区域标识、景片、种子与返回动作。花湾取自 [A 草地双点](../../studio/examples/m04-a/meadow-pair.json)，矿厅取自 [B 岩层](../../studio/examples/m04b-lamina.json)。坐标只由 [步道](../../src/preview/m04-tour/paths.ts) 持有。新增同类验证时在配方中引用已安装的站点及原种子，使用现有环线或就地折返动作。配方只供测试，运行时不读取。原生活动角色按常规方向输入逐步走完，观察用测试相机。用 WebGL 实景另验可见性。

在已安装的独立宿主中顺序执行。下列输出使用新建私有目录，最后一条只汇总位置、区域、数量及验收指标。原始角色副本留在本机。

```sh
recipe=studio/examples/m04-tour/walk-back.json
node tests/m04-tour/clearance.mjs /private/recovery /private/rail-data /new/corridor.json
node tests/m04-tour/walk-back.mjs /private/recovery /private/rail-data "$recipe" /new/walk
node tests/m04-tour/walk-back.mjs /private/recovery /private/rail-data "$recipe" /new/reload /new/walk
node tests/m04-tour/walk-proof.mjs "$recipe" /new/walk /new/reload /new/corridor.json /new/walk-back.json
```

本次用原 Vite 生产配置在内存中构建，校验旧静态目录后以硬链接复用未变文件。关闭版 95 文件、27,962,788 B，仍为 `72eaf861…`。开启版 96 文件、28,081,714 B，清单 SHA-256 为 `c58983ba0915b9d0fb7466f7a99fb2696b29d108af28a0929f9e4a95d5ca5263`。比上次试游增加 526 B。70 个非 JS 且非入口文件逐项一致。原脚本的 47 个引导检查、12 个镜头用例与 TypeScript 无输出检查通过。本次路线差分没有增加几何、绘制批次、碰撞体或点光源。六区与后续 R8 联合验收、Android 真机、签名和打包均为 NOT RUN。

## 离线试玩与双岩复查

[入口和镜头边界](entry.json) · [独立原生接续](handoffs.json) · [本地试玩脚本](../../tests/m04-tour/visit.mjs)

安装后从独立 R8 根目录运行。先按上面的构建命令生成 `/new/tour`，或使用本次完全相同的私有成品。脚本会核对全部文件的 SHA-256 清单，要求 96 文件、28,081,714 字节。默认使用已配置的 Playwright Chromium 或本机 Chrome。其他 Chromium 可用环境变量 `CHROMIUM_BIN` 指定。用 `--verify` 只验包，没有其它参数时打开一场独立试玩。

```sh
node tests/m04-tour/visit.mjs /new/tour --verify
node tests/m04-tour/visit.mjs /new/tour
```

- 按 M，打开步行导航，展开「六境游记」。入口随当前位置变化，初始只出现 01、02、03。用 WASD 行走，右键拖动镜头，滚轮靠近。到达观察点后停步，按提示把景物放回画面并稍等。
- 01 向西去风梳双岩与霞荫花湾。02 经桥西侧寻找四处羽印，在山顶按提示让双翼重合。03 由西洞进入两处矿壁，沿干道去潮汐廊站。
- 站台上 04 指引上车、选择载车井、升井、按 F 制动、停靠岩台北站。下车后沿 05 的中线到晒染坡，沿原路回到同一辆车才记到访。06 指引下行。站牌和坡口的偏离风险仍由 M02 跟进。
- 试玩只在当前临时浏览器环境中保存。游记计数不随重载保留。关闭窗口即结束。脚本把已验包的本地字节提供给游戏认可的离线入口，拒绝外部请求，没有对外启动服务，也不读取个人浏览器档案。不要交付私有 Web 包、模型、世界数据或试游副本。

12 月 26 日实测 Chromium 158.0.8127.0 新角色进入地图后，L0 只显示 01、02、03。切换 L−1 隐藏游记，回到 L0 仍为 0/6，三维坐标不变。实际加载 85 个文件，外部请求和页面错误均为 0。

风梳双岩在高画质、晴天 09:06、1280×720 下记录普通视角和滚轮近景。两次落脚相差约 2 厘米。普通视角原版全帧 714 次绘制、3,506,349 个三角面，修订版 722 次、3,516,420 个三角面。修订版主相机中可归属 M04 的部分有 6 次、10,071 个三角面。近景还提交了花湾批次。两边均为 66,225 个碰撞体、1,414 个刚体。共享 SwiftShader 两次高画质冷启动未完成，第三次由原 V2 恢复后经菜单切至高画质，完成两张原版对照。两组各 8 个帧间隔的 P50 / P95 分别为 10,616 / 13,933 毫秒和 19,983 / 21,133 毫秒。采样时机器负载不同，不能据此推算增量成本或真机表现。

### 自动复查

`--check` 用 Chromium 无界面验证同一离线入口、地图初始入口和 0/6。设 `M04_CHECK_SHOT` 为新的私有 `.png` 路径可保留原图。[浏览器复查脚本](../../tests/m04-tour/browser.mjs) 使用原游戏界面、键鼠输入、V2 试游副本和原有只读绘制审计。构建凭据文件和 Web 目录须成对保留。测试时 `CHROMIUM_BIN` 指向可执行文件。无最后一个步骤文件时，脚本接受每行一组 JSON 操作。输入 `exit` 退出。输出必须是新私有目录。长时间软件渲染应逐场串行执行。

```sh
node tests/m04-tour/visit.mjs /new/tour --check
node tests/m04-tour/handoffs.mjs /private/recovery /private/rail-data train /new/tide.json.slot.local.json /new/tide.json /private/feet/train
node tests/m04-tour/handoffs.mjs /private/recovery /private/rail-data pass /new/train.json.home.local.json /new/train.json /private/feet/pass
M04_TOUCH=1 node tests/m04-tour/browser.mjs /new/tour /new/off /private/feet /new/browser-test
```

按下节生成 `meadow` 接续点后，可在浏览器复查脚本里运行下面一行。首先把镜头转离景点，开地图和选择 01 都不能记到访。然后回到默认俯仰，再检查 1/6。最后从游戏设置切到高画质，记录原图、实测间隔和独立绘制审计。

```json
[["open","tour","meadow/rock-view"],["look",-1.604171575329164,-1.3,3],["verify",0],["choose","01"],["frames",8],["verify",0],["close"],["focus","rock",0.115,9],["verify",1,"风梳双岩"],["close"],["configure",2],["capture","rock-on",8],["quit"]]
```

本次使用测试角色从潮汐廊站的原生 V2 副本接续，12,974 步、279.37 米，生命最低 100。车沿轨位置在升井两次采样均为 36.08331 米。升井后制动、北站下车、完成 21 个路点，步行约 62.24 米，回乘前无到访。原车回乘序号 3 后记「岩台晒染坡」。本段在已安装修订包的原生控制器中完成，不含实际绘制。其它接续点用于独立的浏览器场景，不能与此前 46,774 步相加或视为最终单版本的一次连续游览。

## 12 月 26 日 · 实景观察

[本次 Web 构建](observe-web.json) · [观察判定与回归](observation.json)

实测在双岩观察位仰望，画面内看不到双岩。旧版只按水平方向和逻辑步数计时，选择路线后游记仍从 0/6 记为 1/6。现在四处地表与矿壁观察都要求停稳、层高正确、朝向合适，并且地标观察点投影在主相机画面内。镜头过高或过低时，按提示向下或向上看。观察时间累计到三分之一秒，每个主画面最多记 50 毫秒，最少七帧。开地图、离开页面、切入镜头模式或移动会中断观察。投影核验覆盖取景边界，不判断每个像素是否被遮挡。归燕隘双翼与岩台同车规则继续由 D 判定。

[引导检查](../../tests/m04-tour/journal-check.mjs) 中的位置为单元测试样本。下列复查使用本地测试角色在原生入口实走生成的落脚点，按每画面六个逻辑步施压。测试相机只用于判定回归。脚本从测试报告和对应的本地副本恢复，不接受角色坐标参数。已有接续点时直接使用最后一条命令。

```sh
node tests/m04-tour/handoffs.mjs /private/recovery /private/rail-data meadow /new/train.json.home.local.json /new/train.json /private/feet/meadow
node tests/m04-tour/handoffs.mjs /private/recovery /private/rail-data return /new/tide.json.slot.local.json /new/tide.json /private/feet/return
node tests/m04-tour/view-cases.mjs /private/recovery /private/rail-data /private/feet
```

## 12 月 26 日 · 可接续探索

[综合实走与原始 XYZ](exploration.json) · [观察修订前构建](tour-web.json) · [D 来源核对](d-compat.json) · [原车和坡口记录](tour-native.json) · [首段与旧档](tide-native.json)

原生实走累计约 2,089.66 m、46,774 步。一个试游角色有两次实际存档接续。首次在潮汐廊站，第二次在风语草原，均通过原 V2 副本和原位置恢复。两次之后均未重置位置。距离按每段角色三维位移累计，含升降、乘降、落稳以及站台诊断多走的 2.73 m。全程最低生命 100，无涉水。游记在重载时清空。回执对应两个版本，尚未在最终版本单次启动中连续记满六处。

| 版本和路径 | 距离 | 核验结果 |
| --- | ---: | --- |
| 初始六区，出生地经两矿壁至潮汐廊站 | 439.55 m | 到原站台后可以上车，位置复读通过 |
| `1d680c5`，原车往返、岩台步道和站台诊断 | 494.80 m | 反向制动并切回原线，乘降序号到 4，回到原泊位 |
| 同一会话，潮汐廊站经两处矿壁回草原 | 438.10 m | 31 点均通过胶囊站立检查，两处观察和终点接地。地表坡面跑动有离地步 |
| `4b094d5`，重载草原副本、风梳双岩和霞荫花湾 | 142.14 m | 落稳误差 0.00037 m，原生视角输入在两点均通过观察判定 |
| 同一会话，归燕隘与旧桥往返 | 575.07 m | 4 处发现，双翼取景后领取 1 次试游星光。回到离出生地约 0.068 m 处 |

桥南的无伤走法在此次综合回放通过。去回两段桥面各采样 428 步，未失地。含桥外进出段，与铁卫最近 5.211 m。高架下 631 次检查无拒绝站立，最小头顶净空 2.852 m。原敌人仍会追击，停顿或偏向东侧仍可能受伤。站牌和坡口的 M02 压力测试保留 HOLD。

回草原时，Forge 在第 25,680 至 25,800 步间从活跃 2 项变为 52,211 项，记录原因为 `character-near-before-controller`。两侧分段逻辑步 P50 中位数分别为 46.319 和 156.039 ms。区间地形与机器负载不同，不推断单一原因，留给 P0-53。草原重载后 10,145 步的原生逻辑时间 P50 / P95 为 42.725 / 305.231 ms。保留 52,211 项，结束时活跃 2 项，挡架开启。以上均不含 WebGL 绘制。该轮原生实走未运行浏览器或 Android，后续 Chromium 对照见上方。

### 分段复现

安装后的独立副本中顺序执行。最后两个输入报告须来自前一条命令，原游戏存档从不作为它们的替代品。原生输入由测试脚本提供。运行中的分步验证已整理为下列入口，未在最终整合版本上重复完整三段。实测涉及的旧 D 和新 D 版本见上表。

```sh
node tests/m04-tour/approach.mjs /private/recovery /private/rail-data /new/tide.json
node tests/m04-tour/train.mjs /private/recovery /private/rail-data /new/tide.json /new/train.json
node tests/m04-tour/surface.mjs /private/recovery /private/rail-data /new/field.json /new/train.json
```

首段可额外传入只读旧导出做兼容核验。三个原生入口只向新的私有输出目录写入回执与试游副本，`*.slot.local.json` 和 `*.home.local.json` 均不得提交。CLI 使用原角色控制器、轨道、世界、第三人称相机与地形。界面和储存介质为 Node 适配层，不代表浏览器实机交互。

## 12 月 26 日 · 六境游记

首段移交命令已包含 `tour` 构建。启动器会清理继承的 WS 开关，只有此模式给 A+B+D 增加 `WS_M04_TOUR=1`。保留 R8 原 Web 来源与 V2 副本限制。没有 URL 参数、开局传送、角色替换或新奖励。

```sh
node tests/m04-tour/journal-check.mjs /private/recovery /private/rail-data
```

用包根目录的 `node checks/m04-ab/compare.mjs /new/off /new/tour /new/proof.json tour` 比对。回退时省略模式并选择新输出目录。保持 `abd` 可单独构建。不要把补丁覆盖在旧候选上。

### 怎么走

打开地图（M），选当前层的「步行导航」，展开「六境游记」。只显示附近可接续的路线。箭头相对玩家视角。可随时清除或切回原导航。换层查看地图不会切换角色位置。

| 从哪里出发 | 走法与观察 |
| --- | --- |
| 风语草原 | 选 01，沿西侧草坡看风梳双岩、霞荫花湾，再绕回原地。到点站稳，转向箭头并按提示上下调整镜头，让景点在画面中停留片刻。 |
| 风语草原 | 选 02，向东绕过林带，沿旧屋东侧穿过高架，过桥时走西侧，别在桥南货箱和守卫旁停。依次找石印、羽痕、双岩与松下羽印。用普通第三人称回望溪水，使两翼重合。可在地图选择暂时返回。 |
| 风语草原 | 选 03，走西洞干坡下到折光大矿厅。看北壁，向东转进巡矿环线看铁染层。循干道下到潮汐廊站。 |
| 潮汐廊站 | 读档后可选 04。上原车，前进到信号机，选「载车井·银岭」，验锁后前进。升降机停稳后启动。出上层后制动，选「手动停靠」及岩台北站，再前进。 |
| 岩台北站 | 正常下车后沿站台中线通过坡口，避开外侧站牌再停。沿花簇看松下染布，从青穗一侧绕回，乘来时的车。05 供下车后接续。 |
| 返程 | 后退到升降机，下降后继续后退，待反向联锁和制动完成，再选「潮汐廊原线」并后退回原泊位。下车后可沿干道原路回草原，也可以从地图选择 ↩。 |

游记只读取脚点、视角、D 已有会话和 M02 公开显示状态。它不会请求道岔、控制升降或替玩家驾驶。原车操作面板和安全联锁优先。六个到访标记只保存在内存中，重载后重新观察。归燕隘沿用 D 原会话，晒染坡认同一列车的离乘与回乘。仅打开地图不能计入到访。

### 12 月 26 日 · D 联合修订

已对齐 [M04-D 683f1c6](https://github.com/rrfdth2-sys/WindStars/blob/683f1c690c483c527c76e582a3dc45e1e5fa5dec/docs/m04-d/spawn-roundtrip.md)。[来源和冲突检查](d-compat.json) 记录同一 R8 资源、入口、控制器和相关哈希。D 目录 11 个运行文件中 8 个沿用，其余 3 个逐字采用该提交。归燕隘按 D 的 95 点完整顺序，沿旧屋东侧从高架下穿行，沿桥西侧通过。收集检查包含可见画面、站稳、慢移和两次绘制间的移动。岩台北站加强原车归属、离乘和回乘判断。未叠加独立构建器，未修改原车、物理、战斗或存档。

- 本次构建与脚本检查通过。`tour` 为 96 文件、28,080,575 B，比 `1d680c5` 增加 1,813 B，70 项原资源一致。打开和关闭各实际构建一次，缺省与原 R8 哈希相同。25 项引导测试含模拟位置和完整路线哈希。首次检查因云端 Vite SSR 等待超时而中断，原条件重跑通过。
- 复用上游 [归燕隘证据](https://github.com/rrfdth2-sys/WindStars/blob/683f1c690c483c527c76e582a3dc45e1e5fa5dec/checks/m04-d/spawn-roundtrip.receipt.json) 与 [岩台证据](https://github.com/rrfdth2-sys/WindStars/blob/683f1c690c483c527c76e582a3dc45e1e5fa5dec/checks/m04-d/return-verification.receipt.json)。D 独立版出生点往返 575.088 m，全程无伤。原车回乘步道 62.192 m，含乘车共 12,735 步。3 项应通过、22 项应拒绝均符合预期。这些数字只属于 D 的独立验证。
- **HOLD** 站牌和坡口沿用 [M02 交接记录](https://github.com/rrfdth2-sys/WindStars/blob/683f1c690c483c527c76e582a3dc45e1e5fa5dec/docs/m04-d/station-contact.md)。连续 18 段压力测试有 9 段异常，不能当作独立发生率。贴近外侧站牌可能触发攀爬。沿站台中线通过坡口后再停。M04 不改立柱或接地判定。

[六区原车实测](tour-native.json) 记录更新 D 之前已在运行的会话。原车离乘、步行、回乘后退入升降机，带车下降，实际反向制动一次后切回原线，回到原泊位。升降共 6,038 个移动步，带销移动 0。乘降序号依次 1 至 4。下车仍可站立，生命 100。该次回程 CPU 逻辑区间 P50 的中位数为 80.358 ms，P95 的中位数为 203.893 ms。共享机调度波动明显，不能换算设备帧率。

### 1d680c5 · 首次综合实测

- [当时构建](https://github.com/rrfdth2-sys/WindStars/blob/1d680c575e246aa4609c57b01b5a1c0737ad6ea6/checks/m04-ab/tour-web.json) 保留 70 项原资源，`tour` 为 96 文件、28,078,762 B，比 `abd` 增 9,699 B。刻意残留 A、B、D 和游记变量后省略模式，仍得到 95 文件的原始 R8。沿用六区原材质、分块与 LOD，引导只读状态并写界面，不创建场景对象、碰撞、点光或纹理。
- [实测坐标](tour-native.json) 含 23 个模拟位置的独立组件检查，另含实际原生角色从出生处实走存档冷启上车，经西岔、带车升井、手动停靠、岩台北站离车，走过晒染坡、乘回原车的证据。锁销、道岔和车体检查使用原车数据。途中默认 HUD 会切到另一线路。按三列原车的编号、里程与速度监视停位，回站再验同车 XYZ 和乘降序号。
- 晒染坡实际往返 62.199 m、1,260 步。接缝两侧各停 30 步，返程再做一次。全段接地、可站立，探测头顶净空至少 2.4 m，最大脚下偏差 5.09 cm，回到站台与出发点相距 3.43 cm。未动原接缝正中停顿的接地逻辑，原观察仍为 HOLD。
- 冷启动上行段完整的 96 个 120 步区间，区间中位耗时的中位数为 67.0 ms，P95 的中位数为 130.7 ms。共享云机有调度抖动。数值只含原生逻辑，未测各渲染通道、屏幕帧隔、真实浏览器、截图或 Android。未签发。

到站后使用 `node tests/m04-tour/train.mjs /private/recovery /private/rail-data /new/tide.json /new/train.json`。脚本接续新角色专用副本。首轮实测是同一原生宿主按阶段输入，实测游记从岩台北站启用。回放脚本从潮汐廊站即开游记，并延长至返程。首轮记录在岩台回乘时截取，反向回站数据已另补入同一原生回执。

## 12 月 24 日 · 六区整合证据

`abd` 沿用 A+B 的 R8 站场选项。构建器在子进程设置 `WS_M04_D=1` 和 `WS_M04_D_RIDGE=1`，不运行 D 独立构建器。在 pilgrimage 初始化后调用一次包含两处游线的 mountRidge，world.tick 后调用 step，lod 后调用 draw。归燕隘只用专项 sessionStorage 键及内存，晒染坡只读原车状态。本候选不写旧档，也不授予额外通行权。

- [Web 回执](abd-web.json) 覆盖实际新开关。特意在父进程残留 A、B、D 和组合开关的情况下省略启动器末参数，缺省仍与原 R8 的 95 文件逐字节一致。双游线动态模块使 `abd` 为 96 文件、28,069,063 B，比 A+B 增加 27,102 B，70 项原资源未变。D 独立回执的宿主未开启同样的站场选项，不能直接相加。
- [原生回执](abd-native.json) 记录同一场景六个根节点各一个，归燕隘入口、晒染坡染布、地下矿厅三个 CPU 视锥依次只包含本区 12、5、3 个批次。核对两处 D 世界 AABB，新纳入 9 对包围盒最小间隔 122.1967 m。合计增 4 材质、17 几何、28 实例批次、324 实例、全 LOD 68,783 三角面、0 点光。视觉开关前后保留物理对象、挡架和原车数据，卸载恢复场景清单。
- **HOLD** 沿用 D 的两个未解决观察。默认出生点补充筛查经桥南遭敌，最低生命 82。原站台与缓坡接缝减速停顿时短暂失去接地。未降低断言，也未修改站台或敌人。独立游线证据与走法见 [D 原文](https://github.com/rrfdth2-sys/WindStars/blob/6609965fc445cf772a54085342a9f178604eea75/docs/m04-d/ridge-dye.md)。
- **NOT RUN** 综合版不重复 D 乘车和长路径。真实浏览器、同机位截图、摇镜、全渲染统计、Android 和签发均未运行。

在包目录使用 `node checks/m04-ab/compare.mjs /new/off /new/abd /new/check.json abd`。在安装后的独立副本内使用 `node tests/m04-abd-native.mjs /private/recovery /private/rail-data /new/abd /new/six.json`。若已有上轮 A+B，请改用新的独立 R8 副本。不要覆盖旧候选。原 A+B 可独立取自 [5c21417](https://github.com/rrfdth2-sys/WindStars/tree/5c21417143d7c9c87ece63247b10d8db657c23f0/checks/m04-ab)。

## A+B 既有构建证据

[两次入口结果](web.json) 记录默认字节一致、非脚本资产一致和四个挂载标志。解包根目录可用 `node checks/m04-ab/compare.mjs /new/off /new/ab /new/check.json` 核对。清单中的 expected 为四瓦片满配且含所有 LOD 的场景增量。instancedDraws 指场景中的实例批次数。实际各 pass 绘制、帧隔、同机位截图、Android 和签发均为 NOT RUN。

## A+B 既有原生回放

安装副本内运行 `node tests/m04-ab-native.mjs /private/recovery /private/rail-data /new/ab /new/native.json`。铁路数据目录需包含原 M02 的 survey.json、surface.json、below.json。只运行一个 R8 宿主，读同一份审批后的 A 计划与实际构建校验的 B 布置。沿用原生内存存档适配，不读取玩家存档。

[原生回执](native.json) 核对了全部四块的世界坐标与几何。清单先含实例剔除范围、矿壁和已有树石着色，原生回执再纳入地面着色顶点。以后一项为准，跨层最近 213.84495 m。场景常驻增量为材质 2、几何 6、实例批次 16、实例 269、全 LOD 三角面 41,898、点光 0。挂载、视觉切换和卸载前后分别检查物理，新增碰撞和刚体均为 0。卸载后场景清单完全恢复。

| 原脚点 | 世界 XYZ（米） | 原地形支撑误差 | 本区视锥内批次 / 三角面 | 另一层批次 |
| --- | --- | --- | --- | --- |
| 风梳双岩 L0 | −22.45, 19.63419, 127.35 | 0.0000038 m | 6 / 16,854 | 0 |
| 折光大矿厅 L−1 | −108.5, −9.7, −94.5 | 0.0000001 m | 3 / 3,072 | 0 |

两点均干燥且原 Rapier 胶囊可站。此处按 CPU 视锥计数，未渲染画面，也没有验证两个脚点之间的连续跨层路线。B 的编辑源与原生独立验收保留在 [c4469dc](https://github.com/rrfdth2-sys/WindStars/tree/c4469dc6124b38c9b4e56e85e301decc37293fa9/checks/m04b)。A 的单线回执保留于 [1a99603](https://github.com/rrfdth2-sys/WindStars/tree/1a99603a95230c0a5245de5c2535644093d779dc/checks/m04-a)。打包工具使用支持 `git archive --mtime` 的 Git。

## 12 月 26 日 · 真起点与存档

[实走坐标与复读回执](tide-native.json) 来自六区同载的 R8 原生宿主。出生处走西洞，先后停在两处矿壁前，沿原干道下到潮汐廊站。全程 439.55 m、5,777 步，生命最低 100，无入水和重置。下坡奔行有未接地帧，两个观察点和车站实际接地。到站时原 Forge 的 52,211 项已全部唤醒。用这次新角色的候选副本重新冷启动，18 步后位置重合，原车可登乘，活跃数为 2。两个状态不混算性能。

在独立副本中使用下列命令复现。最后一项为可选的既有 V2 导出。省略时只检查合成存档。实际核验通过原游戏解码器、只读导出、内存副本持久化、恢复和再次导出，六个受保护键的值不变。只有首个键来自实际导出，其余为兼容或保护用样本。实测没有把玩家角色迁往站点。截图、浏览器和 Android 未运行。

```sh
node tests/m04-tour/approach.mjs /private/recovery /private/rail-data /new/tide.json /private/prior-v2.json
```

`/new/tide.json.slot.local.json` 仅供本次新角色接续试乘。原导出不写入该文件。所有本地存档都留在工作区外的私有输出目录，不纳入补丁。
