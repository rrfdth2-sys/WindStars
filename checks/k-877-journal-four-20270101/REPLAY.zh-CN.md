# 核验和复验

本目录对应 `checks/k-877-journal-four-20270101`。前一目录为同一提交内的 `checks/k-877-eco-journal-20270101`，基础提交 `970cda691c8b9da40b3083dcbe68bb059f069c36`。不需要玩家资料，禁止把命令指向正常游戏目录或浏览器资料。

## 离线检查原始回执

Linux，Node 24.24、Python 3.12、GNU patch、xz-utils、sha256sum。保持 Python 断言开启。以下命令从本目录执行，只读脱敏材料。Web 检查在临时目录试用测试差分并立即反向校验，不打开浏览器。

```bash
set -euo pipefail
HERE="$PWD"
PRIOR="$(realpath ../k-877-eco-journal-20270101)"
sha256sum --check --quiet SHA256SUMS
python3 -B cpu-check.py "$PRIOR" | cmp - cpu-checked.json
python3 -B web-check.py | cmp - web-checked.json
xz -t collect.jsonl.xz restart.jsonl.xz
xz -dc collect.jsonl.xz | sha256sum
xz -dc restart.jsonl.xz | sha256sum
```

如果只取回这一目录，CPU 核验还需要前一目录的 `B2.jsonl`、`launcher.json`、`build.json`，直接把其所在目录作为首参。两个未压缩日志的 SHA-256 应对应 [cpu-checked.json](cpu-checked.json) 中的 `logSHA256`。每行一条 JSON，保留全部 1,023 和 122 条实录。压缩仅用于无损传输。每个主线日志计数从零开始，未跨进程相加为同局。日志中的 `n` 为最近一次观测的物理计数。时序小测试中 `phase.steps` 是直接在该时刻读到的计数。

## 仅在授权开发环境重放

按前一目录的[复建说明](../k-877-eco-journal-20270101/REPLAY.zh-CN.md)准备好对应 `BASE`、`OUT` 和 `HELPERS`，以及一个新的空工作目录 `WORK`。四者都用绝对路径。需要前一版固定的 env.mjs、lists.mjs、host.py 和离线依赖。本文没有分发任何游戏全源码、浏览器资料或存档文件。

```bash
node "$OUT/WindStars-Journal-20270101/play.mjs" --verify
python3 -B "$PRIOR/wiring.py" "$BASE" "$OUT" | cmp - "$PRIOR/wiring.json"
```

### 自然存档与两次进程

本轮实际使用前次已经关闭的匿名 B2，默认脚本严格核 B2 原日志身份。下方给出异机从空白自行重放的方法。重新执行 B1 和 B2 会生成自己的时间戳，因此 `--fresh-replay` 只豁免前一次 B2 的历史日志字节摘要，不豁免初始空白、前后存档一致、原风栖坡成功、版本和文件核验。不能用日志重建存档或手填游戏数据。

```bash
RUN="$WORK/new-journey"
NEW="$WORK/new-four"
mkdir "$RUN" "$NEW"
python3 -B "$PRIOR/journey.py" "$HELPERS" "$BASE" "$OUT" "$RUN" B1 B2
python3 -B native.py "$BASE" "$OUT" "$RUN" "$NEW/collect" collect "$PRIOR" --fresh-replay < collect.inputs
python3 -B native.py "$BASE" "$OUT" "$RUN" "$NEW/restart" restart "$PRIOR" --fresh-replay < restart.inputs
python3 -B order.py "$BASE" "$OUT" "$NEW/collect" "$NEW/order"
```

两个主线进程只使用该测试宿主自然生成的一个 `journal.sqlite`。后者须在前者正常退出后运行。第三条 `order.py` 只复用经过校验的宿主文件，使用另一个新建空白存储，仅复核立即重开地图的先后顺序。不要从旧日志复制数据库。没有重放要求时，离线核验已经足以复查本轮证据。

原生控制使用长按键、松手、原地图选项及正常镜头拖动。主线的 `walk` 用坐标作松键参考，步行靠固定步物理推进，`until` 只等游戏提示，`mark` 只读不保存。键盘与镜头在两条输入间保持其自然状态。每次回调约六个物理步，宿主没有把人物或载具直接写到指定点。原控制台手动分批输入，归档时逐条原顺序写入 `collect.inputs` 和 `restart.inputs`。对照最终提示、到访、位置和退出状态，新机重新运行不保证每个字节、时序或步号完全相同。

### 下次真实 Web 的唯一短段

本次 Web 的 [smoke.mjs](smoke.mjs) 在第 211 行失败，完整退出过程见 [smoke.jsonl](smoke.jsonl)。下一次只在允许独占实绘时，使用同一私有生产树和哈希匹配的 Chromium，应用测试差分到新临时目录。下列命令为尚未实跑的后续操作，**不会变更生产包**。任何锁忙、资源门未过或断言失败均应保留原日志并停止。

```bash
FUTURE="$WORK/test-wait"
mkdir "$FUTURE"
cp probe.py build.json launcher.json "$FUTURE/"
patch --batch --fuzz=0 --silent --output="$FUTURE/smoke.mjs" smoke.mjs < wait-for-port.patch
node --check "$FUTURE/smoke.mjs"
python3 -B "$FUTURE/probe.py" "$WORK/fresh-browser" "$BROWSER" "$OUT/WindStars-Journal-20270101"
```

正常操作顺序为高档启动、M、L+2、浮光港。等画面出现“已点亮 · 浮光港”并在码头站稳，再按 M、步行导航、看金隼穿环。向北步行至花穗间松开 W，等穿环结束，按 M、步行导航，选择“转向外侧云海”。确认尚无小记，沿原路向南按 S 返回木板站稳，核对“已收录 · 云环逐隼”、菜单“重访云环”及新增的 `windstars.base.journal.aerie`。应在同一浏览器进程内完成。不得拿 CPU 记录补齐未执行的 Web 动作。
