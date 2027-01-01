# 如何复核查询记录

## 只读离线核验

在本目录执行以下命令。复核现有结果只需 Python 3.12 及系统工具，不需要原包、渲染、存档、网络或重新运行游戏。

```bash
set -eu
set -o pipefail
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - summary.json
python3 -B verify.py --csv | cmp - windows.csv
```

[pack.py](pack.py) 将主采集的原始 JSON 字节 gzip 后编码为三段文本。[raw.json](raw.json) 记录原始长度、内容摘要和顺序。[verify.py](verify.py) 合并并解压，验证 209,842 字节、SHA-256 及所有时段。另两次短采集在 [paths.json](paths.json) 与 [owners.json](owners.json)，不混入 354 步主计时。历史 Web 原始记录保留在[联合线](https://github.com/rrfdth2-sys/WindStars/tree/8616b24596c7259ce79ee9f453144b86dcb2e37c/checks/k-876-p1-wing-20270101)。此处仅提取验证过的字段，未存储真实玩家档。

### 主采集的读法

1. [route.mjs](route.mjs) 校验并复用[原生宿主](../p0-876-drybank-frame-cpu-20270101/native.mjs)。只在内存插入计时、调用编号和状态观测。原编译入口 `index-xSwoJ4VJ.js` 的源摘要以 `0bfea5e2` 开头。读原包时继续核对清单及锚点，不改返回值、过滤器、控制器或物理步长。原宿主替换图形设备，只走高档 CPU 提交列表，含倒影、阴影、主画面及调色。首回调为 4,755 个列表条目和 6,625,766 个三角面。没有实际光栅、驱动或 GPU 时间。
2. 原始 `frames` 共 65 个边界。第一次是出生，其后 5 个回调预热。统计只用 (36,390] 共 59 个回调。记录中 `tick.rows[0]` 是步外余量，包括表现和 CPU 列表，墙钟位为占位 0。其余六项各对应一个固定步，步号为 `steps-6+i`。每行是线程纳秒、墙钟纳秒、分项数组和调用数组。线程时间取 `tick`，不使用宿主旧的 `cpu` 字段。回调经过时间含观测打包，不作显示帧时。所有 P50、P95 采用最近秩。长尾取 CPU 排名前 ceil(0.05 × 步数) 的步，在原样本内统计，未删除。
3. [sites.mjs](sites.mjs) 在锁定的 10 个模块编译串上登记 84 个查询表达式。原始 `sites[id]` 为模块名、UTF-8 字节偏移、方法和表达式 SHA-256。实际进入适配器的未标记查询、嵌套错位或区间不闭合都会拒绝本轮采集。此方法只覆盖当前编译版本与路线经过的适配器，无法穷举引擎内部窄相接触、直接 collider 方法或未运行的分支。
4. [meter.mjs](meter.mjs) 的 `stages` 和 `fields` 是原始列名。进入嵌套调用时，子区间从父项扣除。逐行验证线程时间等于分项之和加各调用 `outerNs+sealedNs+localNs+rawNs`。其中 raw 含原接口中的谓词、JS/WASM 边界及内部处理。调用的 `demandNs` 仅给出触发者归属，与完整路径重叠，不能再加。phase 是调用时所属父项的位掩码，1 为步外或无上级，2 为铁路，4 为角色，66 表示铁路和覆盖守卫两者都调用了同一位置。不能据此按比例拆时间。
5. `counts` 顺序为 controllers、fullIndexes、reads、demand、explicit（含 demand）、stepBuilds、deferred、periodic、interior、plans、covered、checks、sealed.scans、changes、wokenHandles、retiredHandles、masked、solver.scans、visits、refused、declined[player/castRayAndGetNormal]、age。每窗口将查询、控制器、局部读取和完整更新对回原计数。原生每步都验证 30、8、79 三个固定组和 4+1 的条件组。`fullPath` 是分项 10–14 之和。分项 9 包含所有求解后外层推进工作，故周期更新的外围留在 9。显式与周期按触发路径分开，其他显式更新数等于 explicit 减 demand。
6. [paths.mjs](paths.mjs) 在新进程只辨认静止与首次开翼的来源。每行末尾是次数，编号 48 还包含机制、车辆、状态及锁定观测，原始空值不推断为车速零。编号 7 的两个入口偏移 1244314 和 667983 分别对应相机和地表读取。另一次 [owners.mjs](owners.mjs) 记录原版起跳前后 72 步。每行前 20 列按 groups 交替保存次数和包容纳秒，后 20 列为相同顺序下直接嵌套的潮汐道岔观察。脚本核对与主样本前 18 个边界的动作、位置、查询、重算、索引及列表计数。
7. [clock.c](clock.c) 读取 Linux 当前线程时钟，避免把同机调度等待记成线程工作。[校准](clock.json) 的 50,000 次相邻读取，Node 原接口有 49,986 次零差，线程纳秒时钟有 0 次零差，中位 220 ns、P95 290 ns。主采集结束后 5 轮各 12,000 个空查询观测，中位约 1.98 µs/次。按 42,577 个步内调用估算约 84.30 ms，约占 1.11%。该值没有扣除，也不是总扰动上限，不能覆盖 JIT、GC、缓存、其余探针或跨轮波动。云主机一分钟平均负载从 8.51 到 8.96，主进程峰值 RSS 964,232 KiB。单次诊断可定位构成，不能用于证明提速。

### 原始源位置

下列行号对应 [upstream.json](upstream.json) 所记的原 876 源。相对 `src/` 的路径中，m02 文件位于 `cartography/`。

| 观察项 | 源位置 | 实际作用 |
|---|---|---|
| 77 | m02-transfer-desk.ts 98–119 | 区段粗查，阳性或范围不足继续检查小块，保留陌生障碍 |
| 59 | m02-transfer-native-fixture.ts 275–312 | 原岔臂占用边界，粗查非空仍需细查 |
| 48 | m02-s43-carrier.ts 181–214 | 端点可预存，原轨头、销和实际命中仍实时核对 |
| 81、82 | m02-unified-yard.local.ts 133–143、173–179、309–311 | 0.26 m 安全地面和 0.30 m 站台落脚，过滤、排除与返回语义不同 |
| 4、5、7 | physics.ts 314–330、389–395、405–428 | 角色移动与接地、尾部碰撞、相机和地表共用射线 |
| 27 与动井 | m02-intertie-switch.ts 104–112、m02-loaded-lift-device.ts 80–85 | 联络道岔查询与独立动井保护分开，后者本段未进入 |
| 更新和回退 | world/local-index.ts 207–305、world/p0-query56.ts 142–155 | 原索引按姿态和年龄延用，无法证明时同步更新 |
| 求解和全树 | world/sealed-cells.ts 458–510、world/p0-owner53.ts 157–187 | 冷成员仅为建树临时恢复，实际覆盖取决于当前及预判包络 |

## 授权环境的独立重放

仅在有原版私有输入并确需新样本时使用。Linux x64、Python 3.12、Node 24.24.0、Three 0.180.0、Rapier 0.17.3、@napi-rs/canvas 0.1.100。DB 是原 104,604,866 B 归档，STOCK 含原 play.mjs、runtime 和 web，T3 为 Three 包根，NODE_PATH 含现有 Canvas 绑定。UPSTREAM 是上述联合线提交的证据检出根，包含 [upstream.py](upstream.py) 所列五个 JSON 和 `wing.jsonl.xz`。HELPERS 含下列四个文件。路径全部使用绝对路径。

| 文件 | 已锁定来源 |
|---|---|
| host.py | [9b693874](https://github.com/rrfdth2-sys/WindStars/blob/9b69387468623d40dca0309fcd86be6299e8d4db/checks/p0-876-drybank-board-mounts-20270101/host.py) |
| qa-trace.json | [9b693874](https://github.com/rrfdth2-sys/WindStars/blob/9b69387468623d40dca0309fcd86be6299e8d4db/checks/p0-876-drybank-board-mounts-20270101/qa-trace.json) |
| env.mjs | [aac67d80](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs) |
| lists.mjs | [f3bc215a](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs) |

```bash
set -eu
set -o pipefail
umask 077
export NODE_PATH
D=$(mktemp -d)
python3 -B upstream.py "$DB" "$STOCK" "$HELPERS" "$UPSTREAM" | cmp - upstream.json
python3 -B "$HELPERS/host.py" "$STOCK" "$D/root"
ln -s "$STOCK/web" "$D/root/web"
gcc -std=c11 -Wall -Wextra -Werror -O2 -fPIC -shared clock.c -o "$D/cpu.node"
taskset -c 7 node --v8-pool-size=1 calibrate.mjs "$D/cpu.node" > "$D/clock.json"
timeout --kill-after=5s 155s nice -n 9 taskset -c 7 node --max-old-space-size=3000 --v8-pool-size=1 \
  route.mjs "$STOCK" "$D/root" "$T3" "$HELPERS" "$D/cost.json" cost "$D/cpu.node"
timeout --kill-after=5s 100s nice -n 9 taskset -c 7 node --max-old-space-size=3000 --v8-pool-size=1 \
  paths.mjs "$STOCK" "$D/root" "$T3" "$HELPERS" "$D/paths.json" paths
timeout --kill-after=5s 115s nice -n 9 taskset -c 7 node --max-old-space-size=3000 --v8-pool-size=1 \
  owners.mjs "$STOCK" "$D/root" "$T3" "$HELPERS" "$D/owners.json" owners "$D/cpu.node"
mkdir "$D/out"
python3 -B pack.py "$D/cost.json" "$D/out"
cp "$D/paths.json" "$D/owners.json" "$D/clock.json" verify.py upstream.json "$D/out/"
python3 -B "$D/out/verify.py" > "$D/out/summary.json"
python3 -B "$D/out/verify.py" --csv > "$D/out/windows.csv"
```

原采集复用已核宿主的 DOM 和 web 映射，重放命令仅在新目录重建映射。示例要求 CPU 7 可用。新样本的计时、内存和主机负载自然会不同。脚本对本次计数特征作严格断言。若路线、调用数或动作发生漂移，应核对差异，不能把新结果覆盖回本次原始记录。云端原生结果不转换为设备帧率。
