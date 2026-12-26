# R8-76 复验

## 公开记录

在本目录用 Node 24.24.0 运行 `node audit.mjs`。只读本目录标准库脚本和证据，可复算逐步与逐帧统计、核对补丁哈希、接触和故障摘要、逐步归因总数及回退结果。P95 采用排序后第 ceil(0.95 × N) 项。序列计时列为整数微秒，汇总单位为毫秒。首对记录是阶段留档。此操作不启动游戏。

## 有授权的独立复跑

以下参数均使用绝对路径。需自备同一已核验的私有输入和依赖，公开分支不含游戏、存档、运行时或浏览器。T 为本目录，K 为 57 的 r8-unified-20261226，H 为 72-r8，K69 为 69-r8。仅使用 72 的测试驱动。B 为 69 已构建工作树根，BASE69 为其带 play.mjs 的原始运行目录，R 和 SEED 为 54 的恢复输入与合成种子。N65 为 65 原生测试目录，N67 为 67 封存驱动。ARCHIVED73_A 为 73 原版 69 的 webA/run/station.json，完整哈希已锁在 measure.mjs。导出 CHROMIUM_BIN 指向同版 Chromium。OUT 为同文件系统新建的空私有目录，供硬链接和独立构建使用。不要就地修改硬链接。哈希或版本不符即停止。以下命令使用 Bash。

```bash
set -eu
umask 077
cd "$OUT"
for mode in on off; do
  node "$T/build.mjs" "$K" "$B" "$R" "$OUT/$mode" "$mode"
done
node "$T/stage.mjs" "$BASE69" "$OUT/on" "$OUT/stage"
native76() {
  local src="$B/coach"
  if [ "$1" = B ]; then src="$OUT/on/coach"; fi
  node "$T/native.mjs" "$1" "$2" "$H" "$K" "$N67" "$B" "$src" "$R" "$SEED" "$OUT/$3"
}
for id in A1 B1 B2 A2; do native76 "${id:0:1}" timed "$id"; done
native76 A probe probeA
for arm in A B; do
  native76 "$arm" oracle "oracle$arm"
  native76 "$arm" attribution "attr$arm"
  native76 "$arm" fault "hazard$arm"
done
for id in Afirst Bfull Bsecond Alast; do
  arm="${id:0:1}"
  root="$BASE69"
  file=short
  if [ "$arm" = B ]; then root="$OUT/stage/WindStars-R8-76"; fi
  if [ "$id" = Bfull ]; then file=web; fi
  node "$T/$file.mjs" "$arm" "$H" "$K69" "$root" "$N65" "$OUT/web$id"
done
mkdir "$OUT/export"
for part in native diagnostic web; do
  node "$T/measure.mjs" "$part" "$OUT" "$OUT/export" "$ARCHIVED73_A"
done
node "$T/audit.mjs"
```

原云环境按可用核心分配构建、原生与浏览器进程，存在其他负载。复跑应保持同一组内的核心分配、浏览器、时钟和输入不变。比较 export 中的状态、计数与相交顺序，时间随机器变化。最后的 audit.mjs 校验本目录归档。原始 OUT 仅限本地。归档的游戏差异只有 occupancy-on-69.patch，撤回时直接继续使用 69。off 在独立副本逆向验证，无需操作用户目录。
