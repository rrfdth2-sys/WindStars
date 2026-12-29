# C03 · 如何复核原入口

在 [D 和 J 的独立构建](METHOD.zh-CN.md)下，分别用原 `Play-High.cmd` 所调用的 `play.mjs --high` 入口。在 Linux 直接调用同一个 `openWorld({high:true, test:…})`，不执行 Windows 命令文件。浏览器走包内离线解析和原菜单高画质设置，只用新建测试资料，既不注入存档也不传送。保留实际时钟、原控制循环和游戏自身的自适应分辨率。没有超采样、匀帧、降画质或改动作速度。Linux 软件渲染不能用于推断实际帧率和手感。

```sh
t=tests/c03-four
# CHROMIUM_BIN 指向可用的 Chromium 可执行文件。W 为私有临时工作区。
export CHROMIUM_BIN
for variant in D J
do
  dst="$W/live-$variant"
  flock /tmp/windstars-render-serial.lock nice -n 16 ionice -c 3 taskset -c 0-4 node "$t/live.mjs" "$W/$variant" "$dst"
  blender -b -t 1 --factory-startup --python-exit-code 3 -P "$t/overlap.py" -- "$W/geometry" "$W/real-$variant.json" "$dst"
  python3 "$t/world.py" "$dst" "$W/real-$variant.json" "$W/$variant/build/receipt.json" "$W/world-result"
done
```

视口 844 × 390。按游戏按键位置发送浏览器触摸事件，先推摇杆，再同时按奔跑和跳跃，松开后接突进、直刺、上挑、追斩和闪避。摄像距离由真实滚轮输入调整。每次检测到角色骨骼纹理上传，记录原 65 骨矩阵、求解步号、动作、年龄、位置、绘制、接地和挡架状态，保存首次显示选定动作的原画布 PNG。每次上传的矩阵摘要和面相交记录在 CSV，输入事件、完整画面摘要和选取的原始 PNG 在同名 JSON。后台测试只使用原入口提供的只读遥测与一次绘制责任审计。截屏与软件渲染均会增加延迟。

两个自然时钟会话的摇杆按住时间、起跳时刻、转入技能的步相均可能不同。分别核对各自实测，不将两个会话的相交总数直接作为因果比较。精确同帧证据来自原角色控制器逐步回放，见[方法](METHOD.zh-CN.md)。

## D 原入口

[触屏记录](world-D.json)及[每帧数据](world-D.csv)覆盖 96 个显示姿态和 12 张原画布，8 次触控按下均进入目标动作。开启高画质，实际画布由 776 × 358 自动变为 531 × 245。绘制审计为本体与阴影 2 次合计 338,404 面，描边 1 次 169,202 面。入口实际加载 19,636 个碰撞体，三个列车服务可见，双挡架保持原关闭条件。此项只读观测，不代表验证铁路。未打开用户资料。

[原始起跳](D-jump.png) · [原始落地](D-land.png)

## 从 GitHub 实测回退

[回读记录](roundtrip.json)使用 [ee91f13](https://github.com/rrfdth2-sys/WindStars/commit/ee91f138d6653b101287285efff51174c421f799) 实际返回的 3,266 字节补丁，在新目录放入唯一目标文件，正向应用和撤销后都把该文件代回完整源码计算摘要。J 与独立构建一致，撤销后逐字节恢复 D。还检查了错误基线、越界角度、重复应用都被拒绝。

```sh
node tests/c03-four/roundtrip.mjs "$W" "$PATCH" "$W/remote-restore"
```

全程未签发、未修改正式地图、铁路、物理或用户存档。Windows、Android 与人工手感均为 NOT RUN。
