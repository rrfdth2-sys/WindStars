# 私下复现与回退

## 快速核对

在本目录运行 `python3 -B verify.py`。仅依赖 Python 3.10 以上标准库。它复算本次已记录的分配、分位数、区间、相位和图像读回结果，核对补丁范围、开关、编译、保护性测试、退出状态和 SHA-256。它不启动游戏，未包含的原件和画面也不会从哈希还原。检查通过表示记录与判断相符，**不表示性能或画面门槛通过**。只查构建与计时可加 `--timing-only`。

## 有原件时重建

以空白输出目录工作，使用同一文件系统上已有的私有输入。以下变量为操作者的绝对路径。本次使用 Linux、Node 24.24.0、Python 3.12.16 和 Git 2.56.1。PNG 复查单独使用 Pillow 13.0.0。

- `BASE63` 包含 5494666 的 `coach`、已解析的原依赖链接、`runner`、`result.json` 和 `flags.json`。[identity.py](identity.py) 复算除 node_modules 之外 854 个文件的源树摘要与固定依赖版本。[确定的输入](identity.json)包含原构建凭据摘要。
- `DELIVERY63` 为原 R8-63 私有交付根，含 Play-High.cmd、play.mjs、web、runtime、清单与 126 项校验。检查交付与原构建输出逐文件一致。
- `INPUTS` 包含原地区和植物数据。`OBSERVER` 为原统一入口的 observe.mjs，`CHROMIUM` 为原云端 Chromium 158.0.8127.0。输入和可执行文件的固定摘要见 [build.py](build.py) 和 [serial.py](serial.py)。
- `NEW` 是尚不存在的私有目录。构建会为改动项创建独立文件，其余输入采用只读用途的硬链接，依赖沿用原链接。勿在该目录内修改共享的原件。没有复制完整源树或重新下载素材。

```bash
set -eu
umask 077
mkdir "$NEW"
python3 -B identity.py "$BASE63" "$DELIVERY63" > "$NEW/identity.json"
cmp identity.json "$NEW/identity.json"
for mode in on off reverse
do
  taskset -c 0,1 python3 -B build.py "$BASE63" "$DELIVERY63" "$INPUTS" "$OBSERVER" "$NEW/$mode" "$mode" > "$NEW/$mode.log" 2>&1
  cmp "$mode.json" "$NEW/$mode/proof.json"
done
node guards.mjs "$NEW/on/coach" > "$NEW/guards.json"
cmp guards.json "$NEW/guards.json"
```

三个模式均完成 TypeScript 检查、30 项存储测试、6 项读前拒绝检查和启动器的 `--verify`。[on](on.json) 只加一个私有编译开关，启动器只替换预期的 Web 清单摘要，70 项固定资产及 17 个运行组件保持原件。[off](off.json) 省略该开关，构建已消除试验代码。[reverse](reverse.json) 在全新副本应用后反向应用同一补丁，恢复原 854 文件。后两者均逐字节复现全部 101 个原版 Web 文件及启动模块。

**回退** 可直接继续使用原交付。若已经在独立源码副本应用本补丁，在该副本根目录依次执行 `git apply --reverse --check --no-index "$PATCH"` 和 `git apply --reverse --no-index "$PATCH"`，PATCH 指向本目录的 candidate.patch，再按原 38 项标志构建。不要手工修改成品包的校验值。

[guards.mjs](guards.mjs) 走实际合批入口。[结果](guards.json)包含 13 组、6,011,442 个原始数据字和 956,231 个负零。覆盖 65,535 / 65,536 / 81,111 顶点的索引宽度、颜色与法线末位、18 个拒绝或无收益场景、6 个保留原路的对象。7 个合成格在普通、低位、正交相机下突变观察位置和方向，504 项视锥结果一致，其中应提交 241 项、剔除 263 项。这里只检验包围体及剔除一致性，未实跑游戏内的飞行、冲刺或 180° 转镜。

## 需要重现时才进行私有浏览器采样

下列步骤每种只执行一次。先确认单一重浏览器时段和资源。脚本持有 `/tmp/windstars-render-serial.lock`，依次启动全新离线配置，限制到可用核数的七成以下。本次为 6 / 9 核。四个有效会话均独占一个临时配置，GL 与进程退出无错。此处以原机 CPU 编号为例。不要将原日志、位置、图片、配置、存档、成品包或原源码纳入提交。

```bash
python3 -B serial.py "$DELIVERY63" "$CHROMIUM" "$NEW/clockA" clock 478x237 A > "$NEW/clockA.log" 2>&1
python3 -B serial.py "$NEW/on/runner" "$CHROMIUM" "$NEW/clockB" clock 478x237 B > "$NEW/clockB.log" 2>&1
python3 -B serial.py "$DELIVERY63" "$CHROMIUM" "$NEW/reference" reference 478x237 > "$NEW/reference.log" 2>&1
python3 -B serial.py "$NEW/on/runner" "$CHROMIUM" "$NEW/pictures" pixels 478x237 spawn,east,walk > "$NEW/pictures.log" 2>&1
python3 -B reduce.py pair "$NEW" > "$NEW/timing.json"
python3 -B reduce.py images "$NEW" > "$NEW/images.json"
python3 -B readback.py "$NEW" > "$NEW/readback.json"
```

若已有 P0-134 原版的私有 clockA 和 source 子目录，可用 `python3 -B phases.py "$NEW" "$PRIOR134" > "$NEW/phases.json"` 复算阶段差。无需复跑历史逐笔探针。新会话的时间、事件序号、间隔数和像素漂移可能不同。保留新结果独立评估，勿覆盖本次记录。

## 失败记录

- 两次原版检查在正式计时前发现 42 个对象，早期断言只接受 39，均以退出码 1 结束。旧归因按描述符去重，4 个对象的角数同为 864。改按对象及数组引用跟踪，同时核对全部 39 种长度。两次失败均未进入 A/B。
- 两次完整计时的末尾，异步摘要尚未填入，收集器就复制了对象。两份 [timing.json](timing.json) 记录均保留 `clockHashesValid=false`。该步骤在帧计和分配采样之后。修正 [bench.mjs](bench.mjs) 等待和校验方式后，仅由一次无操作的原版启动和单独的画面会话获得 42 格摘要。两个会话的网格清单也分别与计时样本核对。没有重采计时或补填原失败字段。公开脚本去掉了绝对出生坐标，保留离线、层级、安全状态和输入检查。
- [阶段复查](PHASES.zh-CN.md)使用的前轮逐笔原版记录缺少正常退出凭据，未计入本轮性能。所有原始失败记录只留私有目录。

从同一组私有会话执行 `python3 -B boundary.py "$NEW" > "$NEW/boundary.json"` 可分别复算画面端点和计时会话的条件推算。不需要再次启动浏览器。
