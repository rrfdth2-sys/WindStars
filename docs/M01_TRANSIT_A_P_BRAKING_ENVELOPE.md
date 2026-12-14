# M01 A/P · 制动中物理步幅与线路授权分离（v2）

源码和定点回归 `d0ad6c2148abab1c6ea4c286c0a9b258334f84a6`，从用户私有 A 原包在临时副本依次应用 `m01-transit-a-sim.patch`、`m01-transit-a-physical.patch`、`m01-transit-a-braking-envelope.patch`；派生 sim.ts SHA-256 `ed73e9b8598146a5b8cc836c85cb39b79e7a9155a5059855ab318f353721f46b`。在原始 23 项之上加 6+4+4，共 **37/37** Node 实跑，发布的测试和补丁逐字节核对。没有运行 A/P 联合物理。

## 为什么分开

- `targetSpeedMps` 是给力控制器的目标，不是车体一帧速度突变的承诺。v2 单独提供 `authorityRemainingM`（现位置到硬端）、`physicalStepCeilingM`（实际入速上界），`moveGrantM` 是二者较小，仅表示不可越过的授权上限。余量不足立即应急/锁停，即使本步已无物理可行解也不改位置。观测超授权进入故障，保留实测；禁止用夹紧或传送藏越权。
- P 半隐式固定步 h=1/60，取本步最大正加速度 a，当前实测轴速 v，保守步幅上界为 `(v+a*h)*h`。它比转向目标值乘 h 更宽，但仍受实际线路授权。应急保留量再计一次该最坏步和从 `v+a*h` 至静止的理想匀减速上界 `(v+a*h)^2/(2*b)` 加安全余量。b 是待 P 真测证明的最小**净减速度**，不是给车施加的 CPU 参数；恒定 b 保证不成立则不能索要通过。服务制动在其自身保留量接近名义标记时提前触发。未证明轮速、碰撞步误差或离轨。
- 只对同 ID、精确端点和 +X 方向的 P 28m 隔离轨开放；名义站 s=7.50m，明确提出的绝对车心硬端 s=7.55m，不将此 .05m 当成隐含余量或实际停稳。候选 `maxPositiveAccel:2.5,minEmergencyDecel:2.8,minServiceDecel:2.3,stopReserveM:.025` 未获 P 联试认可。安全到站仍须当前实时速度原值、12 连续固定步、位置阈值及有效接触等；指令理由不等同于验收。
- 不传坐标/变换，不造第二套控制器。省略 envelope 的原命令 v1 不变。v2 使用原有反馈 schema，但可选请求返回 `windstars.m01.command.v2`，必须由明确按该版本解析的宿主先人工放行。没有改正式交通、存档、地图或 APK。

复跑：临时副本三份补丁依次 `patch -p1`，复制前三组派生测试到 `prototype/`，另复制 `m01p-flat-proxy-a.json` 至临时根，之后在 Node ≥24 执行 `node --test prototype/*.test.ts`。不公开原包，不对原拷贝应用。
