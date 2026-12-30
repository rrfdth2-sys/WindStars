# 固定步网格复核与撤回

## 无私有资源时

在本目录用 Python 3.11 或更高版本复核。CSV 保留 609 个原始计时样本，缺席的调用记为 0。所有分段、均值、中位数、最近秩 P95 和相对变化均可离线重算。

```sh
sha256sum -c SHA256SUMS
python3 -B analyze.py
```

- `n` 是开局以来求解序号，`phase` 是输入阶段，`steps` 是这次采样中实际经过的求解步。每组第 115 步为菜单点击，常规段为第 31–114、116–203 步。
- CPU 与 `Wall` 字段单位均为微秒，分别来自 `process.threadCpuUsage` 与 `performance.now`。没有 Wall 后缀的模块耗时记 CPU，`planWall` 单独记录规划器墙钟。`guard` 为物理步最外层减原 `world.step`，还包含区域管理等其他工作。`maskCPU` 为含掩码的求解器包装层减内部求解。嵌套计时不能直接相加。`present` 含角色、物理外观、列车、UI 与区域更新，未绘制 GPU 帧。
- `queries` 是封闭碰撞管理器的监测计数，`railQueries` 为其中的铁路部分，`presentReads` 在模拟计时以外。`qrequestN` 为查询管线入口请求，`indexN` 为实际进入底层更新次数，逐步核对 `full`。这些字段不代表所有内部窄相测试。
- `scans` 为区域扫掠计数，`visits` 是区域格访问，`preflight` 为封闭格常规运动检查，`changes` 为封闭格状态变化，`mask` 为求解期临时遮蔽数。两套管理器计数有重合。`newKeys` 为地址生成循环产生的字符串数，`hits` 和 `reuseKeys` 为跨次命中列表数和相应地址量。`lookups` 为规划实际读取的地址总量，包含旧版角色路径。新建量还包括校验和超过容量的二次构造，不能与读取量直接相减。
- `marks.json` 将三组已逐字段核对相同的记录保存为一份。初步采样 `scout` 使用同一输入，只用于定位，没有正式地址计数，不参与 A/B/A。早期一次记录器漏接 `school` 导致启动中止，在正式采样前修正，未计入任何结果。

## 已有授权私有输入时

从本分支父提交 `b1a71eb3829d8d108a887ed167ce4623c5388de8` 及其父 `437291b92faa19561ae6b32c5e95fe442f11acd1` 对应的[原手机验证工作区](../k-mirror-perf-android-20261230/REPLAY.zh-CN.md) 复用已有文件。这里不需要打包或签发。使用原 Node 24.24.0、Three 0.180.0、Vite 6.4.6、Rapier 0.17.3、TypeScript 5.9.3 和 esbuild 0.25.12。无依赖下载。

- `UNIT` 是已有 `coach`、`applied.json`、`web1` 和 `menu` 的目录，`INPUTS` 含原地表区域与植被输入。`HERE` 是本证据目录，三个变量均为绝对路径。
- `run.py` 先验证路径加文件内容的源树 SHA-256 `5e555ce4340155d08b940ce6112091f95efc8b890721011e19605da052fc4d49`、Web 清单 `9c8b28240bb5d6fd607b879f7bce1aa63c57dcf2f8ad8165c42999d607e255ff` 及实际菜单宿主与依赖摘要。只在隔离宿主中以 Vite 加载两模块。A 使用原文，B 应用 `changes.json` 并显式打开单一开关。两侧均有计时和计数插桩。额外开销未从测量值扣除。
- 原宿主使用 `src/main.ts` 中提取的菜单与模拟函数，保留真实物理、部署的地图入口和输入语义。DOM、地图画布和宿主连接为替身，未执行存档、真实触屏或浏览器主循环。原生产包不能从本仓库重建。下列命令不改源树，也不改已归档样本。

```sh
set -eu
umask 077
work=$(mktemp -d)
mkdir "$work/check"
cp "$HERE"/*.py "$HERE"/*.mjs "$HERE"/*.cjs "$HERE"/addresses.patch "$HERE"/changes.json "$work/check/"
cd "$work/check"
python3 -B patchcheck.py "$UNIT/coach"
(cd "$UNIT/coach" && node "$work/check/type.cjs")
node owner.mjs "$UNIT/coach" > owner.json
nice -n 10 taskset -c 8 python3 -B run.py "$UNIT" "$INPUTS" "$work/aba1" A
nice -n 10 taskset -c 8 python3 -B run.py "$UNIT" "$INPUTS" "$work/abaB" B
nice -n 10 taskset -c 8 python3 -B run.py "$UNIT" "$INPUTS" "$work/aba2" A
python3 -B analyze.py --extract "$work"
node safety.mjs "$UNIT/coach" "$work/aba1/private-input.json" > guard.json
python3 -B analyze.py
```

CPU 8 须在允许的处理器集合内，跨机器换用同一个可用核并记录。私有工作目录中的注册表、原始覆盖、模块与菜单宿主不得上传。若没有原始输入，可仅使用本分支的 CSV、摘要和故障输出做离线复算。

`patchcheck.py` 在临时目录只写两个模块，核对 `changes.json` 与补丁字节，正向应用、拒绝重复、反向恢复原字节。`owner.mjs` 对照三个模式，接入 5 个构造的服务或车场观测和 2 个井台观测，用真实控制器读函数校验。未发出真实路权。`safety.mjs` 单独检查边界与迟到物体，再离线复算所有捕获的覆盖并逐次核对地址计数。空格换件反例仅在可丢弃的注册表上改变成员，正式世界写入的失效路径另由控制器夹具验证。

本提交仅保存独立证据与未启用差异。放弃隔离宿主即回到交付版本。若在私有实验副本上应用过差异，去掉 `VITE_WS_PRIVATE_P0_MOTION_ADDRESSES` 可关闭复用，彻底撤回时在该副本根运行 `git apply --reverse --check "$HERE/addresses.patch"`，确认后运行 `git apply --reverse "$HERE/addresses.patch"`。没有数据迁移。
