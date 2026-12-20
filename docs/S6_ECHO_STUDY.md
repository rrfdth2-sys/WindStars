# S6 折光矿脉 · 一处隔离美术试样

**仅限美术评审及独立试走，禁止晋升正式地图。** 样板只改同一处现存 L-1 折光大矿厅与相接的辉晶东西矿轨、巡矿环线。没有另开矿区，没有给其他地下区域套模板，不需要更换游戏 App。用户反馈 V0.4.0 Build 11 真机验收通过；以下 S6 结果来自 Chromium WebGL2、SwiftShader 与同一款游戏的 Rapier，不代表手机实测或性能测量。

## 先看哪几张

打开证据包的 `original/` 和 `final/`，按同名 PNG 对照。01 折光矿厅与装矿支轨，02 巡矿岩壁与灯架，03 洞顶与挂晶，05 旧主轨，07 星环下的矿层，09 近处断面。Web 首屏与界面另见 `web-entry.png`，工坊另见 `editor.png`。本次无录屏。拍照用同一游戏的取景控制固定角色和镜头，不是连续试走证据；无图片生成或重绘。

- 对照 G6：`455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c`，tree `69ec17c99ad6a83e19aad0c6f97a5994c8f558e7`。原照 + 取景脚本断点 `76d9c6327315b71f69f3decc561f2505d73a9217`，游戏入口未变。
- 试样代码断点 `b3448541d5680c86a25d91345e370a0483c58304`；含独立启动器及验收脚本 `917470510883a8fe11040c4598c6765d7d860752`。远端仅写 `feature/s6-cave-generation`，未合并。
- 本轮项目摘要 `bc06559994f485d7082884c2297e7c2571b51b5a3ade4bfde6c04ed09f303de9`，编译区域 `288aa1d14e9daebdbfb7436762a07f1a0268695db5aee3118092dc318914e04a`，运行指纹 `054380270b119fbbee13a217a79ab593da1f016b07dee52005f8e786863e7d37`。
- 11 对 1280×720 原帧。坐标、姿态四元数、FOV、画质、角色位置、区域/层等元数据完全一致；两份 cameras.json 均为 `39aa001b32a62fd9706031a127047772ae27e40068e5a730d57903836305bbf7`。两个版本同一机位不等于动态光效、角色帧逐像素相同。

## 怎样试走

桌面电脑解压 `WindStars-S6-EchoMine-Web.zip`，使用 Python 3.9+ 及可运行 WebGL2 的浏览器。Windows 启动 Start-Windows.cmd，Mac/Linux 运行 `python3 Start.py`。启动器先检查 21 个发行文件，仅服务本机，自动进入 `http://127.0.0.1:41663/#showcase=echo-strata`。不要直接打开 web/index.html。按 Ctrl+C 停止。

- 出生在南侧木架下，背朝蕨林斜井。WASD 移动，鼠标右键拖动观察，F 互动或乘梯。向前几步走到大星环，左转沿主矿轨通辉晶旧洞，右转通矿梯；北面两侧进入巡矿环线。沿环线可转入沉星阶道或返回矿厅。北侧装满青晶的矿车是**静态装矿布景**，不能驾驶。
- 启动器默认走隔离试样、独立端口和标签页临时存档；不读取原游戏正式档。不指定展示片段的正常入口仍是风语草原，未选择的试样不会挂载。不导入玩家真实记录，不安装为内容包，不用原版地址覆盖部署。
- 这是新增运行时能力，不是协议 1 内容增量包。未修改 Android 工程、包名、签名、更新及存档协议；未制作 APK。

## 工坊和 AI 同源生产

工坊 V2 打开「打开矿脉试样」→ 选中原有通道并切换预设 →「应用岩层预设」→ 选中区域试走。工坊保存的工程和 CLI 逐项摘要相同。主要输入是原有 `studio/examples/jade-valley.json` 加一份 `studio/examples/s6-echo-recipe.json`；旧图本身来自只读世界测绘 `src/cartography/world.json`。原世界没有重新生成。下列命令只写新文件或新的暂存目录；先安装 Node 24 与锁文件依赖，使用源码包内的原始核心美术，在环境变量 CHROMIUM 指定可用浏览器。真实 UI/游戏试验需要 WebGL2。

```sh
npm ci
mkdir -p .studio-build
node tools/forge.mjs cave
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6-echo-recipe.json .studio-build/s6-review.json
node tools/forge.mjs validate .studio-build/s6-review.json
node tools/forge.mjs generate .studio-build/s6-review.json .studio-build/s6-review
node tests/s6-recipe.mjs .studio-build/s6-review.json
node tests/s6-editor.mjs .studio-build/s6-review.json
node tests/s6-geometry.mjs .studio-build/s6-review/districts.json
node tests/s6-contact.mjs .studio-build/s6-review/districts.json
node tests/e09-runtime.mjs .studio-build/s6-review/districts.json echo-strata
FAST=1 node tests/s6-regression.mjs .studio-build/s6-review/districts.json
FAST=1 node tools/forge.mjs trial .studio-build/s6-review.json studio/examples/s6-echo-tour.json .studio-build/s6-review
FAST=1 node tools/forge.mjs trial .studio-build/s6-review.json studio/examples/jade-tour.json .studio-build/s6-review
node tools/forge.mjs build .studio-build/s6-review.json .studio-build/s6-review
```

FAST 只跳过试走时的附加拍照，不跳过驱动或物理帧。把最后命令实际输出的 DELIVERY 路径传给 `python3 tools/forge-web-zip.py DELIVERY new.zip`；用 `python3 tests/forge-launcher.py new.zip` 检查启动器，解压后再运行 `node tests/s6-web.mjs 解压路径`。本次 Web SHA-256 为 `462a797bd341940bff1bde72d58dd3b1d9e8105c56e40024c2cdd4f16487d679`。Web 输出仅用于隔离评审，构建绿灯不代表通过正式迁移门禁。

取景校验：在旧断点 76d9c632 用 `node tests/s6-cameras.mjs studio/examples/jade-valley.json original` 拍摄；在试样断点使用 `node tests/s6-cameras.mjs .studio-build/s6-review.json final`，不要筛机位，否则累积鼠标旋转舍入可能不同。在原始证据包解压目录上执行 `node tests/s6-pairs.mjs 已解压的证据目录`；脚本对本次封存原帧也检查哈希。其他 GPU 重拍可能有像素差异，不能冒充本次原帧。

### 配方字段

1. 使用已有区域 ID、边界、种子、试走起点。附加一份 `caveStudy` 包含 `beds/keep/fittings`。模板名称及默认参数由 `studio/forge/geology.ts` 提供，执行 `node tools/forge.mjs cave` 查询；`src/cartography/karst.ts` 和 `mine-kit.ts` 只读标准化数据，不写死本场景坐标。
2. `beds` 里每项以旧通道 ID 为 `target`，仅允许区内经测绘的 L-1 水平干燥矿段；`preset` 选 `mine` 云母矿道、`crystal` 青晶洞、`abandoned` 废矿铁染层、`ruins` 青铜遗迹。可覆盖 `relief`、`clusters`、`drips`、`shade` 四个 0…1 参数；改变种子可重复生成不同轮廓。实例用了前三类，遗迹只做同一体积的离线生成检查，未铺开第二块游戏场景。预设只改变岩相与相关装置风格，不自动创建剧情、任务或额外房间。
3. 复用原米格并集和原地面，以边缘距离、连贯扰动、分层退台和净空圈生成真实顶壁。不同大小的矿厅由同一测绘外框内的可变拱顶、开间与岩肩形成，不改入口、矿梯、轨道和斜井坐标。闭合相邻通道前四米只染色过渡，不移其地面、截面及井道。
4. `keep` 为旧立柱、门楣、悬空地标等保留 `[x,z,半径]`；`fittings` 用 `id, kind, at:[x,z], along:"x"|"z", span` 摆放 `brace` 门式木架/灯或 `siding` 静态装矿支线。优先测量旧实体再留净空，工坊不重写老几何体。修改时保留可逆编辑记录，检查所有警告并试走。
5. 现有 `templates` 的 `mine` 用种子、锚点、缩放、朝向、色调和已批准资产 ID 调用 E09；同一版 `atmosphere`、主灯池、渲染、时钟与音频图驱动局部光雾、滴水与限频音。没有第二个播放器/渲染器/物理世界。光照包括沿用的旧灯和 4 个局部光源；6 盏实体导引灯的矿物反光在同一张网格上烘入，不新增 6 个实时点光源。18 个滴水源按时间和空间衰减；事件测试不是耳机听感评价。

### 素材与审阅范围

`checks/s6/pilot/echo-strata.assets.json` 的 records 才是实际选用清单，unused 为未用项。已批准 CC0：Rock_Medium_3 ×7、Rock_Medium_1 ×2、Prop_Crate ×1、Fern_1 ×15，共 8,888 个近景三角面；低矮蕨类按 E09 规范无刚体，岩块/箱体按原规范生成盒体。矿车、木架、灯、矿晶与碎石使用程序构件；原有主轨、柱、悬环、传送点和动态交通均保留。E10 核查至 `feature/e10-asset-expansion@27247fb56216b49358f090b9db5b95bf6c6503e8`：287 项候选未获运行准入，不使用。打包只含既有核心素材，不含完整候选库。

## 实测及限制

见 [原始证据](../checks/s6/pilot)。第一次仓促测量及超时也保留，见下方说明。

- 工坊：反复生成、四预设、换种子、撤销/恢复、隔离试走、23 项非法输入拦截。历史工坊回归过 14 笔刷、6 路线、水域预览、锁定与组合。游戏内验证两区域计 102 个近景实例、51 个远景、275 项材质槽匹配、51 树干与 16 盒体，35 个装饰按规则不碰撞。
- 洞壳：960 原格、226 条边、60 个原形染色过渡格；生成体 31,842 三角面，183 个钟乳石体、21 组壁晶、95 个塌落岩体、5 榀架与 1 条装矿支线。实际从 Rapier WASM 回读，按顶点坐标集合逐三角面与 Three.js 相比，差异 0。渲染 35,381 个顶点，物理 17,224 个顶点是焊接重复位置后的结果。
- 地板：初查从下方 20 cm 射线有 66 处先命中嵌地岩脚，第一轮拒绝记录保留。随后仍记录这些遮挡，并额外按 1,920 个原地面三角形、实测全壳及距底面 0.2 mm 的第二组射线复核，960 格均与原底面一致。地板存在并不表示有空间站立。
- 三条原中心线及左右各 0.68 m 共 774 点实测站立/恢复，最低顶向净空 2.98 m；区域 ID 无改动。盘点全部格心时只有 699 个可站且都可在试样中原位恢复。它们不是 699 个真实用户存档。见下节正式阻断。
- 实走：矿洞 6,463 步、23 段步行、7 个原位定位复原、矿梯双向试乘及隔离重载。栖灯谷旧区域 9,165 步未受改写。全世界连续 33,974 步，1,122 个游泳步；从草原入银月门、回路与第二出口、干路、双向潜水、矿梯、缆车、地空平台、多站云舟后回草原。全程无飞行、瞬移或重载；照片拍摄不是这次连续路线。
- 独立 Web：实际 ZIP 解压后校验与本机启动，真实 WebGL2、离线重载、敏感文件不对外服务、破坏哈希拒绝、普通模式出生均通过。第一轮离线与存档隔离通过后，另起普通页曾超时；关闭首个浏览器上下文后用相同 ZIP 复验正常。并行执行的首轮旧区日志含 Vite 开发 WS 端口占用提示，测试网页和试走收据均正常完成；复现建议按上述顺序逐条执行。

## 正式地图阻断：旧落脚点

`node tests/s6-offstage.mjs .studio-build/s6-review/districts.json --record=blocked.json` 应在本版返回 **退出码 2**。该诊断逐一对照未开启与开启试样的真实游戏实例，测 960 个地面格心。原来能站立并可存取 932 个，开启后有 699 个仍可原位存取，**233 个会被新增岩脚或布景挡住**；原先另有 28 个非落脚点。36 个地标、6 项交通、矿道原点不变，并不能消除原位遮挡。原矿厅 88、东西矿轨 21、巡矿环线 124。数据详见 `checks/s6/pilot/blocked.json`；测试未读写真实玩家记录。独立试样只走临时存档，原游戏不受影响。

正式替换之前必须先解决此项。先尝试调整布景和边缘确定安全区；若之后获得迁移授权，仅对已验证在原地图合法、因新物件占用的旧坐标，先校验原位，其次考虑同层、同 ID、同连通区、全程有净空、避开机关和交通包络的最近安全点。不可跨墙、越层、进水、跳过关卡或在缺乏证明时把玩家重置到草原。保留原档及迁移恢复副本。验收至少覆盖全部 932 个旧探针、非格心的边界点、伪造/无效坐标拒绝、反复重载稳定性以及设置/任务/扩展不丢失，另需玩家确认美术和设备实测。本次**没有**实施迁移、放开门禁或触碰正式读档逻辑。
