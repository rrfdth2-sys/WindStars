# R8-77 复算与私有重跑

在本目录用 Node 24 运行 `node audit.mjs` 即可离线重算三个 CSV 的全部统计，校验增量散列、恢复计数和已公开的安全摘要。原始轨迹及可用存档未公开，摘要核对不能替代运行。私有导出已在第二个空目录重复生成，逐字节核对通过。

| 文件 | 行首 | 后续四组列均依次 A1、Bfirst、Bsecond、A2 |
|---|---|---|
| [native.csv](native.csv) / [汇总](native.json) | 长测步 687–1377 | 求解、全树、查询、两刚体位姿写、进程 CPU、模拟墙钟、建树耗时 |
| [matched.csv](matched.csv) / [汇总](matched.json) | 串行步 25–156 | 同上，四次独立启动，各自固定在核 6、7，无并行浏览器或其他本试验进程 |
| [web.csv](web.csv) / [汇总](web.json) | 召车后帧 2–21 | 求解、全树差、查询、帧回调、下一 RAF 间隔、模拟、求解耗时 |

CSV 无表头，每行 29 个整数。时间为微秒，JSON 为毫秒。P95 取升序第 ceil(0.95 × n) 项。Web 使用前一帧的累计值求差和后一帧的间隔，故边界各留一帧。Bfirst 采到 23 帧，只比较共同的前 22 帧。原生进程 CPU 可包含并行线程。计数拦截 Rapier 原始位置、旋转及启停入口，仅记已取得句柄的两节车体。测试用安全探针与计时分开。早期宽余量探针因相邻固定部件未进入动画，未列为最终 B。最终两次 A 的测试散列一致，两个 B 亦一致。

## 本人环境

使用绝对路径及全新同盘私有目录 W。T 为本目录，T76 为 9b8a11f977fd9482c053d148a1fc678e7962b4ad 的 76-r8。H 为 72-r8 测试驱动，K69 为 69-r8，K 为 R8-57 的 r8-unified-20261226，R 和 SEED 为原受控恢复目录与合成起点。B 为稳定 69 的 on 工作目录，BASE69 为原 WindStars-R8-69 启动目录，N67 为 seal，N65 为 native。需原有锁定依赖、Chromium 与 Linux 环境。prepare 只适配已校验的构建与入口测试脚本。原游戏只应用本目录一份补丁。硬链接共享不变项，禁止就地改写。CPU 亲和性按复验主机调整。

```bash
set -eu
umask 077
cd "$W"
node "$T/prepare.mjs" "$T76" "$W/driver"
for mode in on off; do
  node "$W/driver/build.mjs" "$K" "$B" "$R" "$W/$mode" "$mode"
done
node "$W/driver/stage.mjs" "$BASE69" "$W/on" "$W/stage"
run77() {
  local src="$B/coach"
  if [ "$1" = B ]; then src="$W/on/coach"; fi
  taskset -c 6,7 node "$T/native.mjs" "$1" "$2" "$H" "$K" "$N67" "$B" "$src" "$R" "$SEED" "$W/$3"
}
for id in A1 Bfirst Bsecond A2; do run77 "${id:0:1}" timed "$id"; done
for id in A1 Bfirst Bsecond A2; do
  root="$BASE69"
  if [ "${id:0:1}" = B ]; then root="$W/stage/WindStars-R8-77"; fi
  taskset -c 0-4 node "$W/driver/short.mjs" "${id:0:1}" "$H" "$K69" "$root" "$N65" "$W/web$id"
done
for id in pointA pointB hazardA hazardB nearB unknownB pinB faultB stopB; do
  run77 "${id: -1}" "${id:0:-1}" "$id"
done
for id in A1 Bfirst Bsecond A2; do run77 "${id:0:1}" matched "short$id"; done
mkdir "$W/export"
node "$T/measure.mjs" "$W" "$W/export" native safety web matched
node "$T/cost.mjs" "$W" "$W/export"
```

重跑建议各组串行，计时会随负载变化。短测和安全复用首趟 A1 的已校验站台合成状态，不跳过原召车按钮或控制器。安全驱动在测试夹具中插入故障，不进入生产构建。停用试验时使用原 69 或反向构建的 off，直接关标志不等于已验证的逐字节回退。
