# 独立复建与核验

本目录对应私有 P1 加地形桌面源。原 Web 入口和启动器始终只读，候选不含导览、HUD、其他性能线、Android 或桌面存档桥变更。用户目录无需搬迁。GitHub 只存差量、工具和统计。私有 QA 小包另含辅助脚本、合成测试记录及上游地形复建配方，不含全图、用户存档或可执行安装包。

## 现有数据

在检查目录使用 Python 3.12 执行下列命令。不要使用优化模式，所有断言必须生效。

```bash
set -eu
sha256sum --check --quiet SHA256SUMS
python3 -B verify.py
```

`verify.py` 按 clock.csv 的原始样本重算 CPU 和墙钟，逐项核对三种清点口径、交叉检查三轮提交和 260 条乘降记录，包含原始未过站立检查的路径。控制器中点射线放置、完整胶囊扫掠与实际游戏合成档乘降分开。表中站立门槛是静态副本复现的表面高差 0.42 m 及形状空间检查，不含实时流送。单独的相机读数按物理球半径 0.14 m、余量 0.014 m、单位速度和最大距离 1.75 m 测试。相机与侧扫只比较命中类型、距离和存在性，不能证明最终取景像素。

## 源码单独交接

在已获授权的清洁工作目录运行。S 为本检查目录，T 为原地形构建目录，N、R 为两个尚不存在的输出目录。仅需 Python、Git 和原始 876 项源。读取根目录时排除依赖目录。两次运行都核对源树，并拒绝重复应用。

```bash
python3 -B "$S/source.py" apply "$T/source/coach" "$N"
python3 -B "$S/source.py" reverse "$N" "$R"
```

|内容|SHA-256|
|---|---|
|原 876 项树|e1974c08bdba785d4a2599d4f8e4ab5016b7f95a7024aced96cec6887e9bc947|
|候选 876 项树|2079f1a414faece7f25c91ef515e771f24204d009482bba1ce07bf369d18fc6f|
|原 Web 清单|0422212c037701cba183826049e1f759498144af41b561bfd7d8882b89f4dd56|
|候选 Web 清单|632e526ae914aebd2d3ef11fade772e1ce13e0e7a3fae42c3d5f3c5c1ba53f07|
|源码差量|ebb935bf88055a1d6987224e0088406ccd77caf3351f5c064080ae16636ea552|

候选构建在原高档换乘配置下默认采用连续路基。回退可直接选回未改的原目录，或将上述逆向输出重新构建。不得把候选 Web 文件覆写进校验原散列的启动目录。上游如有其他源码变化，需在新基线单独审核和重新生成摘要。

## 可选的完整原生重放

仅有新验证需要时再运行。Linux、Node 24.24.0、Rapier 0.17.3、Three r180、TypeScript 5.9.3、@napi-rs/canvas 0.1.100。已核工作目录可直接复用。全新环境如需恢复，先在足够空间下使用已授权的上游 P1 开发归档，SHA-256 为 `7392383b14f97f596851025e10989291d3e9bab9e5b5e704ae6e58f4f658f04b`。T 必须位于与候选输出相同的文件系统，原静态资源只做硬链接。OBS 是私有 QA 增量解开后的根。S 中和本配方不匹配的路径应停止。

```bash
set -eu
umask 077
export PYTHONDONTWRITEBYTECODE=1
S="$OBS/checks/p0-876-terrain-solver-20270101"
# Only if T does not already exist
python3 -B "$OBS/checks/k-876-unified-terrain-20270101/build-land.py" "$P1_ZIP" "$T"
KIT="$T/private-input/WindStars-DryBank-Integrated-Offline-20270101/kit"
```

已有工作副本可把 KIT 指向同一份已独立展开且验过 SHA256SUMS 的原始 kit。H 是新的临时根，必须不存在。候选由原始生产编译器直接生成。清点构建另加只读标记，不能用于性能对照。性能测量直接读两版生产模块，进程内换掉显示端、加入时间戳和观察点，磁盘模块不改。原版导航和控制逻辑照常运行。

```bash
mkdir "$H"
python3 -B "$S/prepare.py" "$KIT" "$T" "$H/observed" census
python3 -B "$S/prepare.py" "$KIT" "$T" "$H/candidate" straight
T0="$T/WindStars-DryBank-Complete-Terrain-20270101"
B="$H/candidate/straight"
D="$H/observed/census"
P="$OBS/helper"
export HOME="$H" TMPDIR="$H" NODE_PATH="$T/node_modules"
export LANG=C.UTF-8 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
mkdir "$H/route1"
node --max-old-space-size=3200 --v8-pool-size=1 "$S/run.mjs" "$D" "$T/node_modules/three" "$P" "$H/route1" "$D"
for tag in A1 B A2; do
  root="$P"
  base="$T0"
  if test "$tag" = B; then root="$B"; base="$B"; fi
  mkdir "$H/$tag"
  node --max-old-space-size=3200 --v8-pool-size=1 "$S/bench.mjs" "$root" "$T/node_modules/three" "$P" "$H/$tag" "$base" "$tag" "$H/route1"
done
for tag in B A1; do
  root="$P"
  base="$T0"
  if test "$tag" = B; then root="$B"; base="$B"; fi
  mkdir "$H/station-$tag"
  node --max-old-space-size=3200 --v8-pool-size=1 "$S/station.mjs" "$root" "$T/node_modules/three" "$P" "$H/station-$tag" "$base" "$tag" "$H/route1"
done
node --v8-pool-size=1 "$S/guard.mjs" "$H" "$H/safe.json"
node --max-old-space-size=2200 --v8-pool-size=1 "$S/isolate.mjs" "$T/node_modules/@dimforge/rapier3d-compat/rapier.es.js" "$H/route1" "$H/isolated.json"
mkdir "$H/reduced"
python3 -B "$S/reduce.py" "$H" "$T0/web" "$H/reduced"
```

- 源树摘要按相对路径排序后累计路径、零字节、原始文件字节、零字节。Web 清单使用归档 build128.py 的文件名、字节数和 SHA-256 紧凑列表。启动器原检查、3,234 项锁定依赖与 57 项有效编译参数均要匹配。四舍五入、计时、负载和进程峰值会随复验环境变化。
- 固定步计时围绕 simulate(step)，包含实际控制、游戏逻辑和求解。内层求解计时单独包围 Rapier PhysicsPipeline.step，屏蔽循环、整树更新另在外层。二者嵌套。回调包含模拟和 CPU 提交列表，回调前的菜单点击未计入回调时间，按钮触发的两次独立求解保留在 solves 序列。station-clock.csv 计微秒，clock.csv 计毫秒。镜面、阴影、主图、后处理用独立列表区分。
- 成员按对象代次登记。未用会触发全场恢复的 World 枚举 API。observed-hits.csv 只记录观察器覆盖的成功返回，不命中不能证明无用。独立快照用原生序列化器在屏蔽后读取，只留在临时目录。isolate.mjs 对齐原首步全部潜在对、流形、接触和冲量，预热 4 次后采 24 次。未驱动角色或交通，也未运行中间查询，不能用该分解代表生产收益。
- 乘降路线复用既有站台夹具的合成位置和控件驱动，来源 Git blob `de25f950508c5e5803d07691dd8138a5252e748a`。没有采用旧 S43 补丁。原有车场数据在切换到客车后删除，按两者互斥检查接管方。全程使用空内存档，原合成档内容没有改写。启动前后的前置失败仅涉及旧摘要拒绝和观察器读错接管方，均不进入结果。
