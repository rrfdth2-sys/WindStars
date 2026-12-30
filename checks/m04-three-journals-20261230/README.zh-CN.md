# 三处游记独立候选

[单一补丁 journals.patch](journals.patch) · [应用和撤回记录](roundtrip.json) · [原生菜单记录](native.json) · [与四地版对照](comparison.json)

**可在干净的 437291b 诊断源码副本上应用和撤回。** 本候选只新增月耳鸮巢、悬瀑望台菌檐和星落山峰风栖坡。三处均有先前的四地版 Web 往返收录记录。此次只验了新组合的原生入口、退出、互斥和资源，未运行浏览器。新组合实景、跨会话、手机和最终整合均为 HOLD。

## 试玩入口和证据

从地图到达下列地点后，打开「步行导航」。XYZ 为本轮正常地图回调落地稳定后的玩家坐标，单位为米。下表最后一栏链接到[旧四地版的独立 Web 会话](https://github.com/rrfdth2-sys/WindStars/blob/c72fcb2b51ddd3ec7cbb3a11f10572823bf6ab79/checks/m04-four-windward-20261230/README.zh-CN.md)。

| 地点 | 地图入口 | 稳定落点 XYZ | 导览 | 既有 Web 证据 |
| --- | --- | --- | --- | --- |
| 月耳鸮巢 | L0 选点 −112.542，−15.908 | −112.542，6.174，−15.907 | 沿林径看双鸮 | [9.237 米，第 281 步收录](https://github.com/rrfdth2-sys/WindStars/blob/e37e8827227d66160aa8c371456c0f81b2f62a51/checks/m04-four-atlas-20261230/web.json) |
| 悬瀑望台 | L−2 选点 −106，−160 | −106.000，−25.988，−160.000 | 沿北壁寻露 | [17.414 米，第 446 步收录](https://github.com/rrfdth2-sys/WindStars/blob/8bb211419f245a60a81589462c29102e3232ac9f/checks/m04-four-cascade-20261230/web.json) |
| 星落山峰 | L+1 选「星落山峰」地标 | 130.000，78.312，−142.000 | 沿金环看偃松 | [10.683 米，第 335 步收录](https://github.com/rrfdth2-sys/WindStars/blob/c72fcb2b51ddd3ec7cbb3a11f10572823bf6ab79/checks/m04-four-windward-20261230/web.json) |

三次 Web 均来自同一[四地版 e37e882](https://github.com/rrfdth2-sys/WindStars/blob/e37e8827227d66160aa8c371456c0f81b2f62a51/checks/m04-four-atlas-20261230/README.zh-CN.md)，各用独立新档。鸮巢、风栖坡收录后截图超时，菌檐只有[返回画面](https://github.com/rrfdth2-sys/WindStars/blob/8bb211419f245a60a81589462c29102e3232ac9f/checks/m04-four-cascade-20261230/return.jpg)。此前[蓝蝶逐蜜](https://github.com/rrfdth2-sys/WindStars/blob/81642c5766a745a6dbb7f625ded18d2b7402d369/checks/m04-four-bower-20261230/README.zh-CN.md)只到达观察点，起飞和低机位可读性 HOLD。本补丁不包含该候选的脚本、花坡几何、金盏调整或飞行高度提案，原世界的草木、动物、地形和已有游记全部保留。

## 应用与撤回

目标为[437291b 的独立诊断源码](https://github.com/rrfdth2-sys/WindStars/blob/437291b92faa19561ae6b32c5e95fe442f11acd1/checks/k-mirror-perf-android-20261230/applied.json)，对应私有 MOBILE/coach。将检查目录保留在源码树外。只需这一份补丁。不要叠加四地版、原三地版或单项补丁。下列命令中的 D 和 TREE 分别指本检查目录和可写的隔离源码副本绝对路径。Python 3.10+，Git，使用 LF 文件。

先校验记录，再应用。只读预检会拒绝错误树或额外文件（忽略 .git 和 node_modules）。

```bash
set -eu
python3 -B "$D/verify.py"
python3 -B "$D/preflight.py" stock "$TREE"
git -C "$TREE" apply --no-index --whitespace=error "$D/journals.patch"
python3 -B "$D/preflight.py" candidate "$TREE"
```

撤回同一份补丁。

```bash
set -eu
python3 -B "$D/preflight.py" candidate "$TREE"
git -C "$TREE" apply --no-index --whitespace=error -R "$D/journals.patch"
python3 -B "$D/preflight.py" stock "$TREE"
```

| 核对项 | SHA-256 |
| --- | --- |
| 48,386 字节补丁 | `4afb206555ff192539e406b44df3dee19e3807a0c8db4194d4d1deec2ab14cce` |
| 原 861 文件树，87 项源码校验 | `5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49` |
| 新 870 文件树，96 项源码校验 | `cf1e56844e417cde01d3a2fd5c8a0c20c04d07c63681e8c188fbae345a613995` |

[完整目录往返](roundtrip.json) 实际从 861 个文件应用到 870 个再撤回到 861 个。应用与撤回退出码均为 0。重复应用检查返回 1，预检拒绝旧四地版，原始目录前后摘要未变化。另做了稀疏目录的反向、再应用及逐文件校验。

## 接入核对清单

- [x] 仅复用 [36b3435 鸮巢](https://github.com/rrfdth2-sys/WindStars/blob/36b3435c700ca5bfb7595806be9aba0161608f9f/checks/m04-silver-roost-20261230/roost.patch)、[afcb6c2 风栖坡](https://github.com/rrfdth2-sys/WindStars/blob/afcb6c253f4a732b90945cb4c970393e92ce93de/checks/m04-windward-20261230/windward.patch)、[d5b99ca 菌檐](https://github.com/rrfdth2-sys/WindStars/blob/d5b99cace724539bbe1f9451c22c676541c0974f/checks/m04-cascade-shelf-20261230/cascade.patch)。三项独立差分分别在临时目录验证。[组合摘要](compose.json) 记录全部输出。
- [x] 新增 9 个游记文件。原 861 个文件中 858 个逐字节保留。只改 tea.ts 的导览顺序、ridge.ts 的菌檐挂接和释放、tools/m04-69.mjs 的校验摘要。六境、折光矿厅、镜月湖双鲤、紫藤茶棚仍走原入口。原有画质、资源、碰撞、实时灯光和存档键无改动。
- [x] 对照四地版，6 个造景及坐标文件、鸮巢和菌檐交互、ridge.ts 完全相同。风栖坡交互文件只变更 TypeScript 前置类型，从 makeBower 改为 makeRoost。将这一行在内存中替回即可匹配四地版摘要。共用茶棚入口在内存中补回逐蜜调用也匹配四地版摘要。
- [x] [定向编译](checked.json) 使用 TypeScript 5.9.3 strict。原版与候选的主入口变换、主文件转译、五个游记挂接点、E09 场景、许可、地形和植被摘要一致。既有诊断 Web 的 101 项清单通过。未生成候选 Web 构建。
- [x] 一次 CPU 原生会话使用真实地图与导航回调、WorldCore、Rapier 和内存界面适配器。共 5 次地图切换、28 次菜单采样、23 个检查点、223 条分区采样。三处均通过接取、主动结束、再次接取和跨区清除。测试了茶棚切到风梳双岩、菌檐切回原矿道、双鲤和折光矿厅入口与清除。草原出生点仍有茶棚及六境面板，无逐蜜入口。没有新行走或收录测试。
- [x] 原八条导览另用独立的 guide 菜单实例逐一启停，覆盖东坡绕行、风梳双岩、归燕隘、巡矿、载车井去程、岩台晒染坡、载车井回程和矿道返回。另 3 例无乘车或探索条件时入口隐藏。测试参数为只读样本，未写入玩家或铁路。原生地图会话另实际点选了双岩、归燕隘、巡矿、矿道返回。未实走东坡或操作列车。
- [x] 出生点和 5 个落点，以及 3 个新导览接取点，均与[四地原生记录](https://github.com/rrfdth2-sys/WindStars/blob/e37e8827227d66160aa8c371456c0f81b2f62a51/checks/m04-four-atlas-20261230/native.json)的 XYZ、朝向、提示、刚体及碰撞体读数一致。挂接游记前后为 627 刚体、19,511 碰撞体。未发现跨区同时显示、求解回退或双挡架失效。新建内存存储只多出既有导航偏好，未写用户档。

## 增量预算

| 范围 | 近景批次 / 三角形 | 远景批次 / 三角形 | 顶点属性或实例数据 |
| --- | ---: | ---: | ---: |
| 鸮巢 | 4 / 10,720 | 1 / 632 | 991,480 字节 |
| 菌檐 | 2 / 3,996 | 1 / 304 | 516,000 字节 |
| 风栖坡 | 1 / 3,544 | 1 / 187 | 447,720 字节 |

18 组地表和 14 组地下 LOD 探针与四地版保留部分一致，沿用原分区门控。三处合计 1,955,200 字节，较四地版少 495,260 字节。数值不含共享模型底层几何、驱动和显存成本。沿用原 E09 Quaternius Stylized Nature MegaKit FREE（CC0 1.0）、共享材质与实例化，未新增模型文件、纹理、碰撞、实时灯或独立帧循环。

[内存核算](size.cjs) 沿用四地版的静态接入方式，主模块增加 27,694 字节，ridge 增加 150 字节，共 27,844 字节，比四地版少 9,077 字节。均为未压缩 JS 估算，不能据此推算包大小、显存或真机帧率。

## 复核

离线执行 `python3 -B verify.py` 即可核对本目录记录。若具备隔离素材，以下脚本可进一步复验。MOBILE 为诊断版私测工作区，INPUTS 含 field-habitat-v1 与 flora.json，MENU 指向 [b1a71eb 菜单适配器目录](https://github.com/rrfdth2-sys/WindStars/blob/b1a71eb3829d8d108a887ed167ce4623c5388de8/checks/k-mirror-perf-android-20261230/menu.mjs)，FOUR 和 HISTORY 指前述 e37e882 和 c72fcb2 的检查目录。OUT 使用同文件系统的空工作区。ROOST、PINE、DEW 指上文单项补丁。

```bash
python3 -B compose.py "$MOBILE/coach" "$FOUR" "$ROOST" "$PINE" "$DEW" "$OUT/delta"
cmp "$OUT/delta/journals.patch" journals.patch
python3 -B check.py "$MOBILE/coach" "$INPUTS" "$MOBILE/web1/runner" "$OUT/test"
python3 -B native.py "$MOBILE" "$MENU" "$INPUTS" "$OUT/entrances" "$OUT/test"
python3 -B compare.py "$FOUR" "$HISTORY" | cmp - comparison.json
```

原生输出在 OUT/entrances/passage.json。compare.py 使用本目录封存的 native.json 与前版证据核对。没有修改已发应用、正式地图、性能线、列车、联锁、0–5.8 米禁行段双挡架、G/B25、签发、主干或 PR。新轨 0 米，无 APK。
