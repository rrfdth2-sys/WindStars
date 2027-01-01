# 复核这一局并从交付件复跑

## 仅复查现有实录

Linux、Python 3.12、GNU patch 与 sha256sum 可在不安装游戏、不读取任何存档的情况下复核。进入本目录后运行以下命令。保留 Python 断言。

```bash
set -eo pipefail
sha256sum --quiet -c SHA256SUMS
python3 -B audit.py | cmp - summary.json
```

`audit.py` 依据 `streams.json` 按顺序解压三个 JSONL 流，比对分片及完整 SHA-256、字节、行数、编号和关闭记录，检查 67 条命令、指针成对释放、原车、两端联锁、两次乘降、胶囊与小记 ID。四次未到井台的宿主准备记录在另一压缩流中，通过反向差分核对各自驱动，绝不拼入正式实跑。审核成功只表示实录和结果吻合，严格 FAIL 与未测会保留在 `summary.json`。不要用 `python -O`。

| 数据 | 频度及用途 |
| --- | --- |
| physics | 每个物理步。n 从 1 到 15643。包含控制器、地面、求解及守卫读数。lift 数组依次为 phase、side、y、v、dy、permit、ready、rider、brake、custody、owner、station、deckFit、ports、gate、pins、movingSteps、movingWithPin、align、delta。 |
| frames | 每次 CPU 帧结束。n 为物理步编号。包含轨向速度、车体、授权、乘降、提示、手柄与禁接段记录。首 6 帧后地图单独触发一步求解，所以 2607 × 6 + 1 = 15643。 |
| trip | 启动、控制输入、超时、站点、导航、关闭及测试存储摘要。marker 表示用户动作后的观测点，不是可载入快照。 |

需要查看某一事件周围的原始行时，可以在本目录按如下方式直接读取。

```bash
python3 -B - <<'PY'
import json, lzma
from pathlib import Path
parts=json.loads(Path('streams.json').read_text())
for key in ('physics','frames','trip'):
    for p in parts[key]['chunks']:
        for row in lzma.decompress(Path(p['file']).read_bytes()).splitlines():
            q=json.loads(row)
            if q['n'] in (6991,7040,10058,10120,12417,12544,12545,14119,15487,15643):
                print(key,q)
PY
```

## 使用私有原件跑新空档

需要原交付归档和相应恢复输入，目录布局遵循 `ef668360` 与 `92058188`。`MERGED` 含 `source/coach`、`files.json` 和 `WindStars-Journal-Straight-20270101`。`PLAYER` 指向原交付玩家 ZIP。`MODS` 指向既有离线 node_modules，实际使用 Node v24.24.0、Three 0.180.0、@napi-rs/canvas 0.1.100、Python 3.12.16。`FIX` 是独立目录，内放下列三个文件，保持原文件名。提交和 Git 文件对象均已逐项回读，`run.py` 另行核对 SHA-256。

| 固定提交 | 仓库相对路径 | Git blob |
| --- | --- | --- |
| `aac67d80b9b4e3bb91247b0b53e72f7543282415` | `checks/p0-mobile-present-20261230/env.mjs` | `962aa6a7bebca9c11bff241812c0232791cc82b9` |
| `f3bc215a0d8bfcad926f110547d5454e7d84defa` | `checks/p0-render-870-20261231/lists.mjs` | `2e07b28f40b54d81013912f1b7d0e14fe80493b4` |
| `9b69387468623d40dca0309fcd86be6299e8d4db` | `checks/p0-876-drybank-board-mounts-20270101/host.py` | `c287d952d9ea7e01362df1f64668b5543c123499` |

将 `FRESH` 设为尚不存在的专用测试路径。严禁指向玩家目录。以下命令从本证据目录运行。程序只接收全新路径，存在即拒绝。标准输入按每行一条逐项发出，保留两次超时及其原地续行，禁止合成一整条批次后漏掉超时之后的操作。

```bash
set -eo pipefail
umask 077
python3 -B run.py "$MERGED" "$PLAYER" "$FIX" "$MODS" "$FRESH" check | cmp - identity.json
python3 -B run.py "$MERGED" "$PLAYER" "$FIX" "$MODS" "$FRESH" play < commands.txt
python3 -B audit.py --prefix "$FRESH"
```

最后一条是针对实跑日志的严格比较，用于同版本同环境检查。首次实跑出现的观察窗超时和计数也固定核对。任何差异都需回看新记录，不能覆盖或用旧记录补齐。新日志如需压缩，另建空的证据目录，复制 `seal.py` 与 `trip.mjs`，从该目录运行 `python3 -B seal.py "$FRESH"`。不要发布测试数据库。

## 与实际浏览器的区别

- `run.py` 从原网页解析 DOM，替换宿主内的 CSS 文件名、资源目录和测试存储适配器。应用安装检查只响应一次 204，由原设置入口触发。设置取高档，动态关闭。
- `trip.mjs` 在核对生产主模块字节后通过 Node 模块加载钩子做四处仅限内存的适配。分别使用 CPU 提交列表替代绘制、等待原启动、在原模拟回调结束读取一次、提供只读观察入口。驱动不改游戏模拟、Rapier 求解和按钮逻辑，不设置车位、人物位置、授权或存储内容。宿主每次提供约 100 ms 的帧回调，游戏固定步长 1/60 秒。宿主帧回调与墙钟解耦，每次回调都核验实际求解步数。没有外部装载进度或改写生产包。
- 按钮先核连接、可用、非隐藏和取消条件。走路走摇杆指针回调，行车走 W/S，地图走 M 及既有按钮。所有事件只在 CPU 宿主调用原输入处理器，不覆盖 `isTrusted`。地图空白选点的可信用户门槛见 `src/map.ts`，本局未调用。没有浏览器命中检测、GPU 光栅、可信硬件输入或真机帧率。
- 本局只记录隔离空档产生的摘要和必要字段。开始游记时驱动的旧别名断言不作为结论，复查以两份菜单前后及关闭事件中的完整 `visits` 为准。安装、迁档和重开后保存均不在该局范围。
