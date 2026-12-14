# M01 Transit A2 · 隔离轨道数学准入

以用户聊天贴出的完整 `physics/track-path.ts` 为底，不执行贴文的 Claude 文件操作，不把私有原件推 GitHub。原文件 SHA-256 `3bf164a6fe39fd5ead287309ed4e5742bccee5b40c3050f5db31e313afb4ea23`。补丁和四组回归见 [b55e094](https://github.com/rrfdth2-sys/WindStars/commit/b55e0942b3ed224791cf9d64ee0a1aa900700a90)。

- 原样 Node 复现：全重复点和 NaN 进路通过构造后首次采样 TypeError；垂直轨使横向/竖向基向量退化；方向 0 被当作反向。对 (0,0,0)→(5,3,0)→(5,6,5)，原报告最大 |sin坡角| 0.514495755，实际圆弧中间约 0.646996639。
- 派生补丁在构造时拒绝空边、非法方向、非有限几何和零长边，也拒绝会退化轨道坐标基底的竖向折线或弧中切线。用 Rodrigues 的切线 y 分量闭式极值覆盖弧中最大坡角；保留已知合法同边重复、正反里程和缓冲/转向架使用的端点切线延伸。有实际用途的重复点剔除不等于允许整个边为空。没有将最大坡角判据当作制动或坡道通行验收。
- 正常非退化基底按局部 +X 前、+Y 上、+Z 右，(r=t×UP, u=r×t) 正向基底成立。本修补不是 Rapier 车轮、导缘、升降或承托。A2 的解析预载和缓冲力不能叠加到 P 的真实碰撞承托或挡块之上，须另审物理力所有权；无效输出的 stopped 不得当成真实安全停稳。

精确原件和所提补丁在内存 Node 实跑四组 **4/4**，另保留上述原失败复现。可写临时副本验证：

    patch -p1 < /WindStars/studio/forge/partner-a2/a2-track-path-guard.patch
    cp /WindStars/studio/forge/partner-a2/a2-track-path-guard.test.mjs physics/
    node --test physics/a2-track-path-guard.test.mjs

Claude A2 未交改动后的 `prototype/sim.ts` MotionModel 钩子与完整原始测试、宿主报告。没有伪造这些交付，也没有改 A v2、B/B2、P、正式地图、存档或 APK；Rapier 联试、升降、乘客、实体匹配及新候选动力参数均 NOT RUN。
