# 从生产入口复核触屏换乘

## 复核原始记录

在本目录执行，使用启用断言的 Python 3.12。无需游戏、网络、浏览器或档案。

~~~sh
sha256sum -c --quiet SHA256SUMS
python3 -B audit.py
~~~

`records-*.jsonl.gz` 按编号解压拼接，每个新渲染采样保留原 JSON 行和换行。事件 `touch-*.jsonl.gz` 的 num 为当时已收到的样本数，hash 是前 num 行的原始字节 SHA-256。每次复核重算这些摘要及控制事件、导航、车辆和存储条件。n 为最近一帧看到的求解步号，input.step 为事件处理时游戏直接报告的步号。界面回调之间可能有多次求解，因此终点表述为首次观察到。地图、设置对话框暂停模拟时，同一序号可以记录多个输入。

doc 1 为草原新资料与唯一一次文件选择。doc 2 从游戏执行「恢复并重启」后开始，所有联程判断只在该页完成。若存在 doc 3，它只复核浏览器普通刷新后的存储保护。禁止将刷新前后两段运动相加。启动器自行选择高画质及自动化文件选择器提交文件产生的非可信事件，与浏览器实际报告的可信触控分列。旧档键只读核对是否为空，不发布存档内容。拍屏只在私有目录核看，仓库保留摘要。

## 私有环境重新运行

需要 Node 24、原 Four 的 857 文件 coach 源树及其原依赖、完整原版包解压目录与原云端 Chromium。复建方式见 [Four](../k-127-four-20261228/REPLAY.zh-CN.md)。G 为 coach 路径，BOOT 含未修改的 play.mjs，CHROMIUM_BIN 指向匹配二进制，W 为新建在仓库外的空私有目录。均使用绝对路径。以下命令从本目录执行。原游戏树和包都只读复用。无需旧进度或真实玩家档案。

~~~sh
set -eu
umask 077
S="$PWD"
export CHROMIUM_BIN WS_OUT="$W/touch"
mkdir "$WS_OUT" "$W/evidence"
cd "$G"
node "$S/station.mjs" "$W"
cd "$BOOT"
node play.mjs --verify
cp "$S/orders.jsonl" "$WS_OUT/orders.jsonl"
flock /tmp/windstars-render-serial.lock nice -n 12 ionice -c 3 taskset -c 0-6 node --v8-pool-size=1 "$S/touch.mjs"
python3 -B "$S/seal.py" "$WS_OUT" "$W/evidence"
python3 -B "$W/evidence/audit.py" --write
python3 -B "$W/evidence/audit.py"
~~~

程序通过原包 openWorld 启动，使用离线正常游戏时钟。触屏为 Chromium 移动触摸模拟，横屏 740 × 360、DPR 1。运行脚本只在外部设置浏览器触控参数、监听真实 DOM 事件、读取页面原有观测值，按按钮实际位置和摇杆反馈操作。没有屏蔽渲染、改写帧循环、内部变量、车辆、存储或网页。命令记录里出现 step、steps 是等候游戏推进到下次采样。联程里程按原车累计轨程读取，步行距离用三维采样点连线计，升降另计。

站前唯一合成档由原 SaveBook 创建。站台来自原测量数据与 buildTransferSite，落脚点沿站台切线向车门移 1.98 米，高于台面 0.015 米。区域基准取 [已核对的出生读数](../k-four-roundtrip-20261229/complete.json) 扣除原 Adventure 的 0.058 米出生余量，仅用于普通存档相对坐标换算。没有读入该次游戏的任何历史状态。触摸「导入存档」后由浏览器文件选择器提交新档，网页解码并确认重启。离线生成时也通过 decodeSave 回读。只有游戏自身写本版的独立候选槽。

`orders.jsonl` 每行是一批输入意图，只有事件记录中的 start、done、input 和实际帧能证明行为。未完成的批次和未触发的分支不能算作成功。本次导入后 navigator.onLine 返回 true，原始离线检查触发 pause。第 2 批只在同一页开启采样，第 3 批触摸召唤客车。journey.mjs 只在宿主端读取原样保留的样本，以单独校验的画质和物理条件继续，不会设置浏览器网络、DOM、玩家或游戏状态。若重跑时首批导入后 offline 仍为 true，不要重复监听或点召唤。可仅让第 1 批执行 load 和 confirm，确认采样启动后跳过第 2 批的 watch，再按实际界面继续。若遇 pause，当前批后续动作会停止，下一批仍由同一页面接受。若原始记录尚无 finish，应在检验对应关卡后向运行中队列另起一行写入 `[["finish"]]` 以正常关闭。触摸时点、滚动和物理采样并非确定性回放，不要求重复运行的文件摘要相同。结束后仅选择脱敏分片、说明及外部复核工具，不提交站前档、浏览器资料目录、私有截屏或游戏包。
