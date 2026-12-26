# C03 蓄力移步时的朝向

**定向修复通过，整体验收仍为 HOLD。** 基于 [3b0f873](https://github.com/rrfdth2-sys/WindStars/commit/3b0f873dae953b5b2ff712698177d01ba66d476f) 的独立候选。唯一运行时代码是 [charge-turn.patch](charge-turn.patch)，只改 `src/game.ts`。本分支延续既有审计方式，保留差分和原始回执。私有世界、角色资产、存档、依赖和安装包均未入库。

## 复现和修复

在完整 R8 场景中，用原版 95 血金属敌人复现。只在每个用例开始定位角色。第一例从敌人出生点沿负 Z 方向 6.3 m、背对敌人的位置起步，不移动敌人、不替换 AI。稳定 36 步，按攻击 28 步，再向后轻推 0.30 持续 24 步，先松攻击，下一步松杆。沿目标方向移动 0.034538 m，松手仍背向敌人。原判定半径 5.1 m，水平距离 3.649408 m，高差 1.166650 m，射线 3.663119 m 全通。

摇杆整形后为 0.162242，平方低于 `faceSword` 的 0.03 转向门槛。蓄力减速到原速度的 22% 后达不到普通转向速度。既有微步分支要求 `hold < 0`，把正在蓄力的真实移步排除了。推得稍大时，起步动作又会接管蓄力姿态。

补丁沿用原 `chargeProgress >= .28` 姿态条件。蓄力时保留角色的蓄力动作，避免新起步、急转和制动抢占。只有原微步条件成立且没有贴墙时，才允许蓄力步按支撑面相对位移转向。已承诺的出招继续锁向，原摇杆曲线、速度、角度插值、招式接口、时限、伤害和碰撞条件均保留。未改物理调度、铁路、地图、旧档、模型或动画。

|观察|接续候选|本次补丁|
|---|---:|---:|
|完整世界 7 项，1,213 步|1/7|7/7|
|一档松手时反向误差|180°|0.628525°，第 16 步进入 5°|
|同一松手后第 24 步，实际敌人血量|95 → 95|95 → 38|
|二档反向微推后回中，前后练习目标实扣|82 / 0|0 / 82|
|死区内微推，前后练习目标实扣|82 / 0|82 / 0|
|左右微推各自误差|90°|0.314263°|
|入口定向测试|9/19|19/19|
|60 Hz 呈现、0.54 横推，姿态中断 / 光效或计量条中断|9 / 22|0 / 0|
|既有技能入口回归|54/54|54/54|

[完整世界前](turn-before.json) · [后](turn-final.json) · [入口前](entry-before.json) · [后](entry-final.json) · [原技能前](skills-before.json) · [后](skills-final.json) · [动作数学](math-final.txt) · [机器对照](comparison.json)

完整世界原生测试挂载三个铁路服务和 66,100 个碰撞体，通过合成 DOM 调用原控制回调。七组逐步位置、速度、支撑面相对移动和接地状态的哈希均未变。入口测试在独立地面和座椅夹具中调用实际输入与呈现循环。10、30、60、120 Hz 为模拟呈现频率，八条物理轨迹均与对应基线一致。原通过的九项记录逐项未变。受击中断蓄力，恢复后只出现一次主动轻击。座椅起身 40 步残移 0.000008 m，重新输入可移动 1.648760 m。镜头旋转后和手柄轻推也可转向。

[未采用的中间版](entry-intermediate.json) 已恢复蓄力移步，缺少贴墙保护，13/19。接触墙面时物理解算产生不足 1 mm 的正反向修正，仍能诱发 76° 至 86° 转身。最终新增的蓄力微步分支检查 `!phys.wall`，六个双向贴墙用例均保留原朝向。

## Web 和保留项

- [构建前](web-check-before.json) 与 [构建后](web-check-final.json) 各 95 个文件，70 个静态文件与原 R8 逐字节一致。干净 R8、接续版本和最终补丁都经独立重构，文件和对应构建回执均一致。原 R20 为 65 骨、28 个动画片段。工程 `tsc --noEmit` 通过。
- [Web 前](web-before.json) 与 [Web 后](web-final.json) 在 Chromium 158 的 SwiftShader 下加载生产入口。临时配置只从本地返回 Web 文件，CDP 触摸按住攻击，再用第二指向右轻推 0.30，经过 24 个显示帧后取消，回中点 Q。只读观察器不提供朝向，用无摇杆 Q 的实际位移验证。右向点积 0.000118 → 1，六个观察点均有绘制、挡架保持实体关闭、六个合成旧键未变。Web 有 66,220 个碰撞体，显示帧与原生固定步不同，位移长度不作速度比较。
- [首试 960×540，DPR 0.5](web-layout-hold.json) 在攻击按钮中心命中检查处停止，保留遮挡 HOLD。成对测试使用相同的 1280×840、DPR 0.36，仍检查真实触点。未改布局或跳过触点检查。没有 Android、实体设备、硬件帧率或签包结果。
- [空连前](air-before.json) 与 [后](air-final.json) 均为 10/12。去掉新增只读 `trace` 字段后，12 项和 2,700 步轨迹与[原记录](../cloud-c03-world-motion-20261224/field-2.json)相同。0°、90°、180°、−90° 实扣依次为 196、241、241、99。0° 落击高差 4.779160 m 超过 2.2 m。−90° 上挑射线 1.436895 m 中仅 0.316148 m 畅通，反挑高差绝对值 2.479993 m，回旋时目标在背后且高差 2.768834 m。练习目标固定在原位，未对空连放宽判定。[observe-air.patch](observe-air.patch) 仅用于独立测试目录。
- [车站前](yard-before.json) 与 [后](yard-final.json) 使用原工程车站和乘车服务。召车、走过 0.78 m 踏板、带蓄力落座、站起均到达原检查点。蓄力清除，起身队列和攻击记录为空，40 步残移 0 m。走出后按收板，三步后 `dock.open` 仍为真，均在第 1,272 步保留[原有 HOLD](../cloud-c03-world-motion-20261224/yard-input.json)。后续检查未执行，未修改 M02。车站旧脚本只记录入口指纹，两份游戏源码指纹见[来源核对](source-check.json)。
- [上一阶段](../cloud-c03-world-motion-20261224/release-comparison.json) 已松手的取消保护保留。旧 25 项没有复跑，38 步 0.420296 m 仍按原记录 HOLD。仅使用固定合成副本，未读写玩家存档。未改 B25、冻结 C03、正式地图、PR 或主分支。

## 核对和复跑

仅核对已提交证据时，在本审计分支根目录运行。退出 0 表示回执一致，`comparison.json` 仍标记 HOLD。

```sh
node tests/c03-world-motion/compare-turn.mjs | cmp - checks/cloud-c03-control-20261226/comparison.json
```

[来源核对](source-check.json) 收录原 R20 及车站适配器的 15 个 Git blob、原测试包角色指纹、上一候选 80 个链接文件的元数据、R8 的 38 份宿主文件和 5 份输入校验、补丁顺序及测试脚本指纹。七份原差分之后，`main.ts` 和九个角色相关模块与 `field-2.json` 相同。叠加 `release-ownership.patch` 后的完整世界 `src/game.ts` 为 `7dcf8799…`，本次为 `554b9eca…`。比较 273 个 `src` 文件仅此一项变化。原 R20 加车站适配的局部版本与完整世界源码指纹不同，局部版只验证已有微步改动后本差分可应用和回退。

实际重放需要本机已有的干净 R8 私有源码 `R8`、已安装的锁定依赖、恢复目录 `REC` 和 Chromium 可执行文件 `CHROMIUM_BIN`。均用绝对路径。恢复目录包含 `c03-composite-r8-on` 及其同名 `.receipt.json`、`field-habitat-v1`、`return.json`、`shaft.json`、`flora.json`、`c03-donor/model/liora.glb`。Node 24.24.0、Three 0.180.0、Rapier 0.17.3、esbuild 0.25.12、Vite 6.4.6、TypeScript 5.9.3、Playwright 1.66.0。使用新副本，关闭额外世界覆盖。

```sh
set -eu
umask 077
S="$PWD/tests/c03-world-motion"
A="$PWD/checks/cloud-c03-world-motion-20261224"
B="$PWD/checks/cloud-c03-control-20261226"
W="$REC/c03-composite-r8-on"
T=$(mktemp -d)
cp -a "$R8" "$T/before"
for p in input-ownership short-walk pose-cost camera-elapsed foot-transfer charge-feedback blade-trace release-ownership
do
  git -C "$T/before" apply "$A/$p.patch"
done
cp -a "$T/before" "$T/final"
git -C "$T/final" apply --check "$B/charge-turn.patch"
git -C "$T/final" apply "$B/charge-turn.patch"
(cd "$T/final" && node node_modules/typescript/bin/tsc --noEmit && node tests/c03-math.mjs)
node "$S/turn-prepare.mjs" seed "$T/before" "$REC" "$T/seed.json"

# 归档原脚本。只有 field 模式会导入额外几何观察器。
git archive 3b0f873dae953b5b2ff712698177d01ba66d476f tests/c03-world-motion | tar -x -C "$T"
git -C "$T" apply "$B/observe-air.patch"
H="$T/tests/c03-world-motion"
export CHROMIUM_BIN
for v in before final
do
  D="$T/$v"
  node "$H/run.mjs" "$D" "$W" entry > "$T/skills-$v.json"
  node "$S/run.mjs" "$D" "$W" turn > "$T/entry-$v.json" || test "$v:$?" = before:1
  for mode in turn field yard
  do
    driver="$H"
    if test "$mode" = turn; then driver="$S"; fi
    rc=0
    node "$driver/yard.mjs" "$D" "$W" "$REC/field-habitat-v1/districts.json" "$REC/flora.json" "$T/seed.json" "$mode" > "$T/$mode-$v.out" || rc=$?
    sed -n 's/^C03_REPORT //p' "$T/$mode-$v.out" > "$T/$mode-$v.json"
    test -s "$T/$mode-$v.json"
    if test "$mode/$v" = turn/final; then test "$rc" = 0; else test "$rc" = 1; fi
  done
  node "$S/turn-prepare.mjs" build "$D" "$REC" "$T/web-$v"
  node "$S/check-web.mjs" "$W" "$T/web-$v" > "$T/web-check-$v.json"
  node "$S/turn-web.mjs" "$D" "$T/web-$v" "$T/seed.json" > "$T/browser-$v.json" || test "$v:$?" = before:1
done
git -C "$T/final" apply -R "$B/charge-turn.patch"
diff -qr "$T/before/src" "$T/final/src"
```

对照时检查每个失败的具体断言。预期的 1 分别来自旧转向基线、两版各两项空连、两版收板及旧 Web 方向，其他错误须单查。`field-*.json` 对应本目录的 `air-*.json`，`browser-*.json` 对应 `web-before.json` 和 `web-final.json`。回退时只逆用 `charge-turn.patch`，保留八份既有差分。
