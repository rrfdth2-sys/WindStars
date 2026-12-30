# Mirror K · 三处游记、地下落点与松杆前闪

**联合短测通过，保留独立候选。** 在 [3771d1c](../k-mirror-three-landing-20261230/README.zh-CN.md) 的 870 项来源树上加入已验证的两份角色差分。本轮只接入既有改动，没有另写角色动作、铁路规则或界面。没有生成、签名或替换 APK。用户已安装的 437291b 仍是原版。

[最小增量](front-on-journals.patch) · [上游文件和版本](inputs.json) · [源树与撤回记录](source.json) · [构建摘要](build.json) · [离线复核](verify.py)

## 接入与保留

- 437291b 原始 861 项 → 8f747dd 地下选点 + c064f338 月耳鸮巢、悬瀑望台菌檐、星落山峰风栖坡三处游记 → 3771d1c。角色来自 [5655991](https://github.com/rrfdth2-sys/WindStars/blob/565599186a1b75037be3faf873f7b1851856444c/forge/c03-mirror-joint/joint.patch) 再加 [15316b7](https://github.com/rrfdth2-sys/WindStars/blob/15316b79f072533ed663a62394598ef5378ff5a0/forge/c03-mirror-joint-web/front.patch)。[5ecdb49](https://github.com/rrfdth2-sys/WindStars/blob/5ecdb495ead8f05a410b4289308fb7399bc5c2fc/checks/c03-front-web-20261230/README.zh-CN.md) 提供独立 Web 对照，不额外叠代码。
- 仅 `tools/m04-69.mjs` 在两个来源中共同改过。角色只更新 `src/main.ts` 和 `src/game.ts` 的摘要，游记保留自己的校验项，重写同一项的数量为零。两份上游差分无需改写即可按顺序应用。相对 3771d1c 共改三个文件，角色源码两项逐字节等于已测版本。相对 861 项原始树保留 855 项，修改 6 项，新增 9 项，无删除。
- `git apply` 共 21 次预检，20 次实际应用或撤回，唯一拒绝为重复应用。两个顺序的结果完全一致。分别撤掉落点、三游记、角色两项或最后的前闪修正，均对照了预期全树，全部撤回可还原 861 项。
- 原 57 个有效开关、96 项源校验、29 个可达代码块、30 个存储用例与 6 个读取前拒绝用例通过。入口全量清单 101 项，原 70 项素材均按字节复核并复用原文件。角色模型、原地图几何、原八条导览、画质、存档和车站联锁保留。没有叠加蓝蝶、实验性能或其他待定补丁。双挡架保持封闭，0–5.8 米不接轨，新增 0 米。
- [入口清单](manifest.json.xz) 只含文件名、大小和摘要。编译后观测项相对 437291b 只改变变换后主入口的摘要，观测文件与 5ecdb49 对照版本一致。三地内容差异由完整源树及入口清单另行核对。

| SHA-256 | 值 |
| --- | --- |
| 本次增量 | `c3fc64743c87f0c642e1be98e5314698ec96ae4c35b0b12a2ae8a2e66a6b67e9` |
| 联合源树 | `dae9a1a4217d626758676f0fdbaa089a42fc6f24338bc62cd63bdfc9b588742e` |
| Web 101 项清单 | `534901f6afc0e6538972a02b05fb947496c3819838c35da4fef7bb969942d10c` |

## CPU 同局与补测

[主会话逐步记录](walk.json.xz) · [同构建低站独立会话](seat.json.xz) · [控制来源及对照结果](control.json)

两次均为独立新档。Node 适配器在完整世界调用生产菜单、按钮、输入处理、固定步累积、角色和 Rapier。CPU 以每帧 100 毫秒的受控时钟分别推进 420 和 264 个固定步。菜单的成功传送另外各求解 1 步，落在同份记录的 `marks`，故总数为 422 和 265。地图使用选点回调，DOM、触点、屏幕尺寸和存储由适配器提供。没有注入车位、角色位置或任务进度。每次出生与成功传送后，接下来的 3 个固定步短暂未接地，随后站稳。保留这些读数。

| 主会话步骤 | 结果 |
| --- | --- |
| 72–216 | 用 5ecdb49 独立网页的 17 个触控事件复演。右推 Q 沿 X 前进约 5.44 米，松杆前闪沿 −Z 前进约 4.43 米，第 138 步模型转到 −44.37°，控制朝向保留 −90°。恢复后仅一次普通剑击。30 个对照时点的位置、动作、接地和两种朝向全部一致。 |
| 217–277 | 地图点选 L-2 空白处，在 (−106, −25.988, −160) 站稳。沿北壁寻露显示「沿干路找幼菌 · 6 m」，结束后无残留。 |
| 278–422 | 地图前往低站。第 314 步已松杆的 Q 仍在队首，同步点上车即清空。第 362 步在座传送被拒，提示「请先停靠，正常下车并走回站台」，位置和步数未变。原车正常下车，回到同一可站立的干地，未补发 Q。 |

补测从新档直接通过地图去同一低站。第 61 步同时按住摇杆 31 和攻击 32，点上车即清除游戏控制权。上车过渡 62–92 步和下车过渡 116–146 步均未开放行车方向。仅 93–115 步坐稳期间显示可操作的前后按钮。从第 147 步恢复步行摇杆。旧指的界面捕获保留到抬起，期间再次拖动和稍后松开均无位移或攻击。新指 41 短推移动约 0.056 米，随后轻点攻击只触发一次 `slash1`，第 265 步接地待机。这里核对生产样式开关请求、控件状态和输入归属，没有做浏览器像素验收。

两次均使用 `m02.tide-ledge.b` 低站的原车 `m02.ridge-tide`，轨程保持 1.8 米，车速为零。每条记录均为 5 车、2 梯、双挡架在位，无旁路或回退。低站矿车不提供客车窗座的观景切换，一三人称左右拖镜同向未测。

## Web 单次触控

[本轮 Web 事件与逐帧记录](receipt.json.xz) · [锁和退出记录](once.json) · [上轮未闭合的读数](https://github.com/rrfdth2-sys/WindStars/blob/6ee8f25c9a061b41ef7041d14ee451209ad7d524/checks/k-mirror-three-web-20261230/README.zh-CN.md)

一次非阻塞独占，退出码 0。以原 `play.mjs` 的入口和文件校验加载本地生产页面，单个全新 Chromium 横屏触控配置，800×400，高画质、关闭自适应。15 次点击共 45 个可信触屏事件，请求的 89 份资源摘要均在 101 项清单内，无缺失或页面错误。实际从草原打开地图，选 L-2、放大三次、点空白处、确认传送、打开步行导航、开启及结束寻露、重新开关地图。落点 (−106.037, −25.988, −159.986) 在第 139、157 步和最终第 214 步相同。

上轮在点击结束的同一步读到了旧文字。本轮只使用 6ee8f25 已存的 `future-check.patch` 调整测试驱动。第 170、176、182 步均显示「沿干路找幼菌 · 6 m」。第 182 步点结束，其后首个记录到的新增求解帧在第 184 步，文字已空。第 190 步再次读取时文字为空、高度为 0。记录中的 `hintVisible` 只检查元素存在和屏幕位置，空框仍为真。第 202 步成功重开 L-2 自由传送页，第 214 步关闭且旧提示未恢复。

**未测范围**　联合 Web 对角色和车站的手指交接、三地完整收录、长程联运、动态净空、持久存档、Android、Windows 与硬件帧率。云端采用 SwiftShader。独立 C03 Web、两次 CPU 和本次导览触屏没有拼接成一条路线。正式工程、G/B25、主分支、PR 和用户资料均未改动。

## 复核和撤回

`D` 为本目录，`E` 为同分支 `checks/k-mirror-three-landing-20261230`，均取绝对路径。公开记录可直接离线复核，需 Python 3.10 以上。

```sh
python3 -B "$D/verify.py"
```

持有私有来源时，`TREE` 指向用于实验的干净 3771d1c 源码目录。只对可丢弃的隔离副本执行以下操作。该增量已经包含两份 C03 改动，请勿重复应用。如从 437291b 开始，先按 E 的步骤得到 joint。

```sh
set -eu
python3 -B "$E/compose.py" joint "$TREE"
git -C "$TREE" apply --no-index --whitespace=error --check "$D/front-on-journals.patch"
git -C "$TREE" apply --no-index --whitespace=error "$D/front-on-journals.patch"
python3 -B "$D/verify.py" "$TREE"
```

撤回只需反向应用本次增量，恢复原 3771d1c 后可再按 E 的说明分别撤回落点和三处游记。

```sh
set -eu
git -C "$TREE" apply --no-index --whitespace=error -R --check "$D/front-on-journals.patch"
git -C "$TREE" apply --no-index --whitespace=error -R "$D/front-on-journals.patch"
python3 -B "$E/compose.py" joint "$TREE"
```

### 可选私有复演

按 `inputs.json` 中的精确版本准备已有依赖。MOBILE 指 437291b 私测工程，F 为既有 Four 输入根目录，OLD 为 3771d1c 复验输出根目录，A、B 为 5655991 和 15316b7 的仓库根目录。J1 与 J2 分别指它们按各自说明生成的 joint 和 turn 目录，CONTROL 指后者的 `target/candidate`。EA 指 c064f338 的三地检查目录，D3 指 5ecdb49 的 `checks/c03-front-web-20261230`。X 指 6ee8f25 的 `checks/k-mirror-three-web-20261230`。BUILD 指 ce6086e 版本的 `checks/p0-128-four-20261229/build.py`。所有路径为绝对路径。OUT 应为同卷新建的空目录，脚本复用未改动的只读素材，请勿原地编辑硬链接。

```sh
set -eu
python3 -B "$D/merge.py" "$E" "$MOBILE" "$OLD/work/tree" "$J1/coach" "$J2/coach" \
 "$A/forge/c03-mirror-joint/joint.patch" "$B/forge/c03-mirror-joint-web/front.patch" "$F/public" "$OUT/join"
cmp "$D/source.json" "$OUT/join/source.json"
python3 -B "$D/native.py" "$E" "$MOBILE" "$F" "$OUT/join/coach" "$OLD/short/cpu" "$CONTROL" "$EA" "$D3" "$OUT/cpu"
python3 -B "$D/handoff.py" "$E" "$OUT/join/coach" "$OUT/cpu" "$OUT/seat"
xz -dc "$D/walk.json.xz" | cmp - "$OUT/cpu/walk.json"
xz -dc "$D/seat.json.xz" | cmp - "$OUT/seat/seat.json"
python3 -B "$BUILD" "$F/Four" "$OUT/join" "$F/inputs" "$F/public" "$F/ref" "$F/webA/runner" "$OUT/join/web1"
python3 -B "$D/web.py" "$E" "$MOBILE" "$F" "$BUILD" "$X" "$OUT/join" "$OUT/driver"
cmp "$D/build.json" "$OUT/join/build.json"
python3 -B "$D/verify.py" "$OUT/join/coach" "$OUT/join/web1" "$D3/web.json.gz"
```

独立 Web 复验使用固定 Chromium 可执行文件 BIN。驱动按原规则只尝试一次非阻塞锁，资源不足或锁忙直接退出。动作时点随主机变化，比较结束点击后的首个新帧及后续复核，不要求相同步号。

```sh
python3 -B "$OUT/driver/once.py" "$OUT/join" "$BIN" --check
python3 -B "$OUT/driver/once.py" "$OUT/join" "$BIN"
```
