# 桌面导览候选的复建、核对与回退

仅用于获授权的隔离目录。Linux x86-64、Python 3.12、Git、Node 24.24.0，原有离线依赖。源码增量包含校准用的 `inputs/guide-seed.patch` 和从桌面入口单独求出的 `inputs/guide.patch`。二者均以同一干净地形源为起点，禁止叠加。桌面挂点表仅适用于本次编译身份。没有使用 Android 表或更改 A04。

## 快速核验

在本检查目录运行以下只读命令。第三个校验步骤用私有差量核对表体和补丁。不要使用 `-O`。

```bash
set -eu
set -o pipefail
sha256sum --check SHA256SUMS
python3 -B proof.py | cmp - constructor.json
python3 -B proof.py "$DELTA/inputs" | cmp - constructor.json
python3 -B read-session.py | cmp - session.json
```

`read-session.py` 回读压缩的逐项观察记录。若有私有截图，可额外传入 `"$DELTA/images"` 做原图摘要核对。几何校验和画布核验采用 CPU 构造夹具，未向实绘页面植入性能钩子。画布一致不能证明最终文字可读。

## 只取本轮正式候选源码

只读取既有联合工作副本的 `source/coach` 运行，基础树必须为 `e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947`。推荐用私有增量根目录的下列命令，在新的空路径生成 878 项候选源码。此命令不生成依赖或安装包。不能指向现有玩家目录。

```bash
set -eu
umask 077
S="$DELTA/checks/p0-876-desktop-guide-20270101"
python3 -B "$S/source.py" "$TERRAIN/source/coach" "$DELTA/inputs" "$NEW_SOURCE"
```

`source.py` 先校验原 876 项和补丁摘要，仅在临时目录检查正反向应用，用整树摘要核准产物。输出仅是源码。回退可直接重新选用原地形目录，候选和原版分开，无需迁移或清空玩家数据。

## 完整目标端校准和实编

如果已有联合线校验的桌面地形构建目录及对应开发输入，复用下方第二段即可。全新环境可先从既有私有 P1 开发恢复包校验生成基础目录，SHA-256 为 `7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b`。预留至少 1 GiB 可用空间，所有新目标路径须不存在。

```bash
set -eu
umask 077
export PYTHONDONTWRITEBYTECODE=1
python3 -B "$DELTA/checks/k-876-unified-terrain-20270101/build-land.py" "$P1_ZIP" "$TERRAIN"
DEV="$TERRAIN/private-input/WindStars-DryBank-Integrated-Offline-20270101"
```

```bash
S="$DELTA/checks/p0-876-desktop-guide-20270101"
python3 -B "$S/desktop.py" "$TERRAIN" "$DEV" "$DELTA/inputs/guide-seed.patch" "$OUTPUT"
cmp "$OUTPUT/check/mounts.table" "$DELTA/inputs/mounts.table"
cmp "$OUTPUT/check/guide.patch" "$DELTA/inputs/guide.patch"
cmp "$OUTPUT/launcher.json" "$S/launcher.json"
cmp "$OUTPUT/files.json" "$DELTA/inputs/files.json"
python3 -B "$S/compare.py" "$TERRAIN" "$OUTPUT" | cmp - "$S/provenance.json"
(cd "$OUTPUT/WindStars-DryBank-Terrain-Guide-QA" && node play.mjs --verify)
```

校准入口调用原算法，保留无合法挂点的负结果。原地形树和校准树都保持独立。候选从干净地形树应用桌面差量，经原 102 项锁、类型、存档、资源、内容闭包和启动器验证。校准后如换编译器、目标、输入或标记定义，须在新环境重新求表并复核，不能跳过摘要校验。新目录使用独立配置名 `R8-63-127K-DryBank-DesktopGuide-QA-20270101`，不读取原档。原地形版和候选均可在各自目录用 `node play.mjs --verify` 校验，不启动游戏。

## 校验画布和损坏回退

以下仅为缺失证据时的离线复建方法。本次已保存对照，不需要重新跑整条路线。

```bash
export NODE_PATH="$TERRAIN/node_modules"
for mode in control guide bad-seal; do
  stage="$OUTPUT"
  if [ "$mode" = control ]; then stage="$TERRAIN"; fi
  node --v8-pool-size=1 "$S/plaques.mjs" "$stage" "$TERRAIN" "$OUTPUT/$mode.json" "$mode"
done
```

三个进程只创建相关洞壁、原导航组件及 2D 画布，逐项比较本机三份记录的 `boards`。字体栅格依赖宿主，跨机器以同机配对为准。损坏对照仅在内存中置零预期摘要。桌面实绘只使用完整构建和原启动器，标准 `--high` 路径通过原菜单切换画质。实绘脚本 `run.py` 限一次非阻塞独占申请、全新测试目录、高档和固定分辨率。禁止把测试目录指向个人目录或重复使用已有档案。
