# 低站乘降复核

## 离线

在当前证据目录执行 `python3 -B audit.py`。请保留断言，使用 Python 3.12。脚本分别验证完整步骤 SHA-256、各事件的记录前缀、控制输入、实时车体、闸门、路权、乘客状态、升降机快照写入次数及 Web 可信触摸。单独的 tap、edge、recheck 三组记录不计入主步骤。

`steps-*.jsonl.xz` 按序解压，合并后共 6,269 步。`stick-*.jsonl.xz` 为摇杆记录，`keys.jsonl` 为键盘记录，`events.jsonl` 包含按钮。时间以 1/60 秒固定步计，不代表渲染帧。原生宿主中 save 只计请求次数。实际位置写入由 Web 独立验证。

## 使用授权私有输入重放

安装条件沿用 [1135789](../k-mirror-high-return-20261230/REPLAY.zh-CN.md)。Node 24.24.0、TypeScript 5.9.3、Three 0.180.0、Rapier 0.17.3、Vite 6.4.6。工件全部留在全新私有输出目录，勿上传合成档、宿主、浏览器档案、私有资源或完整源码。

- `HERE` 为当前目录。`HIGH` 为 1135789 的 checks/k-mirror-high-return-20261230，`PERF` 为 b1a71eb 的 checks/k-mirror-perf-android-20261230。两者均在此分支。
- `FOUR` 为 18fb2ae629ff6ad5d2290439dd1d649812dd09e1 的 checks/k-four-roundtrip-20261229。`INPUTS` 含该宿主校验过的地块与植被数据。
- `MOBILE` 含原诊断私包的 coach、web1、delivery、signed.json 等原有私有输入。所有路径使用绝对路径。`OUT` 为全新私有父目录。

```sh
set -eu
umask 077
mkdir "$OUT"
python3 -B "$HERE/sources.py" "$MOBILE" "$HIGH" "$PERF"
python3 -B "$HERE/low.py" "$HIGH" "$MOBILE" "$PERF" "$FOUR" "$INPUTS" "$OUT/station"
```

`low.py` 只在临时目录组合已校验的游戏输入和测试宿主。DOM 的 Proxy 转发全部原值并对 `m02LiftRide` 写入计数。角色位移使用原输入，未用内存设置车位或角色姿态。车站外沿使用 Space，主车由 W 和 S 驾驶，矿梯靠近后按 F 交互。主会话一次发出 76 条命令，包括等待、状态核对和终止。原程序在输入不满足条件时会停止当前批次。此记录没有追加命令或恢复过程。

如需重放独立的入口负例，下面前两项在原有测试断言处预期退出非零，分别是选点未站稳和单纯步行未上台。第三项独立检查同一地图点，并经地标按钮恢复。三项与主会话互不依赖。

```sh
python3 -B "$HERE/low.py" "$HIGH" "$MOBILE" "$PERF" "$FOUR" "$INPUTS" "$OUT/walk"
python3 -B "$HERE/low.py" "$HIGH" "$MOBILE" "$PERF" "$FOUR" "$INPUTS" "$OUT/tide"
python3 -B "$HERE/entry.py" "$HIGH" "$MOBILE" "$PERF" "$FOUR" "$INPUTS" "$OUT/entry"
```

可选的 Web 短验使用一次独立测试浏览器，`CHROMIUM` 为原环境的 Chromium 158。渲染锁忙或资源不足时返回 73 或 72，禁止等待或把未执行算成通过。脚本对 APK 和响应内容验摘要，只拦截本地资源请求并提供安装版本元数据。不运行 Android 原生桥。真实设置菜单选择的新档由同版 SaveBook 根据首次上台时站立位置另行导出，不包含车位，不导回 CPU 主会话。

```sh
python3 -B "$HERE/web.py" "$MOBILE" "$PERF" "$OUT/station" "$CHROMIUM" "$OUT/browser"
```

归档使用 `seal.py "$OUT" --web`，仅限在新建证据副本中操作。浏览器调度步号、文件摘要或 LevelDB 文件布局可能随新会话变化。已提交的 `audit.py` 与指标钉定原记录，勿将重跑结果覆盖在其上。回退只需停用该检查分支，已交付 APK 和游戏资源无须回滚。
