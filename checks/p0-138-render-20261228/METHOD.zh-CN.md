# P0-138 采样与判读

## 原件与观测边界

[原始提交 5494666](https://github.com/rrfdth2-sys/WindStars/commit/54946666744e73fb7a04f08e4ecc4f8946621537)对应的私有 854 项源树和原交付逐项核验。对照[原件指纹](identity.json)。本轮所有会话都走原版。证据分支沿用 [P0-137](https://github.com/rrfdth2-sys/WindStars/commit/e1592128d9bd891ff47b8ad5bf6f0bf437b20e93) 的文档历史，没有加载该分支的补丁。复查了 137 的建格、136 的首次分配、134 的工坊上传、129 的分段计时和 [R8-63 旧硬件记录](https://github.com/rrfdth2-sys/WindStars/blob/6ce476cb0b40461c05024777d8dda78b591aaf29/checks/r8-63-rx7700s-surface-20261228/README.zh-CN.md)。在该证据链的进度文件及分支检索中未找到单列的 P0-135，未借用其他编号补写结论。

原 Play-High.cmd 通过 Node 调用 play.mjs。云端使用同一模块的 openWorld 高档入口及其文件验证和离线映射，传入独立测试配置、已校验 Chromium、固定视口和软件后端参数。未执行 Windows 批处理。每次从空白配置进入风语草原，经设置界面关自适应和时间流逝，固定晴天 9.10。高档、DPR 1、4× MSAA、24 位深度。478 × 237 沿用 [137 的云端诊断窗口](../p0-137-meadow-20261228/TIMING.zh-CN.md)。原生分辨率的像素负担不能从这里推算。

右键按住并依次横移到相对于起点的 49、147、49、147、49、147、49、0 像素，松开右键后按 W。采集每次可信输入后的第一帧及步行前七帧。保留首个 49 到 W7 之间的全部中间回调。W7 的后续 RAF 取自下一帧。输入来自浏览器的鼠标和键盘事件，未直接赋值相机、角色或物理状态。初始参考帧、中间帧、输入帧的序号分开。起点、动画相位和异步队列在不同会话间可能有差异。

## 时间口径

- 原版 src/main.ts 第 1220–1236 行将一帧新增的累积量限制在 0.1 秒。src/physics.ts 第 11、42 行给出 1/60 秒固定步。以原有帧计中 fixed、steps、solverCalls 交叉检查，推进秒数取实际步数除以 60。记录从本帧到下一帧的 RAF 时间戳差、Chromium 实际回调入口差及回调持续时间。它们有不同边界。RAF 时间戳可能在回调真正开始前已经确定。没有硬件呈现时标。
- src/main.ts 第 1457–1472 行调用反射、主视图和调色。用同一进程、同一线程且包含该帧三次 render 标记的唯一 FireAnimationFrame 作为外层。ts、dur 是墙钟，tts、tdur 是渲染主线程运行时间。差值包括排队、被调度出去和其他等待，只有与原生事件匹配的部分才分配给具体等待。渲染线程之外的 CPU 单列。
- Three 0.180.0 的 WebGLRenderer.js 第 1530–1680 行显示调用顺序。每一视图单独量 scene.updateMatrixWorld，随后到列表初始化完成这一段含相机、裁剪准备及生产 onBeforeRender 中的原有区域选择。列表 init 返回到 finish 入口包围 projectObject，包括递归、视锥、LOD、资源更新和入列。XR 关闭。它只约束整段开销，无法把其中每个操作拆开。finish 和 sort 分开。
- shadowMap.render 前后直接读取已有 renderer.info.render 的增量。Three 的 WebGLShadowMap.js 第 71–209、342–403 行包含开关短路、设置目标、清空、更新灯光矩阵、遍历和实际深度提交。阴影返回至 render 返回标作 color，包含灯光、背景、材质、颜色绘制、目标处理和恢复，也可能在此等待更早的命令。主视图总量已含阴影，颜色调用和三角面按减法拆开。
- 原 src/sky.ts 第 213–239 行先调整镜像相机、天空和水面，关闭阴影自动更新绘制镜面，结束后恢复。第 257–259 行让太阳和目标跟随角色。两个视图的层、视锥、可见和变换有差异。测得两次矩阵调用本身不足以证明整棵树可跳。贴图对象相同仅说明复用分配，内容仍可能每帧变化。

## 怎样辨认等待

[外部观察器](phases.mjs)只在页面中临时包裹原函数，所有路径执行原调用。阶段会话没有包裹逐笔提交。阴影细分会话只在主视图 shadowMap.render 内包裹 Three 的 renderBufferDirect，返回时恢复。轻量对照仅保留三次 render 进出标记、输入、原帧计和回调追踪，不打开 gpu 类别。各次均未包装 WebGL API。设备、深度和样本数在窗口之前读，错误与上下文状态在窗口之后读。没有插入 finish、flush、围栏、GPU 查询、截图或像素读回。扩展列表中有计时器也不构成硬件证据。

[跟踪器](track.mjs)使用 blink.user_timing、devtools.timeline 和按需启用的 gpu 类别。只计算同一 CrRendererMain 上的 CommandBufferProxyImpl::WaitForGetOffset，按事件在回调内的实际交集归属。事件不重叠，父层时长不再叠加。

- space 由 CommandBufferHelper::WaitForAvailableEntries1 包围，表示等待可写命令条目。它可能为更早的帧或其他视图排队。只确定阻塞发生位置，不追溯到某个三角面。
- sync 由 ImplementationBase::WaitForCmd 包围。两轮中这些叶子同时都在 CommandBufferHelper::Finish 内。按外层 GLES2Implementation::GetProgramiv、GetShaderiv 另标 program 或 shader。跟踪器仅保留持续至少 250 微秒的这两类父事件。没有检测到这样的父事件时记为空，不猜具体查询。WebGLProgram.js 第 918 行之后的首次使用和 WebGLUniforms.js 第 1102 行附近都可能引入状态获取，当前跟踪没有每次调用的参数和 JS 栈，不能确定查询枚举或单独算出编译耗时。
- CommandBufferHelper::Flush 独立统计。它是浏览器内部事件，不能直接当作游戏代码调用 gl.flush。统计窗口为第一次输入回调开始至 W7 回调返回，包含回调之间的同线程活动。图形进程仅保留耗时至少 50 ms 的 Scheduler::RunTask、GLContextEGL::MakeCurrent、CommandBufferStub::OnAsyncFlush 和 SharedImageStub::OnDestroySharedImage。按种类先求时间并集，再与渲染主线程等待求交。不同种类可能嵌套。并发重叠无法确定依赖关系。
- 三次均按同一个锁串行。第一轮系统采样依赖 procfs 的 children，云端未提供该项，进程时间保留为空。第二轮改用父进程编号追踪本次子树，使用 Chromium 元数据中的 CrRendererMain、CrGpuMain 进程编号对应 `/proc/<pid>/stat` 的进程 user + system 时间。最后一轮省去命令行识别。系统采样约每 125 ms 一次，时钟为 Linux 单调时钟，计数频率 100 Hz。按大于等于 1 秒的叶子等待，在其内部第一和最后一个有效采样点之间做差，端点之外的时间舍去，无线性插值。进程 CPU 包含多个线程，不能和渲染主线程 CPU 相加，也不能换算成显卡利用率。

## 读表约定

[阶段明细](phases.json)、[阴影细分](detail.json)、[轻量对照](control.json)均使用相对时间，剔除绝对坐标、系统和浏览器标识符。CSV 的时间列使用微秒。统计文件的四元组依次为中位数、最近秩 P95、最大值、合计。每个阶段的三组四元组依次为墙钟、线程 CPU 和叶子等待。轻量对照仅有前两组。详细字段如下。

- frames 中 i 为游戏帧计序号，point 为 1 至 15 的输入序号，中间帧为空。offset 为相对拖动像素，walk 为步行序号，distance 为相对起点的水平距离，单位米。start 为相对第一帧的回调起点。nextStart 是到下次回调的间隔，rafNext 为到下一次 RAF 时间戳的间隔。callback 和 clock 标记按墙钟、线程 CPU 排列，clock 以本帧回调开始为零。game 各项为原帧计的墙钟，meter 为原计数。除另注外，时间均用微秒。
- mirror、main、grade 和 work 都为绘制次数与三角面数。work 仅含相应阴影。list 是不透明、透射和透明队列长度。flags 依次为阴影启用、自动更新、请求更新、类型、灯数、单灯自动更新与单灯请求更新。map 为宽、高及是否沿用同一对象。lightMoved 为阴影矩阵是否相对上一帧变化。
- waits 每行依次为相对起点、墙钟、线程 CPU、父类、已识别查询、是否位于 Finish。service 每行是相对起点、墙钟、线程 CPU、类别。flush 为次数、累计墙钟、已知 CPU 合计、最大墙钟、缺 CPU 的数量和对应墙钟。阴影细分有一笔 1 微秒 Flush 缺 CPU。usage 为进程运行秒数、主机采样数、浏览器进程峰值、亲和核数、同时配置峰值、主机平均繁忙百分比、主机峰值内存百分比。
- host.spans 记录窗口内首末进程采样相对时刻、采样数、累计时钟滴答数、最大采样间隔。host.inside 为角色、关联等待起点、首末样本时刻、累计滴答。rawSHA256 仅为本地证据摘要。
- detail.groups 为每类尝试数、实绘、三角面、粗粒度提交墙钟合计、世界矩阵变化数、上帧可比数、帧内重复对象组数、骨骼变化数、可比骨骼数、分组提交数。按蒙皮、实例、盒体、其他有索引、无索引带顶点色、其他无索引的顺序分类。矩阵只比较相邻帧，未导出矩阵值。
- 每隔 64 次记录一次 batch 标记。stamped 为在每类首笔和最多八笔大几何上选取的精细标记，记录零基序号、会话对象编号、类别、实绘、三角面。精确时标参见 clock 中同号 draw 和 done。其余各笔只取 performance.now 粗测，分辨率约 0.1 ms。long 记录至少 1 ms 的笔，max 为整轮阴影的最长一笔，依次为零基序号、对象编号、类别、三角面、相对阴影入口的起点和持续微秒数。order 为有序对象编号、类别、实绘和三角面摘要，不能证明像素相同。

## 私有复现与公开复算

持有原件时，在本目录使用同一个独占锁。BASE63 为含 coach、已安装依赖、runner、result.json 和 flags.json 的原构建目录。DELIVERY63 为原交付目录。CHROMIUM 为与 [互斥运行器](serial.py)校验和一致的 Chromium 158.0.8127.0。NEW 是新的本机私有目录。各变量使用绝对路径。本次使用 Node 24.24.0、Python 3.12.16。最终脚本包含修正过的子进程采样、独立 Windows 入口以及对缺失 CPU 时长的显式记账。复跑应比较事件分布，运行时间不会逐字相同。

```bash
set -eu
umask 077
mkdir "$NEW"
python3 -B identity.py "$BASE63" "$DELIVERY63" > "$NEW/identity.json"
cmp identity.json "$NEW/identity.json"
for mode in phases detail control
do
  python3 -B serial.py "$DELIVERY63" "$CHROMIUM" "$NEW/$mode" track 478x237 "$mode" > "$NEW/$mode.log" 2>&1
  python3 -B reduce.py "$NEW/$mode" > "$NEW/$mode.json"
  python3 -B stats.py "$NEW/$mode.json"
done
```

仅检查这次已提交的记录时，在本目录运行 `python3 -B verify.py`。脚本复核所有文件摘要、输入与保护条件、时标、求解步、队列交集、三角面、阴影对象变动、统计和表格。它不能从摘要复原原始浏览器记录，也不能认证硬件结果。独立复验仍需持有私有原包。
