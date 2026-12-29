# P0-128 · Four 空车召车的实际索引更新

**先定位，未改游戏。** 本分支直接起于 127K Four `63de75b59f15aaf1cebbc80daa60313360e010ab`，核对 857 项源内容摘要 `701134f53f37cf41fa780dfdae29f68c993b82c45a9e05a4eceec47e783717ae`。未应用 128A 至 D 或 123/124。复用上次原版的主机、构建、合成旧键和长程计数。重新运行了 48 步站稳和 264 步按钮召车，没有重跑长程。

## 调用点

从本机 Rapier 0.17.3 对应源码映射核对了两条路径。原生 `World.step` 在求解后调用 `queryPipeline.update(colliders)`。显式 `World.updateSceneQueries` 先调用 `propagateModifiedBodyPositionsToColliders` 同步刚体姿态，再调同一个更新。JS 的 `QueryPipeline.update` 原样把整个底层集合交给 `raw.update`，本版本绑定没有按变动叶片更新的参数。求解使用的宽相位和查询用的管线相互独立。

游戏已将静止叶片和移动叶片分开跟踪。`world/local-index.ts` 在移动包络和实际查询证明安全时延后求解后的更新。多命中查询得不到单命中的局部证明。`world/sealed-cells.ts` 每次完整建树会临时启用远处关闭的 Forge 然后恢复。不能将 `solver-regions.ts` 的遮蔽集用于所有查询，远处井道等位置仍可能有真实障碍。

在最内层原生更新适配器记录 312 步全部调用栈，剔除按钮和观察器在步外的操作。原生求解 312 次，求解后的自动索引更新全部被原版延后。第 1 步 3 次来自车壳同步。第 49 至 312 步的 533 次分布如下。

| 实际调用点 | 更新次数 |
|---|---:|
| `m02-lift-through.ts` 中机构执行后的显式同步 | 264 |
| `tickTide → waiting → Physics.canStand → intersectionsWithShape`，触发局部索引保护 | 262 |
| `Physics.stream` 的区块变动 | 6 |
| S43 道岔表面射线触发局部保护 | 1 |

有 261 步严格按站立检查、机构同步的顺序各一次。不能把两次更新认作同一时刻，站立检查后与机构同步前还会测量真实井道。直接复用旧树已有[漏报反例](https://github.com/rrfdth2-sys/WindStars/blob/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229/PAIRED.zh-CN.md)。[调用栈及逐次分组](trace.json)中行号对应 Vite 转换后的脚本。

## 证据范围

原版前 312 步的原始更新、查询、建树、碰撞体、活跃 Forge 和遮蔽数逐步匹配旧短程原版 A6 以及[长程原版](https://github.com/rrfdth2-sys/WindStars/blob/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229/UPPER.zh-CN.md)。旧长程 11,063 步合计 22,569 次，其中 10,327 步各两次。新栈覆盖前 536 次，余下 22,033 次只有旧计数，没有重新取得调用栈。先前的每步 19.45 毫秒来自独立 128C 诊断，本次带调用栈的运行不参加计时比较。

## 复核

使用[前次固定版本的主机工具](https://github.com/rrfdth2-sys/WindStars/tree/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229)作为 `L`，私有原版及前次试验工作区作为 `P`。本目录只提交脱敏证据及复核程序。原始图、输入、用户目录和构建不外传。第一个命令需要全新输出目录。

```sh
nice -n 16 ionice -c 3 taskset -c 8 python3 -B trace.py "$L" "$P" "$P/traceA" tide trace
python3 -B audit-trace.py "$P" "$P/traceA"
```
