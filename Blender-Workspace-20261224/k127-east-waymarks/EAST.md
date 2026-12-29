# 银岭站外与东坡北弯的步行路标

127K Four 隔离工坊样板。银岭换乘站外通往东坡的岔口用指北路标和木凳，车场北端转角只用指西路标。在两个位置之间沿原有坡面通行，切勿抄近道穿轨。全部为待审的视觉件，不提供乘坐、存档、导航或列车权限。

## 路线和选址

[原工坊和走测来源](tools/east-pins.json) 记录所用提交与 SHA-256。[实测回执](checks/east-survey.json) 记录各验收项和指纹。仅私有包保存测绘几何和坐标。

- Four 以 63de75b 为基准。使用原 buildShaftLeads、buildTransferSite、forgeTransferCivils 和 mountM02Landscape 离线编译，重新检查既有 165 个地形调整及 529 个半格开口。局部挂入原生站台与踏步测试构造，读取原地形近景网格、既有场景模型和原 Rapier 地面。
- 引导词与原 guide.ts 的 home 步行支线核对。M03 从银松林站出发。银岭换乘站的另一份真实步行换乘记录在东坡接入这条线路。两段有共同路段，起点不同。
- 银岭站外接入点靠近换乘记录第 5717 步，距出口最后一级踏步中心水平约 10.74 米。目标是车场北端外。车场北弯对应第 6035 步，下一段向西到第 6218 步附近的轨端外侧。两段分别对应 M03 走测的第 1286、1471、1557 步。路标从路肩瞄准下一原路线节点，三个节点均与换乘实走样本相距不到 0.16 米。因路肩偏移，牌尖与 M03 行走线段方向分别相差约 5.3° 和 14.6°。按折线前进，不要朝终点直穿车场。
- 末级踏步旁的候选凳和北弯同向座面未通过筛选。原站外接入点与北弯各选一处路肩。试探把构件中心放回行走线，两个方案均被拒绝。
- 通行检查以站外换乘、第二次行走、M03 实走和原生导航四组连续线段为依据，共 1219 段。旋转矩形包含整套构件，使用水平分离轴下界再扣除 0.30 米角色半径。车辆检查采用七条相关线路上的原车长宽包络和最大 0.02 米的采样步长。另查道岔、踏步、原树石与地表水。
- 每块承托九组渲染面与 Rapier 双射线。石脚边界按真实地形三角面裁切。接触面略嵌入地表，保持上承面水平。不向游戏世界写入碰撞、轨道、光源或联锁。静态间距不授予动态通行许可。

本次不启动浏览器。未实测带有新候选的游戏试走或真机，美术和正式接入待审。原冻结线路、双挡架和正式地图保留，未构建 APK。

## 打开私有编辑包

解压后先看 `Preview/review-trace.png`。琥珀线是本次换乘记录，只在俯拍时垂直抬高 0.067 米以便观察。两张局部图分别从各块牌的侧前方取景，左右以场景坐标为准。图中光照只用于离线审阅。

直接打开 `WindStars-East-Walk.blend`，无需运行脚本。已用 Blender 4.3.2 开启禁用自动执行选项后重开。单位为米，游戏 XYZ 转 Blender 为 (X, −Z, Y)。

- 集合 00 保存两处原挂点和三台审阅相机。01 和 02 是截取的近景地表和站台踏步参照。03 是默认隐藏的三份实走轨迹。
- A 银岭站外用青色双面牌及短木凳。B 东坡北弯用朱色双面牌。副题均为「松岭南站 · 东坡绕行」。站外朝北到车场北端，北弯向西到轨端外侧。
- A 和 B 均有 near 和 far 集合。切换时先关闭原档的显示器与相机开关，再显示另一档。图集已经打包，选择材质预览查看文字。木材、铆钉等网格和材质跨站点共享。要单独修一处，先将对应网格或材质设为单用户，再另存副本。手改后需复验，配方不会自动吸收手改。
- `GLB/waymarks-near.glb` 或 `GLB/waymarks-far.glb` 每档都含两地新构件，游戏世界坐标、Y 朝上。二选一，以单位变换放入独立审阅场景。原地形、站台、轨迹和相机均未导出。
- 本批复用 M03 七棱收分原木和 R4 栖灯驿色板。新增双面指向牌、铜边、石脚及站外凳架。石脚沿实测三角面下嵌 10 毫米。凳子仅供审阅造型，未加交互或碰撞。

| 位置 | 杆高参数 | 近档三角面 | 远档三角面 | 扣除角色半径后的最小余量 | 对车辆包络的最小余量 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 银岭站外 | 1.72 m | 824 | 292 | 1.133 m | 9.909 m |
| 东坡北弯 | 1.48 m | 464 | 152 | 1.072 m | 2.807 m |

[批量构建](checks/east-build.json)按两处共用的网格与材质组合生成 22 和 17 个实例批次，两处共用其中 11 和 5 个。两档各自共用一张中文字图集。这里只统计 Three.js 实例对象，未实测 GPU 开销。[重开实测](checks/east-reopen.json)逐件检查承托连通、36 个地面采样点和标尖。[导出](checks/east-export.json)后用原 Four 安装的 Three.js GLTFLoader [重新读入](checks/east-readback.json)，逐三角面复核世界位置、朝向、UV、面序与正反两侧文字板的射线首命中。另附[离线预览摘要](checks/east-views.json)。

## 仅用私有包在 Blender 批量还原

在解压目录执行。下面使用 Bash。每次用新临时目录和新标签，结果保存在 `$WS_JOB/Study`。如需三张 CPU 预览，把 `views` 加在 glb 后面。

```bash
set -eu
export WS_EAST_INPUT="$PWD/Forge"
export WS_JOB="$(mktemp -d)"
for step in build reopen glb
do
  blender --background --factory-startup --disable-autoexec --threads 1 --python-exit-code 1 --python tools/east-blender.py -- "$step" Study
done
```

## 有授权输入时调用原工坊和参数层

[配置](tools/east-recipe.json)由工具读取，在原 M02 编译器生成的测绘结果上装配。两个原 JSON 按字节保留。没有向正式 Studio 安装新类型。单独把扩展配置交给正式 Studio 不会注册新道具。私有包只带局部审阅数据，源工程、游戏地图、字体文件及完整走测日志均不随包分发。

在独立开发环境设置以下绝对路径，按 [指纹](tools/east-pins.json) 匹配来源。实测使用 Node 24、Three.js r180 及原开发环境中的 TypeScript、Vite、Rapier、@napi-rs/canvas。脚本按原位读取，不安装依赖。

| 环境变量 | 所需输入 |
| --- | --- |
| WS_FOUR | 127K Four 的 coach 根目录，含 studio 和已安装依赖 |
| WS_WEB | 同版 Web 目录，含 scenery.glb 和 v01f 中的 ridge-tide-site.json、return-closed.json |
| WS_FIELD | field-habitat-v1/districts.json |
| WS_K | 1f0e4b2 的 checks/k-four-transfer-20261229，含 records-001、002、008 三个 jsonl.gz 文件 |
| WS_M03 | 048d112 的 checks/m03-return-127k-20261228，含 waypoints.csv 和 hud.csv.gz |
| WS_TRAIL | 4330c3a 的 src/cartography/m03-silver-trailhead.local.ts |
| WS_R4 | 4cfd6b5 的 src/preview/m03-surface-style.local.ts |
| WS_CJK | 可选，已安装的 NotoSansCJK-Bold.ttc，精确复现应与构建回执的字体摘要一致 |

```bash
set -eu
unset WS_EAST_INPUT
export WS_JOB="$(mktemp -d)"
node --v8-pool-size=1 tools/east-survey.mjs
node --v8-pool-size=1 tools/east-build.mjs
for step in build reopen glb
do
  blender --background --factory-startup --disable-autoexec --threads 1 --python-exit-code 1 --python tools/east-blender.py -- "$step" Study
done
node --v8-pool-size=1 tools/east-readback.mjs Study
```

第二批可在新目录复用同一份 `east-survey.json` 与 `east-site.json`，保持二者配对。复制默认配置另存，作为 `tools/east-build.mjs` 的首个参数。保留原配置，锚点、文字、指向、座位分布均固定。仅调整每处的 `postM`（1.38 至 1.76 米）和 `paint`（tile 和 red 各一处）。修改地形、目标或扩大占地时必须重新测绘。参见[换色和调高复验](checks/east-variation.json)。原目录仍为 WS_JOB 时，可用 Python 3.10 以上执行 `python3 -B tools/east-variation.py Study "$OTHER_JOB" Variant` 对照两批 build 和 reopen 结果。OTHER_JOB 为第二批绝对目录，Variant 为第二批标签。

## 仅在隔离的 Three.js 场景复用

[实例适配器](tools/east-attach.mjs)的输入取自私有包 Forge 目录。bytes 为 east-geometry.json 的原始 Uint8Array，atlas 为 east-labels.png 的原始 Uint8Array，proof 为核对过的 east-build.json 对象。loadImage 解码字节并返回图像。使用新的空场景和单位父变换，切档时先释放旧组。

```js
import {openWaymarks} from './tools/east-attach.mjs'
const scene = new T.Scene()
const review = await openWaymarks(T, {bytes, atlas, proof, loadImage, lod:'near', reviewOnly:true})
scene.add(review.group)
// 审阅结束后
review.release()
```

隔离实测覆盖错误指纹、错误档位、非审阅调用和过期测绘，另检查十种非法参数。未接入正式运行时、地图、存档或联锁。保留 G、B25、main、develop、PR 1–6 和 0–5.8 米双挡架冻结范围。
