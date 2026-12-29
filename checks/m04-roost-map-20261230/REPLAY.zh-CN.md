## 基准与复核

上次的[林鸮独立差异](../m04-silver-roost-20261230/roost.patch)与[林口原生几何和路线](../m04-silver-roost-20261230/README.zh-CN.md)保留在父提交 [36b3435](https://github.com/rrfdth2-sys/WindStars/commit/36b3435c700ca5bfb7595806be9aba0161608f9f)。本次实际输入为独立手机诊断版 [437291b](https://github.com/rrfdth2-sys/WindStars/commit/437291b92faa19561ae6b32c5e95fe442f11acd1)，交付清单按 [b1a71eb](https://github.com/rrfdth2-sys/WindStars/tree/b1a71eb3829d8d108a887ed167ce4623c5388de8/checks/k-mirror-perf-android-20261230) 核对。源码树 `5e555ce4`、Web 清单 `9c8b2824`、实际已签 APK `6a990be8` 三者同时匹配才继续。没有使用同名早期试制目录。

只用 Python 3.10+ 即可核查本目录脱敏证据。完整私有资产、工程和测试浏览器资料未上传。

```sh
HERE="$PWD/checks/m04-roost-map-20261230"
python3 -B "$HERE/verify.py"
```

### 只链接新增模块

[准备脚本](prepare.py) 以只读方式核对原 861 文件、87 项来源检查、已交付 APK 内所有 101 项资源和本地 Web 入口。只复制补丁涉及的两个旧文件做差异验证。应用原补丁后按只读原树叠加五个文件，共 864 文件、90 项来源检查。验证重复应用拒绝、逆向还原、重加一致。

[静态链接脚本](link.cjs) 只针对已核对摘要的手机诊断版主脚本。用 Rollup 解析语法树，核对原双鲤、矿厅、茶棚调用及 Three、地表和 M04 画材绑定。esbuild 0.25.12 只编译 `roost.ts`、`roost-art.ts`、`roost-forge.json`。按原游记补丁，在构建时把林鸮接到原双鲤返回值，外层沿用旧茶棚工厂。反向移除新增模块并还原该调用后与原脚本逐字节一致。其余 100 项资源不变。

隔离入口只更新校验清单值，没有关闭校验。原目录和新目录均通过 `play.mjs --verify`。本次没有执行完整 Vite 构建、Android 打包、签发或旧档导入。结论仅适用于 [audit.json](audit.json) 所列的增量测试树。

### 授权私有环境复现

在独立云端开发目录使用 Node 24.24.0 和原依赖。`MOBILE` 指最终版的私有构建目录，其中包含 `coach`、`web1/runner`、`delivery` 和原报告。使用绝对路径，`SITE`、`RUN` 选择尚不存在的新目录，与原输入同一文件系统。浏览器摘要固定在脚本内。

```sh
set -eu
umask 077
export GOMAXPROCS=1
PATCH="$HERE/../m04-silver-roost-20261230/roost.patch"
python3 -B "$HERE/prepare.py" "$MOBILE" "$PATCH" "$SITE"
cmp "$SITE/audit.json" "$HERE/audit.json"
node --check "$HERE/visit.mjs"
flock -n -E 73 /tmp/windstars-render-serial.lock timeout -k 12 555 nice -n 10 ionice -c3 node "$HERE/visit.mjs" "$SITE" "$BROWSER" "$RUN"
```

浏览器锁忙即退出，外层上限 555 秒。使用原 Web 启动器的 `openWorld({test})` 离线加载原入口，独立 Linux Chromium、SwiftShader、800 × 450、DPR 1，默认高画质。没有模拟 Android 消息桥。监听只记录可信输入、已有只读遥测和导航文本。地图从地表原图按 510 逻辑单位换算鼠标位置，滚轮以光标为锚放大，读取原“传送至”预览确认 X/Z，点原按钮。落脚、列车门控和地形校验均由原游戏处理。其后只按玩家菜单和键鼠操作。

`run.json` 的 `path` 依次记录物理步数、XYZ、落地、繁忙和导航文字。每个有物理推进的呈现帧最多一条。传送前后断点不计入步行距离。地图图像若有则为整页截图，世界图像若有则为原 `#world` 原尺寸帧，不含 DOM 叠层。性能记录若有则通过原“性能记录 10秒”按钮获取，只用于确认此次调用阶段，不推算真机流畅度。

### 回退

关闭独立测试窗口，继续使用未改动的手机诊断版即可。测试差异仅存在于独立目录中。需要从源码差异副本撤回时，在该副本的 `coach` 中执行 `git apply --no-index --reverse --check "$PATCH"`，再去掉 `--check`。不要把这套增量脚本用于已安装游戏或修改已交付包。
