# 离线复核

本目录以 [3ed22fc](https://github.com/rrfdth2-sys/WindStars/commit/3ed22fc687db004510970ee061130262e37a4efa) 为父提交。上轮记录的是独占锁忙，本轮接到重新授权后单独申请一次，取得锁。两个 lease.json 各自保留。直接复用了原 [once.py](../p0-876-drybank-land-web-20270101/once.py) 和 [game.mjs](../p0-876-drybank-land-web-20270101/game.mjs)，没有第二次制作差量或重新构建游戏。

使用 Python 3.11 以上版本及同一分支中相邻的三个历史证据目录。

```sh
sha256sum --check SHA256SUMS
python3 -B verify.py | cmp - summary.json
```

- `p0-876-drybank-land-web-20270101` 提供原启动器、编译差量和原 QA 运行脚本的摘要。观察模式在页面导航前安装只读记录，不改变已校验的候选模块。非暂停观测在原地形构造前后及首末地块着色窗口读取状态。
- `p0-876-drybank-land-20270101/runs.gz.b64` 包含之前的六次原生构造，复核仅解析存档。先检查新旧主模块摘要与清单，再核对种子、物理数量、结构计数及落点相邻网格的历史摘要。历史 CPU 网格等价无法替代浏览器帧缓冲像素。
- `c03-drybank-shore-web-20261231` 提供原版实绘 `build.json`、`meta.json` 及 `web.jsonl.gz.b64.00`。未压缩时序 SHA-256 为 `b0426f9ca60acbfd6620e372824960d11d7c6b7f210f9fe2831a4b3ea0358403`。若只取回部分目录，可把这三个文件放到同一目录作为 verify.py 唯一参数。逐项比对至本次传送前的全部共同步号，HUD、生命和回退字段只映射字段名，不修正数值。

[原始数据](session.gz.b64) 由 [freeze.py](freeze.py) 将本次宿主的三份文本逐字节封存。以下命令不写盘、不运行游戏。

```sh
python3 -B - <<'PY'
from pathlib import Path
import base64, gzip, json
raw=json.loads(gzip.decompress(base64.decodebytes(Path('session.gz.b64').read_bytes())))
print(raw['driver.log'])
meta=json.loads(raw['meta.json'])
events=list(map(json.loads,raw['web.jsonl'].splitlines()))
print(meta['shotError'],meta['shots'])
for e in events:
    if e['kind'] in ('loadedJS','witness','input','menu','ready','menuWindow'):
        print(e)
PY
```

时间字段按页面的 `at`、`t`、`start`、`stamp`、`received`、`updated`、`next` 分析。宿主的 `wall` 为接收时点，地形观察点是在游戏就绪后集中读取，不能用其 wall 计算构造时间。步号来自原求解只读口。上报仅在步号变化时触发，未逐步截获所有状态，也不用于估算设备帧率。

脚本把截图错误和因错误未执行的短走单独列为门禁，核验时不会因为测试进程正常退出而清除这两项。没有可审查的原始 PNG，不提供任何替代图或人工复原。
