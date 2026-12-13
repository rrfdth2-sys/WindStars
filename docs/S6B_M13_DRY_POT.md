# S6-B 后续增量 · M13 棕陶旧瓶（独立审图）

维持已交付 Web ZIP、原独立预览和正式地图不变。此补丁不是更新包或新安装程序。
从正式审批仓 `793c5107bd3a9915fd6b48bca4bb0e46c0811563` 引入一条原始不可变
M13 资源记录 `kaykit:dungeon:bottle_B_brown`（Kay Lousberg / CC0-1.0，发布者 KayKit），
不载入其他 M13 模型。

- 折光大矿厅已存在的旧木箱旁岩龛，本就比原 −9.7 m 走面高约 2.606 m。
  名义锚点 `[-108.613,-7.096,-84.068,L-1]`；实际用 Rapier 九射线检查旧架支承
  与整个包络的垂向空隙，旧架高差仅 5.66 mm，底距最高点 2 mm。
- 原尺寸，高 0.381 m，144 三角，215 纹理顶点。无碰撞、无主动灯、无交互、无可饮用
  或采集玩法。真实 Mesh 保留原 atlas，并在 41 m 边界使用宿主 LOD：显、隐、显。
  现有西铁灯托与陶瓶共享一个 1024² atlas 对象。增量闭包仅 2 新文件、9,307 bytes；
  合计两件 42,098 B、422 面、最多 2 绘制，湿区增量为 0。
- 实测已试木料原倍率下的数个干岩龛及矿车装载位，未找到同时满足完整支承与旧脚位
  安全边界的合适点，故本次没有用木料。地表 M13 草丛、蘑菇和小石路只被批准在 L0，
  不向地下或暗河冒用。M14 木托盘和小盘 `a1a840bcaf4e373fcc3acc831ffeb5ab9c7fd6a1`
  仅记作可选后续，不纳入此增量、不改已交付预览或其他打包候选。
- 旧区 REGION/层、原可还原脚位、真实低面和碰撞计数（836）、旧正式槽均保持。
  小龛高度 9 个原站立探针均非旧合法脚位；25 个旧低面还原/射线对照不变。
  校验拒绝水层、低走面、错矿区、重复 ID、未适用构件。移除补丁新增陈设字段后，
  生成的两个区域数据与已交付版本逐值一致。

## 复用方式

`Area.dryNooks` 仅在已受管的五批合立试样上使用，1–2 件；`at` 是已勘验证原 L-1
边龛，`target` 保留原通道稳定 ID，`yaw` 是绕 Y 轴弧度，原尺寸。与其他地图改造一样
通过工坊同一编译器及实际游戏试走，不新增地形/水/灯/交互权限。受控运行阶段若实测
原架支承失配，拒绝挂载该候选，不允许把陈设降到旧地板蒙混过关。

```sh
mkdir -p .studio-build/pottery/{base,review}
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-underground-review-recipe.json .studio-build/pottery/base/project.json
node tools/forge.mjs generate .studio-build/pottery/base/project.json .studio-build/pottery/base
node tools/forge.mjs patch .studio-build/pottery/base/project.json windstars-underground-review studio/examples/s6b-m13-pot-patch.json .studio-build/pottery/review/project.json
node tools/forge.mjs generate .studio-build/pottery/review/project.json .studio-build/pottery/review
node tests/s6b-m13-pot.mjs .studio-build/pottery/review .studio-build/pottery/base
FAST=1 node tools/forge.mjs trial .studio-build/pottery/review/project.json studio/examples/s6b-underground-review-tour.json .studio-build/pottery/review
```

规范摘要 `a6715c0c66db473fb9abd0b2ab6b2cb328363e3d35d70fb4c385963c287bc2c3`，仅审图。
本次不替换实际已送达的 S6-B Web 下载，不混入已测试的 APK 或公开展示。

实际跨区干路 3,723 步、试走重载约 1.0 mm，真实相机截图位置见 `checks/s6b/M13-camera.json`，
原始 PNG 摘要在 `checks/s6b/M13-render.txt`。
