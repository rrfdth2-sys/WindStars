# 集成说明

约定：单位为米、秒、弧度；Y 轴向上；yaw=0 朝 -Z；`position` 是角色脚底（胶囊中心减半高和半径）。

## 初始化

    const traversal = new Traversal();          // 可传入自定义配置
    const probe = new RapierProbe(RAPIER, world, playerCollider, windField, waterVolumes);

`RAPIER` 和 `world` 用游戏现有实例。`characterHeight` 要改成实际角色身高。

## 每个固定步

    const env = probe.sample(feet, time);
    const cmd = traversal.step(dt, input, env);
    if (cmd.takeover) {
      kcc.computeColliderMovement(playerCollider, cmd.displacement);
      const moved = kcc.computedMovement();
      // 按现有方式应用 moved
      const anim = traversal.commit(moved, kcc.computedGrounded());
      applyToC01(anim);
    } else {
      // 现有行走 / 跳跃逻辑
      traversal.observe(currentVelocity, grounded);
    }

## 必须处理的几点

1. 接管期间不要再叠加宿主重力。交还时用 `traversal.getVelocity()` 初始化宿主速度。
2. 接管期间调用 `kcc.disableSnapToGround()`，交还后恢复原值，否则贴地吸附会干扰起飞和低空滑翔。自动上台阶建议同样处理。
3. 传送、过门切场景、读档时调用 `traversal.reset()`。
4. `wantsGlide` / `wantsFly` 是持续状态（开关或长按），能否飞行由游戏逻辑决定。起飞需 `ascend > 0` 或脚离水面。飞行着陆后由游戏决定是否置 `wantsFly=false`。
5. 射线查询依赖 world 已至少 step 过一次。
6. `WaterVolume` 是轴对齐盒。现有世界若有自己的水体数据，可直接构造 `Environment.water`。

## 动画参数（`AnimationParams`）

| 字段 | 建议用途 |
|---|---|
| mode, modeTime | 状态机切换与过渡权重 |
| horizontalSpeed, verticalSpeed, airspeed | 混合树速度 |
| yaw, pitch, bank | 身体朝向与倾斜 |
| stall | 滑翔抖动 / 失速姿态 |
| submersion, strokePhase, effort | 踩水与划水 |
| windSpeed | 衣物、头发、音效强度 |
| landingImpact | 仅触地帧非零，选择轻 / 重落地 |

这里没有读到 C01 的实际参数名，需要在 `applyToC01` 里做一次映射。
