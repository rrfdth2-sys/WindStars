# G07 交叉试验｜坐标与通道身份隔离合同

承接 [平移剖面实体验证](https://github.com/rrfdth2-sys/WindStars/blob/99bfc2fa59b497c51c38d0d8b4a68ff3c7144ceb/docs/G07_M01_P3_CONTRACT_MATRIX.md)。这是测试专用输入和纯函数，**不是将真实世界坐标加入 P3 实验盒的白名单**；没有引入游戏、存储、Forge 或正式地图依赖。已有 P3 授权盒、岩层物理及解析方式未动。

- 只接受正向 `[+249000, −10400, +171000]` 毫米的固定平移和声明的封闭取样盒；回程做精确整数相减。16,170 个抽样点验证两个方向的往返数值逐项相等，连盒子边界也验证。不接受缩放、盒外点、亚毫米输入或偏差 1mm 的变换。
- 保留 M01-MAIN-SEAM 和 M02-ABANDONED-BRANCH **均为原始逻辑 L−1**。上、下只用于实验几何槽位；M02 实验层 L−2 仅供原 P3 内核认槽。通过槽位 ID 与实验层查回原元组，不反向把 L−2 写回原路网。调换配对顺序不改变映射。
- 合同拒绝重号、原 ID 重用、实验 ID 重用、冒充原存档键或原洞区 ID。两条只读的临时 key 标签分别处在 `windstars.test.` 名称空间内；测试中**没有任何写入实现**。辉晶洞窟、矿轨、矿厅、密殿四个原区 ID 均拒绝作为映射目标。
- 19 个应拒用例均收到预期错误。仅证明元数据标签不混用，**没有读取或写入正式存档**，没有测试跨源层恢复或真实玩家交路。原西口仍 HOLD，正式矿区未触碰。

[机器回执](../checks/g07-v23/m01-identity-contract.json) 与 [固定合同](../tests/fixtures/g07-m01-source-identity.json)：

```sh
node tests/g07-m01-identity-contract.mjs /tmp/g07-m01-identity.json
cmp checks/g07-v23/m01-identity-contract.json /tmp/g07-m01-identity.json
```

下一可测门禁：仅在原 P3 授权实验盒内，将这层适配接到连续壳的调用边界，分别物理命中两个槽后喂回源元组，确认两个源层仍均 L−1，且沙盒独立槽保存/重载不串区。不得修改正式 `world.layer` 或开放原坐标。该宿主试验与 B22 旧档实测均 **NOT RUN**。
