# C03 · J 的试用与回退

## 改动

从 [D 整树](BASELINE.zh-CN.md) 单独派生 J。只对 `src/animation/actions.ts` 施加 [一份小补丁](../../forge/c03-four/mane.patch)。角色不增面，不加骨骼、贴图、灯、采样、碰撞求解、事件或独立时钟。只让已有 `mane` 跟随步相和起跳侧，`tips` 保留原继承和惯性。沿用 D 的 26/s 阻尼。奔跑进入冲刺仍有后扬量，避免 D 在冲刺中退回无抬升目标。起跳先接住上一步的摆臂，再顺着腾空侧换向。进入空中按竖直速度收回。站定起跳保留原目标，拔剑时按已有权重淡出侧摆。正常落地保留 D 横向值，仅将后扬目标从 0.218 调到 0.25 弧度。普通下落、重落、表情、武器、四击及技能曲线均未改。

[参数](../../forge/c03-four/mane.json)沿用原 Forge 的弧度单位，动作二元组表示后扬和侧向角。起步、跑步、冲刺按步相调整，起跳与空中跟随前腿方向。`transfer` 是起跳时侧摆曲线的提前量和过渡时长，单位秒，不改动作时长。保留 D 的 0.25、0.18、合向量 0.29 上界。新增标量在原动作循环中插值。无独立 Blender 工程副本，沿用已有 D 源配方，Blender 只用于离线查验。

[源码回执](source-J.json)记录 857 项中 856 项字节相同，退补丁后整树 SHA-256 回到 `701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae`。重复应用会被拒绝。[生产构建](build-J.json)记录 Web 增加 443 字节，内容哈希传播后 86 个同路径文件仍完全相同，70 项静态资源和 17 项运行库不变。独立启动器只更新网页清单摘要及用户资料隔离名，测试另用全新目录。

## 在私有副本复现

先按[基线说明](BASELINE.zh-CN.md)校验原包、准备 D 和 F。以下使用 Three r180、项目内的 Rapier、Vite、meshoptimizer 和 Node 依赖。Python 需有 NumPy，几何核验使用原 Blender 4.3.2。所有输出放入新的私有目录，不要在已发包或正式工程执行修改。

```sh
set -eu
f=forge/c03-four
t=tests/c03-four
node "$f/mane.mjs" "$W/D" "$W/mane.patch"
cmp "$W/mane.patch" "$f/mane.patch"
node "$f/stage.mjs" "$W/D" "$W/J" J "$W/mane.patch"
node "$f/build.mjs" "$W/J" "$W/D/review" "$R69/inputs" "$OBS" "$CSS" "$W/D"
node "$t/mesh.mjs" "$W/D/review/web/liora.glb" "$W/geometry"
for variant in D F J
do
  for mode in pair variation skills stationary
  do
    if [ "$variant" = F ] && [ "$mode" != pair ]; then continue; fi
    node "$t/probe.mjs" "$W/$variant" "$W/D/review" "$W/$mode-$variant" "$mode"
    blender -b -t 1 --factory-startup --python-exit-code 3 -P "$t/overlap.py" -- "$W/geometry" "$W/$mode-$variant.json" "$W/$mode-$variant"
    if [ "$variant" != D ]; then
      python3 "$t/compare.py" "$W/result" "$W/$mode-D" "$W/$mode-$variant" "$W/$mode-D.json" "$W/$mode-$variant.json"
    fi
  done
done
```

原 `Adventure`、`Physics`、`Character` 在独立平地以 60 Hz 运行。第一个场景保留旧 53 个点的哈希，同时测全 454 个姿态。另测不同起跳步相、转向、冲刺、原地及跑动中出剑。孤立场景不载入世界，使用空纹理跳过无关贴图解码。每一步均保存全部骨矩阵和控制状态校验摘要。CSV 的 tick 是各场景合并记录序号，trial 是起跳或出剑前的移动步数，step 是各次试验内的步号。

Blender 对原模型 27 束后发下段的全部 5,680 个三角形执行原蒙皮及 BVH 三角面相交检查，按六类对象分别计数。相同矩阵可复用同一结果，每步保留。结果里每组三元数依次为有接触的姿态数、累计相交发面、单姿态峰值。不同对象可能共享三角形。发束之间的重叠单独列出。该数值不能量化穿入深度、可见面积或手感，也未覆盖角色每一块衣料。控制摘要包括位置、速度、转向、动作、动作年龄、接地、步相和前腿。除发根和继承的发梢外，所有骨矩阵逐个浮点位比对。

## 回退

直接使用原已发 Four 仍为 D。对只施加过本补丁的独立源码副本，可在 `coach` 目录执行以下命令，PATCH 指向补丁绝对路径。请保留现有资料目录，勿在不同源码版本上强行回退。

```sh
git apply --no-index --reverse --check "$PATCH"
git apply --no-index --reverse "$PATCH"
sha256sum src/animation/actions.ts
```

还原后该文件 SHA-256 应为 `799e276be576e9b6749f75d51a264411df46e42404c80262993db32bf8b85c28`。如需运行，直接打开原私包，或重新从 D 新目录构建，不复用 J 的网页输出。
