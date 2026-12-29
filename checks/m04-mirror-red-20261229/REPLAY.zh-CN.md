# 镜月湖提示补丁复验

这是 [27f8b16 双鲤候选](https://github.com/rrfdth2-sys/WindStars/commit/27f8b162a3f680c775b34cb618b6b55fc5cbbb8a) 上的增量，沿用其独立的 [127K Four 完整世界复原流程](../m04-mirror-four-20261229/REPLAY.zh-CN.md)。候选只改双鲤消息标记、局部样式和构建校验表。确认已有镜月湖候选后再应用。独立复验不需要接触冻结分支、发布目录或用户存档。

## 复原与撤回

- 使用上版说明里的 Node 24.24.0、Python 3、已锁定的依赖、`FOUR`、`PUBLIC70`、`INPUTS`、`OBSERVER`、`WALK_CSS`、`CHROMIUM`，全部使用本地绝对路径。保留断言。
- `HERE` 为本目录，`OLD` 为同一提交中相邻的 `m04-mirror-four-20261229` 目录。将上版独立构建的输出称作 `MIRROR`，含 860 项源码、原依赖和验证通过的 `runner/`。
- `OUT` 是同一文件系统上未创建的独立目录。仅三个差异文件使用独立副本，其余原始文件和固定资源复用硬链接。不能在链接上直接改动内容。运行只使用云端 Linux 离线测试环境和临时资料目录。
- 构建会对补丁实际执行预检、应用、反向预检、撤回、重施，按全树字节复核，并检查上版未变。撤回测试候选时，直接改回 `MIRROR` 的原启动入口即可。在单独源码副本中可用 `git apply --reverse --check` 后接 `git apply --reverse` 撤回 `lake-notice.patch`。撤回只影响本次提示调整，保留双鲤活动。

```sh
umask 077
python3 "$HERE/build.py" "$FOUR" "$MIRROR" "$PUBLIC70" "$INPUTS" "$OBSERVER" "$WALK_CSS" "$OUT"
node "$OLD/geometry.cjs" "$OUT" "$INPUTS"
node "$HERE/ui-check.cjs" "$OUT" "$OLD"
```

`geometry.cjs` 使用原始迁移器生成一次性合成输入。`ui-check.cjs` 逐字节比对上一版几何和 25 个组件用例的结果，在独立 Node 组件中核对单次调用、重复触发、普通消息替换、有更高优先级消息或缺少宿主时的行为，再用原地形取样函数检查起点。这些组件检查不能替代 Web 步行。

## 原入口复验步骤

```sh
cd "$OUT/runner"
flock -w 10800 -E 74 /tmp/windstars-render-serial.lock nice -n 19 ionice -c3 taskset -c 1-7 node --v8-pool-size=1 "$HERE/red-walk.mjs" "$CHROMIUM" "$OUT/fixture.json" "$OUT/trail" trail
flock -w 10800 -E 74 /tmp/windstars-render-serial.lock nice -n 19 ionice -c3 taskset -c 1-7 node --v8-pool-size=1 "$HERE/red-walk.mjs" "$CHROMIUM" "$OUT/fixture.json" "$OUT/desk" desk
flock -w 10800 -E 74 /tmp/windstars-render-serial.lock nice -n 19 ionice -c3 taskset -c 1-7 node --v8-pool-size=1 "$HERE/red-walk.mjs" "$CHROMIUM" "$OUT/fixture.json" "$OUT/touch" touch
flock -w 10800 -E 74 /tmp/windstars-render-serial.lock nice -n 19 ionice -c3 taskset -c 1-7 node --v8-pool-size=1 "$HERE/red-walk.mjs" "$CHROMIUM" "$OUT/fixture.json" "$OUT/focus" focus
```

此处只给出操作步骤，结果以独立实走记录为准。如只需复走湖岸，选择 `desk` 或 `touch` 即可。每局占用同一独占锁并使用新输出目录。原生产启动器逐项校验清单和请求内容。启动前在空白测试资料中准备合成旧键，游戏通过原加载流程恢复。各局均设置白天 10:21、高画质、自适应关闭，朝北。加载后只观察现有 HUD、脚点和求解计数器。移动由真实键盘事件或浏览器触控输入完成。没有游戏状态写入、时钟替换、帧率控制、相机跳转或中途读档。

| 模式 | 启动位置 | 控制 |
| --- | --- | --- |
| `trail` | 风语草原 L0 相对偏移 (−13, −10.7, −28.5) | 992 × 600，W 下坡、A 向东灯，再用 M、星图按钮和方向键完成往返 |
| `desk` | 沿用上版东灯 L0 偏移 (−0.5, 1.55, 3.5) | 992 × 600，键盘、星图按钮，朱鲤完整往返 |
| `touch` | 沿用上版东灯 L0 偏移 (−0.5, 1.55, 3.5) | 844 × 390，浏览器触屏模拟，重载入口使游戏在初始化时判断粗指针，再通过屏幕地图、选项和摇杆操作 |
| `focus` | 沿用东灯起点 | 992 × 600 原地打开支线，调窄窗口检查布局，恢复桌面后选择普通步行目标 |

按键或摇杆只按所见脚点调整松手时机。距离按连续脚点间的三维折线估算，暂停观景的等待帧不计路长。提示框使用浏览器的实际 CSS 像素矩形，检查性能按钮、地图、路线文字、摇杆和视口边界。提示淡入淡出保留原设置，瞬时透明度独立记录，须结合原图判断可见性。两种选项沿用同一组局部样式。

本次只验证短途自然步行连接。起点来自 `src/land.ts` 的原小径，Z 大于 86 时中心线为 `X = 0.55 × (Z − 115) + 3 × sin((Z − 115) × 0.15)`。Z = 86.5 时，X = −12.9574，测试起点 X = −13，与中心相差 4.3 厘米。路线由此下坡至湖边，不代表从火车站出发或铁路通车。云端软件渲染仅用于界面、画面与操作检查，不推算硬件帧率。


## 日志与原帧

首局 `trail` 使用 [f3a8970 的驱动](https://github.com/rrfdth2-sys/WindStars/blob/f3a89700dcf6e8761a2292c8678ab2dc64b2a00f/checks/m04-mirror-red-20261229/red-walk.mjs)。[进湖记录](approach.json)来自这局的标准输出。移动中脚点保留三位小数，停步脚点为原精度。云端断开前记录到第 685 步，未计为完成。为避免重复下坡，完整往返独立从东灯合成起点开始。

`desk` 保留 [原始结果](desk.json)和作用于游戏之外的 [测试驱动](red-walk.mjs)。首次横屏准备时，附加浏览器会话在重载后报告在线，测试按原断言停止，未移动。现有驱动也在新增的开发者工具连接上启用离线网络条件，并保留原启动器的本地来源限制与离线检查。没有写入页面变量来改变联网标记。

测试头尾的 `partial.json` 只用于中断核对。只有正常退出并写出 `web.json` 的局次才能作为往返结果。各个阶段的 JPEG 由浏览器原生输出。每个窗口最多保留 32 个不同帧，触控模式延迟至下一段动作再停止采样，以接收较晚交付的画面。[截图索引](frames.json)按窗口名和从 0 开始的帧号索引 `frames` 中的摘要。收录截图直接对照 `journal`。截图显示的短提示可能正处于淡入、已淡出或尚未出现在合成帧上。不得仅凭文件名推断可见性。

## 同机位与消息接管

`focus` 不移动角色。东灯 992 × 600 第 12 步与[上版起点记录](../m04-mirror-four-20261229/walk.json)的 XYZ、图形计数和碰撞体数逐项相等。选“沿花岸看双鲤”后，`focus.jpg` 采用 `focus.json` 的 `frames.heading[1]`，直接保存原帧。随后在同一页面用浏览器调整视口，分别读取 667 × 375、568 × 320 和恢复 992 × 600 后的原提示框尺寸。此时提示已经淡出，窄屏只检查排版。最后在原星图选普通步行目标“蕨林东口”，只检查该公告恢复原有居中位置及双鲤标记已解除。整个操作不含行走、传送或场景重载。

`desk`、`touch` 和 `focus` 的 `web.json` 原文件分别归档为同名模式的 JSON。两次往返的拍摄窗口仅用于检索原帧，截图的实际内容和文件摘要优先。使用 `python3 verify.py` 复核。若同时检出上一版记录，校验程序也会验证其摘要及相同的第 12 步。
