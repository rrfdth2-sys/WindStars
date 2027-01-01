# 返程证据复核

本目录只含本次的脱敏日志、离线核验脚本和导航候选差分。没有可启动的完整游戏、浏览器资料、存档内容、签名或密钥。离线复核不需要访问玩家设备。

## 先验原始记录

使用 Python 3.11 或更高版本和标准库。不要使用关闭断言的模式。

```bash
set -euo pipefail
sha256sum --check --strict SHA256SUMS
python3 -B audit.py | cmp - summary.json
python3 -B track.py | cmp - way-back.svg
```

1. 按 [streams.json](streams.json) 的顺序逐一解压同名记录流的分片，不按文件名猜顺序。每片有压缩前后的 SHA-256、首末步号、行数和字节数。每条完整流再次核对字节摘要。
2. [trip.mjs](trip.mjs) 从空临时存储进入原游戏入口，真实业务模块运行在原生 CPU 测试宿主。只在加载到内存时替换 WebGL 渲染器并增加旁读。DOM 和 Three 列表由 B2 宿主提供。高画质在原设置控件选择。每次宿主帧按原游戏循环推进，每个物理步固定 1/60 秒，记录游戏求解器的实际步号、角色与设备状态。未写车辆、位置、游戏时钟、预填进度或控制许可。
3. 按 [route.txt](route.txt) 在同一进程顺序输入。每个 walk 目标仅供算摇杆方向及停杆，位置变化来自原角色控制与求解。调用原按键和按钮处理器，所有事件均为 `isTrusted=false`，不能据此判断触屏命中、绘制、帧率或手机体验。第 37 步由唯一一次地图选点同步产生。后来两次打开地图只查看或选择步行导航。
4. [audit.py](audit.py) 检查完整命令、每个按下与释放、每步连续性、厘米级与米级位移、车体、站位、实际按钮、开关和门销。帧末状态与同一步物理记录交叉核对。闭局还要求原进程退出事件携带两条完整观测流的摘要。脚本的 `--checkpoint` 只接受已经存在的帧末步，永远不能给出整局通过。前 6,000 步已在升井前单独封存，后续必须字节相同。前一局正向记录没有作为本局数据输入。
5. 交付包在原地图的空白点选择要求可信浏览器事件。原生宿主按实际具名按钮「银松林站」合法落脚，经已知外坡步行到银岭候车位置才开始本轮返程计程。不能把这一段算成从客车下车，也没有借用正向行程的矿车停放状态。

## 有授权的本地输入时复跑原版

使用 [identity.json](identity.json) 对应的 878 源目录、玩家 ZIP 及其干净解压目录。还需要锁定的 B2 宿主、依赖和 Node 24.24.0。使用新的临时目录和独立 HOME。`WORK` 与 `CANDIDATE` 必须为此前不存在的路径。不要指向玩家目录。

```bash
set -euo pipefail
python3 -B identity.py "$SOURCE" "$GAME" "$ZIP" | cmp - identity.json
python3 -B run.py "$GAME" "$B2" "$MODULES" "$WORK" < route.txt
python3 -B audit.py --raw "$WORK"
```

启动前先核 `node play.mjs --verify`、完整文件清单、宿主和依赖摘要。[references.json](references.json) 记录原正向测具与银松林入口来源。复跑时墙钟时间和测试存储摘要可能不同。不要将新日志追加到本次流中。

## 只复建候选提示

使用原 878 可恢复工作树（含构建记录和 121 个运行文件的目录）及其离线工具、资源和依赖。根目录中的源、输入和构建清单应与 [back-build.py](back-build.py) 内的身份完全相同。候选独立，不对已安装版本打补丁。

```bash
set -euo pipefail
python3 -B back-build.py "$ORIGINAL_878_BUILD" "$KIT" "$CANDIDATE"
cmp back-source.json "$CANDIDATE/source.json"
cmp back-build.json "$CANDIDATE/build.json"
node return-module.mjs "$SOURCE" "$CANDIDATE/source/coach" . | cmp - return-module.json
```

[return.patch](return.patch) 只改导览模块和挂载该提示的构建脚本。构建器校验两份输入文件和其余 876 项、拒绝重复叠加，在隔离目录中应用、逆向撤回、比对原源树，再重新应用并编译。回退保留原版即可。没有新增档键、奖励、强制导航或自动召车。

[return-module.mjs](return-module.mjs) 将同一局银岭开菜单到站稳召车前的 2,485 个连续实测位置交给两版独立导航模块，调用菜单选择和原指引更新。测试 DOM 只提供该模块需要的结构。另用错误楼层、离路、站外、踏板与车厢等坐标做拒绝反例。反例不写入游戏或存档。初测把第一箭头估成右下，实测坐标至站台外沿是北偏东 20.403°，在八向分界 22.5° 内，应为向上。按坐标修正方向断言，另核反向镜头。到站按 0.32 米范围首次满足的物理步复核，帧末提示会在下一次采样才看到。这些测试未改产品判断或原生长局。
