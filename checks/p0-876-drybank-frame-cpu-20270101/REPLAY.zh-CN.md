# 复算、独立重放与撤回

本目录只含原生 QA、脱敏数字和摘要。保留归档数据，绩效复测另写新目录。无需实绘锁。

## 无私有包复算

在本目录使用 Python 3.12，保留断言和原 LF 换行。

```bash
set -eu
set -o pipefail
sha256sum --check SHA256SUMS
python3 -B verify.py | cmp - summary.json
python3 -B verify.py --csv | cmp - frames.csv
```

[raw.json](raw.json) 记录五份数字观察的字节数和解码后的 SHA-256。按 Base64、gzip、UTF-8 JSON 依次还原，保留末尾换行。原始进程输出直接封装，没有重新编码帧数组。

|文件|用途|
|---|---|
|[initial](initial.gz.b64)|初筛原版，54 个状态点，不含提交 ID 缓冲|
|[A1](A1.gz.b64) · [B2](B2.gz.b64) · [A3](A3.gz.b64)|原版、开启独立算术试件、再回原版，每次新建空白内存档|
|[paired](paired.gz.b64)|10 个短回调，同一活场景 6 个视图的逐块等效检查，回调时钟手动留空|
|[guards](guards.json)|原交付 Three.js 小场景，按原方法对照，负零和非有限值也比较，未写入真实场景|

[verify.py](verify.py) 复核每份载荷的原始摘要、输入、分段之和、步号、回退次数、原控制状态、计数、目标叶快照、同场景有序列表及已观察的回归。它只校验本次归档。末尾对地下 P95、进程间不相等、状态摘要等断言不应拿来约束其他机器的新结果。

## 计时与验证边界

- [native.mjs](native.mjs) 校验启动器的 101 个 Web 项及原入口。用 Node 同步加载钩子在内存中替换观察边界、渲染后端和启动就绪读取。原始摘要在钩子改写前校验。宿主用原按钮的 click 和原 onkeydown / onkeyup 回调，没有写入角色状态或强制通过任何联锁。已安装版本查询模拟为 204，初始存储为空。使用原入口的资源加载，观察到 63 个宿主加载项。
- [instrument.mjs](instrument.mjs) 在原代码唯一匹配处记区间终点。每一行按阶段、线程 CPU 毫秒、单调墙钟毫秒排列。CPU 取 process.threadCpuUsage 的用户态与内核态和。时间量化使很短区间可能读为零，不能当作没有执行。地下两轮原版地被都读到零，百分比为 null。各段按相邻终点相减，若出现同名方法之外的临近语句，耗时一起归入该段。
- 固定步从 simBegin 完成至 simEnd 完成。矩阵从该视图进入更新至 onBeforeRender 之前，含相机更新。投影列表从 projectObject 开始至 list.finish 之前。阴影区间含 WebGLShadowMap 的 CPU 分发。列表宿主复用锁定 r180 源码，截断光栅、驱动、程序编译、真实缓冲绑定和上传，不能据此判断 GPU。整个回调含相同观测开销，捕获完成后的 SHA-256、控制事件、菜单执行及事件循环等待均在外。
- 出生点的 ms、cpu 为未计时占位零，不进入统计。每个后续回调用 50 ms 合成间隔，每个常规回调实际推进 3 步。原星图重新设时后，过渡观察为步 84 到 88。常规比例是 B 累计值除以 A1 和 A3 累计值的算术均值再减一。P95 取排序后向上取整的 0.95n 项。实际操作没有用时间间隔推断实时 FPS。
- [trial.mjs](trial.mjs) 对原生观察器作相同的内存封装，A 与 B 的 runner 摘要相同。B 在出生后才调用 install(true)，其余不安装。对照共用 [observe.mjs](observe.mjs) 的命令计数与摘要。按通道、对象、几何和材质 ID、材质分组、范围、实例数及 renderOrder 写入 Int32，最后计算摘要。它是程序内分发指纹，不能定位跨进程漂移或证明材质内容。快照按对象顺序、ID、显隐、脏位、图层、局部与世界矩阵的 Float64 原始位存摘要。
- [pair.mjs](pair.mjs) 在本次投影排序后暂停宿主的下一阶段。只选择已核为原更新函数的 35 组和其下的 7,138 个对象，先确认无交叠、自定义更新、骨骼蒙皮和 LOD。先给两侧各两遍预热。交替 ABBA 和 BAAB，每个块只计 12 遍组更新，安装和卸载、全场状态核对及重新投影排序均在计时外。保留每块 CPU 微秒及墙钟纳秒。重新投影不再调用场景的 onBeforeRender 或材质渲染回调。按全场状态、投影顺序、对象、几何、材质、分组、深度、阴影标志和投影光源 ID 比较，再由原宿主继续。统计项 hits 指目标组及其全部后代，不只包含命中简式的叶。
- 局部试件针对锁定模块中的普通对象。动态替换 Three 原型、另加属性访问器或非标准可变矩阵后不能推定等效。没有验证无法观测的图像、实机时延、阴影纹理、远距离探索或新版本扩展。

## 已获准持有原包的环境

Linux x64、Node 24.24.0、Python 3.12、原锁定 Three 0.180.0、Rapier 0.17.3 与 @napi-rs/canvas 0.1.100。使用既有依赖，未下载、解压新包或重新构建。DB 指向原 DryBank ZIP，STOCK 是含 play.mjs、web 和 runtime 的已保留干净目录，T3 指向已锁定的 three 包目录，NODE_PATH 包含 Canvas 绑定。四个宿主文件放在同一个 HELPERS 目录。路径都使用绝对路径。

|宿主文件|来源|
|---|---|
|env.mjs|[aac67d80](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)|
|lists.mjs|[f3bc215a](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs)|
|host.py|[9b693874](../p0-876-drybank-board-mounts-20270101/host.py)|
|qa-trace.json|[9b693874](../p0-876-drybank-board-mounts-20270101/qa-trace.json)|

[inputs.py](inputs.py) 把 119 项输入逐字节对回 ZIP。host.py 仅为旧 DOM 描述兼容而投影 script src 和 link href 两个惰性属性。实际加载仍由原入口及其真实资源 URL 完成。宿主可能提示重复 Three 实例与旧式 Rapier 初始化。发布版对象来自原 Three 模块，CPU 列表来自同版本且摘要已核的渲染源码。下面为可选的独立复现流程，所有输出均使用新路径。

```bash
set -eu
set -o pipefail
umask 077
export NODE_PATH
D=$(mktemp -d)
python3 -B inputs.py "$DB" "$STOCK" "$HELPERS" | cmp - inputs.json
python3 -B "$HELPERS/host.py" "$STOCK" "$D/root"
ln -s "$STOCK/web" "$D/root/web"
node guard.mjs "$STOCK" "$D/guards.json"
cmp "$D/guards.json" guards.json
native_run() {
  timeout --kill-after=8s 150s nice -n 9 taskset -c 7 node \
    --max-old-space-size=3000 --v8-pool-size=1 "$1" "$STOCK" "$D/root" \
    "$T3" "$HELPERS" "$D/$2.json" "$3"
}
native_run native.mjs initial profile
native_run trial.mjs A1 A
native_run trial.mjs B2 B
native_run trial.mjs A3 A
native_run pair.mjs paired paired
mkdir "$D/evidence"
python3 -B pack.py "$D" "$D/evidence"
```

本次初筛、单个主对照和同场景控制的原始超时上限分别为 145、150、140 秒，均在上限前完成。当时使用可用 CPU 7，三臂依序执行。CPU 可用性不同时需记录环境差异。重新执行只用于验证，观察档不能替代完整产品。

## 关闭和撤回

交付入口没有加载试件。A 的 QA 脚本只准备并观察分组，B、小场景和同场景对照才显式开启。B 使用实例级 updateMatrixWorld，退出前调用 off 删除本次仍持有的钩子。该操作可重复，若其他代码已替换方法则不覆盖它。主入口、正式地图、引擎模块和玩家档均无需回写。要继续原版游戏，直接使用已交付启动器。
