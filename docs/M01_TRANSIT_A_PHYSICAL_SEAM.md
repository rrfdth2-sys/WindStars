# Transit A → M01-P：单轨固定步读取切面

源：`7a15a81b13e72263496b71357493f27af9809b8f`。先在 A 原包的临时副本应用既有 `m01-transit-a-sim.patch`，再应用 `m01-transit-a-physical.patch`（均 `patch -p1`）。所得 sim.ts SHA-256 `d63614ccbee34fc53003850aa692e687c67eef6b77fa5c2570d9b3b070ae5cde`。两份新增测试复制到 `prototype/` 后运行：

```sh
node --test prototype/run.test.ts prototype/m01-transit-a-hardening.test.ts prototype/m01-transit-a-physical.test.ts
```

Node 24 以相同 A 配置、精确源和精确测试内存运行，**33/33**，结果 23 原始 + 6 硬化 + 4 控制/反馈；未挂接物理世界。与 [共享合同 2662316](https://github.com/rrfdth2-sys/WindStars/commit/2662316) 一致，仅候选协议，不是生产内容或发行。

- 可选模式只允许 A 已声明、与出发站一致、非升降平台的同一边；现有规划只能给单边目的地。正常 A 原型默认行为不变，外部物理模式不运行 toy 积分，不调道岔或升降机。保持稳定 A ID，P/B 名称必须经单独的真实映射才能接收。
- 宿主每完成一个 1/60 s 固定步发送 `windstars.m01.feedback.v1`；`tick` 连续整数，`edgeId` 稳定 ID，`s` 为沿中心线的三维累计米数，`dir` 单独签名，`speed` 是非负 m/s，`stopped` 与近零一致，`fault` 可为 obstruction/derail/emergency 或 null。非法字段、未知边、陈旧样本停止；断步、跳跃/反向、明确故障锁停，不猜测或补积分。
- 回传 `windstars.m01.command.v1`，含最后 ack、有限目标速度、制动请求、下一固定步授权长度与 `turnoutLock:hold`（保守不切换）。使用 A 原有站点里程授权与共用限速/制动速度公式，不输出坐标、姿态、逐帧放置或视图对象；宿主仍要独自保证物理硬停。
- 真正 P 动力学、转辙、跨边授权、站台检测、升降机进退、走人净空、实体匹配和正式保存全为 **NOT RUN**。不能用此切面出具 A+B+P 系统通过。没有改正式世界、B/P 分支、存档及 APK。
