# 山麓步行修复复核与回退

## 仅复核已提交证据

在本目录运行 Python 3.11 或更新版本，无需游戏包、账号、网络或设备。脚本默认只读，不会连接网页、启动原生应用或读取游戏存档。

```bash
sha256sum -c SHA256SUMS
python3 -B verify.py
python3 -B verify.py --history ../p0-877-fixed-presentation-20270101
```

最后一条可选，直接对照同分支父提交 e03f477b48347f8561839b7da819c7815bb91cc2 的五条公开输入与两个旧反例。若需要逐帧查看，使用 `python3 -B verify.py --extract "$EMPTY"`，指定一个尚不存在的空路径。原始 JSON、短日志、未接上的两版接线资料分别解入 native、diagnostic、failed-wiring。后者只供审计。所有原始记录都以 UTF-8 字符串分组，分片拼接顺序和每条记录的 SHA-256 见 raw.json。解码为 Base64 → XZ → JSON。日志仅遮去本机路径，原始数值未作平滑。

- native/live 为原版，native/check 为没有触发的初版，native/dock 为最终的同算法实际接线。diagnostic/linked 内还保留旧运行器未接入时失败的收尾观测。早期的工具依赖查找失败在 diagnostic/live/stock-straight.log。初次运行 Node 所在目录未解析到现有 Canvas 模块，改为使用已有 NODE_PATH。没有安装依赖。
- steps 每行依次是步号、阶段、按键集合、足部坐标、局部里程、离右轨横向距离、相对高差、接地、攀墙标志、动画、朝向、速度、接触列表。局部里程来自 lane.mjs。actions 的时间为事件送入前已完成的步数。frames 分别是阶段、步号、封闭池步号、车数、井数、两挡架、层、生命、刚体数、登记碰撞数、绘制数、三角形数、各通道列表计数、恢复次数、路权、接收端授权。
- inspection 为第一次求解的控制器记录和实际胶囊与附近形状的直接距离。attempts 是确实发出第二次原生请求的记录，含首次接触、实际车辆状态、请求和结果。near 为周边 S43 刚性构件的终点接触，不能代替全图遍历。完整通道另由原生胶囊扫掠和控制器检查。registered 是前期宿主遗留空数组，不作判断。实际钩子登记数量取 registry，实际生成的步行顶面数取 continue.json 的 risers。
- guard.json 使用真实绑定，在独立的小世界测试原位姿、迟到物体、道岔时序、非法读数和坡阶边界。pairs.json 与 continue.json 从上次失败姿态建立局部完整 S43，后者延续 12 步。它们不是运行中的玩家档，未注入到完整游戏。
- 复核目标包含首次匹配点、轨顶和起跳三条通行、双对照轨迹及帧清单、原始失败尾部、接地、限幅、未接入接线的失败、原生独立负例、两档摘要和补丁身份。诊断日志里渲染清单按 CPU 宿主口径，未做 GPU 光栅化或帧率测量。

## 从精确私有输入重建

只有 `dock.patch` 是应用于干净 94a55e14 原树的候选。小差量已包含 `live-footing.ts` 对应的新模块，禁止再添加一次。不要把 failed-wiring 内的任何试验叠到产品中。

要求存在独立、已验证的南线客车恢复目录 STOCK（含 source/coach 和已锁定依赖链接、source/flags.json、原直接运行目录及 build.json、launcher.json、files.json）。KIT 是随原恢复输入保存的 Four、inputs、ref、tools、webA 与依赖根。PUBLIC 是原 70 项资源目录。HELPERS 为原 CPU 宿主，须包含 env.mjs、lists.mjs 两个文件，摘要在回放脚本内强校验。NODE_PATH 指向已存在的含 @napi-rs/canvas 0.1.100 的模块根。S 指向本目录。CASE 是新建的独立私有目录，不能是原树内部。使用已锁定 Node 24.24.0、Vite 6.4.6、Three 0.180.0 和 Rapier 0.17.3。完整依赖、模型和运行包不在本提交中。

```bash
set -eu
umask 077
export NODE_PATH
cd "$CASE"
python3 -B "$S/identity.py" "$STOCK" > original.json
cmp original.json "$S/identity.json"
python3 -B "$S/dock.py" "$STOCK" "$CASE/dock-build" "$CASE/diff"
cmp diff/dock-source.json "$S/dock-source.json"
cmp diff/dock.patch "$S/dock.patch"
printf '%s  %s\n' 6e7d609d5973b0c2f2be51ea4a70f2582a4aaf4d53795c57ae3696d3276de224 "$KIT/tools/build128.py" | sha256sum -c -
python3 -B "$KIT/tools/build128.py" "$KIT/Four" "$CASE/dock-build/source" \
  "$KIT/inputs" "$PUBLIC" "$KIT/ref" "$KIT/webA/runner" "$CASE/dock-build/production"
python3 -B "$S/after.py" "$STOCK" "$CASE/dock-build" "$PUBLIC" "$KIT/ref/walk.css" > local-proof.json
cmp local-proof.json "$S/postflight.json"
```

dock.py 在新目录执行正向、重复拒绝、逆向及再次应用校验。after.py 复核完整原树、候选源、两端 Web 入口、全部 70 项资源、原 17 项运行时及原 CSS。生成器的 production/web 目录只有 31 项，装配后才有 101 项。复核按原流程给 HTML 拼入锁定的 walk.css 并加上完整公开资源。dock-build.json 中的 sourceDelta 按 Four 参照计算，只有 dock-source.json 对应本次相对交付版的实际九处文件差异。耗时和峰值内存属于构建进程，不能解释为游戏性能。

## 私有环境可选回放

上一步完成后可在独立目录按序复放。这里调用的是实际构建的游戏主模块和控制事件处理器，未在真实浏览器运行。宿主只替换 WebGL 出图并观测模块内对象，没有写入运行中的游戏状态。A 组先运行 straight 得到正常干地落点。B 组沿用 A 的每一次转向量和相同步号。请使用新的 CASE，脚本拒绝覆盖记录。

```bash
A="$STOCK/WindStars-South-Coach-20270101"
B="$CASE/dock-build/production/runner"
mkdir "$CASE/live" "$CASE/dock"
python3 -B "$S/dom.py" "$A/web/index.html" "$CASE/live/dom.json"
python3 -B "$S/dom.py" "$B/web/index.html" "$CASE/dock/dom.json"
cp "$S/pins.json" "$CASE/live/"
cp "$S/pins-dock.json" "$CASE/dock/"
for route in straight approach hop join ground
do
  node "$S/approach.mjs" "$CASE/live" "$STOCK/source/coach/node_modules/three" \
    "$HELPERS" "$CASE/live" "$A" A "$route"
done
for route in straight approach hop join ground
do
  node "$S/dock.mjs" "$CASE/dock" "$CASE/dock-build/source/coach/node_modules/three" \
    "$HELPERS" "$CASE/dock" "$B" B "$route" repair
done
node "$S/safety.mjs" "$CASE/dock-build" "$CASE" "$CASE/guard.json"
```

复测两个历史姿态时，OLD 指向包含上次原始 approach-inner.json、hop-inner.json 的本地只读目录，可从父提交的 raw.json 按顺序解出。命令分别为 `node "$S/pairs.mjs" "$CASE/dock-build" "$CASE" "$CASE/pairs.json" "$OLD"` 和 `node "$S/continue.mjs" "$CASE/dock-build" "$CASE" "$CASE/continue.json" "$OLD"`。archive.py 仅用于完整封存当次所有接线失败和采集日志，需要原运行工作区。常规核对只运行 verify.py 即可。

## 采用与撤回

在新独立的源码副本中使用 `git apply --no-index --check "$S/dock.patch"` 后再 `git apply --no-index "$S/dock.patch"`。或者直接使用已通过上述校验的 dock-build/source，不要重复应用。要撤回，仅在该副本的 source/coach 内先执行 `git apply --no-index --reverse --check "$S/dock.patch"`，再执行 `git apply --no-index --reverse "$S/dock.patch"` 并按原流程重建。回退后必须得到原 877 文件摘要。已交付入口始终可直接使用。候选不包含重新制作的最终 P1 启动器、APK 或发布包。
