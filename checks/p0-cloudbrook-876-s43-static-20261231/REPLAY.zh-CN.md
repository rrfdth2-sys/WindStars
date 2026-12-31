# 876 原 S43 固定下部试件复核

结论为 **HOLD / OFF**。仅离线测量目录可加载试件。原包、原工程和所有正式入口都不含本开关。回退时丢弃离线实验目录即可。禁止把私有整包、原始地图、真实档案或凭据发到仓库。

## 公开数据复算

在本目录运行以下命令。Python 需启用断言。脚本核对体数、时序、关键反例、输入与状态摘要，并重算两组 A/B/A 的全部表格。完整性检验通过只表示证据相符。

```bash
sha256sum -c SHA256SUMS
python3 -B gate.py
```

[station.mjs](station.mjs) 的每条 timed 依次为单步主线程 CPU 和墙钟微秒，calls 为整个回调。duration 包含输入与采样。events 保留阶段、步号、位置摘要、着地、乘坐、角色胶囊、可用操作和车况。原 260 回调逐点状态的 SHA-256 在 frameSha 中，含开关门、地板、查询、索引和步数，坐标按 6 位小数记录。每次启动内部校验车体句柄组恒定，跨候选允许注册顺序不同。

[zones.mjs](zones.mjs) 的 rows 每行按 columns 取值。公开数据把 xyz 三列替换为一个 SHA-256。计时单位微秒。菜单传送点击在 jump 中单列。步长 1/60，44 个受控回调中两个菜单暂停、42 个各六步。菜单点击另有一次落地求解。matches 是原采样器实际留下的行，字段按 fields 读取。原采样器在菜单后第一帧没有 rAF 前值，所以 41 行、246 步，缺第 128–133 步的分项，保留了 252 个完整 simulate 计时。计时窗结束后两条路线各增加一次 17 ms 时间戳回调和一次独立查询刷新供只读清点，均未计入耗时。

census / audit 依次记录求解掩码内、完整查询恢复中、恢复后。数组为注册总数、启用总数、Forge 名单数、Forge 已启用数、S43 总数、S43 已启用数、前六个未启用类型样本。求解时不遍历 Forge 名单，相关列为空。跨区 indexes 为回调序号、当时注册数、名单数、当时标记活跃数、更新前累计值。名单的逻辑 active 与临时原生启用位分开。读取原始句柄集合期间不调用任何修改方法。

[times.json](times.json) 统计单位为毫秒，boot、menuUs、landingUs、allUs 仍为微秒。percentVsMidA1A2 各行依次为 B 相对两 A 指标均值、A1、A2 的百分数变化，分位数用最近秩。负值表示减时。窗口推进率为模拟秒数除以墙钟秒数。跨区墙钟取回调加菜单点击，未计回调间的测试脚本和等待。回调时间戳是输入控制量，不能换算为显示帧率。traceWall 各字段嵌套不可相加。

## 私有恢复与原生重放

需要对应的原版 CloudBrook 876 离线包，100,073,354 B，SHA-256 为 `f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3`。已恢复的工作区可直接使用。否则在全新目录按基线包说明运行 `python3 -B "$BASE/rebuild-brook.py" "$REC"`。补充包包含两份输入和试件源码、可逆补丁、原始样本、旧统计文件和已验的测试宿主。完整地图和依赖由原包提供。使用 Linux x86-64、Node 24.24.0、Python 3.11 以上、原始锁定依赖。不要应用补丁后再运行 build.py，构建钩子会在内存中应用同一试件。

```bash
set -eu
umask 077
# REC 指向已核验恢复目录，SUP 为本次补充包根目录
# H 为新的绝对路径，以下命令不修改恢复的源码
O=$REC/base
J=$REC/build
S=$SUP/scripts
HOST=$SUP/env.mjs
mkdir -p "$H/out"
cd "$S"
python3 -B build.py "$O" "$J" "$H" s43
node typecheck.mjs "$H/source" "$H/out/typecheck.json"
run_s43_lab() {
  nice -n 10 taskset -c 7 node "$@"
}
for tag in A1 B A2
do
  run_s43_lab station.mjs "$H/s43" "$H" "$H/$tag.json" "$tag" "$HOST"
done
run_s43_lab mechanics.mjs "$H/s43" "$H" "$H/with-witness.json" A1 "$HOST"
for tag in A1 B A2
do
  run_s43_lab zones.mjs "$H/s43" "$H" "$H/zones-$tag.json" "$tag" "$HOST"
done
cp gate.py "$H/out/"
python3 -B "$H/out/gate.py" "$H" "$SUP/prior"
python3 -B "$H/out/gate.py"
```

如 CPU 7 不在当前允许集合，可统一指定一个空闲核并披露差异。完整性脚本同时固定了该版本发现的边界反例。若环境或版本改变，应检查偏差，不能重写基准来宣称通过。宿主 [env.mjs](../p0-mobile-present-20261230/env.mjs) 的 SHA-256 为 `c9c969f15770e06e2796fc2e3625630e3409960736014bae02dce0bb5d932086`。其 CPUOnly 代替显示设备，输入采用应用现有事件处理器。启动器的 installed-build 探针按原预览返回 HTTP 204。无浏览器、GPU 或真实触屏计时。
