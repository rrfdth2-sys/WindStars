# Mirror K 地下落点与三处游记的隔离候选

**原生入口兼容通过，联合 Web 实景及 Android 保持 HOLD。** 只有源码差分和可复核记录，未构建安装包，未改已装版本。适用于 [437291b 私测底座](../k-mirror-perf-android-20261230/applied.json) 的干净隔离源码。不要在正式工程或玩家资料目录操作。

[联合补丁](joint.patch) · [应用及回退结果](composition.json) · [短测摘要](summary.json) · [单项对照](reference.json) · [上游文件定位](inputs.json)

## 合入范围

- [M02 地下落点修正](https://github.com/rrfdth2-sys/WindStars/blob/8f747ddfe7af4159ceeac52366982175184fffa7/checks/k-mirror-rider-audit-20261230/landing.patch) 只给 `src/perf-travel.ts` 增加 5 行。在 L-1、L-2 点选无指定高度的空白位置时，若候选站姿的头部超出所选层，继续寻找合法地面。保留指定高度地标、干地、净空与在座守卫。
- [M04 三处游记](https://github.com/rrfdth2-sys/WindStars/blob/c064f338fa7ba96cd6de078b6e772d16e3fac2c5/checks/m04-three-journals-20261230/README.zh-CN.md) 改动 tea.ts、ridge.ts、tools/m04-69.mjs，增加鸮巢、菌檐和风栖坡各 3 个预览文件。原模块继续控制导览和显示。没有加入蓝蝶逐蜜。
- 两份补丁修改的文件没有交集。原构建器的 87 项和三游记版的 96 项检查均未覆盖 perf-travel.ts，该文件单独核对源码与类型检查摘要。没有额外指纹改写。联合补丁只在首行补齐 Git 文件头，其后两段可各自还原为原补丁的完整字节。底座 861 个文件中保留 857 个，修改 4 个，新增 9 个，合计 870 个。
- 沿用完整世界和既有 57 项开关。未改地图、画质、存档、物理、乘降、铁路、冻结 G/B25 或正式签发。0–5.8 米 NO-GO 双挡架保留，新轨 0 米。无 C03、其他传送诊断改造、性能实验或其余 HOLD 改动。原底座既有的全图私测菜单仍在。
- 只读复核原 437291b 的 101 项 Web 清单、70 个原资源和原 APK 摘要。未复制整包或重建联合 Web。执行一次 [TypeScript 5.9.3 无输出检查](types.json)，438 个工程输入，含入口、地图、物理、存档、载具和全部变更的 TS / JSON。原构建器变换的主入口与三游记版对应摘要一致，[记录见此](adapter.json)。

| 校验对象 | SHA-256 |
| --- | --- |
| joint.patch，49,112 字节 | `c65cc1ea494de239843e120786968a0e6a8fd3f6a764ecea0d0d3447129f1494` |
| 联合源码，含路径 | `b781b2a6ecd3a2f1db5b09544203d6b61aa6696642e02d270b4b4b7bb7c545d7` |

## 一次原生短测

原生在这里指 Node CPU 宿主执行变换后的生产地图、步行导航和乘降回调，使用 WorldCore、Rapier、原车辆和独立内存新档。DOM、画布和选点控件由适配器提供。没有浏览器触摸事件、Android 宿主或 GPU 画面。角色自然出生后经菜单选择位置，全程未写入角色或车位、探索度、用户档。未触碰共享渲染锁。

[前段原始 JSON.xz](passage.json.xz) 使用 c064f338 的菜单序列。[后段原始 JSON.xz](boundary.json.xz) 在同一个宿主接着运行。10 步预热、223 个导览采样步、200 个后段采样步和 8 次成功选点各自的 1 步求解，连续计到第 441 步。拒绝两次均不推进。这里的步数是固定求解计数。测试通过地图切换位置，未重走各地完整路线。

| 入口 | 稳定位置 XYZ，米 | 结果 |
| --- | --- | --- |
| L-2 空白点 −106，−160 | −106.000，−25.988，−160.000 | 第 76 步落稳，菌檐「沿北壁寻露」可接取、退出、重接。切回原矿道及跨区清除正常 |
| L0 空白点 −112.5419，−15.90782 | −112.542，6.174，−15.907 | 第 119 步落稳，鸮巢「沿林径看双鸮」可接取、退出、重接 |
| L+1 星落山峰地标 | 130.000，78.312，−142.000 | 第 159 步落稳，风栖坡「沿金环看偃松」可接取、退出、重接 |
| L-1 空白点 −144，−98 | −144.000，−9.688，−98.000 | 第 271 步稳定坐标与 M02 一致。随后 L-2 错层 −70，−126 明确提示附近无本层干地，坐标和步号不变 |
| L-2 低站 −90.02，−198.24 | −90.020，−25.574，−198.240 | 第 304 步落稳。原车 m02.ridge-tide 静止，站台 m02.tide-ledge.b 可上车 |
| 同一局再次选择菌檐 | −106.000，−25.988，−160.000 | 第 352 步在座请求被拒，提示「请先停靠，正常下车并走回站台」。第 408 步已正常下车，重新选该点后第 441 步与首次落点完全相同，可再启及清除导览 |

- 前段共有 28 次菜单采样、23 个检查点。与三游记独立版对照 31 个顶层字段，只有候选标签和源码摘要不同。只替换这两处即可逐字节复原其 [native.json](https://github.com/rrfdth2-sys/WindStars/blob/c064f338fa7ba96cd6de078b6e772d16e3fac2c5/checks/m04-three-journals-20261230/native.json)。223 个分区采样步中，无新景点同时出现或地上地下串层。挂接导览前后均为 627 个刚体和 19,511 个碰撞体。
- 旧地图中实际点选茶棚、双岩、归燕隘、巡矿、矿道返回、双鲤和折光。原 8 条导览另通过只读参数的菜单实例检查接取及结束，3 项条件不足时隐藏。未实走 8 条路线。五层共 44 个按钮均有回调且可选，分层数量与 M02 的 44 个地标一致，未逐一传送。
- 后段三次成功传送各跟踪 32 步。第 240–242、273–275、410–412 步为短暂未接地，随后均恢复，末 16 步连续接地，最终干燥可站。错层拒绝、低站位置、在座提示及控制状态与 M02 一致。本轮在座请求使用已验证的菌檐位置。下车后步行胶囊和再次上车按钮恢复。后段三个车位记录不变，双挡架有效，求解无绕过。内存存储键在后段前后相同。未做持久存读档、行车、全程联运或动态净空验证。
- **尚未验收** 联合 Web 触控及画面、三处完整往返收录、跨会话保存、手机安装、Android 触控、硬件帧率。单项版 Web 记录仅供对照。未启动浏览器、渲染测试或签名流程。

## 独立应用与回退

需要 Python 3.10+、Git 和 LF 文件。D 为本目录的绝对路径，TREE 为干净、可写、单独隔离的 437291b 私测源码副本，检查目录须位于 TREE 以外。目录摘要忽略 .git 和 node_modules。第一次执行离线审计无需私有源码。可用 `xz -dc` 读取两份原始 JSON。

```bash
set -eu
python3 -B "$D/audit.py"
python3 -B "$D/compose.py" stock "$TREE"
git -C "$TREE" apply --no-index --whitespace=error --check "$D/joint.patch"
git -C "$TREE" apply --no-index --whitespace=error "$D/joint.patch"
python3 -B "$D/compose.py" joint "$TREE"
```

从核验通过的联合树出发，下表三项任选一项。先在相同参数下加 `--check` 预检，执行后用 `python3 -B "$D/compose.py" 状态 "$TREE"` 确认。完整撤回已包含两项，不能再叠加撤回单项。若只撤一项，去掉该行的 `-R` 可把对应单项加回。

| 目标 | 命令 | 校验状态 |
| --- | --- | --- |
| 仅留三处游记 | `git -C "$TREE" apply --no-index --whitespace=error -R --include=src/perf-travel.ts "$D/joint.patch"` | journals |
| 仅留落点修正 | `git -C "$TREE" apply --no-index --whitespace=error -R --exclude=src/perf-travel.ts "$D/joint.patch"` | landing |
| 全撤回原底座 | `git -C "$TREE" apply --no-index --whitespace=error -R "$D/joint.patch"` | stock |

两种先后次序、整体应用、分别撤销及重加、完整逆转均已在隔离目录执行，逐次对照全部路径和文件摘要。16 次检查含 15 次实际应用和 1 次预期拒绝的重复应用。

## 有授权的私有输入复验

使用 [inputs.json](inputs.json) 指定版本取回 EQ（8f747dd 的检查目录）、EA（c064f338 的检查目录）和 MENU（[b1a71eb 的适配器](https://github.com/rrfdth2-sys/WindStars/blob/b1a71eb3829d8d108a887ed167ce4623c5388de8/checks/k-mirror-perf-android-20261230/menu.mjs) 所在目录）。MENU 只用于 CPU 验证。MOBILE 为已准备的 437291b 私有工作区，含 coach、原依赖、web1、签名结果摘要及已存的原包，menu/host.mjs 由既有适配流程生成。F 提供原 public 和 inputs。LAND、JOURNALS 为两份独立单项源码目录，均先按 composition.json 校验。OUT 为同一文件系统内的空白工作目录。不要在已共享的源码上做任何手动编辑。脚本只单独复制 4 个需修改的原文件，其余原文件通过硬链接只读使用。复验环境为 Python 3.12.16、Node 24.24.0、Git 2.56.1 和原锁定依赖。

```bash
set -eu
python3 -B "$D/compose.py" "$MOBILE" "$EQ" "$EA" "$LAND" "$JOURNALS" "$F/public" "$OUT/work"
cmp "$D/joint.patch" "$OUT/work/joint.patch"
cmp "$D/composition.json" "$OUT/work/composition.json"
python3 -B "$D/typecheck.py" "$OUT/work/tree" "$OUT/types.json"
cmp "$D/types.json" "$OUT/types.json"
python3 -B "$D/sample.py" "$MOBILE" "$MENU" "$F/inputs" "$EA" "$OUT/work/tree" "$OUT/short"
xz -dc "$D/passage.json.xz" | cmp - "$OUT/short/cpu/passage.json"
xz -dc "$D/boundary.json.xz" | cmp - "$OUT/short/cpu/boundary.json"
```

复核时以原始记录为准。未授权的私有工程、资产、安装包、玩家档和密钥不在此目录内。
