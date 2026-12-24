# M02 旧账复算与差额定位

**结论**　旧账 V8 记录的 1,683.421723 m 是多个独立候选的叠绘值。按实体轴线去重，并把可动台轨另列，复算为 **1,677.871723 m**。差额 5.550000 m 落在地表项，在 V6 之前已经存在。只计玉谷原活动台的 5.55 m 就能复现四次历史累计。原始逐项计量表尚缺，归因仍为 **HOLD**。没有改动[历史总账](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L133)或 [R8 现状测绘](README.md)。

以下比较只回答不同统计怎样相差。旧账、R8、不同 Web 回执各有自己的来源。规划线不计实体，双向实驶不按两次计入覆盖，跨版本数字不授予通行或发车权限。

## 历史实体量

旧 G 的 [9 条运行线与 14 个站位](https://github.com/rrfdth2-sys/WindStars/blob/e41db14098f6f21e0dfe8e408247e2d182e8855d/checks/u01/scope-g.json)与[同包计量摘要](https://github.com/rrfdth2-sys/WindStars/blob/e41db14098f6f21e0dfe8e408247e2d182e8855d/checks/u01/g-rail-players.json)拥有同一 Web 指纹。按运行线 ID 将各段对应到 R8 的 N、J、C、M 原有首段和 T。14 个旧站均能按原 ID、名称、图层和 XYZ 对上 S01–S14。坐标逐分量对照，三维残差均小于 0.000001 m。这项对照没有验证两代构建之间的行车授权。S11 的原站标保留，R8 井车停站表仍排除 S11。

| 分项 | 复算 m | 证据与去重依据 |
|---|---:|---|
| 原 G | 323.766319 | [82 文件原包](https://github.com/rrfdth2-sys/WindStars/blob/e41db14098f6f21e0dfe8e408247e2d182e8855d/checks/u01/g-rail-players.json)，含地表 309.766319、地下 14 |
| 玉谷和草甸引线 | 92.348666 | [两侧几何](https://github.com/rrfdth2-sys/WindStars/blob/3b64e773737e9a921d35b6c9a8f1cc0547e029fc/studio/examples/m02/meadow-jade-lift.geometry.json)，14.028849 + 78.319816，台轨另列 |
| 西岔及回程 | 486.180483 | [首环里程](data/survey.json)，482.180483 + 9 − 5。S43 的 5 m 岔位只计一次 |
| 岭西和南鞍增量 | 196.614938 | [原银岭同服务延长](https://github.com/rrfdth2-sys/WindStars/blob/ce987757d1614483f9ab5bfb3b2e1a58fb045b00/checks/m02/ridge-link.production.json)，只加后两段，原 29.999997 m 已在 G 内 |
| 银月西端与浮岛湾东端 | 33.317783 | [同一封端试车段](https://github.com/rrfdth2-sys/WindStars/blob/92b6a57178298da1a705ea682453a9606362933d/checks/u01/g-dual-end-same-station.pass.json)，15.117783 + 18.2 |
| 玉谷与镜月联络增量 | 258.493038 | [独有联络线](https://github.com/rrfdth2-sys/WindStars/blob/be1758ab7102304c3a725c6452e71f636909b152/checks/m02/jade-mirror-drive.production.json)，不再加服务借用区间 |
| 潮汐下引线净增 | 23.308308 | [原井连接](https://github.com/rrfdth2-sys/WindStars/blob/69524e3e1f4c00ad58a86456b1caf48c86cc2028/checks/m02/ridge-tide-link.connected.json)，28.308308 − 5。原咽喉已在 T 计入 |
| 银岭上引线净增 | 88.642038 | [新固定轨回执](https://github.com/rrfdth2-sys/WindStars/blob/1fec7c7b8c4a4c49906371c5093607dc7727dcfa/checks/m02/ridge-tide-link.production.touch.json)，上、下两项共 111.950346。58.435195 m 升程另列 |
| 银月提前西转 | 50.202090 | [V6 记录](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L152)，14.659 m 旧短样与其互斥 |
| 南鞍接线 | 124.998059 | [实构记录](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L147)，不重复早接段和原西端，126.625 m 旧方案单列 |
| **不含可动台轨** | **1,677.871723** | 使用原精度加总，最后四舍五入。车场、封闭 Forge、其他实验及两井的升程都不在此历史口径内 |

早期[约 209.696 m 走廊](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L202)只做勘测，和后来的 258.493038 m 已建联络线分开。以上表格只用于重现该时期分项，不能从新工程量中任意加减为一个版本的总里程。

## 5.55 m 的证据与限制

[当时的分层记录](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L136)给出地表 1,646.113415 m 和地下 37.308308 m。地下恰为 T 的 14 m 加下引线净增 23.308308 m。地表固定与单一岔位合计 1,640.563415 m，差 5.55 m。

[玉谷手动接驳记录](https://github.com/rrfdth2-sys/WindStars/blob/1cef48fd01068ca23c634c6feac8f91c81e40647/studio/examples/m02/meadow-jade.manual-transfer.json)的低口坐标为 (212.525, 8.420, 204.400)，高口为 (218.075, 28.150, 204.400)。XZ 投影跨度是 5.55 m，另有 19.73 m 竖向行程。两个口属于同一台设备的不同停靠高度，中间不画固定斜轨。旧设计把候选活动台标为未运行。本复算另查[手动](https://github.com/rrfdth2-sys/WindStars/commit/b8c2930cbdc50b3a772e3f71ce354a449ad1a58c)与[自动](https://github.com/rrfdth2-sys/WindStars/commit/d014c5035ef558d9456072ce30e628afa5b3569a)两个首环记录。各自 694.688185 m 的轨程中均含同一名义跨度。首环轨程加上C 线 s=48 m 后未纳入首环的余段，和逐线工程量加一座台轨相符。

| 旧账节点 | 固定及单岔位复算 m | 试加一座台轨 m | 原账实体 m | 原账 Web 覆盖下限 m |
|---|---:|---:|---:|---:|
| [V6 前](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L165) | 1,502.671574 | 1,508.221574 | 1,508.221574 | 1,377.666859 |
| [V6](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L152) | 1,552.873663 | 1,558.423663 | 1,558.423663 | 1,489.617205 |
| [V7](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L140) | 1,677.871723 | 1,683.421723 | 1,683.421723 | 1,489.617205 |
| [V8](https://github.com/rrfdth2-sys/WindStars/blob/e09258c14424d89b765ab9a36b5c8205a2517ca1/docs/PROJECT_STATUS.md#L133) | 1,677.871723 | 1,683.421723 | 1,683.421723 | 1,664.817354 |

原账文字也说明活动轨与竖井分别标明。现有证据只把数差限定在地表统计，无法证明制表人实际采用哪一口径。按 R8 来源反推与按历史 G 九段重新加总在 9 位小数上有微小舍入差，表内统一保留 6 位。

## 对 Web 下限的交叉检查

两次下限增量分别为 111.950346 m 和 175.200149 m。前者与潮汐、银岭两侧固定轨净增吻合，后者与提前西转加南鞍接线吻合。V7 的实体账已含南鞍增量，故 V8 双向回执只改变历史覆盖下限。

另作一项**算术假设**。用同一双端试车的两次零速拦停位置 s=2.06967 和 s=156.95944 求中心跨度 154.88977 m，两个端头共余 4.204364 m。加上旧站相对外端的几何余量，潮汐 3.6 m、银岭至南鞍 7.2 m、南田 3.6 m，合计 18.604364 m。依次另扣当时尚未纳入覆盖的 111.950346、50.202090、175.200149、0 m，四个结果与上表的 Web 下限之差均小于 0.000005 m，落在原停车桩号的显示精度附近。

这个假设不足以证明每个区间在历史各版都走过，不能唯一确定未覆盖区间，也不反映通车率。缺少逐段同版行车区间并集，`verifiedIntervalUnionM` 保留为 `null`。本次新增实驾 **0 m**，沿用 [R8 的独立回执边界](README.md#同构建实测边界)。

## 复验

[锁定字段](data/historic-fields.json)保留 10 个 Git 对象的提交号、路径、blob 和计量字段。其中总账按冻结版本的行号抽取整数部分不少于两位的十进制小数。其余按点分字段路径提取。[复算脚本](tools/historical.mjs)结合既有测绘和独立证据输出[对照结果](data/historic-replay.json)。复核用 GitHub 按提交逐项回读 107 个字段或行。未上传完整原包、模型、场景资源或用户存档。

```sh
node tools/historical.mjs
node --test tests/*.test.mjs
```

如已有包含上述 Git 对象的本地仓库，可用 `node tools/historical.mjs "$LOCAL_GIT"` 先核验原始 blob 与抽取字段。云端隔离目录本次按 GitHub 固定对象复核，未运行额外本地 Git 仓库模式。
