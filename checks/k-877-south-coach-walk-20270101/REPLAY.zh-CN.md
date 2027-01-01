# 松岭南站换乘指引复核

本目录包含两个文件的统一差异、构建验证程序、控制输入及去掉浏览器资料的原始事件。它依赖已有的私有开发输入。不要把差异直接打进既有玩家目录。

## 只读复核

在本目录使用 Python 3，启用断言。以下检查无需私有源码。

```sh
sha256sum -c SHA256SUMS
python3 -B audit.py | cmp - cpu.json
python3 -B touch-audit.py | cmp - touch.json
python3 -B track.py | cmp - track.svg
```

- [cpu-streams.json](cpu-streams.json) 逐份列出原始行数、字节、压缩前后 SHA-256。用 `xz -dc joined.jsonl.xz` 按原顺序读取每个物理步、方向变化、摇杆输入、菜单和可用按钮。帧末只在提示、按钮或通知改变时额外保存 `frame`，全步的 `solve` 独立保留。
- [touch-stream.json](touch-stream.json) 和 [web-lease.json](web-lease.json) 对应一次 Chromium 新档。用 `xz -dc touch.jsonl.xz` 读取浏览器事件和帧末采样。触控可信性由实际事件的 `isTrusted`、设备类型及坐标处命中目标核对。地图缩放单列为鼠标滚轮。
- [guide-check.json](guide-check.json) 单独核对历史点位、反向引导和禁用按钮。离线模块使用面板替身，不计为游戏实跑或第二次联运。

## 重建两个文件的差异

使用已获授权的 Linux x86-64 开发副本、Node.js 24.24.0、Python 3、Git。既有完整地形恢复 ZIP 和 877 直线路基恢复增量的 SHA-256 分别为 `2be7ef59d08e98e380ddba5b25ad4e45cd8571169f61c16c84e169d89b729a6d` 和 `4c8eb276bed8660b116de1f675469bd8fa8964d5724cceed7f7027f6d4046435`。若已留存对应构建目录，直接复用。否则先按[稳定版开发恢复说明](../k-877-journal-straight-delivery-20270101/DEVELOPER.zh-CN.txt)还原。保留其同级依赖、public 和符号链接。

下列示例中 `RECOVERY` 指已还原的开发目录，`SCRATCH` 指隔离工作根，两者均为绝对路径。各输出子目录必须尚不存在。命令均从本目录执行。

```sh
set -eu
BASE="$RECOVERY/merged"
KIT="$RECOVERY/terrain/private-input/WindStars-DryBank-Integrated-Offline-20270101/kit"
NEXT="$SCRATCH/walk"
python3 -B build.py "$BASE" "$KIT" "$NEXT"
for name in source.json build.json launcher.json
do
  cmp "$name" "$NEXT/$name"
done
A="$BASE/WindStars-Journal-Straight-20270101"
B="$NEXT/WindStars-South-Coach-20270101"
node "$A/play.mjs" --verify
node "$B/play.mjs" --verify
sha256sum "$NEXT/files.json" "$NEXT/production/manifest.json"
```

本次 `files.json` SHA-256 为 `d1558e38fa5d4cbf63fdfea21e92c8d1743d63ab68d027fa731b62d2a2afa458`，构建器的 `production/manifest.json` 文件 SHA-256 为 `a3845ee62cf6b46f1f25a69ece26c7f1760fa1b5ba913791b24cfd6f2ba373e2`。Web 运行身份使用启动器报告的 `OK 101` 后的值。三者覆盖的字节范围不同。

[build.py](build.py) 核对稳定目录和锁定依赖，将差异应用到新目录，拒绝第二次叠加，逆向撤回后比对稳定源摘要，再次正向应用后编译。源树摘要按相对路径排序，逐项追加路径、零字节、原文件内容、零字节，排除根 node_modules。仅更新现有导览脚本中的一个源文件锁。运行目录沿用 `Play-High.cmd` 与原存档桥，启动模块仅更换 Web 身份、新 Profile 名称及自校验值。没有运行时替换文件。

回退时退出独立候选，使用保留的原稳定目录和该版本自己的 Profile。源码回退可在可丢弃的副本中，从 `source/coach` 执行 `git apply --no-index --check --reverse` 和 `git apply --no-index --reverse`，两条命令均追加本目录 `walk.patch` 的绝对路径。不要把旧版文件、Profile 或存档拷入另一版。

## 原生游戏入口与独立浏览器入口

CPU 宿主复用[上一轮公开测试宿主说明](../k-877-tide-to-coach-20270101/REPLAY.zh-CN.md)。若已有通过锁验证的 `env.mjs` 与 `lists.mjs` 可直接设置 `FIX` 指向其目录。否则从下列两个提交取测试脚本放在同一新目录，按[原适配步骤](../k-877-tide-to-coach-20270101/run.py)只改前者。

| 文件 | 原测试提交 | 原 Git blob |
|---|---|---|
| checks/p0-mobile-present-20261230/env.mjs | `aac67d80b9b4e3bb91247b0b53e72f7543282415` | `962aa6a7bebca9c11bff241812c0232791cc82b9` |
| checks/p0-render-870-20261231/lists.mjs | `f3bc215a0d8bfcad926f110547d5454e7d84defa` | `2e07b28f40b54d81013912f1b7d0e14fe80493b4` |

```python
from pathlib import Path
p = Path("env.mjs")
s = p.read_text()
for old, new in [
    ('assets/index-7VF0IE2q.css', 'assets/index-DEWQLl1Z.css'),
    ("const root=join(dir,'web'),", "const root=resolve(process.argv[6],'web'),"),
    ('localStorage:new Storage(),sessionStorage:new Storage(),Worker,CPUOnly,', 'Worker,CPUOnly,')
]:
    assert s.count(old) == 1
    s = s.replace(old, new)
p.write_text(s)
```

```sh
MODS="$BASE/source/coach/node_modules"
python3 -B native.py "$A" "$B" "$FIX" "$MODS" "$SCRATCH/stable" stable
python3 -B native.py "$A" "$B" "$FIX" "$MODS" "$SCRATCH/guide" walk
node guide-check.mjs "$BASE/source/coach" "$NEXT/source/coach" ../k-877-tide-to-coach-20270101 | cmp - guide-check.json
```

- CPU 宿主在每个新测试目录内只预置一个空进度 v2 站台档。位置以银岭区原点存储，走原解析、复制和可站立恢复。校验生产入口后，使用 CPU 绘制替身、就绪与恢复观测、求解后回调和只读快照。由宿主定步推进，原菜单回调和原虚拟摇杆驱动物理。未写车辆、联锁、角色运行状态、奖励或导航进度。日志中的输入 `trusted=false`。控制点来自上一局实走路线，方向栏作为独立观测，不以轨迹替换人物位置。该项不衡量新玩家仅看箭头能否辨路。
- 首次站台夹具用了错误的区域原点，原恢复保护拒绝，见 [before.jsonl.xz](before.jsonl.xz)。首次候选在坡脊按返回时，CPU 宿主缺少标准 `closest('dialog')`，见 [guided.jsonl.xz](guided.jsonl.xz)。补全宿主后从独立空副本重跑。原版对照未调用该方法。审计脚本分别核对旧脚本和新脚本指纹，核对前 966 步与重跑相同，最终里程只取完整的一次。
- 模块对照需同一仓库内 [0f7d371 的物理和按钮记录](../k-877-tide-to-coach-20270101/streams.json)。`guide-check.mjs` 只用原导览的两个入口模块，只在模块单测中将编译常量 `__WS_PRIVATE_CREEK__` 显式设为 false，测试替身只负责列菜单和模拟面板可用性。两版完整游戏编译使用原 877 开关。
- 若另行复验浏览器，`CHROMIUM` 指 [launcher.json](launcher.json) 锁定的 Linux Chromium 可执行文件。运行 `python3 -B probe.py "$SCRATCH/touch" "$CHROMIUM" "$B"`。脚本用一次非阻塞独占锁，空 HOME 和独立测试资料，调用本地生产 `openWorld`，保持高档和完整世界。漫游入口只允许一次原地图选点。没有预写浏览器档。运行后检查 `lease.json` 和 `smoke.jsonl`，只把明确完成并关闭的同一局计入。不要覆盖本目录已封存的记录。
