# 小地图复验

## 核对已提交数据

在本目录运行，依赖同分支父提交 aac67d8 的 [原始记录和宿主](../p0-mobile-present-20261230/README.zh-CN.md)，无需应用私包。

~~~sh
sha256sum -c SHA256SUMS
python3 -B verify.py --check
~~~

- 使用 Python 3.11 以上标准库，保留断言。核对原 Web 和 T2 的 SHA-256，重算 3 轮输入、计数、分段加总、像素摘要、状态摘要和表内数字。汇总的分布数组依次为个数、合计、中位数、最近秩 P95、最大值。时间单位为微秒，CPU 由 Linux CLOCK_THREAD_CPUTIME_ID 读取，墙钟为 performance.now()。短区间两种时钟分辨率和读数时序不同，子段独立取整。
- profile.json / audit.json / control.json 为原始单行记录。每行有宿主负载、峰值 RSS、事件和每回调记录。事件中 pan-center 后三个值是拖动前、拖动后、回中的像素 SHA-256。回调中的 pixels 是 280 × 280 × 4 RGBA 的 SHA-256，state 为角色、铁路与主要 UI 值的 SHA-256。均在计时结束后读取。没有存储玩家档、资源文件或用户截图。
- segments 各项为线程 CPU、墙钟。setup 为层检查、清屏和坐标变换，base 为底图，settlements 为路径、聚落和附加结构，B 的 foundations 从中另计，transit 为其他交通线和站点，path 为导航和变换，rail 为铁路分派，atlas 为服务取值，project 为投影，stroke 为实际绘制函数，count 含记录及剩余分派，icons 为地标和目标，heading 为方向箭头和收尾。每个回调一次 Sd，拖动和回中触发的即时重绘在回调外。
- counts 的 11 项依次为服务数、按原层与分段 ID 去重后的段数和点数、输出网络段数和点数、输出站点数、输出车数、选路段数、输入站点数、输入车数、未冻结的 atlas 对象数。B 的 checks 记录区域与遮罩、地基有效性和同帧比对。off 判定用遮罩源包围范围与实时中心、缩放，边界外多留 2 像素，未影响绘制。sameDynamic 在铁路 UI 读数时序列化一次，和回调结束时小地图返回对象的同字段序列化比对，不能证明调用间不存在瞬态变化。checkCPU 已在 foundations 内，不能重复相加。
- 三轮所有帧均有 6 个实际求解步。steps 是累计值，delta、queries 和 indexes 从事件处理完成后至回调结束统计，菜单传送额外步不在差分内。allCPU / allWall 由原入口 ki 开始至下一次 RAF 请求前计量，不含跨帧等待。环境仍有并发与 JIT 波动。

## 复跑原包的方法

使用同一原私有 APK、Node 24.24.0、@napi-rs/canvas 0.1.100 和父阶段的[环境说明](../p0-mobile-present-20261230/REPLAY.zh-CN.md)。依赖须可从临时目录解析。使用独立临时目录，不向源树写入包内容。下方命令的 APK 变量为私有绝对路径。

~~~sh
set -eu
umask 077
HERE=$(pwd)
OLD=$HERE/../p0-mobile-present-20261230
OUT=$(mktemp -d)
python3 -B "$OLD/prepare.py" "$APK" "$OUT/original" >"$OUT/release.json"
cmp "$OLD/release.json" "$OUT/release.json"
cc -O2 -fPIC -shared -o "$OUT/thread.node" "$OLD/thread.c"
D=$OUT/checks
mkdir -p "$D/p0-mobile-present-20261230" "$D/A" "$D/B" "$OUT/profile" "$OUT/audit" "$OUT/control"
for f in host.mjs env.mjs taps.mjs fine.mjs
do
 cp "$OLD/$f" "$D/p0-mobile-present-20261230/"
done
cp runner.mjs trace.mjs probe.mjs "$D/A/"
cp runner.mjs trace.mjs probe.mjs audit.mjs "$D/B/"
(cd "$D/A" && git apply --no-index "$HERE/control.diff")
nice -n 8 taskset -c 8 node --v8-pool-size=1 "$D/A/runner.mjs" "$OUT" "$OUT/profile" profile
nice -n 8 taskset -c 8 node --v8-pool-size=1 "$D/B/runner.mjs" "$OUT" "$OUT/audit" audit
nice -n 8 taskset -c 8 node --v8-pool-size=1 "$D/A/runner.mjs" "$OUT" "$OUT/control" profile
cp verify.py "$D/B/"
cp "$OLD/web.ndjson" "$OLD/detail.csv" "$D/p0-mobile-present-20261230/"
for n in profile audit control
do
 test -s "$OUT/$n/trace.json"
 cp "$OUT/$n/trace.json" "$D/B/$n.json"
done
python3 -B "$D/B/verify.py" >"$OUT/new-summary.json"
~~~

control.diff 只还原 A1/A2 的计时工具，与产品无关，已验证能逐字节还原。runner.mjs 通过 Node 模块加载钩子定位上轮宿主的绝对 URL，保留其完整包内清单校验和原游戏回调。一次准备 A2 时使用了目录符号链接，Node 解析真实路径后走了旧宿主 24 回调路线，未产生 trace.json，已排除。改用字节一致的独立小脚本副本，按原顺序完成 29 个回调。启动时沿用上一轮依赖初始化弃用警告，资源缺失为零。原生键盘和触控为派发给真实处理器的合成输入，浏览器无需启动。结束进程即可停止观察，不需要回滚游戏或存档。
