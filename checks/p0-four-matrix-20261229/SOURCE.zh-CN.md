# 原版矩阵更新归属

从 [127K Four 63de75b](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab) 的独立原版树开始，保持 [53b074e8 的主视图裁剪试验](https://github.com/rrfdth2-sys/WindStars/blob/53b074e852d405962ee2fb03b63cfb5ca5178082/checks/p0-four-main-20261229/OWNER.zh-CN.md) 关闭。本轮仅复用它的构件工厂和来源核验办法，移除区域选择测试。没有挂载旧候选，没有按视角改变可见性。

[fixture.mjs](fixture.mjs) 复核 857 个源文件的总摘要、原生产网页及运行器身份、回程数据、Three r180 核心实现和原 4 份离线实测记录。用原始 prepareReturnMeshes 和 mountReturnMeshes 在隔离短生命周期世界创建 35 组 6,439 件，验证 25,756 条视觉构件归属。未调用交接、删封口或调度。输出见 [fixture.json](fixture.json)。

- 来源为 m02-return-shared-mesh.ts 的普通直接子 Mesh，顶点本来就在世界空间，根与叶的变换为单位值。m02-return-unified-closed.ts 仍可按原联锁条件移除 22 个施工封口。含封口的 11 组 2,413 件全部排除。补面、道岔、井口附件等另外 9 组不进入试验。
- 只查其余 24 组、4,026 个普通叶。没有子项、变形、LOD 或自定义更新方法。成员及顺序的校验沿用原版输入。P0-59 会临时改变原叶可见性并修改单独索引池，读取前依赖正确的世界矩阵。可见性与矩阵更新分开处理。
- src/main.ts 第 201–243 行中，早期整树更新先于正式轨道装配。第 1459–1468 行先调用天空镜面再渲染主画面，最后调色。src/sky.ts 第 213–238 行复用同一场景、不同相机并在镜面期间暂停自动阴影。主画面阴影列表另按光源相机工作。
- Three r180 WebGLRenderer.js 第 1536 行在允许场景自动更新时调用 scene.updateMatrixWorld()。Object3D.js 第 1107–1163 行会在本地自动更新时重算矩阵并设脏，父级还会向下传递 force。matrixWorldAutoUpdate 控制世界矩阵写入。第 1173 行的 updateWorldMatrix 可只更新指定节点，它不清除前一个接口的脏位，不能直接把两个接口等同。
- 原四个高档 478 × 237 姿态逐个按原始对象编号核对。主画面与镜面各有 4,026 / 14,763 次后代矩阵更新，目标合计 8,052 次。阴影列表阶段没有另起世界矩阵遍历。这些是更新次数。实绘、上传与整帧 CPU 需要独立核验。

仅在已有授权输入的 Linux 环境运行。Node 24.24.0、Three 0.180.0、TypeScript 5.9.3、Rapier 0.17.3。后者初始化发出旧形式参数警告，创建及释放成功。数据、坐标、原始观察档与存档不提交。

```sh
node fixture.mjs "$FOUR_RETAINED_BASELINE" "$PRIVATE_STOCK_SURVEY"
```
