# M03 东坡返站复核

## 公开记录

在本目录执行下列命令。只读检查用 Python 3.9 及以上版本，无需游戏或网络。

~~~sh
sha256sum -c SHA256SUMS
python3 -B audit.py
~~~

保留同一提交的 [75 地表表格](../m02-75-k-walk-20261228/surface.csv) 时还核对出口与旧触壁点。每次独立启动都从第 1 步开始保留。第 1–3 步为正常恢复时落地，第 4 步着地，第 24 步与 75 的第 2289 步 XYZ 完全相同。里程从第 24 步起按相邻脚下 XYZ 欧氏距离累加到站稳，包含松杆余移。以 1/60 秒为一步，输入在表列步完成后生效。轨迹 CSV 采用 gzip，地标表另列导航切换步。检查脚本复算里程、接地、碰撞、身体高度下探、车站可用控件、求解器恢复和活动单元账目。另改坏 15 份内存副本验证拒绝。没有原始几何时只复算导出的最近点和界值。

## 持有同版私有材料时

[127K 构建记录](https://github.com/rrfdth2-sys/WindStars/tree/36e04b28b81e6cc9ec053160d3a457e3ad2e146c/checks/p0-127-motion-20261228)和 [74 的 K 对照](https://github.com/rrfdth2-sys/WindStars/commit/66d5f1d5db87307197d0deb7baf4591e5cd93da3)确定版本。K 为 R8-63 仅叠 127、127K 的私有构建根。A、INPUTS、SEED、单核空闲调度函数 idle_rail_check 见 [75 复核说明](../m02-75-k-walk-20261228/REPLAY.zh-CN.md)。H 只指已有 75 私有 run3 宿主模板目录。native.py 固定校验 yard.mjs、host.ts 和合成 input.json，仅复用启动、输入与观测，移除原行车和长途操作。不使用那次游戏树，不运行 73 或召车补丁。没有这三份私有模板时保留为离线复核，不要拿个人档顶替。

D 指本目录，W 是全新的私有临时目录。各路径用绝对路径。输出检查脚本只在 W 下的副本运行。

~~~sh
set -eu
umask 077
cp -R "$D" "$W/check"
cd "$W/check"
python3 -B stage.py "$K" "$W/preview"
cmp stage.json "$W/preview/stage.json"
(cd "$W/preview/coach" && node node_modules/typescript/bin/tsc --noEmit --pretty false)
node menu.cjs "$K/coach" "$W/preview/coach" "$INPUTS/field-habitat-v1/districts.json" "$INPUTS/flora.json" | cmp - menu.json
idle_rail_check python3 -B native.py "$H" "$K" "$A" "$INPUTS" "$SEED" "$W/stock" "$W/check/commands.jsonl"
idle_rail_check python3 -B native.py "$H" "$W/preview" "$A" "$INPUTS" "$SEED" "$W/hud" "$W/check/arrows.jsonl"
python3 -B export.py "$W/stock" "$W/hud"
cmp report.json "$D/report.json"
cmp controls.csv "$D/controls.csv"
~~~

Node 24.24.0 与 Rapier 0.17.3。只在新合成副本正常恢复一次。原宿主内部的启动定位后禁止再次定位、传送或直接改人物和物理体。地表接入与 75 的地下上下文、车辆状态不同。stock 依坐标目标把方向交给原摇杆，hud 通过真实游记菜单回调选择支线，每六步按可见八向提示、米数和缓行文字送摇杆和 Shift。偏航为初始 0。原生测试用模拟 DOM，无渲染。离线菜单测试单独覆盖负例及旋转，不代表实机输入。

G66 指 [只读几何采样器](https://github.com/rrfdth2-sys/WindStars/blob/3c324550f2d7eea0e8542de2c7dc81fb419226a5/checks/m02-66-walk-20261227/geometry66.cjs)。完整复核需要 NumPy 和 SciPy。图表从真实脚印降采样，图形点位不能用作距离计算。

~~~sh
test "$(sha256sum "$G66" | cut -d' ' -f1)" = a045496d8db23885af1c5d98f4dad6ff4a05147246945b8430546caaa46c8a0c
idle_rail_check node "$G66" "$K/coach" "$W/geometry.local.json"
python3 -B clearance.py "$W/geometry.local.json" "$K/coach" | cmp - "$D/clearance.json"
python3 -B "$D/diagram.py" "$W/geometry.local.json" | cmp - "$D/route.svg"
~~~

Web 使用同一 127 构建脚本、私测高画质配置与原启动器。PUBLIC63、OBS、CSS、RUNNER 为原构建所用的静态资源、只读检查、样式与启动模板。浏览器路径 CHROME 和合成输入均在 web.mjs 按 SHA-256 固定。仅在隔离临时配置中用浏览器存储接口预置合成样本，再通过未改的 play.mjs 正常加载，按 M、点选支线、打开星图清除。未注入游戏脚本，截图由浏览器直接输出。渲染计时和截图像素不作为性能门槛。

~~~sh
python3 -B "$BUILD" "$A" "$W/preview" "$INPUTS" "$PUBLIC63" "$OBS" "$CSS" "$RUNNER" "$W/web" on
cmp build.json "$W/web/proof.json"
(cd "$W/web/runner" && flock -n /tmp/windstars-render-serial.lock nice -n 19 node "$D/web.mjs" "$CHROME" "$H/input.json" "$W/screens")
~~~

回退时直接停用私有候选副本，原 K 保持原样。只在候选的 coach 内反向应用同份补丁可恢复源树，构建产物应重新从 K 生成。stage.py 已做正向、拒绝重复、反向完整摘要和再应用一致性检查。

~~~sh
(cd "$W/preview/coach" && git apply --no-index --reverse --check "$D/return.patch" && git apply --no-index --reverse "$D/return.patch")
~~~
