# P3 · 连续坡叠洞的隔离试走挂载

源码及验收入口：`86ebb0fafe306b0af589bf94a2935424eb5f1b69`。从已验证的闭合干洞纯几何试样继承，不实现正式矿区连接。

- 仍只通过预先存在的 DEV、`?studio=2`、`mountain-volume-lab` 和 `closed-column-world-v1` 四重开关。工坊试走快照格式不变，原平层作者数据与原存档键推导不变。
- 可选 `windstars.lab.cave-world-planar.1`（固定四键：`schema,purpose,columns,profile`），用途固定 `isolated-dry-lab`。内嵌原闭洞列合同和连续角点合同，沿用两者的独立体积、分层、几何校验和尺寸限制。不得给旧平层对象直接附加角点或将两种内层数据互换。拒绝错误数据时不降级到平层。
- 使用同一份确定性网格给渲染与 Rapier；区域定位采样实际斜面，沿用已登记的上下层名和原存读档机制。命名空间以 `planar-` 加上几何与平层身份哈希组成，避免同列不同坡存档串用。授权后的原始快照不可变，变化时禁止安装和存储读写删除。
- 实验仅适用于限定 QA 世界盒、干燥、闭合、每格共平面的相邻两层。不会自动修复接缝或承诺适用 P4 候选路线。

```sh
./node_modules/.bin/tsc --noEmit
CHROMIUM=/path/to/chromium node tests/mountain-volume-planar-world.mjs /tmp/p3-planar-world.json
```

验收脚本包含真实浏览器存读档、两次冷启动、稳定 ID／层级／网格名、反序归一化、原平层存档身份、非法混型与原档隔离。此提交仅记录重放入口，结果以独立浏览器回执为准；无 Android 或正式地图验证。
