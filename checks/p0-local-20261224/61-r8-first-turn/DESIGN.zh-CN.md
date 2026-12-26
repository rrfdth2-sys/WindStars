# R8-61 近景首转程序准备

以 [RX 7700S 的 12 点记录](https://github.com/rrfdth2-sys/WindStars/blob/e31aa010d58233e21ed461803ca4614e9080f89e/checks/p0-local-20261224/61-r8-rx7700s-20261226/README.zh-CN.md) 为起点。原检查第三点日志花 4,048.6 ms，临时关检查后 ACTIVE_UNIFORMS 花 4,000.8 ms。本分支保留完整错误报告，构建开关默认关闭。只有独立私有复测目录显式开启。发布 HOLD。

## 范围与版本

1. [锁定 61](https://github.com/rrfdth2-sys/WindStars/tree/0c3ab0e67c68deacfb36aff0034b7f17ab7cdd78/checks/p0-local-20261224/61-r8) 的 847 个源文件，已实装 58.1 玩家运动保护和 59 分区绘制。输入摘要 7c966296ece92e10d10aa9848f03febe1f2df0dbaa57f54c7e8a9d9c3c777d21。
2. 先叠 [原 59 WARM](https://github.com/rrfdth2-sys/WindStars/blob/a696c13482f9069cfb4bbad714652dc2635f2aa7/checks/p0-local-20261224/59-r8-terrain/WARM.zh-CN.md) 的 2,739 字节补丁，再叠 [Readiness.patch](Readiness.patch)。最终仅改变入口中的可选安装点，并新增一个独立模块。原 59 区域绘制、材质定义、物理与其余 846 项未改。两次逆向、重新应用和旧源复核由 [build.mjs](build.mjs) 检查。
3. Three 0.180.0 核心、WebGLRenderer、WebGLProgram、WebGLPrograms 和原 61 构建器按字节锁定。[配方](recipe.json) 记录输入及开关，[变更回执](source.json) 记录逐步摘要，[生产检查](web-coach.json) 包含依赖图、启动和存档检查。只给 61 的验证脚本更新配方、白名单与图计数预期，继续由原 tools/m02-unified-web.mjs 构建。没有替换构建工具、依赖或游戏资源。

## 为什么单独追踪程序

- r180 的 [compileAsync](https://github.com/mrdoob/three.js/blob/r180/src/renderers/WebGLRenderer.js#L1267-L1462) 先 compile，再逐材质轮询 currentProgram。同一材质在透明双面模式会依次生成背面与正面程序。反射和屏幕又会替换 currentProgram。只等该字段可能漏掉先前的程序。
- [getParameters 与缓存键](https://github.com/mrdoob/three.js/blob/r180/src/renderers/webgl/WebGLPrograms.js) 取决于实际材质、顶点属性、实例化、变体钩子、灯光与阴影个数、输出色域和色调映射等。采用原对象、原材质、真实 scene 与当前相机。在各自正常绘制刚结束、反射目标或屏幕仍绑定时调用 renderer.compile(少量叶节点, 当前相机, 原场景)。Three 遍历目标场景收集可见的灯光与阴影，仅对小列表建程序。反射沿用原零号图层和暂停刷新阴影的时点，主画面以原图层、PCFSoft 与屏幕色域工作。深度通道没有在这条路线新增冷程序。没有模拟相机渲染、全图额外绘制或变更反射尺寸。
- 用新加入 renderer.info.programs 的实际 cacheKey 和 WebGLProgram 句柄分别记录各面和各通道。每个后续反射阶段只查询 [COMPLETION_STATUS_KHR](https://registry.khronos.org/webgl/extensions/KHR_parallel_shader_compile/)，未完成的条目继续占用队列。原生完成标志只说明编译链接已结束。成功或失败仍由 [r180 首用检查](https://github.com/mrdoob/three.js/blob/r180/src/renderers/webgl/WebGLProgram.js#L918-L1063) 读取程序日志、两份着色器日志、LINK_STATUS、uniform 和属性。缺扩展时 r180 的 isReady 初值为真，定时器也无法证明完成，本功能此时不安装。
- 原 59 筛选加入真实鼠标路径的缆车玻璃、栅栏、扭曲树树皮等候选。以叶节点实际世界包围球、水平视场边界、转头方向和角色位移预估优先级。每次启动只处理草原出生点 48 米内且反射有效的起始窗口。最多 16 个材质，每个通道每帧最多 3 个材质、4 个预计程序。最多 16 个未确认的新程序。真实缓存去重。结束、超出范围、失去上下文、程序释放或第 90 个主画面后卸下回调。没有额外动画或模拟循环，没有等待屏障。原列表通过 children 暂时引用叶节点，父子关系不变。
- 首次真实绘制可能抢在准备完成前到达。此时完整绘制和错误检查照常，仍可能同步等待。没有隐藏对象、拦截输入或阻塞加载来强等所有准备完成。仅以实际观察到的就绪与耗时为准。不能解决持续模拟和其他 GPU 积压。

## 重建与撤回

保留原 57.1 的 CHECKS57、已完成焦点修正的 WORK57、REC、旧 61 的 CHECKS61、WORK61 与 STAGE61。原 59 的 CHECKS59 位于上述固定版本。使用 Node 24.24.0、Python 3 和 Git。工作目录和旧私有合流源在同一文件系统，所有输出地址都必须全新。未改输入为只读硬链接，不要直接编辑。私有素材与运行包不入库。

```sh
set -eu
umask 077
node "$CHECKS59/warm-overlay.mjs" "$WORK57/coach" > "$NEW_WARM"
node build.mjs "$CHECKS57" "$WORK57" "$CHECKS61" "$WORK61" "$NEW_WARM" "$REC" "$NEW_WORK"
python3 package.py "$STAGE61" "$NEW_WORK" "$NEW_STAGE"
node "$NEW_STAGE/WindStars-R8-61-R/play.mjs" --verify
```

测试目录直接链接已验生产 Web 与原运行组件。只有显式提供第四参数才创建私有包并逐项对照已测目录。该阶段不改原 R8-61 玩家启动器、原资料与浏览器设置。

```sh
python3 package.py "$STAGE61" "$NEW_WORK" "$NEW_STAGE" "$NEW_PRIVATE_ZIP"
```

删除环境中的 VITE_WS_PRIVATE_P0_WARM59 后重新构建即可关闭。可用同一脚本另设输出并在末尾加 --off 检查。也可对候选的独立源依次 git apply -R Readiness.patch 和 git apply -R 原 WARM 补丁还原 61。玩家回退只需退出候选，再开原 61。两个版本使用不同的专属浏览器目录。

原 G、B25、正式地图、存档、封闭接收端及 5.8 米双挡架保留。新轨 0 米。没有纳入其他物理改动，没有生成 APK，也没有执行 Android 签发。
