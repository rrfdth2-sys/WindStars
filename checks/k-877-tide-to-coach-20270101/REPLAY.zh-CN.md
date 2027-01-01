# 877 潮汐廊至银岭 · 复核和复跑

## 不安装游戏，核对这次原始记录

在本目录中使用 Linux、Python 3.12 和 sha256sum。不得禁用断言。

```bash
set -eo pipefail
sha256sum --quiet -c SHA256SUMS
python3 -B audit.py | cmp - summary.json
```

审计按 `streams.json` 的分片顺序解压 XZ，核对每片及整流的 SHA-256、行数与首尾编号。三份原始流在一次空档启动和一次退出之间生成。以下命令按实际命令与站点筛选，不修改原件。

```bash
python3 -B - <<'PY'
import json,lzma
from pathlib import Path
parts=json.loads(Path("streams.json").read_text())
for p in parts["trip"]["chunks"]:
    for raw in lzma.decompress(Path(p["file"]).read_bytes()).splitlines():
        q=json.loads(raw)
        if q["event"] in {"press","marker","interruption","closed"}:
            print(q["n"],q["event"],q.get("text") or q.get("tag") or q.get("err",""))
PY
```

| 记录 | 读取方式 |
| --- | --- |
| physics | 每个实际物理步。n 是 1 起始的已解算序号。第 37 步由本局地图按钮触发，其余由原主循环完成。lift 数组依次记录 phase、side、y、v、dy、permit、ready、rider、brake、custody、owner、station、deckFit、ports、gate、pins、movingSteps、movingWithPin、align、delta。 |
| frames | 每个 CPU 宿主帧末。每帧 6 步，地图单独一步。owner 来自控制器，car 与 peers 来自现有三条服务的面板。站场切换前读取 yard，客车召回后读取 coach。两种面板不同时存在。 |
| trip | 原命令、摇杆、按键、菜单按钮及标记。n 是输入或观察时已完成的物理步数。marker 只记录位置与设备状态，不能恢复或载入角色。 |

## 以相同原件重新开局

`run.py` 和 `seal.py` 沿用 [7eeab6a 运行宿主](../k-877-journal-straight-descent-20270101/REPLAY.zh-CN.md)，本目录自带副本。另需原私有交付包及开发恢复件。原始身份见 [identity.json](identity.json)，固定输入索引见 [references.json](references.json)。运行环境为 Node v24.24.0、Python 3.12.16、Three 0.180.0、@napi-rs/canvas 0.1.100。

- `MERGED` 是 877 原合流根目录，含 `source/coach`、`files.json` 和 `WindStars-Journal-Straight-20270101`。恢复布局遵循 `ef668360` 与 `92058188`。
- `PLAYER` 是原玩家 ZIP 路径。`MODS` 指向原离线 node_modules。
- `FIX` 内放下面三个固定版本的文件，保持原文件名。`FRESH` 必须是尚不存在的新测试路径，绝不能指向玩家目录。

| 固定提交 | 仓库相对路径 | Git blob |
| --- | --- | --- |
| `aac67d80b9b4e3bb91247b0b53e72f7543282415` | `checks/p0-mobile-present-20261230/env.mjs` | `962aa6a7bebca9c11bff241812c0232791cc82b9` |
| `f3bc215a0d8bfcad926f110547d5454e7d84defa` | `checks/p0-render-870-20261231/lists.mjs` | `2e07b28f40b54d81013912f1b7d0e14fe80493b4` |
| `9b69387468623d40dca0309fcd86be6299e8d4db` | `checks/p0-876-drybank-board-mounts-20270101/host.py` | `c287d952d9ea7e01362df1f64668b5543c123499` |

```bash
set -eo pipefail
umask 077
python3 -B run.py "$MERGED" "$PLAYER" "$FIX" "$MODS" "$FRESH" check | cmp - identity.json
python3 -B run.py "$MERGED" "$PLAYER" "$FIX" "$MODS" "$FRESH" play < commands.txt
python3 -B audit.py --prefix "$FRESH"
```

请保留每条命令独占一行。每个 walk 的数值是移动目标和停步容差，驱动通过原摇杆按下、移动和松开接近目标。W 为原键盘行车，M 为原地图。按键和按钮可用性经检查后才调用。每个批次出错即停，差异需单独核实。归档新记录时在独立空目录放 `seal.py` 和 `trip.mjs`，由该目录执行 `python3 -B seal.py "$FRESH"`。不要覆盖原证据或分发测试数据库。

## 测试适配边界

从交付 HTML 解析 DOM，按原 Web 清单核对入口模块后由 Node 加载。只在内存中适配为 CPU 提交列表、等待原启动、观察原模拟回调完成和只读状态采集。宿主按约 100 ms 提供一次帧调度，游戏内仍然逐步解算 1/60 秒。没有改动时间累加器、插入求解结果、改车位、切换许可或写入测试进度。使用独立 Web Storage 命名空间。原设置页的安装检查在宿主中收到一次 204。

事件为 CPU 适配器合成的普通回调，可信标志为假。未绕过可信空白地图选点，开局直接选用玩家可点的具名按钮。未验证硬件触摸、实际屏幕点击区域、WebGL 绘制和设备性能。程序只读运行资产，原持久存储文件不在本证据目录。
