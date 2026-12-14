# M01-B3 第二批：铁路机械资产接收 · 2026-12-14

WindStars_M01B3_RailMachinery.zip，2,032,929 字节；SHA-256 `a0aee5d675fba0cb5e4221d04c0265ba2a4dd01cdf8ee4a48e1952de94586bac`。原始 Python、GLB、文档、许可证和交付证据留在私有文件库。不发布原 ZIP。独立校验 104 文件 CRC、相对路径、无重复路径/链接；40 个 GLB 2.0 的缓冲区、三角面索引、共享纹理引用通过；12,672 是多个设备与 LOD 总和，不是运行时预算。原测试 `PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -v` 7/7，通过而不足以准入。

## 缺件实验（静态、不是 Rapier）
- 用原 `cli.generate_from_params` 生成 lift（3.6 m 高，初始 0 m）的真实原碰撞输入。原 `verify_lift_docking` 返回 PASS，计算到 0.006m 接驳缝；把 `load_col_boxes_by_node` 返回映射中的固定根节点盒子替换为空列表，移动架与其它输入不动。返回 `docking_gap_z_m: None` 而仍 PASS：旧通过表达式并未检查接驳数据。
- 用同入口生成 turntable（2.3 m bridge，0/90/180/270°, 0° 已锁）。原静态清扫近距返回 0.0529m、PASS；把 `load_col_boxes_by_node` 返回值换为 `{}`，返回 999m 哨兵而仍 PASS。管理侧实测默认轨端缝约 98.4mm，扫掠净空不能代替轨端吻合；该默认配置不能宣称可载车。
- 两项明确用故障注入隔离验证器；物理承托、载重、真实机械联动、玩家交互、Android 均 NOT RUN。全部生产准入 HOLD。

## 续作
沿用 [B2 游戏夹具尺寸和现有轮轨确认边界](M01_B3_MOVABLE_TURNOUT_INTAKE.md)，核对 280kg、现有轨头中心距 1.06m、内缘 1.00m、轮径/轮缘/轴距、4m 平台与接驳坐标；禁止把 750mm 默认与外部配置说明当宿主实证。D 线只在独立候选修验证器，要求正负对照、实际固定和移动轨端、明确支承/锁点；正常模型仍不符合则保留 HOLD。优先小型信号、控制杆、位置指示器与挡块的实际状态接口，继承 A/M2 独立传感器与 A2 单一力所有权。升降承载、断动力锁止、井绞架卷扬与转盘全行程不能以动画或静态包过关。保留 A 道岔及 C 乘坐优先、V01 独立；不改 B24，不发 APK。
