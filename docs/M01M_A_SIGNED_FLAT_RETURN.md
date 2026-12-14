# M01-M · A 派生平轨单次返程授权

源码 `cfa3307f2beb904dc88215a95249bee7cb43420b`，从已验精确 v2 `6af86eb` 独立新增可选 v3。A 原件不变；先依次应用原硬化、反馈和制动包络三个补丁，再应用 `m01-transit-a-signed-return.patch`，所得 `sim.ts` SHA-256 `a53e358016a0349230a8f4c0bf7350312b968dff871d4b7675e7492c29f192c0`。复制新增测试到 `prototype/`，两个 A/P fixture JSON 到其父目录，Node 24 执行 `node --test prototype/*.test.ts`；内存精确回归 **41/41**，含原 37 和本次四组边界。测试见同目录，机械数据在单元测试为模型输入，未作为实测。

## 合同

- opt `physicalEdgeId:'m01p-flat-proxy'`、已验 v2 envelope、`roundTrip:{returnHardEndS:2.50}`。单独新 fixture，实际 P 28m 既有标准，+X 已有正向站 s7.50／硬端 7.55，−X 返回站 s2.55／硬端 2.50。非该稳定边或旧单向 fixture 无返程可用。不改默认 v1/v2，不改真实 A2、正式地图/存档。
- 每个已完成固定步提供原有反馈，以及 `tick,s,velocityMps,horizontalSpeedMps,angularSpeedRadS,supported,detentSource:'measured-native-commissioning',actual`。实际 signed 轴速和模长与反馈相符；迟到、重复、无承托、移动反向或机械脱离即拒绝。标记不是凭证，P 真实试验必须接实际执行器读回；JS bench/假挡位不算。
- 正向测得站内 ±.05m 的连续 12 步，速度与角速度均不超过 .001，才可接受显式 `request:'return-to-start'`。还需 [M 机械门禁](https://github.com/rrfdth2-sys/WindStars/commit/ec415ef37d566fce02d9365cb969085411be5876) 的**前一帧** `handshake`（-1/main、≥3 稳定挡位证据、仍在同一位置）与当前真实挡位再次确认。该握手没有动力授权，不依赖 M 对下一帧放行。
- 原子提交先撤旧 grant，返回 `direction:-1,phase:'transition',moveGrantM:0,targetSpeedMps:0,stopReason:'terminal-braking'`。下一帧实测方向标签应与 −1 一致、实际挡位在位、原地位移不得超过 1µm、保持停稳。之后才签发独立有界返程授权。P 只按当帧 `ackTick` 的合法符号发力，任何帧都不得传送/夹紧位置；M 当帧消费 `grant.tick=ackTick`，只有 handshake 用前一帧。
- 反向不足的停车余量独立锁应急；返回站连续 12 帧实测停稳后 `returned`，无下一次自动授权。此为单次往返候选控制切面，非多路线、真实道岔、转盘、未知摩擦或坡道许可。

实际 P v2 单向记录 [b6d26bc](https://github.com/rrfdth2-sys/WindStars/blob/b6d26bcd9348688f80d1038dce87e61bba8f920a/checks/m01p/coupled-a-v2-flat.json) 保留。**本 v3 与 native M 的真实启步、往返、危险/临时回档均未实测**。未启用 B2，未安装正式矿车或 APK。
