# 73 复核方法

只看已归档数据，在本目录运行 `node audit.mjs`。使用 Node 24 和标准库。脚本复算归档的 4 段原生 192 步序列、2 段 Web 32 帧序列，并校验汇总、命中、门槛、座位、缓冲挡架、故障和回退的断言。它不会凭摘要重新生成碰撞结果。复跑实景需要下列私有材料，切勿上传。

## 输入

- `D` 为本目录，`K` 为已封存的 57 统一构建检查脚本，`H` 为 [72 的检查目录](https://github.com/rrfdth2-sys/WindStars/tree/e3e120af902049332530a800626d1f67506d2763/checks/p0-local-20261224/72-r8)，`K69` 为 [69 的检查目录](https://github.com/rrfdth2-sys/WindStars/tree/f9ce431b961a466cb44cfa655973a391966fcc55/checks/p0-local-20261224/69-r8)。
- `B` 为 69 的 on 工作树，含真实 coach、web-coach、清单和构建脚本。`BASE69` 为本机已验证的 WindStars-R8-69 运行目录，父目录保留 package-proof.json。`R`、`SEED` 为 54 原恢复目录和合成测试输入。`N65`、`N67` 分别为已封存的 65 原生测试目录和 67 seal 驱动目录。
- `TRIP72` 为已验证的 72 on3 工作树，`REFERENCE72` 为 72 原生完整去回 test3 的 private.json。只在 C 组读取。主对照 A 和 B 不含 72 游戏代码。
- 所有变量取绝对路径。设置 `CHROMIUM_BIN` 指向原离线 Chromium。使用同卷、非 Git 工作区、独立且全新的 `OUT` 父目录。脚本拒绝覆盖。构建会硬链接不变输入，补丁目标单独复制，依赖沿用原只读链接。不要在复用目录中安装依赖或编辑共享文件。

## 构建与定时

```bash
set -eu
umask 077
mkdir "$OUT"
node "$D/build.mjs" "$K" "$B" "$R" "$OUT/on" on
node "$D/build.mjs" "$K" "$B" "$R" "$OUT/off" off
node "$D/stage.mjs" "$BASE69" "$OUT/on" "$OUT/stage"

run_native() {
  node "$D/native.mjs" "$1" "$2" "$H" "$K" "$N67" "$B" "$3" "$R" "$SEED" "$OUT/$4"
}
node "$H/native.mjs" A brake "$K" "$N67" "$B" "$B/coach" "$R" "$SEED" "$OUT/A1"
run_native B brake "$OUT/on/coach" B1
run_native B brake "$OUT/on/coach" B2
run_native A brake "$B/coach" A2
node "$D/measure.mjs" native "$OUT" "$OUT/native-ABBA.json"
```

原测用同一摘要的独立 73 源副本定时，随后复建 Web 和逆向撤销。上面先构建可省去该副本。A1 直接调用 72 存档的 A 驱动，A2 显式关闭 73，两个 A 的游戏源码都是原 69。计时保留原有求解、查询及帧计数器。诊断插桩不在这四次内。新机器的时间会变，比较序列和计数时不要固定旧毫秒数。

## 单独验证

```bash
mkdir "$OUT/probe"
run_native A probe "$B/coach" probe-run 2>"$OUT/probe/log"
node "$D/measure.mjs" profile "$OUT" "$OUT/profile.json"
run_native A shadow "$B/coach" shadowA
run_native B shadow "$OUT/on/coach" shadowB

mkdir "$OUT/over"
cp -a "$TRIP72/coach" "$OUT/over/coach"
git -C "$OUT/over/coach" apply --check "$D/east-on-69.patch"
git -C "$OUT/over/coach" apply "$D/east-on-69.patch"
run_native C trip "$OUT/over/coach" route
run_native C fault "$OUT/over/coach" fault
node "$D/measure.mjs" diagnostics "$OUT" "$OUT/diagnostics.json" "$REFERENCE72"

export CHROMIUM_BIN
node "$D/web.mjs" A "$H" "$K69" "$BASE69" "$N65" "$OUT/webA"
node "$D/web.mjs" B "$H" "$K69" "$OUT/stage/WindStars-R8-73" "$N65" "$OUT/webB"
node "$D/measure.mjs" web "$OUT" "$OUT/web.json"
```

生产 Web 只从真实 play.mjs 起本地服务。合成站台起点、座位和点击沿用已封存驱动。两次 Web 顺序进行。归档测量时另有低优先级、单核的正确性检查与其重叠，云端负载可变。复测宜让 Web 独占机器。严禁把私有完整记录、场景、坐标、旧键内容、存档、依赖、临时启动器或二进制放进版本库。未生成发布包。
