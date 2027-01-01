# 878 独立清单复核

## 仅复核 GitHub 证据

在本目录运行。只需 Python 标准库。下列最后三条按需将分角色和逐件关系表发送到标准输出。表中只包含本次注册序号和聚合数据，不含游戏几何、用户档或个人信息。

```bash
sha256sum --check --quiet SHA256SUMS
python3 -B verify.py
python3 -B verify.py roles.csv
python3 -B verify.py inside.csv
python3 -B verify.py aligned.csv
```

`verify.py` 核对明细与汇总、注册与启用守恒、每对接触的双端计数、逐步恢复计数、两段输入和合法传送、渲染列表总数及关键安全状态。归档表读取成功后，本地已与原三份 CSV 做逐字节比较。独立复算 14 份分析文件也逐字节相同。

## 复现一次原生产入口观察

需要已核的 878 山麓版回读目录、同版本开发源和已锁定依赖，以及既有 CPU 宿主 `env.mjs`、`lists.mjs`。本目录不包含私有游戏或资源。使用 Node 24.24.0、Three r180、Rapier 0.17.3、@napi-rs/canvas 0.1.100、Python 3、NumPy 2.3.5 和 SciPy 1.17.0。先核 [身份](identity.json)。APP 是包含 play.mjs 和 web 的只读运行目录，SRC 指向 source/coach，HELP 指向原宿主，CASE 是空的私有临时目录，S 指向本目录。均使用绝对路径。保留相邻证据目录 `../p0-876-terrain-solver-20270101/classify.py`，脚本锁定其 SHA-256。

```bash
set -eu
umask 077
export HOME="$CASE" TMPDIR="$CASE" NODE_PATH="$SRC/node_modules" LANG=C.UTF-8
export OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 MKL_NUM_THREADS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1
cd "$CASE"
mkdir raw aggregate
node "$APP/play.mjs" --verify
python3 -B "$S/dom.py" "$APP/web/index.html" "$CASE/dom.json"
timeout 170s node --max-old-space-size=3000 --v8-pool-size=1 "$S/route.mjs" \
  "$CASE" "$SRC/node_modules/three" "$HELP" "$CASE/raw" "$APP" > raw/census.log 2>&1
python3 -B "$S/reduce.py" "$APP" "$SRC" "$CASE/raw" "$CASE/aggregate"
python3 -B "$S/details.py" "$APP" "$SRC" "$CASE/raw" "$CASE/aggregate"
cmp "$S/counts.csv" aggregate/counts.csv
cmp "$S/pair-union.csv" aggregate/pair-union.csv
```

有原 876 局部生成归属清单时可执行附加比对。无需为当前观察重新运行 876。下列 ORIGIN 仅指向先前留存的 `items.json`，复核工具锁定其摘要。publish.py 将去除几何的汇总写到私有空目录，供检查，不会访问网络。

```bash
python3 -B "$S/lineage.py" "$APP" "$SRC" "$CASE/raw" "$CASE/aggregate" "$ORIGIN"
mkdir public-tables
python3 -B "$S/publish.py" "$CASE/aggregate" "$CASE/raw" "$CASE/public-tables"
```

## 口径和保护

- [入口](route.mjs)在内存中替换 WebGL 输出，暴露只读观察位置并检查原启动失败。生产 JS、DOM、101 项文件集合、Three 源、CPU 宿主和 TypeScript 解析器均有摘要校验。加载时 Three 双实例与旧初始化参数警告保留在原始日志。回调由宿主提供时间，不能按墙钟或模拟步计算硬件 FPS。
- [观察器](monitor.mjs)在原工厂返回后记录对象本身及调用点，直接返回原值。在求解开始时检查当前集合仍指向同一对象，数量必须等于全体在册件。未调用会强制激活冷区的公开遍历。原同步屏蔽生效后、实际求解之前读取启用位。原生求解返回后、临时恢复前读取已有窄相接触图。逐个比较恢复后的位，不增加世界步、空间查询、授权或模拟输入。完整索引更新期间单独记录启用数，每阶段最多一条成员样本。观察开销包含扫描、记录和几何哈希，因此不发布程序耗时作性能对照。
- [生成归属](bindings.csv)中的后列是 876 分类器的函数定位键，不是 878 行号。以 878 实际工厂位置、元数据、世界姿态、形状、过滤参数和同一返回对象为据。107 个入口中有 106 个可通过旧清单直接核对。19,351 个草原实体与旧清单的形状及姿态键一致。其余 14 件为已交付直床，9 个高度场按本版新采的刻度和高度数据单列。所有清点均来自本次 878 的五份实际现场，不沿用旧版本启用数。
- 在册件的精确重复检查涵盖平移、四元数、形状尺寸、运动种类、局部顶点与索引摘要、高度场样本、过滤和物理参数。小网格另比较每个世界三角面的无向顶点集合，限至多 200 个顶点及 500 面，坐标取小数点后六位，仅作筛查。没有覆盖所有不同拓扑但外形相等的表达。
- [包容和邻接](reduce.py)仅查启用固定件。盒使用实际八角，直立柱以 16 边内接多边形筛查，小网格限至多 32 个不同点，凸包可能高估凹面。留 2 mm 搜索余量。相邻盒需用途、过滤、轴序一致，轴向夹角在 0.1° 内，横向偏移与半尺寸差至多 2 mm，轴向间隙至多 6 mm。该筛查同时捕获重叠件，不证明可无损合并。
- [单件复核](details.py)对换乘区 104 个在用路基盒逐个变换全部支撑角点，区分单盒深埋、仅分散角点落入和存在外露。对两栋房逐一核对原 LOD0、COL、锚点、尺寸与顺序。大型网格以原生接触关联数筛查，分组关联按两端分别累计，全局以及大型网格关联并集只计每对一次。接触图不包括角色控制器和列车额外场景查询。
- 五份新观察原始清单只在私有临时目录逐份压缩，逐字节解压校验，SHA-256 见 route.json 中 result.snapshots 的 ledger。reduce、details 和 lineage 可从同名 `.json.xz` 直接读取。保留历史证据、原程序、原地图和美术、冻结 C03、原联锁和 0–5.8 m 禁接段。没有生成玩家包或 Android 产物。
