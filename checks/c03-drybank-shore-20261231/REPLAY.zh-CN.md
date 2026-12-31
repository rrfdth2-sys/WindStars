# 复算与恢复

## 直接检查本次记录

在此目录执行。只需要 Python 3.12、GNU coreutils 和本目录文件，离线复核不会运行游戏或申请实绘锁。

```bash
set -eu
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - summary.json
python3 -B challenge.py | cmp - challenges.txt
```

原始流用 gzip 后 Base64 保存。[index.json](index.json) 给出解压后字节数与 SHA-256。可执行 `base64 -d walk.jsonl.gz.b64 | gzip -dc | head` 查看开头。挑战脚本将八种错误分别写入内存副本，调用同一复核器，要求逐一拒绝。不把反例算入真实运行步数。

- walk 和 lake3 的 JSON 为各自宿主元数据，含原 frame 列名、事件、阶段和摘要。两条 JSONL 的第 0 项为类型。frame 从第 1 项开始按 columns 解读，事件按 eventCols 解读，阶段按 markCols 解读。第 13 步独立记为 arrive。姿态分段若跨 13，只对实际有普通采样的步做骨骼检查。
- medium 依次为步号、游泳、允许上浮、滑翔、飞行、攀爬、移动模式、脚底参考点水下深度、划水相位、展翼值、触墙、场站封闭检查、求解计数、恢复计数、旁路计数、角色 X 旋转、骨骼旋转短摘要。hud 按文本变化记录步号、跑／潜键、跳／升键、高度栏和路线栏。按钮状态按最近值延续。
- store 记录步号、保存观察原因、主档及兼容镜像摘要、键数、白名单检查、质量、自动调节、层、六项进度摘要、导航摘要。只读取新建内存档，没有玩家原始档。位置、时钟和正常保存会改变主档摘要。主路线与独立危险确认适配器的进度摘要编码不同，各局内部比较。
- water 为步号、水体 ID、水面、连续床面、计算深度、pool ID、到最近水域地标的三维距离。game.ts 先按步首位置判定游泳，再在移动后记录 motion.depth，过界时按这一次序复核。height-check 为步号、地形件垂直命中高度、近景网格垂直命中高度、原胶囊相交位及分块键。没有移动角色去做射线复核。
- danger.json 收录同版选点确认适配器的回执，steps.jsonl 是其逐步记录。原地图的选择回调和确认按钮实际执行，屏幕坐标命中未测。13 步松杆观察期结束时保留 brake。setup.json 记录夹具在形成正式轨迹之前的中止摘要，未保存含源码的堆栈正文。
- lease.json 是一次非阻塞锁检查。once.py 和 water-touch.mjs 仅留作待验证的实绘脚本，浏览器脚本本次仅做语法检查，不能从中推断交互已通过。

## 有授权原包时在新目录重放

本轮复用了已恢复的 DryBank、已经核验的同源 A 观察构建与私有地图适配器。没有重建或修改交付包。下列为从零恢复的说明，本轮未额外执行全量重建。使用 Linux x86_64、Node 24.24.0、Python 3.12 和 Git，路径使用绝对路径，恢复目录与观察构建放在同一支持硬链接的文件系统。ZIP 为已交付的 WindStars-K876-DryBank-Private-20261231.zip，104,604,866 字节，摘要见 basis.json。BASE 是解压后的顶层目录，REC 和 WORK 是尚不存在的独立目录，EV 指此证据目录。使用全新目录，勿覆盖旧包或现有结果。

准备两组已核对 Git blob 的宿主输入。OBS 放 [daf8788](https://github.com/rrfdth2-sys/WindStars/tree/daf878889d3f5b1e05b7306fe8511be6045c13df/checks/p0-cloudbrook-frame-876-20261231) 的 build.py、overlay.mjs、frame-core.mjs 和 [aac67d8](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs) 的 env.mjs。PRIOR 放 [99e1b9a](https://github.com/rrfdth2-sys/WindStars/blob/99e1b9acfade01f7d25c18e7eaf350fb7794eef1/checks/c03-cloudbrook-876-controls-20261231/native.mjs) 的 native.mjs。主场景观察器只用 stock 模式，替换图形输出并暴露启动完成、失败和只读观察入口。角色控制、地图按钮、固定步、动画和物理逻辑保留。使用原包自带的 template 两项做安全拒绝，模板摘要在重新绑定绝对路径前做规范化。

```bash
set -eu
umask 077
echo "45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef  $ZIP" | sha256sum -c -
(cd "$BASE" && python3 -B rebuild.py "$REC")
KIT="$REC/baseline/base"
CLOUD="$REC/baseline/build"
A="$REC/patched"
mkdir "$WORK" "$WORK/walk" "$WORK/lake3"
cd "$EV"
python3 -B prepare.py "$OBS" "$KIT" "$CLOUD" "$A" "$WORK/cpu"
CPU="$WORK/cpu/A/stock"
export NODE_PATH="$CLOUD/node_modules"
node --max-old-space-size=3120 --v8-pool-size=1 native.mjs "$CPU" "$OBS/env.mjs" "$WORK/lake3" lake "$PRIOR/native.mjs"
node --max-old-space-size=3120 --v8-pool-size=1 walk.mjs "$CPU" "$OBS/env.mjs" "$WORK/walk" lake "$PRIOR/native.mjs"
python3 -B safety.py "$A" "$REC/template" "$KIT" "$WORK"
python3 -B bed.py "$A/coach" "$WORK/dry-check"
```

重新收集时 collect.py 还要求独立实绘锁回执。没有新实绘检查时保留新目录下两局和 dry-check 即可，不要复制旧锁状态冒充新数据。已有本轮原始工作目录时，按下列次序收集到另一空目录 OUT。

```bash
python3 -B collect.py "$A" "$CPU" "$CLOUD" "$KIT" "$ZIP" "$PRIOR/native.mjs" "$OBS/env.mjs" "$WORK" "$OUT"
python3 -B verify.py "$OUT"
```

verify.py 锁定本次步号、实际姿态顺序、HUD 异常和未观察到的项目，作为本次回执复核器。若运行环境或输入改变，请另存记录并核实差异。运行耗时和内存来自 Node，不能用作显示帧率。浏览器、真机与设备性能仍需各自的独立证据。
