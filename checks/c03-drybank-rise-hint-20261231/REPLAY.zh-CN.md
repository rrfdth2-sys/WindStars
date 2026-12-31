# 离线复核与复建

## 只复核已有证据

保留同一分支中的 [上一阶段高画质实绘](../c03-drybank-shore-web-20261231) 目录。进入当前证据目录，使用 Python 3.12 和 GNU coreutils。以下步骤不启动游戏。

```bash
set -eu
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - summary.json
python3 -B challenge.py | cmp - challenges.txt
```

- [verify.py](verify.py) 先复算原实绘流摘要，再按步号对齐 [projection.json](projection.json)。pairs 每行依次为原步号、跑键、跳键、高度栏、原提示和候选提示。无游泳覆盖用 (navigation) 表示。18 个 tests 为只读值样例，固定位置传给真实水域和上浮判定，不改变游戏内角色。
- A 和 B 的 jsonl.gz.b64 为原始脱敏行流，可执行 `base64 -d B.jsonl.gz.b64 | gzip -dc | head`。每行第 0 项是记录类型，frame、event 和 mark 分别按 A.json 或 B.json 中的 columns、eventCols、markCols 解读。第 13 步单列为 arrive。medium 从第 1 项起为步号、游泳、允许上浮、滑翔、飞行、攀爬、运动模式、潜深、划水相位、展翼、触墙、安全联锁、求解数、恢复数、旁路数、角色 X 旋转、五位小数骨旋转摘要。
- hud 记录文本变化，依次为步号、跑键、跳键、高度栏和路线。每次沿用至下一次写入。edge 额外记录阶段名、游泳标记、上浮判定和上下文。store 中只记录空白内存测试档的散列和有限进度摘要。游戏未读取原玩家档。挑战用例在临时副本中改变按钮、动作、地点、时间、接触、授权或同步关系，对改动的行流重新计算摘要，要求复核拒绝。没有修改游戏中的输入和角色。
- [poses.json](poses.json) 为另外一次短前段的量化结果。复核器检查与每臂普通记录前段的 SHA-256 及量级。完整角色变换数组留在私有工作区。复算数值需授权源码，公开材料不能重新算出未公开的数组。不要把前段的误差上界外推到第 314 步。

## 已授权私有输入

配套私有增量有 10 个条目，14,502 字节，SHA-256 为 `6df1295e1ff6791666c9e81ceae8b2b90c10658d0a8a0771607d77da90b75a9b`。它依赖原 104,604,866 字节 DryBank 归档，原包摘要在 [build.json](build.json) 中。仅向有权限的持有人提供补丁。私有增量含两个差异、原包核验及反向应用脚本、复建程序、说明和回执。保持正式目录不动。按照包内 RECOVER.zh-CN.md 在 Linux x86_64、Node 24.24.0、Python 3.12、Git 下离线复建。原包的锁定输入包括 TypeScript 5.9.3、Vite 6.4.6、Three 0.180.0 和 Rapier 0.17.3。请使用独立空目录和支持硬链接的同一文件系统。

本轮复用了已经核验的原版源码与依赖。两个独立新目录各实际执行了一次类型检查和 Web 构建，入口清单相同。早期直接套用原版校验时，源码入口摘要、构建后入口摘要和无绘制观察器的入口校验分别拒绝了新值。现锁定两版各自摘要并检查唯一差异。观察器的 DOM 文件只允许模块脚本名变化，CSS 名称保留。生产清单和测试 DOM 的摘要不同，见 build.json 中 webB 和 dom.B.observed。没有关闭原构建检查。

## 仅需重新验证时

以下是授权人员复建后可用的最小命令。EV 指本目录，WEB 指同级旧实绘证据，OLD 指同级 [原生验收目录](../c03-drybank-shore-20261231)，A 指 REC/patched，B 指私有增量复建目录。KIT 为 REC/baseline/base，CLOUD 为 REC/baseline/build，W 为独立空工作目录。OBS 内放 [daf8788 的三个文件](https://github.com/rrfdth2-sys/WindStars/tree/daf878889d3f5b1e05b7306fe8511be6045c13df/checks/p0-cloudbrook-frame-876-20261231) build.py、overlay.mjs、frame-core.mjs 以及 [aac67d8 的环境](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)。PRIOR 指 [99e1b9a 原控制宿主](https://github.com/rrfdth2-sys/WindStars/tree/99e1b9acfade01f7d25c18e7eaf350fb7794eef1/checks/c03-cloudbrook-876-controls-20261231)。全部使用绝对路径。

```bash
set -eu
umask 077
cd "$EV"
python3 -B dom.py "$A" "$B" "$KIT" "$REC/template" "$WEB" "$W/field"
python3 -B "$OLD/prepare.py" "$OBS" "$KIT" "$CLOUD" "$A" "$W/base"
python3 -B prepare.py "$OBS" "$KIT" "$CLOUD" "$B" "$W/test"
export NODE_PATH="$CLOUD/node_modules"
mkdir -p "$W/short" "$W/poses"
for arm in A B
do
  cpu="$W/base/A/stock"
  if [ "$arm" = B ]; then cpu="$W/test/B/stock"; fi
  mkdir "$W/short/$arm" "$W/poses/$arm"
  node --max-old-space-size=3060 --v8-pool-size=1 route.mjs "$cpu" "$OBS/env.mjs" "$W/short/$arm" lake "$PRIOR/native.mjs" "$OLD/walk.mjs" "$arm"
  node --max-old-space-size=3060 --v8-pool-size=1 bones.mjs "$cpu" "$OBS/env.mjs" "$W/poses/$arm" lake "$PRIOR/native.mjs" "$OLD/walk.mjs" "$arm"
done
python3 -B bones.py "$W/short" "$W/poses"
```

其中 dom.py 只装载现场数据，取原入口框架内的五个 UI 片段和真实水域 getter，在不建立角色的独立文档节点中重放。原湖水平面不随时间变化，取采样步号除以 60 作为查询时刻。键盘、石幕和自由镜头仅测提示逻辑。route.mjs 使用已编译的完整世界、原生菜单、按钮和指针捕获回调。控件无 CSS 排版，沿用此前宿主按元素宽高分别换算摇杆。没有修改动作状态、物理步长或设置成功标志。bones.mjs 只额外写入局部骨变换与时间，首次上浮松开后结束。未舍入摘要和运行耗时可能随启动时刻而变。

若需重建同格式的证据目录，另备同样的第二次 B 构建，用 collect.py 按顺序传入短程根目录、field 目录、B、两个 stock 目录、第二次 B 的 web1 目录和独立空的输出目录。将 bones.py 输出保存为该目录的 poses.json。用 verify.py 加输出目录和 WEB 作为两个参数复核。不要覆盖本次记录。
