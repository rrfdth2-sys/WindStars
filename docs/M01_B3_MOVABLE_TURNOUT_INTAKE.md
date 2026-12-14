# M01-B3 可动道岔：原件接收 · 2026-12-14

WindStars_M01B3_Turnout.zip，1,523,570 B；SHA-256 `6a7b56a66d5daec09b869c71ffbef47a5a6961cd0a32609eb64e703baf1d29fc`。原 ZIP、Python 生成器、原始 GLB、许可证及证据保留在私有 Library（不发布原件）。已独立验证 64 文件的 CRC、相对路径、无重复名/符号链接、20 个 GLB 的容器、三角面索引和纹理引用；`PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v` 8/8。包内声明原创程序资产、CC0-1.0、不用第三方模型；依赖单独保留。六活动节点、九定位点是候选内容，不是实测感应器。30,000 是整批多配置/多 LOD 三角面合计，不是运行预算。

## 不采用自报的宿主合同样例

B3 附件里即使标名 `HOST_M01B2_CONFIRMED` 的例子，也仍是 750 mm、360 mm 轮径、900 mm 轴距，不符合 [精确左岔比较台](https://github.com/rrfdth2-sys/WindStars/blob/6c0e09f94e622c9606cabcbd0eec0006315ae50f/tests/m2-left-locked-main.mjs)。该 B2/Rapier 虚拟夹具的读数：左右轨头中心 ±0.530m，头宽 0.060m，中心距 1.060m、轨头内缘净距 1.000m；轨头 y=0.120–0.180m；轮踏面半径 0.160m、总宽 0.120m；轮缘半径 0.212m、总宽 0.044m、中心位于 ±0.454m；轴距 1.560m；底车 2.400×1.240m、280kg。仅代表该游戏夹具；须在转换前确认每一维的定义、基础断面/端口坐标和碰撞支撑。生成器中心距、内缘净距、几何外形与接触模型不得混写。

## 未通过：保留原来实车失撑门禁

既有 [真实宿主左岔复现](https://github.com/rrfdth2-sys/WindStars/blob/7ac1ed2026f33e755ae62b86615eae60317c1828/checks/m2/native-replay.json) 的后轴失撑不能用几何验证器覆盖。B3 接着现有 A 线；锁定轮轨合同/左右端口后先生成左岔、对照真实部件与检测点，再做实体联动，全行程、同物体、独立物理到位。测前后轴每轮接触、冲量、净空、横移、抬升，正常直/岔/反向/反复切换与缺心轨、卡阻、占用、未锁、错误授权同试验。禁止隐藏钢轨、整板或强写车辆姿态。Android、真实矿车 B3 联合机械试验、Forge/M2 准入均 NOT RUN / HOLD。B24 和溪风村继续独立。
