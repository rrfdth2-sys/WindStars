# Transit A · 原逻辑原型修补与复跑

对象只限用户给的 A 包。压缩包 SHA-256 `974052ba49b9142f526e1989e7965c32ccba35971f21de227054eeb3e44511b6`，原 `prototype/sim.ts` SHA-256 `10eec8db1818e182c6246ac54ac46c30996fdd24cde8f3a123a8d3c292797817`，补丁后的 SHA-256 `f8d9eb2bd9fce6bc88b63adb82d7d1db49a3ebda346cb0ccd41cb71d266e7bc5`。不公开完整原件、不改原件或正式运行时。

- 原样 Node 24.24.0 执行原自测 23/23；新负控发现未知道岔、升降器和急停 ID 均抛 TypeError，非法分支和未知层却被接受。同轨 e_depot 从 s4 到 s8 原规划走 10 段，含两次进升降机。
- 修改：道岔先核验 ID 和该道岔自有分支，未知/继承属性拒绝；升降机核验 ID 和层，忙碌、急停或另有事务时不把新叫车虚报为成功；非法器件/层不修改状态。路径选择使用起点里程、行进方向和允许掉头条件，合法同轨站直达；不通过逆行绕开单向轨限制。保持原控制器、固定步和 A 的示例线路不变。
- 补丁与回归 [31f1cc8](https://github.com/rrfdth2-sys/WindStars/commit/31f1cc81b8374fe8bd0afd27efdc300ce0434376)。内存应用确证结果逐字节等同目标，再用 Node 真实执行原 23 项与新增 6 项，**29/29**。磁盘版 `patch --dry-run` 因本执行环境只读未运行成功；以下供可写环境重放。

从私有 A 原包新解压的**可写副本**运行，用仓库文件的绝对路径：

```sh
patch -p1 < /path/to/WindStars/studio/forge/partner-a/m01-transit-a-sim.patch
cp /path/to/WindStars/studio/forge/partner-a/m01-transit-a-hardening.test.ts prototype/
node --test prototype/run.test.ts prototype/m01-transit-a-hardening.test.ts
```

设计交接：保持 A 的 2.40 m 车长／4.00 m 可用平台为 A 逻辑测试配置；B 的 1.80 m 展示代理不是完整物理包络，轨道/平台不能直接合并。保持原稳定 ID，里程按三维累计、坡度按高差/水平距离，舞台和轨顶基准显式换算。A 模拟中的倾斜段不授予任何 B 或真实地形坡度许可。正式游戏／存档／真实联锁和车体实体均 NOT RUN。
