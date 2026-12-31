# 复核与撤回

在本目录运行。仅需 Python 3.11 以上标准库和 sha256sum。请保持断言开启。

```sh
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - summary.json
base64 -d approach-C.jsonl.gz.b64 | gzip -dc | head
```

压缩轨迹按原始字节保存，摘要见 runs.json 与 interrupts.json。每行第一列指明记录类型。frame 的字段顺序见 runs.json 的 columns，event 和 mark 见同文件对应字段。事件的前六项是固定步、类型、控件、指针和两轴，后面是观测值。事件步表示输入送达时已完成的求解步。Web 以接收端事件和回调为准，发送请求的步号可能早于送达。骨骼在每个采样步检查局部变换，不附原始模型数据。

## 受权环境复建

使用原私有 WindStars-Mirror-K-CloudBrook-Private-20261231.zip，100,073,354 字节，SHA-256 `f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3`。独立补充档只存增量与证据。BASE 为原包解压根，REC 为全新目录。OBS 为私有补充档 observer，也可取 [原观察工具](https://github.com/rrfdth2-sys/WindStars/tree/daf878889d3f5b1e05b7306fe8511be6045c13df/checks/p0-cloudbrook-frame-876-20261231) 的 build.py、overlay.mjs、frame-core.mjs 和 [空渲染宿主](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs)。Linux x64、Node 24.24.0、Git。均为绝对路径。以下仅在需要重现时按序执行，避免和其他渲染任务并发。

```sh
set -eu
umask 077
python3 -B "$BASE/rebuild-brook.py" "$REC"
J="$REC/build"
D="$REC/c03"
mkdir "$D"
python3 -B geometry.py "$J" | cmp - geometry.json
python3 -B geometry.py "$J" "$PWD" | cmp - contacts.json
python3 -B "$OBS/build.py" "$REC/base" "$J" "$D/ref" stock
python3 -B pilot.py "$OBS" "$REC/base" "$J" "$D/ref/source" "$D/pilot"
python3 -B pilot.py "$OBS" "$REC/base" "$J" "$D/ref/source" "$D/surface"
export NODE_PATH="$J/node_modules" UV_THREADPOOL_SIZE=1 OMP_NUM_THREADS=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
for arm in A B C
do
  case "$arm" in
  A) root="$D/ref/stock" ;;
  B) root="$D/pilot/stock" ;;
  C) root="$D/surface/stock" ;;
  esac
  for route in approach edge clear roster
  do
    if [ "$arm-$route" = B-clear ]; then continue; fi
    dest="$D/$route-$arm"
    mkdir "$dest"
    if ! node --v8-pool-size=1 --max-old-space-size=3100 matched.mjs "$root" "$OBS/env.mjs" "$dest" "$route" "$arm" > "$dest/session.log" 2>&1; then
      test "$arm-$route" = B-edge
      grep -q 'error back-out Error: no 8-step grounded idle' "$dest/session.log"
    fi
  done
done
```

首次 A 空地与冲刺使用 native.mjs，直接传 ROOT、宿主、空目录、clear 或 edge。匹配脚本复用同一驱动。逐骨量化只针对 clear，另用 pose-pair.mjs 代替 matched.mjs，两个输出目录分别为同一父目录下 pose-clear-A 和 pose-clear-C。运行 `python3 -B compare-bones.py 父目录`，本地中间变换表不发布。历史失败和本次观测文件可从补充档 logs 由 collect.py 还原至空目录。实绘只有原版，once.py 接受原包中 CloudBrook-Private 路径、匹配的 Chromium 路径和不存在的输出目录，使用独占锁、临时资料目录及 465 秒进程上限。切勿使用个人资料目录。

B 和 C 观察器的 source 字段均指未改原树，实际注入由 pilot.json、surface.json 的 after、patch 和 inventory.observed 标识。pilot.py 仅在新目录中应用一份差分，验证重复应用拒绝及反向字节恢复。surface 后缀目录选择 C，pilot 目录选择 B。回退直接使用原包入口，未修改原包。切勿将这两份差分叠加或接入正式产品。
