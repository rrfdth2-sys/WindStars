# P4 · 局部两段岩壁的离体裁切和接边

[源码 919a22b](https://github.com/rrfdth2-sys/WindStars/commit/919a22b427ff345f9ace83b10c52c15e4f1048f2)。实际 B22 **继续 HOLD，开洞/隔岩/通过皆 NOT RUN**。

- 输入明确限定 `caverns/longitudinal-shell / trim-side / [74,79] / localXSign:+1` 的离体毫米图表，要求上下段各有两个实际直属、共面且正确绕向的原三角。未知或缺失上段、错归属、非平面以及触及原外框的阈口均拒绝。工具不接真实三角记录写入，不改变任何场景、碰撞、身份或正式地图。
- 独立试件：一个内口跨上下段，原外周的六条边原样保留；裁掉四个旧直属三角，用 12 个外框到内口的环面与 12 个接到新外端的袖边面闭合。内边成对且方向相反，外框和袖边出口是显式剩余边。审查输入区外的 ID、顺序及 IEEE-754 数值不变（含模拟原地板、晶溪保护控制，改任一字节摘要变）；没有把真实晶溪数据当成合成通过。没有矩形口之外的剖面或通用布尔网格引擎。
- [真实旧面 461 的归属回执](https://github.com/rrfdth2-sys/WindStars/blob/5a586d302bd9edaac7ea6c42bca6decbed990199/checks/g07-west/west-apron-rim-generator-9be4a5b.json) 只证明下部 −9.70…−7.47m。实际开洞底触及原 −9.70m 走面。原 `west-cuts.ts` 西侧岩饰生成的非平面上段又有不同挂载（`network/west-study`），不是这个两矩形的测试。尚缺真实上段可配接的几何/归属、同位地板边及外侧闭合轮廓、对向实体 6.50m 岩证；不做下段删除来假装通车。

将真实归属 JSON 保存到临时目录，运行 `node studio/forge/m01-weld/detached-trim-restitch.test.mjs /tmp/rim-generator.json`。实际 Node **4/4**；真实回执输入只用于证明范围与拒绝，套筒几何只在合成试件运行。
