# 80 复验

在此目录执行 `python3 -B audit.py`。只需 Python 3。脚本对 CSV 的每步计数、各窗口 P95、Web 帧与故障记录执行断言。输出 HOLD 为预期结果。用 `python3 -B audit.py --compute` 独立打印性能汇总。时间列为整数微秒，汇总表中的二元数组按均值、P95 排列，单位毫秒。P95 对该窗口内的原始样本按从小到大排序，取第 ceil(0.95 × n) 项。A、B 合并两次的原始样本，不平均分位值。

原生测试直接记录固定步墙钟和运行 JS 的线程 CPU 时间。query 为外层查询管线用时，inner 为内层世界步进，tree 为真实原生树更新计时。分项会嵌套。reads 记录十个世界查询接口的外层调用，normals 为其中 castRayAndGetNormal。trees 计入实际原生建树，逐步与 fullIndexes 增量交叉核对，排除初始化的一次。supports 和 bodies 是原控制器轮轨和车体核验次数，analytic 是其中以几何判定的轮轨次数。按钮回调期间的查询和建树计入下一行计数，固定步墙钟与 CPU 自步进开始。Web 的 callback 为原帧记录的回调耗时，不是线程 CPU。relative_step 以按发车时的固定步号为零。Web 原始记录的 trees、supports、bodies、analytic 用累计值，跨帧取差，reads 为每帧值，RAF 间隔首项没有上帧可比。

## 持有私有输入时

使用 Node 24.24、Python 3.12、Git 与原锁定依赖。D 为本目录，T 为新建私有临时目录，与原始工作目录在同一文件系统。所有路径用绝对路径。B 为原 69 的 on，V 为原 69 的已验证启动包根目录。R 为 [69 工具](https://github.com/rrfdth2-sys/WindStars/tree/f9ce431b961a466cb44cfa655973a391966fcc55/checks/p0-local-20261224/69-r8)，K 为 [57 统一构建](https://github.com/rrfdth2-sys/WindStars/tree/c7732ae0147cc84b1a3a935c0deabf012fc68991/checks/r8-unified-20261226)，H 为 [72 检查目录](https://github.com/rrfdth2-sys/WindStars/tree/e3e120af902049332530a800626d1f67506d2763/checks/p0-local-20261224/72-r8)，只读取 web.mjs 作为界面测试驱动。N65、N67 分别为 65 的 native 和 67 的 seal。REC、SEED 为原恢复资料和合成起点，CHROMIUM_BIN 为可运行的本地 Chromium。不要改动硬链接。构建工具目录和输出目录分开。

```bash
set -eu
umask 077
export N65 B CHROMIUM_BIN
mkdir "$T" "$T/out"
for mode in on off; do
  node "$D/build.mjs" "$K" "$B" "$REC" "$T/$mode" "$mode"
  cp "$T/$mode/verification.json" "$T/out/$mode.json"
done
python3 -B "$D/stage.py" "$V/.." "$T/on" "$T/stage"
for id in A1 B1 B2 A2 Bexit; do
  arm=${id:0:1}
  root="$B"
  mode=brake
  if [ "$arm" = B ]; then root="$T/on"; fi
  if [ "$id" = Bexit ]; then mode=exit; fi
  echo "$id start $(date -u +%FT%TZ)" >> "$T/order.log"
  taskset -c 6,7 node "$D/native.mjs" "$arm" "$mode" "$K" "$N67" "$root" "$root/coach" "$REC" "$SEED" "$T/$id"
  echo "$id done $(date -u +%FT%TZ)" >> "$T/order.log"
done
for arm in A B; do
  pack="$V"
  if [ "$arm" = B ]; then pack="$T/stage/WindStars-R8-80"; fi
  taskset -c 0-5 node "$D/web.mjs" "$arm" "$H" "$R" "$pack" "$N65" "$T/web$arm"
done
for kind in missing resize obstacle shadow identity; do
  PROBE80="$kind" taskset -c 8 node "$D/native.mjs" B brake "$K" "$N67" "$T/on" "$T/on/coach" "$REC" "$SEED" "$T/$kind"
done
python3 -B "$D/export.py" "$T" "$T/out"
cp "$D/audit.py" "$D/head-on-69.patch" "$T/out/"
python3 -B "$T/out/audit.py" --compute > "$T/out/results.json"
python3 -B "$T/out/audit.py"
```

上述脚本严格串行便于复验。归档的原生 ABBA 四次之间没有重叠，Web A 与 B 也没有相互重叠。Web 和原生使用不同逻辑核，同一主机上两类测试有重叠。各组受主机负载影响。仅交付白名单导出的相对里程、逐步或逐帧时间、计数与摘要。原始游戏目录、角色坐标、合成存档、浏览器资料、签名与构建包不进入仓库。

