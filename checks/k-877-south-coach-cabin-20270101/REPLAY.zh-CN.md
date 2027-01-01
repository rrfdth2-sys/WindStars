# 独立复核银岭换乘站客车触控

## 只读回放证据

在本目录运行下面三行即可复核，不需要玩家文件、账号或浏览器。使用 Python 3.12 和 GNU coreutils，保留断言。

```bash
set -eo pipefail
sha256sum --quiet --check SHA256SUMS
python3 -B audit.py | cmp - summary.json
```

`stream.json` 按顺序列出分片的 SHA-256、字节数和解压拼接后原始 `receipt.json` 的摘要。每片独立解压，按清单顺序原样拼接后再解析 JSON。原始记录包含 `touch`、`events` 和 `frames` 三组数据。浏览器的 `at` 与 `received` 以文档为时基，启动器的 `ms` 从本次进程开始计时。关联时用同一文档的 `n`（实际求解步号）和触点 `id`，切勿把渲染采样数当作求解步数。暂停菜单时同一步可出现多个按键，按数组原序复核。报告不包含 Profile、游戏存档或游戏完整源码。

## 通过原玩家入口重现

只使用授权的独立测试输入。玩家版本是 `WindStars-South-Coach-20270101`，首次正常启动为高画质。在 Linux 云端复测时使用它随附的 `play.mjs` 和同一个 `openWorld({high:true,test})`，`test` 仅指定测试浏览器、隔离目录、横屏触控及软件绘制环境。启动器按原逻辑设定高画质后才开始记录触摸。不把 Windows 批处理命令本身、实体手机触感或硬件帧率记为实测。

复测需使用本分支的同级目录 `k-877-south-coach-gesture-20270101` 和 `k-877-south-coach-walk-20270101`。环境中预先提供 **空的临时父目录** `TEMP_ROOT`、另行保留的原 ZIP `PLAYER_ZIP`、解压后的玩家目录 `PLAYER`、对应源码目录 `SOURCE` 及锁定的 Chromium 可执行文件 `CHROME`。本次用 Node.js 24.24.0、Chromium 158.0.8127.0 和 Python 3.12.16。所有路径均使用绝对路径。

```bash
set -euo pipefail
umask 077
proof="$(realpath ../k-877-south-coach-walk-20270101)"
python3 -B ../k-877-south-coach-gesture-20270101/identity.py "$SOURCE" "$PLAYER" "$PLAYER_ZIP" | cmp - identity.json
python3 -B probe.py "$TEMP_ROOT/session" "$CHROME" "$PLAYER" "$proof"
```

`session` 必须尚未存在。身份脚本先逐件比对 ZIP 和 123 件解压文件，再由检查器核验引导清单，确认 101 项 Web 文件、原角色和浏览器。仅尝试一次非阻塞共享实绘锁。内存、空间、锁或其他绘制任务不符合条件时退出，不会转用现有浏览器。每次测量用独立临时 HOME 和全新临时档，只读页面可见控件及游戏已有观测数据，不给游戏写位置、车速、座位、行车许可或时钟。

另一次合法复测须保存到独立目录，不把旧版的 `receipt`、`summary`、`stream` 或 `lease` 文件放在该目录。若要审核该轮，在新目录只放本目录的 `identity.json`、`probe.py`、`smoke.mjs`、`pulse.mjs`、`seal.py` 及 `audit.py`，然后执行以下命令。复测步号与耗时可能不同，判定使用实际按钮、状态转换和几何关系。

```bash
python3 -B seal.py "$TEMP_ROOT/session"
python3 -B audit.py
```

## 玩家手动路线

1. 从草原正常出生，打开地图，选择 L+1 云巅，在银岭换乘站站台附近选择 X −61.0、Z −203.4 的干地点，确认一次。松岭南站是矿车端，这条短测没有从该站走到银岭。
2. 往客车门踏板位置走约一米，在站台中央松开摇杆。点击“召唤客车”并留在原地。车辆停稳且出现“开门放踏板”后再点开门。沿踏板走到过道，再走到后排窗座旁。
3. 站立时点齿轮打开“世界设置”再关闭。点“靠窗落座”，坐稳后再次打开并关闭设置。检查步行控件在座时隐藏，起身后恢复。沿过道和原踏板走回站台，收起踏板。此处不点发车或紧急停车。
