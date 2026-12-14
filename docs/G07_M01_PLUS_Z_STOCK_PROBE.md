# G07 M01 +Z 首段：B22 原矿壁实测

**新接口 HOLD。** 原锚点 x=-134 / y=-9.7 / z=-91，拟议平段向 +Z 到 z=-86。本测试使用 [已核验的 B22 复制场景](G07_WEST_INTERFACE_GUARD.md)，不复测旧 −Z 碰壁，也不修改任何地图文件。

- +Z 向中心和东侧 12 条射线均行进 3.000m 碰到 **z=-88**；x=-134.125 的 4 条射线 5m 内不碰壁，不能据此判定角色可穿过。
- 77 个足点采样，51 个可站。中心在 z=-91 至 -88.5 的地板 y=-9.7、头部高度 5.8m；到了 z=-88 及其后，虽可探到地板，中心胶囊无法站稳。
- 实际向 +Z 操作到 z=-88.3121 后，发生 1 帧自动攀爬和累计 5 帧失地，按提前退出条件撤退。第 125 帧在 z=-91.238 站稳，始终为 L−1，无游泳、乘载具、飞行、穿墙。正常本地存储未写；仅有全新浏览器隔离试玩产生的自动会话存档，未构造存档或调用恢复。
- 已定位当前首个真实碰撞面，未验证穿过新口或整段接驳。真实开口、B22 旧档迁移与 Android **NOT RUN**。

[机器回执](../checks/g07-west/plus-z-negative.json) SHA-256 `206e19009936aefd265d198301823edc16deb90f2e9d77128e4dac33825d25dc`，两次本地实测及 GitHub 文件逐字节一致。使用西矿轨旧说明构建复制区（不需要运行旧 −Z 测试），补齐原 GLB 和标准 Basis 运行资源后执行：

```sh
CHROMIUM=/path/to/chromium node tests/g07-m01-positive-z-stub.mjs .studio-build/interface/districts.json /tmp/plus-z.json
cmp /tmp/plus-z.json checks/g07-west/plus-z-negative.json
```
