# 877 固定步与轨顶通行复核

## 只复核已记录数据

在本目录使用 Python 3.12，保留断言。脚本需要同库的两份先前证据，分别是 [原 877 站台](../p0-877-journal-straight-20270101/station.json) 和 [上一阶段索引](../p0-877-moving-steel-20270101/raw.json) 下的 route-A1 与 contacts 分片。脚本先验证两份输入的 SHA-256，再在内存解码各记录。成功退出表示原有失败也复核一致。没有自动把 HOLD 改为通过。

```bash
sha256sum --quiet -c SHA256SUMS
python3 -B verify.py
python3 -B verify.py --show logs.json
python3 -B verify.py --show hop-inner.json
```

- [raw.json](raw.json) 逐件列出原始字节数、SHA-256 和顺序分片。去掉每个文件末尾的换行，顺序拼接 Base64 后解码 XZ。原始记录包含 14 份运行 JSON 和 1 份脱敏终端日志。合成档仅保存测试所需字段、摘要和坐标。两个早期夹具失败保留在日志中。第一次走行在进入两次设置后仍按一次安装版本请求断言。原函数在本宿主收到空 204 后允许再次读取，脚本已按两次界面打开校验。第一次读轨顶时零步回调尚无车场数据，直接解码失败。修正为先运行首个 100 ms 回调并要求确有六个固定步，再核对原保护条件。没有伪造或填充缺失状态。
- [meter.mjs](meter.mjs) 的 windows 对应原主循环回调。steps 内每项对应一个 simulate，outside 仅存循环外抽取的标签。events 按退出顺序排列，六列为名称编号、直接父编号、包含子项的墙钟和线程 CPU、自身墙钟和线程 CPU。父编号 -1 代表根。名称见 names，时间均为微秒。写入按控制属性记录两列，分别为总写入和实际值发生变化的次数。编码长度是 JS 字符串的 length。线程 CPU 为 Node process.threadCpuUsage 的用户与系统之和。在该宿主短段常按约 4 ms 量化，单项零值并不表示没有执行。空测为四轮各 1,024 个空函数，未从总量强行扣减。
- [metrics.json](metrics.json) 的 calls 每行依次为次数、包含子项的墙钟总和 / P50 / P95 / 峰值、包含子项的线程 CPU、自身墙钟、自身线程 CPU、仅非末步自身墙钟。末列只计算同回调中其后仍有模拟步的窗口。数值单位毫秒。分区的 callback、step 和 index 下各长度为五的时间数组是次数、墙钟总和 / P50 / P95 / 峰值。中位数采用中间两数均值，P95 采用向上取整秩。writes 的四列是全部写入、变值写入、非末步全部写入、非末步变值写入。多级区间不能直接相加。
- 地表与地下为 844×390、DPR 1，站台为 1280×720、DPR 1。走行记录初始设置页检查高档，若自适应开启则关闭。站台与轨顶合成档明确高档和自适应关闭。两种视口的计时不做相互加速比。站台两组使用同一输入，第二组额外观察索引开闭和座椅判定。开始与结束 loadavg 及日志内存占用只作主机负载背景。未测原生显示器、WebGL 光栅化、布局、GPU、GC 暂停和设备帧率。
- [track.json](track.json) 中 end、afterRelease、last 依次为松键前、松键制动后和路径最终位置。每项由右轨局部里程、最近采样点水平距离、高差构成，均为米。approach 各记录的 steps 每行依次为固定步、阶段、按住的键、角色 XYZ、局部里程、水平距离、高差、接地、墙判定、动画、相机 yaw、速度 XYZ、接触数组。接触依次为原生对象经原注册表解析的名称、法线 Y、接触见证点相对脚高、法线 X 和 Z。frames 列出步骤、保护状态、提交和面数，未读像素。stop 要求持 W 结束里程小于 5.3 m 且最后 30 个步末样本推进不足 0.10 m。还独立保留末尾原始 XYZ 完全相同的数量与接触身份，避免只看里程取整。
- edge 和 inner 都只是检查宿主中的运行期开关。未指定时完全不替换原生运动请求。第一次用端部两件，第二次按生成类别选择内侧固定轨头 40 件。登记使用创建时的对象引用，拒绝混合身份，不修改控制器坡限、自动台阶、碰撞组、固定步、碰撞几何或控制权。验证到主路径松键的原始输入及 yaw。其后若停住才执行侧移，故成功穿过的样本没有附加脱困动作。两次都是负结论。最初各输入是按阶段添加控制方法，运行记录与现脚本可能相差少量新增元数据键。用于断言的原入口、控制路径和模拟记录均保留。

## 有授权的原输入可选重放

无需下载、解包或重装。MERGED 是已有 877 生态与直线路基合流目录，BASE 为原锁定依赖根，CASE 是空的私有临时目录，S 为当前检查目录，均取绝对路径。恢复方法见[原版说明](../p0-877-journal-straight-20270101/REPLAY.zh-CN.md)。Linux Node 24.24.0，Three r180，Rapier 0.17.3。使用已锁定的 [env.mjs](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs) 和 [lists.mjs](https://github.com/rrfdth2-sys/WindStars/blob/f3bc215a0d8bfcad926f110547d5454e7d84defa/checks/p0-render-870-20261231/lists.mjs)，HELPERS 为其所在目录，沿用原有 @napi-rs/canvas 0.1.100。测试宿主的唯一 RAF 驱动原游戏回调。未并行启动实例。三方警告包括多个 Three 模块实例和 Rapier 旧初始化参数，保留在原日志里。

```bash
set -eu
umask 077
A="$MERGED/WindStars-Journal-Straight-20270101"
export HOME="$CASE" TMPDIR="$CASE" NODE_PATH="$BASE/node_modules" LANG=C.UTF-8
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
cd "$CASE"
python3 -B "$S/identity.py" "$MERGED" > identity-local.json
cmp "$S/identity.json" identity-local.json
python3 -B "$S/../p0-877-journal-straight-20270101/dom.py" "$A/web/index.html" "$CASE/dom.json"
cp "$S/pins.json" "$CASE/pins.json"
run_windstars_scope() {
  program="$1"
  shift
  timeout 220s node --max-old-space-size=3000 --v8-pool-size=1 "$S/$program.mjs" \
    "$CASE" "$BASE/node_modules/three" "$HELPERS" "$CASE" "$A" A "$@"
}
run_windstars_scope route
run_windstars_scope station
run_windstars_scope station detail
run_windstars_scope approach follow
run_windstars_scope approach straight
run_windstars_scope approach ground
run_windstars_scope approach join
run_windstars_scope approach hop
run_windstars_scope approach straight edge
for mode in straight hop ground join follow
do
  run_windstars_scope approach "$mode" inner
done
```

[identity.py](identity.py) 重算完整源码与运行入口验证，连同原构建清单做交叉比对。无源码时仍可只做首节离线复核。[archive.py](archive.py) 用于原采集目录归档，按原日志编号保留失败。新重放本身不会重演已修正的两次测试脚本错误。新结果应另存，不得覆盖历史证据。恢复原玩家版直接沿用原启动器，不需要逆向修改任何游戏文件。
