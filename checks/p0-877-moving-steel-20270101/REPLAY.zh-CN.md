# 877 山麓钢轨分组复核

## 只读复核

在本目录执行。Python 3.12 仅使用标准库，保留断言。第一组只解压到内存，检查原始记录、型别、全量摘要和负例。**复核通过包含对失败记录的核对，没有解除 HOLD。**

```bash
sha256sum --quiet -c SHA256SUMS
python3 -B verify.py
python3 -B verify.py --show turnout.json
python3 -B verify.py --show logs.json
```

[原始索引](raw.json) 列出每个 JSON 或 CSV 的分片、原始字节数和 SHA-256。按顺序拼接去掉尾换行的 Base64，再解码 XZ。计时汇总可用 `python3 -B verify.py --emit` 复算，正常模式逐字节对照 [metrics.json](metrics.json)。只记录合成案例与性能，未收集真实存档。日志替换本地脚本绝对路径。历史参照来自 [同版站台](../p0-877-journal-straight-20270101/station.json) 及 [同版 108 步成员表](../p0-877-before-step-20270101/members.csv)，原字节快照均随证据保存。

## 单独复建或回退

需要授权的 877 生态收录加直线路基开发输入。没有使用空间树、灯具、启动导览或别的未交付试件。按[原 877 恢复说明](../p0-877-journal-straight-20270101/REPLAY.zh-CN.md) 定位 MERGED，BASE 指向原有 3234 项依赖和 public 目录所在根，KIT 指向同版含 tools/build128.py 的 kit。S 为本目录，WORK 为新建的空工作目录，均使用绝对路径。Git、Python 3.12 和 Linux Node 24.24.0，输入只读。无需联网、安装依赖或生成完整压缩包。构建检查要求所在分区剩余大于 180 MiB。

```bash
python3 -B "$S/source.py" apply "$MERGED/source/coach" "$WORK/applied"
python3 -B "$S/source.py" reverse "$WORK/applied" "$WORK/rolled"
diff -rq --exclude=node_modules "$WORK/rolled" "$MERGED/source/coach"
python3 -B "$S/build.py" "$BASE" "$KIT" "$WORK/test" "$MERGED"
diff -rq --exclude=node_modules "$WORK/applied" "$WORK/test/source/coach"
A="$MERGED/WindStars-Journal-Straight-20270101"
B="$WORK/test/WindStars-Profiled-S43-20270101"
node "$A/play.mjs" --verify
node "$B/play.mjs" --verify
```

游戏树摘要按相对路径排序，略过根 node_modules，依次输入路径、零字节、内容、零字节。变更 [sections.patch](sections.patch) 仅含一个游戏模块和它的锁值。源校验严格拒绝其它输入和重复套用。B 沿用 rail127 既有开关，合格安装自动使用新父刚体。回退可直接继续运行 A 或反向恢复源码。两份 [应用](apply.json) 和 [回退](reverse.json) 回执由 [reverse-check.py](reverse-check.py) 在临时目录完成逐文件对照。构建继承 57 项开关、103 项模块锁、30 项存储及 6 项拒绝检查，70 项公开运行资产逐个与输入比较。启动器仅更新本次构建摘要和身份，非 Web 文件中其它内容保持原字节。仓库只保存增量和验证记录。

## 完整世界的原生入口

使用已锁定的 [env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs) 和 [lists.mjs](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs)，HELPERS 为其所在目录，沿用原有 @napi-rs/canvas 0.1.100。脚本先验证 101 个 Web 文件、主模块、观测点和 Three。入口直接调用已编译 boot 和原回调，以内存 DOM 提供键盘、控件、设置和隔离存储，以 Three CPU 列表接收各通道提交。无真实像素、触摸、硬件 GPU 或显示器时钟。每次在空目录运行，不同时启动多个世界。无需重跑即可查阅已保存证据。

```bash
CASE="$WORK/local"
mkdir "$CASE"
cp "$S/pins.json" "$CASE/pins.json"
python3 -B "$S/../p0-877-journal-straight-20270101/dom.py" "$A/web/index.html" "$CASE/dom.json"
export HOME="$CASE" TMPDIR="$CASE" NODE_PATH="$BASE/node_modules" LANG=C.UTF-8
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
native877() {
  node --max-old-space-size=3000 --v8-pool-size=1 "$S/$1.mjs" "$CASE" "$BASE/node_modules/three" "$HELPERS" "$CASE" "$2" "$3"
}
native877 audit "$A" A
native877 audit "$B" B
native877 route "$A" A1
native877 route "$B" B
native877 route "$A" A2
native877 station "$B" B
```

- audit 的 samples 依次是求解前各机构独立刚体数、启用子碰撞数、速度模严格大于零的刚体数、速度 P95 和最大值（m/s）、最大角速度（rad/s）、当前到下一平移的最大距离（m）、机构阶段。探针放在屏蔽写完成后、Rapier 跑入步前。prediction 汇总 49 个控制分数的理论最大中心差、方向角差、原件长度差和每秒指令位移。实际状态另看 turnout。观察钩子有额外开销，不用于路线计时。
- route 的 steps 包裹原主模拟 Ma，pre 包裹 sealed-cells 前置，solves 包裹临时屏蔽内的世界步，timetable 包裹 rAF 回调。元组前三列为阶段、墙钟毫秒、当前线程 CPU 毫秒。solves 附求解序号和暂时屏蔽数，timetable 附回调后 JS 堆字节。boot 包含首次回调。菜单另有一次求解，进入 pre 和 solves，未计入 126 个普通步。时间互有包含，不能求和。P50 取中位数，P95 取排序后第 ⌈0.95n⌉ 项。高档 844×390，DPR 1，动态关闭，原步长 1/60 秒。100 ms 名义帧距固定输入量，未按墙钟加速游戏。frames 中 between 和 solver 沿袭原观察口径，是计数推算，未用作碰撞证明。
- station 采用原位置、匿名 v2 旧字段、原读取与承托校验。calls 和 duration 先线程 CPU 后墙钟，单位微秒。对照 260 个采样状态、118 次输入及 1221 步恢复计数。驱动对象只核同次运行期间的句柄集不变，跨构建允许重编号。保留两个摘要差异。镜头、通道、站台均以原观察记录为准。

## 山麓实物的局部测试

在同一隔离 CASE 新目录中使用以下命令，普通审阅不需要运行。turnout.mjs 保留了严格的 `deepStrictEqual` 比较，**本次应以 walk 断言非零退出**，在退出前写出完整结果。其它错误均需要停下排查。不要把脚本退出状态改成通过。contacts 只重复这个组件最初的主线接触，按 SHA 和三段位置摘要校验后读取法线与接触成员。paired 仅测独立装置。

```bash
for part in paired turnout contacts; do
  node --disable-warning=MODULE_TYPELESS_PACKAGE "$S/$part.mjs" \
    "$MERGED/source/coach" "$A" "$B" "$CASE" >"$CASE/$part.log" 2>&1 || {
      test "$part" = turnout && test -s "$CASE/turnout.json" &&
        grep -F 'AssertionError [ERR_ASSERTION]: walk' "$CASE/$part.log" || exit 1
    }
done
```

- 两个编译版各加载自己的 S43 模块和 Rapier 0.17.3 WASM。独立世界用锁定的原始股道、真实控制点、轨框、RailCart、分支路权控制器。原生锁销、钢件、授权、六条测轨射线与十六个占用盒来自实装模块。车体占用盒半尺寸为 1.20×0.36×0.65 m。扫掠适配按原装载车壳宽模式，半长 1.70 m，半宽 1.145 m，底面和顶面 0.352 与 2.56 m，0.26 m 分段，0.022 m 余量。使用原电门及制动输入，局部车位由控制器推进，未授予新路权。只在故障用例中移位占用盒、下层钢件和销、禁用一根轨头或加入实体障碍。锁定反馈必须实际改变。地形、远端设备、旅客和跨井路线没有装进这个局部世界。
- 在两边轨顶检测车轮和角色胶囊。人物控制器沿轨冠跟踪，使用原 0.56/0.30 m 胶囊、0.012 m 间隙、吸地、台阶、坡限与普通直行速度和重力。没有实际地图路基、完整角色状态机或浏览器输入。记录强制下压和普通直行两类结果。首次角色用例强行给每步 0.055 m 向下请求，单独保留为压力负例。轨顶正常直行不强制向下，保留计算出的接地。未出现接触回调时仍可由原控制器吸地，firstPredicate 要求至少一次回调，未因此改动原记录。
- `before-kcc.json` 是加步行探针前的局部结果。日志 1–2 保留原版相邻固定轨头先命中的错误，3 记录 0.17.3 无相对平移 getter，4 是两个独立 WASM 模块向量原型不同，数值完全一致，后续直接保留 xyz 数组。5 保留原版强压步进阻塞，6 为最后一次严格 walk 失败。真实首命中退回相邻固定股的记录、所选股可承托与否分别检验，车轮始终要求所选股的实际支撑。记录夹具错误和原版异常，不将重新分类写成回归通过。
- `paired.json` 的 warm 两端转辙只作预热和包络检查。其后静置和转辙各按 ABBABAAB 交替，每块 56 步。静置只解算机构与车壳。转辙含原级段控制、销及姿态命令、反馈、局部求解。times 为每步更新和求解两个互斥墙钟区间。thread 和 wall 是整块计时，均为毫秒。机制与完整世界负载不可叠加或相互推算。未读取 GPU 时间。

完整原始数据在 [raw.json](raw.json)。若需从私有运行目录重新封存，保留全部原日志及两份原版本检查目录，在另一个空目录执行 `python3 -B archive.py 原运行目录 新证据目录`。只读复核不依赖私有运行目录。
