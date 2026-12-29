# C03 · 四项输入候选的兼容性

**独立 HOLD，继续使用 Four D。** [四项差分](../../forge/c03-quad/quad.patch)包含 Cue、Corner2、WallJump、TapAim。原生短测支持保留组合。共享渲染锁一次非阻塞检查[繁忙](render-status.log)，未等待或再试。真实 Web、Android、Windows 和人工手感均 **NOT RUN**。

## 本轮实跑

从 [Four D 63de75b](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab) 的草原入口新建原生会话，使用完整场景、实际 Adventure、原角色与 Rapier。五组共 923 个求解步、52 个输入事件。原生宿主适配屏幕、触点捕获、存储、资源读取与音频。没有传送、设定敌人、造伤害或中途改写状态。每步检查实际求解计数、未乘车、接收端关闭和双挡架。原生触点由定时脚本送往原入口处理器，未测浏览器事件分发。

| 重放与原始记录 | 对照 | 结果 |
|---|---|---|
| [350 ms 右闪，102 步](right.json.gz) | [独立 TapAim 前 102 步](../c03-longframe-20261229/TapAim-stall.json.gz) | 向右 4.422 米，向前 0.018 米 |
| [600 ms 左 Q，114 步](left.json.gz) | [独立 TapAim 左 Q](../c03-longframe-20261229/TapAim-q-stall.json.gz) | 向左 0.688 米，向前 0.011 米 |
| [三项版取消](old-cancel.json.gz)及[四项版取消](cancel.json.gz)，各 196 步 | 两个全新入口，同一组触摸输入 | 事件、回调、逐步状态和分段结果全部相同 |
| [原侧坡，315 步](match.json.gz) | [三项版同路线](../c03-combo-20261229/match.json.gz) | 位置、速度、动作、接触及形状记录逐项相同 |

- 两个方向测试各自从相同的第 60 步起点开始。点按发生在第 23–43 毫秒，摇杆第 81 毫秒松开，第一批更新均为原来的 6 个固定步。第 61 步分别进入 dodge、lunge。每步位置、朝向、队列及输入记录都与对应的独立候选相同。间隔来自受控调度，不能据此推断设备帧率。
- 正常触摸取消先按住攻击，发出 pointercancel 并丢失捕获后，第 73 步待机，无残留挥剑。第 85 步第一剑，第 97 步后按闪避，第 102 步闪避收招。第 135 步踏风突进，第 156 步后按闪避，第 161 步进入闪避。此时旧文字仍可能显示“踏风突进”，以动作状态判断。第 196 步回到待机。
- 侧坡沿用此前真实触屏记录的 8 个事件。第 254 步接触侧壁，第 255 步仍在冲刺，第 301 步起跳，全段未攀爬或开翼。没有重复长路线。

## 兼容性判断

[配方](../../forge/c03-quad/recipe.py)先验证原 D 的 857 项和八种既有源码摘要，再按 D 行号提取各补丁。继续沿用 [f913855](https://github.com/rrfdth2-sys/WindStars/commit/f9138553e66b0377665e6845b98558c29cbee239) 对坡角与贴墙起跳共用攀爬条件的处理。TapAim 对 game.ts 仅替换原 D 第 773、818、830 行，与前三项没有交叠。对每种组合再从对应旧版独立替换同三条语句，得到完全相同的 game.ts。四项版 main.ts 和构建后入口摘要均与 [160b371](https://github.com/rrfdth2-sys/WindStars/commit/160b371fb39fd68b9ea26e70589b71e1071c192d) 的 TapAim 相同。

暂存仅供新接受的触屏地面 Q 或闪避使用，下一步立即消费或舍弃。原攻击输入归属和命中提示逻辑保留。出招方向单独传给朝向和动作处理，侧坡及贴墙条件继续使用实时移动向量。没有改固定步、速度、技能判定、地图、物理、轨道、联锁、存档、角色资产或画质。未混入铁路 K、CrestLand 或其他候选。

**历史证据单列。** [三项版记录](../c03-combo-20261229/README.zh-CN.md)中金属灵体四击实扣 106、正面上墙、406 步贴墙后起跳和 443 步离墙后开翼均已从归档日志复核。旧战斗用键盘出招，旧墙面路线只用移动、冲刺、转镜或跳跃。其事件都没有触屏 Q 或闪避请求，无法启动新方向分支。四项版未重跑这几条实战与上墙路线，未新增实战命中结论。

**保留两个边界。** 普通轻推若在下一次更新前已经松手，仍可能漏采。350 ms 长帧右闪结束时人物朝前，偏航为 0°。旧分帧样本持续推杆三个固定步，偏航 −45.63°。落点相同，原生角度差不足以判断侧闪观感或玩家是否想转身。本次没有补走或补转。后续真人验收可直接比较短推、右闪和左 Q。

## 完整性与撤回

[源码](source.json)覆盖全部 16 种选择、83 项校验和 64 个单项增删方向。854 项文件未变。改动只涉及 src/main.ts、src/game.ts 和 tools/m04-69.mjs 中两条相应指纹。[构建](build.json)通过 TypeScript、101 项入口核对、29 个可达分块、30 项存储测试和 6 项读取前拒绝。70 项静态资源及运行库不变，Web 比 D 增加 1,730 字节。保留 Vite 大分块警告。[输入区域外的入口核对](entry-diff.json)和[新旧记录索引](runs.json)可独立检查。

在证据分支根目录运行 `python3 -B tests/c03-quad/check.py`，仅核对归档证据。私有环境可运行 `python3 -B forge/c03-quad/recipe.py "$D/coach" "$W/Quad" --stage` 在不存在的输出路径生成独立副本。原生复跑还需要已有的本地 Four 资源和测试适配器。构建后，设置 D、Q、I、Z、W 分别指向原 D、原生宿主、三项、TapAim 和四项工作区，执行 `python3 -B tests/c03-quad/run.py right left old-cancel cancel match`。不上传这些私有目录。

完整补丁只用于独立 D 的 coach 副本。整份撤回执行 `git apply --no-index --reverse --check "$PATCH"` 后执行 `git apply --no-index --reverse "$PATCH"`。单独撤回时，从完整四项版选取下表一项，先执行 `git apply --no-index --check "$DROP"`，再按正向应用。每一份都在独立副本验证了撤销及恢复的全部 857 项。切换其他选择前先恢复四项版或由配方重新生成，避免陈旧指纹冲突。

| 单项差分 | 保留项 | 源码编号 |
|---|---|---:|
| [撤回 TapAim](../../forge/c03-quad/drop-tap-aim.patch) | 完整三项版 f913855 | 7 |
| [撤回 WallJump](../../forge/c03-quad/drop-wall-jump.patch) | Cue、Corner2、TapAim | 11 |
| [撤回 Corner2](../../forge/c03-quad/drop-corner2.patch) | Cue、WallJump、TapAim | 13 |
| [撤回 Cue](../../forge/c03-quad/drop-cue.patch) | Corner2、WallJump、TapAim | 14 |
