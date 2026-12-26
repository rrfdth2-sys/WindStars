# P0-65 · 两项已验证增量的独立 Web 候选

**发布 HOLD。** 本目录只提供差异、工具和脱敏证据。试玩需要完整的私有包，不包含 Android 交付。以 [R8-62](https://github.com/rrfdth2-sys/WindStars/tree/83700d9f3a1af627b199c41f20d4fcd76aae22c1/checks/p0-local-20261224/62-r8) 的实际私有目录为输入，接入 [61-R 修订版](https://github.com/rrfdth2-sys/WindStars/tree/28d64a9ec9acc41109662c53c182246453dd0d27/checks/p0-local-20261224/61-r8-first-turn)。原有 [62 真机物理](https://github.com/rrfdth2-sys/WindStars/blob/055bcc0744ae6dc21d107e67befa7ea87001453c/checks/p0-local-20261224/62-r8-rx7700s-20261226/README.zh-CN.md) 和 [61-R 真机首转](https://github.com/rrfdth2-sys/WindStars/blob/ba15c41a8d888064f1c64823c00de80797bb844a/checks/p0-local-20261224/63-r8-61r-rx7700s-20261226/README.zh-CN.md) 仅为选型依据。合并后的设备表现另测。

## 可逆性和入口

[单次补丁](readiness-on-62.patch) 8,941 字节。上游 Readiness.patch 依赖旧安装点。[compose.py](compose.py) 在临时目录中只用入口和孤立模块还原该历史，再与真实 61-R 逐字节比较并输出净增量。实际构建从 62 仅应用一次净增量，无旧预热实现。保留原 VITE_WS_PRIVATE_P0_S43_62 和 61-R 的 VITE_WS_PRIVATE_P0_WARM59 两个独立开关。后一个名字沿用原接口，只指向修订后的 KHR 准备模块。正常游戏不强开扩展，无扩展时不安装队列。默认双开只用于这个私有候选。

[build.mjs](build.mjs) 先锁定 61、62、61-R 的源和 Web、三份配方、62 生产适配器、Three r180 和依赖版本。62 有 847 项源文件，65 有 848 项。对比 62，846 项未动、一项改变、一项新增。对比 61-R，只相差 62 的三处物理源。逆向撤销及交换叠加顺序取得相同内容。仅将待测目标放入隔离副本，其他源硬链接只读。构建沿用原 tools/m02-unified-web.mjs，调整检查器的版本、开关和打包图预期。完整性、类型、30 项存档和 6 项读前拒绝检查通过。原地图来源、70 个固定文件和两份关键脚本产物均已核对。

[四组实际构建](matrix.json) · [五处文件摘要](source.json) · [生产检查](web-coach.json)。三组回退均从同一份 848 项候选源重建，再逐项核对实际字节，未替换成已有输出。

| 开关 | 实际 Web | 逐项结果 |
| --- | ---: | --- |
| 62 与 63 | 100 项，28,055,334 字节 | 独立 65，33 个选项，28 个脚本 |
| 只开 62 | 99 项，28,050,861 字节 | 完全等于原 62 |
| 只开 63 | 99 项，28,051,685 字节 | 完全等于 61-R |
| 两项都关 | 98 项，28,047,213 字节 | 完全等于 61 |

```sh
# 使用原 57.1 检查器、62 检查目录、三个私有构建工作目录与原恢复输入。
# 所有输出为全新同文件系统的同级目录。要求 Node 24.24、Python 3、Git。
python3 compose.py "$WORK62" "$WARM59_PATCH" "$CHECKS63/Readiness.patch" "$WORK61R" > "$NEW_DIFF"
cmp "$NEW_DIFF" readiness-on-62.patch
for mode in both only62 only63 neither
do
  node build.mjs "$CHECKS57" "$CHECKS62" "$WORK61" "$WORK62" "$WORK61R" "$NEW/$mode" "$REC" "$mode" || exit 1
done
```

安装后退出本候选，重新打开原 R8-62 即可回退。源码回退可在隔离副本上先 git apply -R --check 再 git apply -R 撤销净增量。禁止直接编辑硬链接。保留 58.1 和 59 地表绘制。未加入旧 59 预热、P0-60 或 P0-64。原 G、B25、正式地图、封闭接收端、0–5.8 米 NO-GO 和双挡架不变，新轨 0 米。未触碰签发、Android、main、develop 或已有 PR。
