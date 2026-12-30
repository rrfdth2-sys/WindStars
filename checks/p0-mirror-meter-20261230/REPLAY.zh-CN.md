# 复验与兼容性

## 只读复算

在本目录执行 `python3 -B verify.py`。脚本只用 Python 标准库，核查 SHA-256、三份逐行对照、录制时序、QA 结果和判定。执行 `python3 -B verify.py --table` 可把统计表重新输出到标准输出。执行 `python3 -B negative.py` 在内存中构造十个反例，覆盖步数、查询、状态摘要、GC 重叠、相邻开始间隔、上一帧耗时、求解调用数、停录历史、交付一致性和晋级判定，检查全部被拒绝。原始墙钟每次有波动，归档数值校验只适用于本批观测。

- [plain.csv](plain.csv) 与 [cave.csv](cave.csv) 的 `a1、b、a2` 是三个工作区独立启动的原版、单行候选、回切原版。[repeat.csv](repeat.csv) 的 `b1、a3、b2` 是另外三次只测草原的反向交错复核。
- `i=-32…-1` 为传送后单列的落稳回调，`i=0…127` 为测量回调。每 64 个重复一组，前 32 个三步，后 32 个六步。每 32 个中先静止 16 个，再往返转镜 16 个。横向偏移 `x` 仅为输入像素，不含世界坐标。落稳时先偏移至 16 像素，转镜时每次增减 6 像素，最远为 64 像素。
- `step0/step1` 为回调前后独立的封闭单元步数，`fixed` 为外层计算的模拟函数调用数，`solves` 为实际步数差。每行都检查双挡架、回退标记和角色状态，失败会中止。公开 `state16` 只给出摘要前缀，归档前已逐行对齐全部 64 位十六进制摘要。
- 时间列以整数微秒记录，分位数取最近秩。CPU 总量由逐行取整值相加。`simUs` 从诊断仪 simBegin 后至 simEnd 后，用外部线程时钟计量。`wallUs` 覆盖同一回调。`nextStartGapUs` 是本行开始到下一行开始，包含两次回调之间的宿主检查，最后一行留空。按当前行所属分组汇总。未录制性能不使用 `__p0Frames55`。只有复核组含 `gcOverlapUs`，按 Node 观察器提供的 GC 时间区间和回调区间的交集求和。
- [recording.csv](recording.csv) 单列 B 正式录制的 189 行。`rafUs` 是进入当前回调时已过去的间隔，`previousFrameUs` 来自前一行，`previousOuterUs` 来自实际前一回调，首行可取得外层基准回调。当前 `frameUs`、`simUs` 发生在该间隔之后。正式录制原文只留在本地临时目录，校验了摘要、状态、字段、原始字节数和全文哈希。
- [summary.csv](summary.csv) 中 `all` 只含非负序号。静止、转镜、三步、六步和转镜分步数是同一批数据的不同切分，请勿相加。表中 100 分位是最大值。各区域都有完整的预热和测量数据，没有去掉慢样本。

## QA 必须在导航前选择

原交付 A 继续按旧约定采集。单行 B 在未录制时停采，不能直接交给依赖历史的自动化。已查到既有区域、缓冲区和车辆脚本分别使用末行、全环和序号增量读取。需要保留这些行为时可继续用原 A。若在隔离副本验证可选 Q，先应用 [B](../p0-mirror-webview-20261230/capture-only.patch)，再应用 [Q](qa-on-request.patch)。二者均未进入发行包。

Q 仅在构造诊断仪时读取一次布尔值 `__WS_QA_HISTORY55`，将画布上的只读 `__p0HistoryMode55` 设为 `continuous` 或 `record-only`。默认不采集未录制行，不加定时器或新的 RAF。Q 仍多一个启动检查和一个布尔条件，性能对照限定为未经扩展的 B。启用连续历史也会恢复相应采样工作。现有 512 行环形上限、增量读取、用户录制状态和地图中断语义不变。

在 Q 的独立测试上下文中，以下两步分别放在原导航前和原世界就绪且至少两次正常回调后。只在通过预检后运行旧读取器。不要用空数组替代缺失的历史。

```js
import {requestQA55, requireContinuous55} from './qa-init.mjs'
await context.addInitScript(requestQA55)
// Run the existing navigation and wait for ordinary callbacks here.
const lastSerial = await page.evaluate(requireContinuous55)
```

需要记录前置历史的脚本首次按原方式读取即可，勿把 `lastSerial` 当成第一批数据的起点。迟到请求、缺少连续模式和空历史触发明确异常。布尔假、字符串真和缺省均使用录制模式。已在原生完整世界、真实 Rapier 的轻量单元和 TypeScript strict 模式验证。自动化预检运行于隔离 JS 上下文，浏览器链路未执行。已有自动化和原安装没有改动。

## 私有输入复现

使用同版 Linux、Node 24、Python 3.11 以上、gcc、Git、Java、Android Build Tools 35 和工程原依赖。需要已授权的原始私有目录。所有路径使用绝对路径。

- HERE 是本目录。ANDROID 和 PREV 分别是同分支相邻的 `k-mirror-perf-android-20261230` 与 `p0-mirror-webview-20261230` 核查目录。
- MOBILE 是交付版 mobile 工作区，含原 coach、已验证 web1、签名交付回读和[原菜单宿主](../k-mirror-perf-android-20261230/REPLAY.zh-CN.md)。INPUTS 是同次构建的地形和物种输入，TOOLS 是 Android 验包工具目录。OUT 为不存在的新建私有目录。
- [thread.c](thread.c) 与 [90ccaa86 的线程时钟](https://github.com/rrfdth2-sys/WindStars/blob/90ccaa86/checks/p0-mirror-tiles-20261230/thread.c) 逐字节相同，只读取调用线程的 CPU 时钟。准备脚本校验原始树、菜单宿主、开关、资源和一行差分，并检查重复应用拒绝、反向恢复、重新应用。差分只写入 OUT 的单文件副本。Vite 仅向该计量器模块返回副本文本。
- `native.ts.in` 和 `qa-scene.ts.in` 是模板。准备脚本从本机已核对的原版提取控制、镜头、菜单、地图暂停、固定步和环境更新片段。模板、原文插入结果及展开后的完整脚本分开保存，完整脚本不公开。归档前重组 A、B、Q 和附带观察器的三份复核宿主，逐字节匹配实际运行脚本。

```sh
set -eu
umask 077
mkdir "$OUT" "$OUT/start" "$OUT/end" "$OUT/numbers"
python3 -B "$PREV/audit.py" "$MOBILE" "$ANDROID" "$TOOLS" "$OUT/start"
run_meter_arm() {
  label=$1
  mode=$2
  file=host.mjs
  priority=12
  dest="$OUT/$label"
  python3 -B "$HERE/prepare.py" "$MOBILE" "$INPUTS" "$ANDROID" "$HERE" "$PREV" "$dest" "$mode"
  case "$label" in
    b1|a3|b2)
      python3 -B "$HERE/confirm.py" "$dest"
      file=confirm.mjs
      priority=18
    ;;
  esac
  (
    cd "$MOBILE/coach"
    nice -n "$priority" ionice -c3 taskset -c 1,2 env HOME="$dest" GOMAXPROCS=1 UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 NODE_ENV=production node --v8-pool-size=1 "$dest/$file" "$dest"
  )
}
run_meter_arm a1 A
run_meter_arm b B
run_meter_arm a2 A
run_meter_arm qa Q
run_meter_arm b1 B
run_meter_arm a3 A
run_meter_arm b2 B
node "$HERE/qa-check.mjs" "$MOBILE/coach" "$OUT/qa" > "$OUT/numbers/qa-test.json"
python3 -B "$PREV/audit.py" "$MOBILE" "$ANDROID" "$TOOLS" "$OUT/end"
python3 -B "$HERE/reduce.py" "$OUT" "$PREV" "$OUT/numbers" --native-only
cp "$HERE/verify.py" "$OUT/numbers/"
python3 -B "$OUT/numbers/verify.py" --table > "$OUT/numbers/summary.csv"
```

本次实际 Web 入口在 QA 后、草原复核前仅尝试一次。使用现有共享锁 `/tmp/windstars-render-serial.lock` 和 `flock -n -E 73`，返回 73 后结束。没有拿锁、创建浏览器或移动任何应用。[web.mjs](web.mjs) 仅通过语法检查，未得到运行验证。归档时未传 `--native-only`，归档工具会校验本次退出码、空运行日志及不存在页面观测文件。上面的离线复现不申请浏览器锁，也不伪造锁状态。

首个适配草稿漏接角色光效变量，在进入首个计时序列前报错。修正为原版取值后，所有正式序列从头运行。额外的 QA 单元首次使用包的 CommonJS 入口时加载失败，已改用宿主相同的 ES 模块入口并全部通过。上述两次装配错误均未生成部分成绩。所有验证只使用新建内存资料，未接触用户档案。回退时直接不应用隔离差分即可。
