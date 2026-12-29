# Mirror K 全图测帧 Android 私测复验

本分支在已验收的独立存档版 `bcba724f03f2086ca8ba4e57c21dbc6bdd364c98` 上只保存差分、工具和脱敏记录。输入来自授权私有工作区。请勿把模型、贴图、安装包、档案或密钥带入 Git。沿用原有资产授权、Three.js 0.180.0、Rapier 0.17.3、Vite 6.4.6、TypeScript 5.9.3、Node 24.24.0 及缓存的 Android 35 SDK。打包不连接网络。

## 复现

- `MIRROR` 指已通过的 Mirror K 存档版源目录，包含 `coach` 和原 `flags.json`。860 文件的路径加内容摘要为 `976698ee878ac633fc8e02181678453b0cebbad7e6c75cb89012be0c817679d3`。原 ZIP 的 SHA-256 为 `ed2b86095ea021384b1e75c39026a236bfa10046b04ba3f6b9865bde0ef1455b`。下方 `OLDWEB` 是该包解压后的 web 目录。
- `HOST` 指原 0.4.0 离线 Android 宿主的目录，`SDK` 含 ecj.jar。`BT` 和 `JAR` 分别指可用的 Android Build Tools 和 android-35/android.jar。Java、keytool、Git、Python 3 与 Node 已在 PATH。
- `BUILD` 指已验的 p0-128-four 的 build.py，`F` 指其输入所在的原私有目录。`ROUND` 是 18fb2ae 的 checks/k-four-roundtrip-20261229 目录。构建脚本会核对上述依赖的精确摘要，缺少输入时停止。
- `HERE` 指本目录，`WORK` 为尚不存在的隔离工作目录。所有路径使用绝对路径。

```sh
set -eu
umask 077
python3 -B "$HERE/prepare.py" "$MIRROR" "$HOST" "$BUILD" "$WORK"
python3 -B "$BUILD" "$F/Four" "$WORK" "$F/inputs" "$F/public" "$F/ref" "$F/webA/runner" "$WORK/web1"
node "$HERE/storage.mjs" "$WORK"
python3 -B "$HERE/package.py" "$SDK" "$BT" "$JAR" "$WORK" "$F/public" "$OLDWEB" "$WORK/delivery"
python3 -B "$HERE/adapter.py" "$WORK" "$ROUND" "$F/inputs" "$WORK/probe"
python3 -B "$HERE/adapter.py" "$WORK" "$ROUND" "$F/inputs" "$WORK/menu"
node "$HERE/meter-unit.mjs" "$WORK"
```

`prepare.py` 验原输入、全部源码钉点、重复应用拒绝、反向恢复及第二次应用。原始工程和原包不写入。可在单独工作副本根目录执行 `git apply --no-index -R --check "$HERE/mobile.patch"`，再去掉 `--check` 还原差分。回退到上一版时请直接使用原有私包和它自己的资料。测试终端卸载本应用会删除测试档。每次重建都产生新的临时签名，无法作为同包覆盖更新，切勿使用正式密钥。

`package.py` 仅把经核对的 Web 目录作为 assets 加入 APK，校验 CRC、全部解压内容、权限、清单、DEX 入口、v2 签名和对齐。每次签名会有不同的证书与 APK 摘要。对照输入摘要、编译后的 Web 清单及最终验包报告分别核对。安装前请核对当前私发版本的整包摘要。

## 测试分界

`storage.mjs` 用纯内存假数据测试原存档组件。CPU 复验使用原 18fb2ae 的受校验宿主、原地形、角色、车辆、支撑和 Rapier。宿主以自然出生开局，逐个请求真实落点计算，不移动角色，不把夹具结果计成触屏抵达。八种布尔门控组合是独立单元测试。真实动态乘车和全线路运行需要另外验收。

实际 APK 资源触屏复验只在渲染锁空闲时运行，`BIN` 指已缓存的 Chromium 可执行文件。每次必须使用新建的测试目录标签。所有请求限定在宿主原地址，逐文件从签名 APK 解压并核对清单，版本信息按清单返回。无原生消息端口，校验手工复制回退。触屏轨迹和采样都来自实际界面。不得把 SwiftShader 样本当作手机或 Windows 显卡帧率。

```sh
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 10 ionice -c3 node "$HERE/touch.mjs" "$WORK" "$BIN" touch
```

手机复验应在横屏冷启动后先打开齿轮确认画质、版本及自适应状态，再在空白进度下尝试古镇、辉晶洞窟、星泉密殿和地图任意点。用摇杆行走，在相同画质下分别静止和移动录制。点导出 JSON 后由系统文档选择器保存并重新打开核对 schema、地点与样本数。车辆运行和上下车过渡期应先提示正常停稳、离车，再允许传送。

## 补充验证

`menu.mjs` 通过 adapter.py 运行。仅在独立 CPU 宿主读入本次编译用的主程序菜单、地图分层、地标按钮和落脚处理，应用本版的游记暂停与清除挂点。DOM 控件、画布、设置元信息和导航显示为替代组件。角色自然出生，使用列表的原应用回调和原输入处理，不直接改坐标、车辆、速度或探索进度。这项不能验证真实触控可达性、地图绘制、跑分或 Android 窗口。诊断组件计时另用独立的单碰撞体 Rapier 世界，耗时样本不作为性能参考。

`readback.py` 仅用于原交付版本。人工在私有 Library 回读至 `WORK/verify-download` 后，运行 `python3 -B "$HERE/readback.py" "$WORK" "$BT"`。脚本核对已记录的签名清单、落点记录和本次交付的字节，同时保留本次已观察到的环境状态。不会重试浏览器锁，不测试 Android 安装。云端低内存或渲染占用时保持触屏未测。
