# V01-B 08 · 开门后右转的近镜遮挡 / 限定候选

**现象**　[G8](https://github.com/rrfdth2-sys/WindStars/commit/8a133bea0c4cee2df67ce3eecdb0f17f68efd0e9) 单层小屋在柜前转向 +0.20 rad 后右侧棕色面遮挡。沿 [B07](https://github.com/rrfdth2-sys/WindStars/commit/aaeb73b219e29215922a0fc804a7748a86c160b0) 原真实宿主路线，不挂 G 家具；正常开门进房并以键盘走到相同室内停位。通过用户输入控制镜头，不设角色、镜头、物体变换。每户 0 至 0.4 rad，每 0.05 rad 取一次实际镜头，41×23 网格从近裁面至 0.70 m。单层屋 +0.20 rad 时，中心线未触门；395/943 条射线先遇到 #855635 门板，同条射线也命中实际 Rapier 门扇，最大距离差 <0.008 mm。说明此症状可由开着的户门独立引起，不能归咎于柜子。

**施工与范围**　仅 DEV + studio=2 + rusticTrial=1 + rusticView=1，复用原有 lod.clearance 并保留更近命中。对所在候选户的活动扇使用胶囊半径（约 0.30m）的球扫掠。无场景碰撞体、角色位置、主机跟随逻辑、正式入口或物理系统改变。卸载恢复前驱，不抢占后装模块。无 rusticView 时沿用 B07 行为。
- [对照](camera-before.json)、[候选](camera-after.json)、[成对判定](camera-check.json)：18 个偏航样本候选 0 条近镜射线命中户门，角色可见；B07 单层屋 5 个角度复现，阁楼屋对照原本无该症状。每次实际试走 6,029 个 60 Hz 物理步，282.154 m，过界 2 次，空中和自动攀爬均 0。两次冷启修后位置误差 0.198 / 0.120 mm。独立 Rapier 几何夹具另检无效半径、室外、前置遮挡、移动、重复卸载和后来钩子所有权，不作游戏证据。[默认构建](camera-guards.json) 三个冷启入口；同 F02 的 20 文件逐字节一致。
- **HOLD，不准入**。单层屋相邻偏航样本最大镜位差由 0.305 m 增至 1.054 m，过肩切换需缓解。这是相邻角度离散差值，不是逐帧速度或帧率。只确认指定视角门板避让，不确认平滑、任意内景、G 挂柜或全 F03 版本。G 协作分支复验单列；磨坊、授权、任意前缘恢复门禁不变。Android、正式版、APK NOT RUN。未改 F 分支。

沿用 [B05](joint.md) 私有资源与 F02 副本、Node 24.24.0、Chromium 158.0.8127.0 软件 WebGL。控制组使用 B07 真实运行代码（仅覆盖下列本版试走和相机检测测试脚本），或本版默认无 rusticView。关掉参数或回退 B07：

```sh
export V01_CAMERA=1
d=.studio-build/b-proofs/view08
V01_GUARD=0 V01_OUT="$d/before" node tests/v01b-joint.mjs
V01_GUARD=1 V01_OUT="$d/after" node tests/v01b-joint.mjs
node tests/v01b-camera-check.mjs "$d/before" "$d/after"
node_modules/.bin/tsc --noEmit
node_modules/.bin/vite build --base=./ --outDir .studio-build/new08
node tests/v01b-guards.mjs "$F02_OUTPUT" .studio-build/new08
```
