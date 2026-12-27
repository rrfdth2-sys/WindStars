# 在授权云机回放 P0-110

保留原目录只读，所有操作使用本目录的独立副本以及空的私有 L。仅应用本目录的候选差分。源哈希、运行时、固定资产、合成输入和历史工具须与 [upstream.json](upstream.json)、[prior-readback.json](prior-readback.json) 一致。不要向仓库上传游戏工程、原始逐步日志、画面、存档、角色资产、浏览器资料或物理世界快照。

沿用 [原核验说明](https://github.com/rrfdth2-sys/WindStars/blob/3f1221940dfed09720da8b44df53adc91e87a7b2/checks/p0-local-20261224/107-track-20261227/REPLAY.zh-CN.md) 中的 A、P、S、B、F、O、N、E、C 和 L。A 与 P 分别为 104、105 的测量工具。S 为原版 96 对应的 853 项已授权工程父目录，B 为对应已复验的生产输出，F 为已核定 inputs，O 为 83/85 的 observe.mjs，N 为原生 B1 夹具，E 为合成 seed.json，C 为已验证的 Chromium 可执行文件。L/stock 只读指向核对通过的 96 原始入口。H 为 [归档 107 核验目录](https://github.com/rrfdth2-sys/WindStars/tree/3f1221940dfed09720da8b44df53adc91e87a7b2/checks/p0-local-20261224/107-track-20261227)。只读取这些历史分支中已锁定的工具和证据。

## 单段构建和原生对照

在有 Python 3.11 以上、Node 24、既有获授权依赖及足够空盘的原测试环境中执行。构建使用 TypeScript 5.9.3、Vite 6.4.6、Three 0.180.0 及 Rapier 0.17.3。保留 Python 断言。

```sh
sha256sum -c SHA256SUMS
python -B verify110.py
mv SHA256SUMS "$L/archive-SHA256SUMS"
build_segment() {
  python -B build110.py "$A" "$S" "$B" "$F" "$O" "$L" "$1"
  cp "$L/$1/candidate.json" "$1.json"
}
run_segment() {
  python -B native110.py "$H" "$A" "$P" "$L" "$S" "$N" "$F" "$E" "$1" repeat "$2-$1"
}
build_segment on
run_segment A ride
run_segment B ride
python -B audit110.py "$L" ride
```

内部参数 repeat 沿用原观察器名称，启用逐步内求解计时。末尾的目录名决定本次场景。A 为原 96，B 为单开 110。原生模拟 DOM、内存合成存档，正常按钮、摇杆与键盘事件驱动，不重写位置、加速度、路权或碰撞结果。未调用图形渲染器。原生和网页分开统计。

## 离线 Web 和回退

```sh
python -B web110.py "$H" "$P" "$A" "$L"
cp "$L/identity.json" web-identity.json
python -B "$L/serial.py" "$L" "$C" testB web-B
python -B "$L/serial.py" "$L" "$C" testA web-A
python -B webstats110.py "$L" B A
build_segment off
build_segment rollback
```

脚本要求其他 Playwright 浏览器不在运行，留足内存和空盘，并在另一浏览器出现时退出本次浏览器。通过各自原始生产包的启动器和可逆观测副本，固定高画质、关闭自适应、480 × 300、SwiftShader。原站外合成档、原键盘事件、原站台按钮真实点击。记录每次模拟的时长、真实内求解、查询和客车状态。两版各自独立启动，不强制同步渲染帧数或物理次数。按实际位移对齐 680 步，含速度已归零但里程仍变化的末步。

## 反例和复测

每例使用独立场景进程。只在测试驱动注入外来原生物体、禁用或改变真实轨头或替换同名所有权记录。没有修改运行中的探测返回值、封门许可、减速度或调度结论。负例的状态断言在注入之后才接受原车次进入保护停车。


最初只停用轨头就要求停车，严格断言失败。下面在空的独立夹具目录内还原当时的测试器。故意失败的日志在最终断言前只落盘了 1,140 步，另外七个事件由失败报告保存，禁止拼接或补造。若没有预期的断言失败就停下复核。

```sh
test ! -e "$L/gap-B" && test ! -e "$L/initial-top-only" || exit 1
mkdir "$L/strict"
cp native110.py candidate.patch scenarios110.py strict110.patch "$L/strict/"
(cd "$L/strict" && git apply strict110.patch)
if python -B "$L/strict/native110.py" "$H" "$A" "$P" "$L" "$S" "$N" "$F" "$E" B repeat gap-B
then
  exit 1
fi
mv "$L/gap-B" "$L/initial-top-only"
cp "$L/strict/scenarios110.py" "$L/initial-top-only/scenarios-original.py"
python -B limits110.py "$L"
```

正式反例中，head 重现单独失去轨头并观测真实命中高度，gap 才是同时失去同一个截面的三件钢材。两者不可混淆。stopEmpty、stopEast 和 stopWest 在正常移动中点击原停车按钮。owner 替换同名所有权对象。block 注入站台障碍。shade 和 shape 分别测试低矮外物及轨头形变。cold 在调度预检时临时失去承托，随即恢复，观察当次行程是否仍坚持全检。下列命令均串行执行。

```sh
run_segment B stopEmpty
run_segment B gap
run_segment B block
run_segment B owner
run_segment B stopEast
run_segment B stopWest
run_segment B head
run_segment A head
run_segment B shade
run_segment B shape
run_segment B cold
run_segment A stopEast
python -B faultstats110.py "$L" stopEmpty-B gap-B block-B owner-B stopEast-B stopWest-B head-B head-A shade-B shape-B cold-B stopEast-A
python -B trail110.py "$L"
python -B prefix110.py "$L" head stopEast
python -B verify110.py
```

每次测试后先完整回读本地分块、读取明细与完成记录，再提取脱敏摘要。before-events 只统计注入、停车或形变发生之前双方真实走过的前缀。初次严格断言失败不计入计时。每个固定步计一次实际求解，各项 P95 用独立最近秩计算，毫秒为单位。摘要中 heads 为累积轮轨计数，事件内 heads 六个数依次为本步运行检查、车体、预检、目标边实际 head 调用、接缝辅助命中与失败计数。累计调用跨步包括按钮回调，固定步内时钟只覆盖该步计时器。

SHA256SUMS 仅适用于原存档。重跑时在副本中先核对存档并将它移至私有输出目录，数值时钟和原始哈希随环境变化，再执行 verify110.py 检查新结果。测试资料只保留局部行程编号、相对距离、计时、动作和哈希。依赖的原始私有工程和合成夹具均需既有授权。
