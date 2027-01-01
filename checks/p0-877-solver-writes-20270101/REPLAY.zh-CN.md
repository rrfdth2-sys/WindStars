# 还原独立的 877 求解试验

## 只读复核

本目录不需要游戏资产即可重算统计。使用 Python 3.12，不开优化选项。以下命令只读取已归档的证据，分位数按从低到高第 ⌈n·p⌉ 项计算。

```bash
set -euo pipefail
sha256sum --quiet --check SHA256SUMS
python3 -B verify.py
python3 -B split.py
```

[启用差量](retain.patch)在候选编译时默认生效。交付版仍保留原有逐次恢复。仅三处文件有变化，分别为 solver-regions.ts、sealed-cells.ts 和 tools/m04-69.mjs 的源码验证值。未减弱源锁，还新增了 solver-regions.ts 的明确摘要。启动器使用单独测试目录，资料目录标识 R8-63-127K-Solver-Window-20270101。严禁拿试验文件替换现有玩家入口。

|身份|SHA-256|
|---|---|
|已保全的 877 源码|c0fb5bfd4628709bbc3461ce0abe12157bc0927561c21bfab7c96801d4a0831d|
|已保全的 877 Web|b571493a29fe120239530cf64058295e7b2cf7554e58e7fbf815bd73e974c9e1|
|候选源码|de4b32175bb753274169d1abe6ea8b83c61257fb4e49041c85fb017d37c657aa|
|候选 Web|2b0021b92bda3ea1715c5f59b357050f4ebd6e3292d54046741d68c6daffaaae|
|候选 121 文件运行清单 files.json|4e8b03e1daf0c3a0e2b08681d635ddeb4d4a96b3c72ed608601b08dd35d33ae1|
|候选源码增量|1df94d65e7aeeaa6ec213aa221816a56f1d472e9e41c34d265d7953448465025|

## 源树、编译及撤销

需要 [ef66836 的锁定输入和复建步骤](../p0-877-journal-straight-20270101/REPLAY.zh-CN.md)。使用同一 Linux x86-64 文件系统，保留符号链接和硬链接权限。BASE 为原地形恢复目录，KIT 为当时的私有开发依赖套件，MERGED 为已还原 877 目录。无需任何真实档案。WORK 为另外新建的空目录。所有写入只指向 WORK。实际使用 Node 24.24.0、TypeScript 5.9.3、Vite 6.4.6、Three 0.180.0、Rapier 0.17.3 及原锁定依赖。

```bash
set -euo pipefail
umask 077
S="$PWD"
PREV="$(cd ../p0-877-journal-straight-20270101 && pwd)"
T="$WORK/trial"
A="$MERGED/WindStars-Journal-Straight-20270101"
B="$T/WindStars-Solver-Window-20270101"
python3 -B "$S/build.py" "$BASE" "$KIT" "$T" "$MERGED"
for key in files source build launcher; do cmp "$T/$key.json" "$S/$key.json"; done
cmp "$T/production/manifest.json" "$S/manifest.json"
node "$A/play.mjs" --verify
node "$B/play.mjs" --verify
python3 -B "$S/source.py" apply "$MERGED/source/coach" "$WORK/fwd"
python3 -B "$S/source.py" reverse "$T/source/coach" "$WORK/rev"
diff -rq --exclude=node_modules "$WORK/fwd" "$T/source/coach"
diff -rq --exclude=node_modules "$WORK/rev" "$MERGED/source/coach"
```

构建入口对 3,234 项依赖、工具和关键源清单、原 121 个运行文件、30 项存储检查和 6 项读取前拒绝进行验证。两个运行目录及反向源码均逐文件对照。101 个 Web 文件中 82 个路径和字节相同，17 个只有生成文件名引用变化，另两个分别包含区域控制器和原封闭区所有者的接线。对照只规范化实际生成并能一一对应的 JS 文件名。[文件对照](web-diff.json) · [文件清单](files.json)

## 在原生宿主复核

使用 [ef66836 的 CPU 宿主](../p0-877-journal-straight-20270101/REPLAY.zh-CN.md)及其指定的 HELPERS 和 OLD。HELPERS 中 env.mjs 与 lists.mjs 均在脚本内固定 SHA-256。OLD/route1 是 [4208958](../p0-876-terrain-solver-20270101/REPLAY.zh-CN.md) 已授权的私有原生观察资料，仅用于测量结束后的静态对照及历史物理快照。原始模型、地图、私有存档、完整安装目录及快照均不提交。没有这些输入时只做上面的只读复核。

```bash
CASE="$WORK/observations"
mkdir "$CASE"
export HOME="$CASE" TMPDIR="$CASE" NODE_PATH="$BASE/node_modules" LANG=C.UTF-8
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
THREE="$BASE/node_modules/three"
R="$BASE/node_modules/@dimforge/rapier3d-compat/rapier.es.js"
python3 -B "$PREV/dom.py" "$A/web/index.html" "$CASE/dom.json"
node "$S/binding.mjs" "$R" "$CASE/binding.json"
node "$S/edge.mjs" "$T/source/coach" "$CASE/edge.json"
cmp "$S/edge.json" "$CASE/edge.json"
cmp "$S/binding.json" "$CASE/binding.json"
# 只有需要检查旧物理快照时才单独执行
node --max-old-space-size=2200 --v8-pool-size=1 "$S/immutable.mjs" "$R" "$OLD/route1" "$CASE/static.json"
for tag in A1 B A2; do
  APP="$A"
  EX=""
  if [ "$tag" = B ]; then APP="$B"; EX="$S/probe.mjs"; fi
  mkdir "$CASE/$tag"
  node --max-old-space-size=3200 --v8-pool-size=1 "$S/travel.mjs" "$CASE" "$THREE" "$HELPERS" "$CASE/$tag" "$APP" "$tag" "$OLD/route1" "$EX"
done
mkdir "$CASE/station"
node --max-old-space-size=3200 --v8-pool-size=1 "$S/station.mjs" "$CASE" "$THREE" "$HELPERS" "$CASE/station" "$B" B
mkdir "$CASE/pair"
cp "$CASE/dom.json" "$CASE/pair/dom.json"
node --v8-pool-size=1 "$S/paired.mjs" "$CASE/pair" "$THREE" "$HELPERS" "$A" "$B"
```

这里的 B 直接使用更正后的反例。原测 B 在计时和清单写完后，因多命中触发了原生完整恢复，旧脚本仍断言目标在关闭状态而失败。该脚本 [guards.mjs](guards.mjs) 只为保留历史。B2 的 probe.mjs 在同一组多命中后重新定位到下一次真实关闭窗口，再测两个不同的直接访问。程序文件不变，不能用 B2 替换或丢掉 B 的计时。archive.py 是当次导出工具，读取完整 A1、B、A2、B2、station、pair 记录及上次的 station.json，要求原目录结构和全新证据目录。日常复核无须再次生成这四组记录。

- 原始时间的最后两列依次是墙钟 ms、线程 CPU ms。steps 为 simulate(step) 内部时间。solves 另含求解步号和目标屏蔽数，计时仅原生 PhysicsPipeline.step。callbacks 为调用原 rAF 驱动至同步返回，不含人工切换等待。地方菜单点击触发的两次额外求解有单独记录，不在普通回调计时中。站台原记录的 calls 与 duration 单位为微秒，列顺序为线程 CPU、墙钟。
- 冷启主对比取 A1、B、A2。B2 单列。summary.json 的 cold.meanPct 取两次 B 均值对两次 A 均值，firstBvsBracketPct 取首次 B 对前后 A 的均值。common 是已说明的常规窗口，all 保留所有已记录阶段。
- [站台写入](station-write.json)每行依次为累计求解步、目标屏蔽数、当前物理关闭数、累计关写、开写、整批恢复、借用中例外读取、范围唤醒和直接唤醒。完整世界对照使用匿名 v2 合成站台落点，原 877 站台计时来自独立的上次运行，未并入本次 A/B/A。启动和主循环的 CPU 宿主跳过光栅，但保留真实控制、生成、物理及渲染列表。
- [压缩记录校验](compressed.json)给出解码后的源字节长度和摘要。格式是 gzip 后 Base64，verify.py 在内存中解压。上次站台原始文件与 ef66836 完全相同。所有数字仅对应所列样本。
