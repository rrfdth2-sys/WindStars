# 从生产入口复核触屏换乘

## 复核原始记录

在本目录执行，使用启用断言的 Python 3.12。无需游戏、网络、浏览器或档案。

~~~sh
sha256sum -c --quiet SHA256SUMS
python3 -B audit.py
python3 -B crest_check.py
python3 -B layout_check.py
python3 -B yard_check.py
python3 -B joint_check.py
~~~

`records-*.jsonl.gz` 按编号解压拼接，每个新渲染采样保留原 JSON 行和换行。事件 `touch-*.jsonl.gz` 的 num 为当时已收到的样本数，hash 是前 num 行的原始字节 SHA-256。每次复核重算这些摘要及控制事件、导航、车辆和存储条件。n 为最近一帧看到的求解步号，input.step 为事件处理时游戏直接报告的步号。界面回调之间可能有多次求解，因此终点表述为首次观察到。地图、设置对话框暂停模拟时，同一序号可以记录多个输入。

doc 1 为草原新资料与唯一一次文件选择。doc 2 从游戏执行「恢复并重启」后开始，所有联程判断只在该页完成。若存在 doc 3，它只复核浏览器普通刷新后的存储保护。禁止将刷新前后两段运动相加。启动器自行选择高画质及自动化文件选择器提交文件产生的非可信事件，与浏览器实际报告的可信触控分列。旧档键只读核对是否为空，不发布存档内容。拍屏只在私有目录核看，仓库保留摘要。

## 私有环境重新运行

需要 Node 24、原 Four 的 857 文件 coach 源树及其原依赖、完整原版包解压目录与原云端 Chromium。复建方式见 [Four](../k-127-four-20261228/REPLAY.zh-CN.md)。G 为 coach 路径，BOOT 含未修改的 play.mjs，CHROMIUM_BIN 指向匹配二进制，W 为新建在仓库外的空私有目录。均使用绝对路径。下面每个独立的命令块都从本证据目录执行。原游戏树和包都只读复用。无需旧进度或真实玩家档案。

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
## 复核返站与刷新

输入批次间有人工观察间隔，应按事件里的触摸、提示和实际位置决定何时继续。重跑时建议一批一批把 `orders.jsonl` 的各行追加到运行目录同名文件。第 6 批中两指保持至按钮可用的预期没有成立，摇杆仍被手指占用时应继续锁定。若已经松手且导航已结束，从第 7 批新的按压开始。原版第 13 批静止在坡沿，第 14 批向前遇阻，第 15 批退回。仅当仍在坡顶并且前进受阻时才应执行后退。若已顺利到达岔口，跳过退步和已完成的路段，继续第 16 批剩余目标。该批结束时应看见「等候站稳」，引导仍要求在站台中部站稳。若按钮已经解锁，不能把本次记成双指交叉覆盖。

原地换向的判断需要同时检查触摸事件、求解步号、挡位和原车轨程。浏览器可能在抬指时合成 click。必须区分按钮按下时的可用性，以及抬手是否引发实际调车。只应在确认原车静止、箭头解除和换向按钮可用后发出新的按压。再召之后按急停并核对 user-stop。刷新只允许在急停已生效并完成存储读数之后进行，不能用刷新重置车位完成任何乘车或召车判据。

第 18 批实点导出后刷新。网页没有安卓导出端口，不要注入通道。第 3 页同样出现浏览器离线标志异常，脚本在 ready 处暂停，第 19 批在原页面开始采样和存储摘要。若重跑时已成功启动观察，不要重复 watch。确认角色位置、接地、步行胶囊、候选槽和车辆初始泊位后，用第 20 批正常结束。第 3 页没有移动、操作或第二次导入。完整复核包括解压后逐前缀哈希、每次开页时的候选槽与备份、换向前后旧指与新指、再召实际速度、急停权限及正常退出。使用软件图形时需预留足够时间。


## 沉星阶道候选的独立对照

这套检查从风语草原空白资料开始，不用站前档，不接续网页联程，不提供真机触摸或帧率证据。上下两组都用原操作飞到银松林外侧，实走至矿梯上侧，呼梯、登梯、下行，到巡矿环线，再用同一份控制计划走坡和跳跃。控制器与求解器逐步记账，动态调节的摇杆会依实际位置和手感差异改变输入时刻。

已有证据可直接执行 `python3 -B crest_check.py`。原始步记录是 crest-original 与 crest-patched 的编号分片，按编号解压后拼接，事件前缀和手柄日志的 SHA-256 均重新计算。crest-trials.json 仅为两个淘汰方案的原始事件节选与整段摘要，不算作有效修复。

重跑时先按 [18fb2ae 的复核说明](../k-four-roundtrip-20261229/REPLAY.zh-CN.md) 从同一仓库的旧证据目录还原 prepare.py、native.mjs、bindings.ts 三个文件至 TOOLS。G、BOOT 仍为原版私有源树和启动器目录。OBS 指原 Four 的 observed.json，含 57 个标志，INPUTS 是 field-habitat-v1、flora.json 的共同父目录。用一个可用的云端 CPU 核 CORE。脚本把补丁正向与反向校验放在独立的 input 目录，只有 patched 组在 Vite 加载阶段以该文件代替同一路径的原始 game.ts，原游戏目录不写入。

~~~sh
set -eu
umask 077
S="$PWD"
for kind in original patched
do
  nice -n 19 ionice -c 3 taskset -c "$CORE" python3 -B "$S/crest.py" "$kind" "$TOOLS" "$W/$kind" "$G" "$OBS" "$INPUTS" "$BOOT" "$S/crest-plan.jsonl" > "$W/$kind.log" 2>&1
done
cd "$G"
node --v8-pool-size=1 - "$W/patched/input/src/game.ts" < "$S/crest_types.cjs" > "$W/crest-types.json"
mkdir "$W/pair"
cp "$W/crest-types.json" "$S/crest-trials.json" "$W/pair/"
python3 -B "$S/crest_seal.py" "$W/original" "$W/patched" "$W/pair"
python3 -B "$W/pair/crest_check.py" --write
python3 -B "$W/pair/crest_check.py"
~~~

原生对照不改原树。若使用生产构建器，须在独立私有 Four 工作树中将人物修补与对应的构建摘要一起应用或撤销。原有 83 项文件检查始终开启。单独应用 crest.patch 会使生产构建器拒绝被改动的 game.ts。站前界面修补仍可独立应用或撤销。

~~~sh
git apply --check "$S/crest.patch" "$S/crest-pin.patch"
git apply "$S/crest.patch" "$S/crest-pin.patch"
# 撤销时同时执行以下两行
git apply --check -R "$S/crest.patch" "$S/crest-pin.patch"
git apply -R "$S/crest.patch" "$S/crest-pin.patch"
~~~

## 独立横屏样式构建

本段先复核文件，使用与联程相同的私有 Four 原包及源树。输出须为同一个文件系统的新私有目录，避免重复复制游戏。复用的静态资源采用硬链接，禁止编辑硬链接中的原版文件。脚本只给独立启动器写入测试清单，不覆盖旧 Profile，也不会创建发行包。

~~~sh
set -eu
umask 077
S="$PWD"
python3 -B "$S/overlay.py" "$G" "$BOOT" "$W/css-run" "$S"
cmp "$S/overlay.json" "$W/css-run/check.json"
cd "$W/css-run"
node play.mjs --verify
cd "$BOOT"
node play.mjs --verify
~~~

若要在单独的私有源树使用该项差异，在根目录执行 `git apply --check "$S/coach-toast.patch"`，通过后执行 `git apply "$S/coach-toast.patch"`。使用 `git apply -R "$S/coach-toast.patch"` 撤销。只触及 src/style.css。


## 两处补丁的独立性

`pair_check.py` 只读取两份原文件，分别复制到相互独立的临时目录。先按每种次序应用，再按每种次序撤销。检查四种组合的 16 次变更，任一中途状态都要和对应的原始或已核准 SHA-256 完全相同。每次操作先执行 git apply --check 或反向检查。它不启动游戏，不能据此判定两处修补已合并验证。

~~~sh
set -eu
umask 077
S="$PWD"
python3 -B "$S/pair_check.py" "$G" "$W" > "$W/order.local.json"
cmp "$S/pair.json" "$W/order.local.json"
~~~

## 站前复核及早期版本

此目录的 coach-toast.patch 是最终单份差异，替代早期版本。重新跑早期版的三个实显提示与首次召车前的反例，须使用 [8c23e84 记录的整个证据目录](https://github.com/rrfdth2-sys/WindStars/blob/8c23e8456ae8953a479cbaf29e6e90f1c35ee067/checks/k-four-transfer-20261229/REPLAY.zh-CN.md) 与该目录的 overlay.py、coach-toast.patch、probe.mjs，单独运行其中的样式构建和横屏测试。早期 probe.mjs 只接受早期清单。当前目录的 layout_check.py 固定早期读数和脚本摘要。两个版本不可叠加。

以下只验证最终样式修订。先生成 station.local.json 和 fixture.json，按上文生成 W/css-run。使用新的浏览器资料和同一份初始文件。截图和档案只保存在私有目录。

~~~sh
set -eu
umask 077
S="$PWD"
export WS_USER_TEST="$W" WS_LAYOUT="$W/yard-result" CHROMIUM_BIN
mkdir "$WS_LAYOUT"
cd "$W/css-run"
node play.mjs --verify
flock /tmp/windstars-render-serial.lock nice -n 12 ionice -c 3 taskset -c 0-6 node --v8-pool-size=1 "$S/yard_probe.mjs"
cp "$S"/{yard_check.py,yard_probe.mjs,fixture.json,coach-toast.patch,overlay.json} "$WS_LAYOUT/"
python3 -B "$WS_LAYOUT/yard_check.py" "$W/css-run/web/assets/index-DK68jbE2.css"
cd "$BOOT"
node play.mjs --verify
~~~

## 合并构建与回退

使用准确的原始 Four。F 为包含 coach 和 flags.json 的源树上层，I 为包含 field-habitat-v1/districts.json 与 flora.json 的输入目录。PUBLIC 仅含原版包 web 下除 index.html 和 assets 目录之外的 70 项原资源，REF 含原始 observe.mjs 和 walk.css。OBS 为原 Four 的 observed.json。B 为固定的[构建辅助脚本](https://github.com/rrfdth2-sys/WindStars/blob/c7b386acea8e575317f8e82916c95c68be924cfd/checks/p0-128-four-20261229/build.py)，仅使用其通用构建与摘要函数，不应用该支线补丁。脚本和 OBS 的 SHA-256 均在运行前核验。生成目录不得预先存在，须与源树同一文件系统。未经改动的源文件为硬链接，禁止在生成树内直接编辑这些文件。

~~~sh
set -eu
umask 077
S="$PWD"
nice -n 19 ionice -c 3 taskset -c "$CORE" python3 -B "$S/build_together.py" "$F" "$I" "$PUBLIC" "$REF" "$BOOT" "$OBS" "$B" "$W/combined"
cmp "$S/together.json" "$W/combined/together.json"
cd "$W/combined/build/runner"
node play.mjs --verify
cd "$BOOT"
node play.mjs --verify
~~~

脚本每次应用或撤销都检查三份文件和所有 83 个固定摘要，并逐一比对完整回退后的 857 个原文件。最终构建仍须满足原有 57 个生效开关、存储检查、原资源不变以及原有运行库摘要。合并构建独立使用测试入口，不覆盖原版。

## 合并构建上的独立网页复核

这里不重跑整条客车及矿车联程。按上述方式准备同一份 station.local.json、fixture.json 和合并构建。start_together.py 只派生独立的浏览器记录器，指向新清单，增加动作、交互文字和隐藏按钮只读观察。原版在同一已知域下重启后的在线标记单独保留，不能将该设置标志从证据里删除。采样中的画质、求解、车辆和挡架仍须独立通过。

~~~sh
set -eu
umask 077
S="$PWD"
export CHROMIUM_BIN WS_OUT="$W/crest-web"
python3 -B "$S/start_together.py" "$W/crest-web-tools"
mkdir "$WS_OUT" "$W/climb-review"
cd "$W/combined/build/runner"
node play.mjs --verify
head -n 1 "$S/climb-orders.jsonl" > "$WS_OUT/orders.jsonl"
flock /tmp/windstars-render-serial.lock nice -n 12 ionice -c 3 taskset -c 0-6 node --v8-pool-size=1 "$W/crest-web-tools/touch.mjs" > "$WS_OUT/run.log" 2>&1
~~~

首批以后的触控取决于实际画面和位置。在另一终端读取同一输出目录的 run.log、frames.jsonl 和 events.jsonl，每次等到 await 后，再从 climb-orders.jsonl 追加符合当前位置的下一行。本次第一行在文件选择前等候设置菜单超时。核实没有文件选择、没有恢复确认且仍为第 1 页，才重复第二行。两行内容相同。若第一行已成功导入并走完，不得重复第二行，直接按实际观察选择最后一行。若已导入但尚未走完，留在已打开的第 2 页，从当前位置继续剩余的行走步骤，不可再执行 load 或 confirm。若触屏延时不同，只调整当前需要行走的目标、摇杆松手时刻或静候步数。只能使用现有操作，不能改帧时钟、存储、角色、车辆或内部状态。坡顶需要观察到松杆后持续静候且底层接地仍为假，随后用新触摸推杆并按奔跑。如果已经正常过坡，不要把未停在坡沿的普通走过当作卡步复验。完成后向同一队列追加最后一行 `[["finish"]]` 关闭浏览器。

~~~sh
set -eu
umask 077
S="$PWD"
cp "$S"/{fixture.json,source.json,*.mjs,*.patch,build_together.py,together.json} "$W/climb-review/"
python3 -B "$S/joint_seal.py" "$W/crest-web" "$W/climb-review" "$W/crest-web-tools"
python3 -B "$W/climb-review/joint_check.py" --write
python3 -B "$W/climb-review/joint_check.py"
cd "$BOOT"
node play.mjs --verify
~~~

两组 Web 输入各自按前缀核对，不合并步号、触点或里程。climb-frames.jsonl.gz 保留逐屏采样，climb-events.jsonl.gz 保留事件、对应步号与前缀摘要。硬件触屏、第二次网页载人和动态净空没有从本段推断。
