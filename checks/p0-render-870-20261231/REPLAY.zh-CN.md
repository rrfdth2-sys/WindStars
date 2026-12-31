# 记录核对与离线恢复

## 仅读取本分支

在本目录执行。Python 3.12.16，保持断言开启。

~~~sh
sha256sum -c SHA256SUMS
python3 -B analyze.py
~~~

脚本核对 659 条原 Web 数据、列表分组、按通道绘制和三角面计数，以及全部 259 个目标批次。逐项复算 `opportunity.csv` 与 `summary.json`。通过只说明报告与记录相符，状态始终是 HOLD。

- `web.csv` 取自原 [第一局](https://github.com/rrfdth2-sys/WindStars/blob/a8e33b548c0e17fe4647e50547483bfcbf6177a9/checks/k-870-seat-20261231/streams.json) 和[第二局](https://github.com/rrfdth2-sys/WindStars/blob/a8e33b548c0e17fe4647e50547483bfcbf6177a9/checks/k-870-seat-20261231/dew/streams.json) 的 frames.jsonl.xz。原组采样顺序独立保留。游戏入口中 `renderer.info.autoReset=false`，每个动画回调显式清零，反射、阴影、主场景和调色累计。原 Web 只提供合计。
- `capture.json` 记录原入口摘要、两组来源、原生相机、实际平面、对象记录哈希和对齐情况。原生清单在 CPU 内执行。镜头与镜面数组依次为位置、四元数、视场角、宽高比、近平面、远平面。阴影数组中视场角和宽高比换为左右边界。平面采用 Three 的内侧为正约定。调色不做树木判定。
- `passes.csv`、`groups.csv` 的 instancedDraws 为实例提交次数。transparentSourceDraws 按原对象材质统计，阴影也记录源材质属性。noFrustum 表示对象关闭了自己的包围球测试。分组只看对象至根链上的第一个非空名称。未命名者单列。分组只能定位有相应标志的子集，不能作为所有铁路、地形或角色开销的总和。
- `batches.json` 保存每次原有近树提交。表中 n 为实例数，tris 为原有面数，stamp 为本次运行中对象版本、几何和实例信息的核对摘要。marginMm 是该实例在最有利分离平面外的保守间距，向下取整到毫米。判定使用未量化值并要求大于 250 mm。本组记录没有舍入到 250 mm 的临界样本。只有本批全部实例越界才记 whole。proofs 逐实例列出平面序号、独立顶点端点检验的最小外距和检查次数。此数据不能直接作为游戏可见表。
- 列表测量取自随包 Three.js r180。复用实际渲染排序、阴影、材质分派代码和绘制范围，CPU 宿主提供空的图形上下文操作。宿主以 24 位深度运行现有地形逻辑。原版与观测代码各加载一次 Three，因此原生日志含多个 Three 实例的提醒。没有编译 GPU 程序、模拟片元或使用代码耗时推算帧率。

## 由私有快照重新提取

[恢复摘要](restore.json)记录实际异目录核对。原离线包提供 5,984 个锁定项，包括 3,234 个依赖文件。新快照保留原 870 项源码、两轮未汇总对象、已归档的两份历史数据、测量入口差异及脚本。测量 Web 101 件中 77 件按名称和内容从原包直接复用，24 件随新快照封存。77 件包括与原 WebA 同名同内容的代码及固定资源，和固定资源本身的 70 项分开计算。没有存入玩家档案、浏览器配置或密钥。

| 私有包 | 字节 | SHA-256 |
|---|---:|---|
| WindStars-Mirror-K-454818c-Offline-Private-20261231.zip | 94,851,558 | `49791cb44e4caf10076cda719913d0028e0a5cfb2ac4c8882a568aec813f823f` |
| WindStars-454818c-Tree-View-870-HOLD-Private-20261231.zip | 4,958,490 | `9cdf6c2013a1c24589562517ed23c900f594a23936b10ad55d714d6747a76199` |

在私有新目录解压。BASEZIP 指向第一包原文件，KIT 指向解压后含 bundle.json 的根目录，PACK 指向第二包解压根目录，NEW 使用尚不存在的新路径。以下命令从本证据目录运行。

~~~sh
set -eu
umask 077
python3 -B "$PACK/checks/render/preserve.py" verify "$KIT" "$BASEZIP" "$NEW"
for file in web.csv passes.csv groups.csv opportunity.csv capture.json batches.json summary.json
do
  cmp "$file" "$NEW/reduced/$file"
done
~~~

该流程已从第二包的独立回读副本完成。原始 870 源根 `3a2fafd34ad403a461a095772144d1142f2a98225306765c323f5598e2dbc024`。原 Web 清单 `029368e6c0c4ef63d3b366165e71f172850523d2460c030b5e493103d23f4917`。测量 A 清单 `5055e74ea78f129e946b54dcc93e9797da2fb3b73e19ca0e2a70e1e6beb8afca`。输入与生产配置的对应关系由[原 A 的准备脚本](../p0-rail-870-20261231/prepare.py)校验，未加载上一阶段的 B。

## 可选的原生重放

仅在需要独立采样时执行。Linux x64 和 Node 24.24.0。原始测试在逻辑核 7 上以低优先级串行运行，使用锁定的 @napi-rs/canvas 0.1.100。运行期间不打开浏览器。目录需要可写，每次使用未存在的输出文件。

~~~sh
export NODE_PATH="$KIT/node_modules"
nice -n 10 taskset -c 7 node --v8-pool-size=1 initial.mjs "$NEW/A" "$KIT/node_modules/three" "$NEW/initial.json"
nice -n 10 taskset -c 7 node --v8-pool-size=1 scan.mjs "$NEW/A" "$KIT/node_modules/three" "$NEW/current.json"
~~~

首次盘点为自然出生和晶洞检查。第二轮在前 66 步保持相同输入，随后按住 W 前行，星图选择 L−1 辉晶洞窟，继续步行，再依次选择 L−2 夜镜地湖和 L0 银月林脊。未修改角色、镜头或世界状态来定位。第二轮为逐批检验额外传递渲染器引用，首轮观察器忽略这一参数。初始宿主包含应用的 CPU 绘制替身，观察器只替换宿主的空绘制方法。运行时的临时对象与材质编号可能变化，因此新进程不能以原始 JSON 逐字节相等作为唯一判断。

还未执行候选实绘。若以后做实际过滤，需先确认物体归属、变换、材质钩子和活动视图，再保留原始矩阵与排序，分别读取主画面、倒影、阴影和最终帧。静止、转向、步行、出入地下及 LOD 切换都要覆盖。在真实画面和净收益通过前始终使用原版。
