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
flock -w 2100 -E 74 /tmp/windstars-render-serial.lock nice -n 19 ionice -c3 taskset -c 1-7 node --v8-pool-size=1 "$HERE/red-walk.mjs" "$CHROMIUM" "$OUT/fixture.json" "$OUT/trail" trail
flock -w 2100 -E 74 /tmp/windstars-render-serial.lock nice -n 19 ionice -c3 taskset -c 1-7 node --v8-pool-size=1 "$HERE/red-walk.mjs" "$CHROMIUM" "$OUT/fixture.json" "$OUT/touch" touch
```

此处只给出操作步骤，结果以独立实走记录为准。每局占用同一独占锁并使用新输出目录。原生产启动器逐项校验清单和请求内容。启动前在空白测试资料中准备合成旧键，游戏通过原加载流程恢复。两局均设置白天 10:21、高画质、自适应关闭，朝北。加载后只观察现有 HUD、脚点和求解计数器。移动由真实键盘事件或浏览器触控输入完成。没有游戏状态写入、时钟替换、帧率控制、相机跳转或中途读档。

| 模式 | 启动位置 | 控制 |
| --- | --- | --- |
| `trail` | 风语草原 L0 相对偏移 (−13, −10.7, −28.5) | 992 × 600，W 下坡、A 向东灯，再用 M、星图按钮和方向键完成往返 |
| `touch` | 沿用上版东灯 L0 偏移 (−0.5, 1.55, 3.5) | 844 × 390，浏览器触屏模拟，重载入口使游戏在初始化时判断粗指针，再通过屏幕地图、选项和摇杆操作 |

按键或摇杆只按所见脚点调整松手时机。距离按连续脚点间的三维折线估算，暂停观景的等待帧不计路长。提示框使用浏览器的实际 CSS 像素矩形，检查性能按钮、地图、路线文字、摇杆和视口边界。提示淡入淡出保留原设置，瞬时透明度独立记录，须结合原图判断可见性。两种选项沿用同一组局部样式。

本次只验证短途自然步行连接。起点来自 `src/land.ts` 的原小径，Z 大于 86 时中心线为 `X = 0.55 × (Z − 115) + 3 × sin((Z − 115) × 0.15)`。Z = 86.5 时，X = −12.9574，测试起点 X = −13，与中心相差 4.3 厘米。路线由此下坡至湖边，不代表从火车站出发或铁路通车。云端软件渲染仅用于界面、画面与操作检查，不推算硬件帧率。
