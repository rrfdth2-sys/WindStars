# C03 · 尾部跟随与碰撞

Web 0.4.0 构建 8d5590757e20127d，改前为 ae240af。Linux Chromium 156，SwiftShader，模拟手机。使用游戏原角色、动画、Rapier 和 Three.js。测试墙与标线仅在独立测试场加载。

|同镜位|改前|改后|
|---|---|---|
|背墙|![背墙](before/rear.jpg)|![背墙](after/rear.jpg)|
|侧墙|![侧墙](before/side.jpg)|![侧墙](after/side.jpg)|
|迈步|![迈步](before/028.jpg)|![迈步](after/028.jpg)|
|接近墙端|![接近墙端](before/062.jpg)|![接近墙端](after/062.jpg)|
|沿墙行走|![沿墙](before/078.jpg)|![沿墙](after/078.jpg)|
|加速|![加速](before/092.jpg)|![加速](after/092.jpg)|
|松手后|![松手](before/115.jpg)|![松手](after/115.jpg)|

## 实测

- 每个取样时刻测量 810 个尾部蒙皮顶点。最不利顶点相对背墙由越界 61.4 cm 变为留空 4.5 cm，相对侧墙由越界 71.0 cm 变为留空 1.7 cm。日志中正数表示越过近侧墙面，负数表示有间隙。墙端场景按实际墙长判断，另有一段全程位于墙内侧的直行测试。早期把墙面无限延长会把正常绕过墙端也判作穿墙，修正后新旧版本均用同一规则重测。
- 起步、反向、刹停、起跳、落地和出剑这组里最低的尾部顶点离地 36.8 cm。物理步长 1/60 秒，分别以 10、20、30、60 Hz 更新不同场景的姿态。
- 新版步行样本的尾鳍标记点横向行程为 28.9 cm，停步最后 18 帧为 1.9 cm。选取 48 对相邻步态周期的近似同相位样本，标记点相对角色的平均三维位置差从 83.1 cm 降至 2.7 cm。这项指标只衡量跟随步态的重复性。
- 对照录像各 120 帧，20 帧/秒，共 6 秒。只绘制游戏角色、原灯光和测试场。左右帧序号、动作名和角色 Z 坐标相同。[录像对齐与步态复核](logs/stride.txt) · [改前数据](before/samples.json) · [改后数据](after/samples.json)
- [模型审计](logs/audit.txt)通过，单层仍为 56,788 个三角面，原单材质与描边不变。共 30 个关节、28 个动画片段。通过[构建](logs/build.txt)、[运动](logs/motion.txt)、[剑技](logs/combat.txt)、[公开区域站台交接](logs/handoff.txt)。[S2-X 完整回归](../c03-touch/logs/s2x.txt)在尾部调整前完成。

## 实现与边界

tools/rig.mjs 保留 tail、fin 的绑定位置和原关节索引，增加 tailMid、tailBend、tailFan、tailTip，尾鳍根部与相邻节段混合。src/animation/tail.ts 在 Character.update 完成持剑、水陆及骨盆姿态后执行。随步态相位、转身、加速度、垂直速度与水中权重驱动。每段使用不同阻尼响应速度，尾尖落后于尾根。恢复与传送时重置，落座时交回原乘坐姿态。

使用原 Rapier 世界，沿五个节段分别扫掠半径 13.4 cm 的球体，忽略传感器及主角自己的胶囊，遇阻时保持长度沿接触面弯曲。每段至多 3 次查询，这组实测单帧峰值 8 次。对腿部做近似避让。没有新刚体，不改变通行宽度、伤害判定或存档。

只覆盖有碰撞体的场景表面。布带、发梢、装饰网格和极窄夹角仍可能局部交叠，未做逐三角形自碰撞。测试结果不等于 Android 真机帧耗或触觉验收。站台试跑使用公开样例，未加载私有线路。

## 复现

```sh
npm run build
npm run audit:models
OUT=v03-shots/tail node tests/c03-tail.mjs
OUT=v03-shots/walk node tests/c03-tail-take.mjs
node tests/c03-tail-check.mjs
npm run test:c03
npm run test:c06
VITE_WS_M02_WORLD=1 node tests/c03-handoff.mjs
```

前两条采集脚本分别生成顶点数据和实录帧，后者的标准输出为帧号、动作与位置。将相同脚本复制到 ae240af 工作树并生成该版模型，旧版测量设置 BASELINE=1。尾部复核脚本默认读取本目录已归档的两组记录。
