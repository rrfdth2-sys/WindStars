# P0-128 · 轨迹和网页复核

## 不需要私有安装的复核

在本目录运行 `python3 -B verify.py`。仅用标准库校验清单、原生逐步计数、两级分位、网页逐帧时间、固定步数、照片摘要和动作顺序。分位以中位数和最近秩 P95 计算。短窗口只有 10 或 12 个样本，P95 在这里等于最大值。整页像素严格检查运行 `python3 -B verify.py --strict-full-page`，本轮会以退出码 1 报告站台首张截图的真实差异。默认模式校验该差异的计数与边界是否如实保留。摘要可以验证记录内部是否自洽。重算像素和位置需要本地原始证据。

- [steps.csv](steps.csv) 的 leg 编号 0 到 11 依次为出生、桥头稳定、跑动、松键、第二位置稳定、跑动、松键、第三位置稳定、步行、松键、出生地恢复稳定、远离观察。时间单位为微秒。A 和 B 在同一行共用两者完全一致的状态计数。asleep、swept、asked 和 retainedWrites 为 B 的样本时刻计数，后三项是累计值。切换位置时在固定步之外发生的写入计入下一行。完整轨迹和目标组实测数量见 [route.json](route.json)。
- [frames.csv](frames.csv) 中每行是一次实际调用的主循环。capture 为 natural 才使用浏览器原生 rAF 时间戳。start、end、nextStart 分别是浏览器回调开始、游戏回调返回和下次浏览器回调开始，单位毫秒。最后一次 nextStart 由独立停止回调记录。每帧墙钟取 nextStart 减 start，包含回调外的调度时间。app、sim、solver 和 render 为原游戏的嵌套计时，不相加。成员数为当前场景总碰撞体，forge 为原有分区的活跃数，masked 为原有求解屏蔽总数，asleep 属于 masked，不能再扣一次。
- [browser.json](browser.json) 保留双方动作、离线约束、实际启动时间、整次进程历时、两种自然窗口、采集时系统负载、截图摘要比较和原始文件散列。liveCpu 为首尾 CDP 指标差，覆盖全部 12 帧和观察开销。scriptedWindowWithReadback 是含受控帧、操作和截屏读回的完整场景窗口，不能当作帧率。每次拍照都读取最终默认帧缓冲，并单独截取带 UI 的页面。[pixels.json](pixels.json) 列出两类图像的 SHA-256。每个 pixels 数组依次为差异像素数和最大单通道差值。nonzeroBounds 为左上角包含、右下角不包含的像素坐标。
- [build.json](build.json) 记录私有对照构建、源码差异范围和两个启动器自检结果。未附完整安装、资源、合成档、实际用户档、截图、绝对坐标轨迹、完整日志或浏览器目录。

## 私有环境复跑

使用 [原版试验环境](https://github.com/rrfdth2-sys/WindStars/tree/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229) 的 L 和 P，以及 [出生场景工具](https://github.com/rrfdth2-sys/WindStars/tree/249fab6f610b40566beb57f3845f8d5bdc1acf6f/checks/p0-128-four-idle-20261229) 的 F。U 指向[上一阶段候选](../p0-128-four-static-20261229)，D 指向本目录的独立副本，Z 是新建的空私有目录。原主机环境和私有输入要求见 [U 的说明](../p0-128-four-static-20261229/REPLAY.zh-CN.md)。仅复用旧工具的原版路径及合成输入，不启用其他候选。

私有目录中的 `controlLocal.mjs` 来自 Four 的 `checks/p0-127-motion-20261228/web.mjs`，先用 L 目录的 `observers.patch` 和 `observers.json` 实施离线约束并核实摘要。此处的 [browser.patch](browser.patch) 仅改变观察器。Chrome 可执行文件由原观察器固定摘要。使用 Node 24、Rapier 0.17.3、Python 3 和 Pillow。下列命令在新工作目录进行，保留已有证据。处理器编号按主机亲和性选择。只在共享锁即时空闲、没有其他浏览器且内存和磁盘足够时启动网页。不能跳过未确认的占用标志。

```sh
set -eu
umask 077
cd "$D"
nice -n 14 ionice -c 3 taskset -c 8 python3 -B build-route.py "$L" "$U" "$P" "$Z"
nice -n 14 ionice -c 3 taskset -c 7 python3 -B native-route.py "$L" "$F" "$P" "$U" "$Z" pathB B
nice -n 14 ionice -c 3 taskset -c 7 python3 -B native-route.py "$L" "$F" "$P" "$U" "$Z" pathA A
python3 -B prove-route.py "$Z"
patch --batch -o "$Z/route-control.mjs" "$P/controlLocal.mjs" < browser.patch
python3 -B serial.py "$L" "$P" "$Z" "$CHROME"
python3 -B prove-web.py "$Z"
```

仅当输出目录已有结果时，构建脚本核对现有结果而不重建。原生主机可以在末尾追加 `verify` 复核生成字节。复跑时计时和清单会不同，保留原清单用于核实本次归档。实际运行使用原有的非阻塞渲染锁和 L 的资源检查，识别了三个事先确认已结束且空置数小时的旧标记，未删改标记或关闭其他进程。

## 保持关闭

A 使用未打补丁的原版 Four。B 仅对独立测试副本应用 [e2f99e5 的三文件差异](../p0-128-four-static-20261229/candidate.patch)，私有构建工具另行核对变更摘要和唯一新增的开关。回退时使用原版 A。该阶段没有提交新的运行时代码，没有重新签发或替换原交付版本。没有单独构建“打补丁后关开关”的第三个高画质包。
