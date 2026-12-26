# P0-68 · 同次规划中的网格键复用

**维持 65，候选关闭。** 延续 [66 分项定位](https://github.com/rrfdth2-sys/WindStars/blob/eb18252fabf4cb65660e7e7a2318624511b30b24/checks/p0-local-20261224/66-r8/remaining.json)。真实游戏基准为 [原 65](https://github.com/rrfdth2-sys/WindStars/tree/3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6/checks/p0-local-20261224/65-r8)。保留 62 与 63，未加入 60、64、66 或 67。初次短测出现草原 P95 上升，仍在核对三轮完整结果和相同输入的故障、分配与实际启动器表现。

[补丁](cell-keys.patch)只改 `studio/forge/p0-playable-guarded.ts`。原 add 校验生成的键在函数内按运动序号留存，collect 接受只读序列。没有在帧间共享。收集仍重算包围盒，六个端值逐一相等才复用，变化时按原方法重新生成与拒绝。玩家已有的稀疏通路、静态挡架的光环区、完整角色名单、范围、排序和故障原因均沿用原逻辑。

单次最多保留 32,768 个普通键，按四个最大合法序列选择，防止长行程把 2,048 段的大量临时字符串一并留活。超出这个留存量的段仍先校验再按原算法重建，单段 8,192 键上限不变。[32 组真实函数差分测试](edges.json)用极小的合成登记表核对字典读取顺序、返回句柄、失败原因、光环及唤醒顺序，包括超预算重建、点被回调改动和下一次重算。[构建核对](build-on.json)复用原 65 的 847 项只读硬链接及原依赖，唯一差异文件独立复制，原 33 个开关不变。反向应用补丁恢复原 848 项源码。

只在私有、空白的同盘临时目录中复验。Node 24.24.0，CHECKS57 为原 57.1 的 r8-unified-20261226，WORK65 和 NATIVE65 为原 65 的 both 与 native，REC 与 SEED 为锁定的恢复输入和合成存档。NEW 须是所有输入以外的独立空目录。禁止原地写入硬链接。

```sh
node build.mjs "$CHECKS57" "$WORK65" "$REC" "$NEW/on" on
node edges.mjs "$WORK65" "$NEW/on"
bash abba.sh "$CHECKS57" "$NATIVE65" "$WORK65" "$NEW/on" "$REC" "$SEED" "$NEW/abba"
node build.mjs "$CHECKS57" "$WORK65" "$REC" "$NEW/reverse" reverse
```

仅发布脱敏补丁、复验脚本及数字。私有源码树、Web、地图、资产、存档和日志不提交。Windows、硬件帧率、Android、签发、正式地图、G、B25、0–5.8 米 NO-GO、双挡架、main、develop、PR 1–6 均保持原状。新增轨道 0 米，无 APK。
