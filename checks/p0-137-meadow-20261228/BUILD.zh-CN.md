# 复核与回退

## 仅读取脱敏记录

在这个目录运行 `python3 -B verify.py`。Python 3.10 以上标准库即可。校验文件摘要、三种构建、窗口与缓冲引用、缓存上限、时间分位数、模拟步数、回调阶段和画面对照。程序检查的是保存的测量和判定，不能重建缺失的图像或模拟一次新的设备实测。结论保留 HOLD。

## 持有原件时的复现方法

仅在私有工作区内使用同一文件系统上的现有原件和新的空目录。下列变量均传入绝对路径。原始生产包和原始源码未纳入本证据分支。

- BASE63 是 5494666 的私有构建根，包含 coach、已安装依赖的链接、runner、result.json 和 flags.json。DELIVERY63 指向包含 Play-High.cmd、play.mjs、web、runtime 和完整清单的原交付。
- INPUTS 包含原版 field-habitat-v1/districts.json 和 flora.json。OBSERVER 是原统一构建的 observe.mjs。CHROMIUM 是原云端 Chromium 158.0.8127.0。各项摘要由 [身份脚本](identity.py)、[构建脚本](build.py) 和 [互斥运行器](serial.py)检查。
- NEW 是尚不存在的新私有目录。未改动的源文件及固定资产使用硬链接，只读复用。不要在这些副本中就地编辑原始文件。此处使用 Node 24.24.0、Git 2.56.1、Python 3.12.16 和 Pillow 13.0.0。计时与图像阶段使用相同的 Chromium 和离线资源，分别创建全新配置。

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
```

[开启](on.json)、[默认关闭](off.json)、[逆向撤回](reverse.json)各完成 TypeScript、30 项存储检查、6 项读前拒绝和 `play.mjs --verify`。启用只增加一个私有构建开关。70 个固定资源、17 个启动组件保持原件，启动模块只替换 Web 清单的预期摘要。关闭和逆向撤回均复现原版 101 个 Web 文件与启动器。逆向撤回还复现原始 854 个源文件。

回退可直接使用未经修改的 R8-63。若在单独的源码副本中验证差分，从该副本根目录对 candidate.patch 的绝对路径依次运行 `git apply --reverse --check --no-index "$PATCH"` 和 `git apply --reverse --no-index "$PATCH"`，然后按原来的 38 个标志构建。不要手改成品包的校验记录。

## 仅在需要新数据时执行

每次持有同一个重浏览器锁，仅开一个离线会话，先核对内存、剩余磁盘和其他渲染作业。本次使用 6 / 9 核。脚本会在内存不足或有另一个浏览器作业时退出。私有原始数据、浏览器配置、坐标、存档、原图和格属性均留在本地。运行新的测量请单独保留结果，勿覆盖本次证据。

```bash
python3 -B serial.py "$DELIVERY63" "$CHROMIUM" "$NEW/trackA" track 478x237 A > "$NEW/trackA.log" 2>&1
python3 -B serial.py "$DELIVERY63" "$CHROMIUM" "$NEW/stock" stock 478x237 > "$NEW/stock.log" 2>&1
python3 -B serial.py "$NEW/on/runner" "$CHROMIUM" "$NEW/trackB" track 478x237 B > "$NEW/trackB.log" 2>&1
python3 -B serial.py "$NEW/on/runner" "$CHROMIUM" "$NEW/pictures" pixels 478x237 > "$NEW/pictures.log" 2>&1
GOMAXPROCS=1 taskset -c 0 nice -n 19 node guards.mjs "$BASE63/coach" "$NEW/on/coach" "$INPUTS" "$NEW" > "$NEW/guards.json"
for side in A B
do
  python3 -B reduce.py "$NEW" "$side" > "$NEW/track$side.json"
done
python3 -B - "$NEW" > "$NEW/timing.json" <<'PY'
from pathlib import Path
import json,sys
from stats import report
from reduce import j
p=Path(sys.argv[1])
print(json.dumps(report(j(p/'trackA.json'),j(p/'trackB.json')),separators=(',',':')))
PY
python3 -B readback.py "$NEW" > "$NEW/images.json"
```

[原版取样](stock.mjs)在局部格内保存三个真实属性流，按位置、tint、sway 的顺序拼接。[同帧复核](pixels.mjs)只在单独的测试上下文用这些数据生成临时的 A 几何，保持候选主机的同一组网格和变换。每个视点按 A、B、A 的顺序完成同帧比较。[图像读回](readback.py)核对原始属性和本地 PNG，不在提交中保留二进制数据。

[时间文件](trackB.json)中 point 为空表示中间回调，0 为定位参考帧，1–8 为右键转镜，9–15 为步行。camera 顺序为相对 X、Y、Z，positionM 是角色相对开始的水平位移。enter 记录平移后的格键、会话对象编号、是否命中和顶点数。spare 记录同样的相对键、会话对象编号及数组字节数。uploaded 和 deleted 的末项是首次上传时的绘制通道。makeUs、dropUs、prepUs、mirrorUs、mainUs、gradeUs 与 grassToRender 成对记录线程 CPU 微秒与墙钟微秒。其余时间以毫秒计。usage 按顺序记录耗时秒、采样数、最多浏览器进程数、绑定核数、最多临时配置数、主机平均繁忙百分比和主机内存占用峰值百分比。多进程是同一个浏览器的进程树。

