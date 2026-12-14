# F04h · B10 在湿版两户、菜地、木桥联合验证

撤回点：运行源码 F04f adf3c8663bbaca09d038dd6e9cf3e7a867a08717、启动说明 F04g 92c1a839834c4f34bafc243171804303206634a0。本批是 DEV 组合，不是打包证据。

## 路线与负例

保留 B10 0156d9a5cf2ff2ab874b84483c44b507fb80a78c 的视距限制、门碰撞手柄和过门测试。初取 B10 全量 rustic-lots 会丢失 F03 桥区哈希校验，类型检查报缺少 spanTrial，因此只取增量并保留 F03 完整合同。两户在图上、真实模型、触点及碰撞使用同一物件。无柜、无新增灌溉，G9 保持 5 次菜地解码。

- 开启镜头但不改实走序列：15,072 tick + 两次冷启动各 132 tick；47 个停靠点、地表路径、地图及菜地遮让与 F04d 回执相同。更改视角后帧内绘制、截图及首户重启的亚毫米位置不同，旧 F04f 的字节等价检查对此失败，**没有修改旧标准**，不能复用 F04f 的像素相同结论。本次均按原 50 mm 冷启门限独立复验，存档误差 0.227 / 0 mm。主行程 cw-home 390 点、cw-loft 388 点，脚底比地板高 11.58–13.09 mm。
- 独立过门：实际入口和同一世界再跑 14,952 tick + 2×132；开门直进、倒退和闭门迎面靠近、退开共 8 段、192 帧。用宿主真实 animate、每帧两次 60 Hz 物理步，不是测得 30 FPS。室内外切换镜头单帧位移 0.1573 / 0.1640 / 0.1522 / 0.1476 m；全过程最大 0.4945 m、臂长最大变化 0.3413 m，接近原有 0.50 / 0.35 m 限制。无中心射线、11×7 近裁切穿门或人物层隐藏。第二次冷启误差 0 / 0.298 mm。仅正向、无柜、试验姿态；任意角转身和设备帧时未据此放行。
- 每个实走步及冷启后用地基真实横向范围选择测试点，不以 inside 或玩家高度过滤，避免漏掉穿入地面的角色。独立检测地基碰撞句柄、中心射线命中高度、脚相对于地板的高差、实际 inside、着地和控制器接触。沿用台阶中心射线与脚尖支撑区分。两条路线未重现 G 带柜环境一次 107 mm 掉位，异常本身仍需在原构型追查，带柜不准入。
- 两份完整回执各经 15 项反例，逐份核 8 张私有原图；附加 12 类负例包括掉位、未命中、空范围、过门遗漏和镜位跳变。独立 F03 触屏地图回归：快速划动再点 12/12 有效，含 4 次未产生兼容 click。未宣称真机。默认 Web 文件 20/20 和 F04f 一致，tsc 通过。

## 复跑

准备同 V01_F_LOCAL.md。两个专用目录不要复用旧回执。SHA 与摘要在 checks/v01-f/lots/threshold.json；图、全量坐标与逐帧原件私有存放。

```sh
p=.studio-build/f/lots
V01_OUTPUT=$p/walk V01_ARM=1 node tests/v01-f-settlement.mjs
V01_OUTPUT=$p/pass V01_PORTAL=1 node tests/v01-f-settlement.mjs
for k in walk pass; do V01_OUTPUT=$p/$k node tests/v01-f-settlement-verify.mjs --from-run; done
node tests/v01-f-threshold.mjs $p/walk $p/pass $p/summary.json
node tests/v01-f-threshold.mjs  # 仅复核归档摘要，不执行浏览器
```

## 在正式编译模式实验前锁资源

工具只针对本机准用的 4+34 个测试输入，不写 E10-B、不转为 approved、不发布原件。WS_B_PROOF 为 B11 127248549f710fa26256dda568e2b1487cee5792 的 checks/v01b/provenance.json；WS_G_PROOF 为 G12 07185240bcb40e43e0852809dc3e2ac7e8bc2ccc 的 checks/v01g/private-budget.json。两份来自分别核对的原件 CC0-1.0 / WindStars 内部原创程序化声明，不代表外部法律背书。

执行 node tests/v01-f-private-closure.mjs 重新读取私有清单，校验来源 SHA、许可、每个文件和内部资源引用。14 个负例均拒绝。实测 32 GLB、5 PNG、1 精确子集 JSON 共 767,702 B，不含打包开销。无井、柜、闸、水磨、轨道、动态水文、签名或正式资产登记变更。HOLD 为候选性质，不是发行许可。
