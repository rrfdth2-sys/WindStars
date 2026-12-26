# 复核和私有重建

## 无游戏文件时

在本目录执行 `python3 -B audit.py`，使用 Python 3.12 标准库即可。默认读取同一提交下的 [69 站台基准](../69-r8/station.json)。分目录检出时将 `CHECKS69` 指向含相同摘要的 69-r8 目录。校验清单只覆盖本目录，摘要不能代替来源验证。以 GitHub 的固定提交作为来源。输出的 HOLD 表示性能结论，脚本本身应以 0 退出。

`geometry.py` 重算路线、接触和落地，`timing.py native` 与 `timing.py web` 分别重算三轮与入口。`sensitivity.py` 比较原始相邻进程 A1/B1 和 A2/B2、去掉每一整轮的汇总以及线性分位数。CSV 的时间列以微秒计，轨迹为相对起点的微米整数，射线与扫掠结果为纳米整数。留空代表该点未命中或没有额外诊断采样。原始位置、完整姿态、存档、私有资源和游戏安装不随这些文件提供。公开复算可比较已记录的摘要，重算摘要本身需要私有输入。

## 持有原输入时

采用 Linux、Node 24.24.0、Python 3.12.16、Git 2.56.1 和原有的构建依赖。以下为 Bash 命令。各变量都使用绝对路径，所有输出目录都必须是新目录。优先在与基准相同的临时文件系统中新建隔离工作区。脚本仅为将要修改的两个文件建立独立副本，其余文件复用原有只读内容。不要在生成树上原地编辑硬链接。

|变量|已有输入|
|---|---|
|`BASE69`、`STAGE69`|完整 69 ON 的实建工作目录及含完整包、启动脚本和验证信息的暂存根|
|`CHECKS57`、`CHECKS69`|原 57 统一构建检查目录及本仓库的 69-r8 目录|
|`REC`、`SEED`|原恢复资料目录和原合成起点文件|
|`DRIVERS`|此前 70 计时使用的未加候选行为的 A 组驱动父目录，含 `1-grass-A1`、`1-lower-A1`。只用校验过的 `yard.mjs`、`host.ts` 和地下合成输入|
|`NATIVE65`|含原 65-ride 合成站台起点的目录，只有摘要固定的副本可用|
|`CHROME`|原离线 Chromium 158.0.8127.0 二进制|
|`NEW`|新建在所有输入目录之外的工作区路径|

旧测试驱动内部仍带历史版本说明。应用实际载入的源码、主程序、Web 清单、严格客车标记和步进摘要均重新核对。使用原始 69 ON 应用树。无 70 的附加停用逻辑。原生检查与浏览器检查分开运行即可，计时会受云主机负荷影响。

```bash
set -euo pipefail
umask 077
mkdir "$NEW"
node build.mjs "$CHECKS57" "$BASE69" "$REC" "$NEW/final" on
node build.mjs "$CHECKS57" "$BASE69" "$REC" "$NEW/off" off
python3 stage.py "$STAGE69" "$NEW/final" "$NEW/release"
A="$STAGE69/WindStars-R8-69"
B="$NEW/release/WindStars-R8-74"
node "$A/play.mjs" --verify
node "$B/play.mjs" --verify

for arm in A B; do
  work="$BASE69"
  survey=scanA
  if [[ "$arm" = B ]]; then work="$NEW/final"; survey=scanFinal; fi
  args=("$CHECKS57" "$DRIVERS" "$work" "$REC" "$SEED")
  node replay.mjs "$arm" survey "${args[@]}" "$NEW/$survey"
  node probe.mjs "$arm" deck "${args[@]}" "$NEW/d$arm"
  node probe.mjs "$arm" wall "${args[@]}" "$NEW/w$arm"
  node probe.mjs "$arm" recover "${args[@]}" "$NEW/r$arm"
done
python3 inventory.py "$BASE69" "$NEW/final" "$NEW/scanA" "$NEW/scanFinal" > "$NEW/inventory.json"
taskset -c 6-7 bash abba.sh "$CHECKS57" "$DRIVERS" "$BASE69" "$NEW/final" "$REC" "$SEED" "$NEW/rounds" | tee "$NEW/order.txt"

for item in A1 B1 B2 A2; do
  pack="$A"
  if [[ "$item" = B* ]]; then pack="$B"; fi
  node entry.mjs "$item" "$pack" "$NEW/entry-$item" "$CHROME"
done
CHROMIUM_BIN="$CHROME" node boarding.mjs "$CHECKS69" "$B" "$NATIVE65" "$NEW/boarding"

out="$NEW/public"
mkdir "$out"
for mode in geometry native web boarding; do
  CHECKS69="$CHECKS69" python3 export.py "$mode" "$NEW" "$out"
done
cp geometry.py timing.py sensitivity.py "$out/"
cp "$NEW/final/verification.json" "$out/on.json"
cp "$NEW/off/verification.json" "$out/off.json"
cp "$NEW/inventory.json" "$NEW/order.txt" "$out/"
python3 -B "$out/geometry.py" > "$out/field.json"
python3 -B "$out/timing.py" native > "$out/native-summary.json"
python3 -B "$out/timing.py" web > "$out/web-summary.json"
python3 -B "$out/sensitivity.py" > "$out/sensitivity.json"
```

`on` 需显式启用 74。单独缺少该开关时不向挂载器传入合并清单。为使产物也逐字节恢复，`off` 在构建之前逆向撤销两文件补丁。仅关闭开关但保留源码的 `gate-only` 不是本次使用的回退方式。新运行不能覆盖本次的文件、顺序与校验清单。公开前还应检查导出内容，禁止上传工作目录、私有驱动输入、个人档、签名或游戏包。
