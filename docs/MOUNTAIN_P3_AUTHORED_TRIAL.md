# P3 · 独立闭合干洞可编辑数据合同

从已有 WorldCore 的两层真实恢复回执 `82dd02a` 接续，候选代码和测试锁定 `9fda187`。只在原有开发用 `?studio=2`、试走 ID 和闭洞标志一致时，读取独立 sessionStorage 作者合同；没有增加普通试走快照字段，也没有正式入口。Android、主线和公开地图不改。

检查先于安装：14,000 UTF-8 字节、56 网格上限、专用旧山体试走坐标盒及各层 Y 范围，格式对象不得有未知字段。每层只接受独立规范 ID，且两个 ID 必须是一对。闭合干洞类型、区间合并及 6.5 米夹岩下限以现有列编译器实际规则为准（夹岩不得低于 6.5 米）。拒绝无同 XZ 双层、错类型、超尺寸、非法区域、越界、缺失或非法数据；解析后任何原始值修改均拒绝继续提交画面／碰撞。旧普通试走和生产存档槽不使用这套数据。

存档仍用原 SaveBook 和版本 2，但加经过列排序、间隙检查与区间归一后的 SHA-256 命名空间。相同几何/区域 ID 仅顺序不同得到同一槽；不同几何或 ID 不能在另一个试片骑用旧槽。只覆盖当前小试片几何，不接受外部模型、开放洞口、水路或正式资源。

已运行只读原型纯计算：两个作者变体都是 148 面；相同数据逆序指纹一致、另一版本指纹不同；8 个错误规模／域／授权或身份用例拒绝。真实游戏两变体、最小缺合同 fail-closed、运行期间改变合同拒绝、原先上下两层冷加载、关闭标志四组复验以宿主记录为准，本次独立源码交付未运行宿主。

```sh
./node_modules/.bin/tsc --noEmit
CHROMIUM=/path/to/chromium node tests/mountain-volume-authoring.mjs /tmp/p3-authored.json
CHROMIUM=/path/to/chromium node tests/mountain-volume-world-restore.mjs /tmp/p3-authored-restore.json
```

## 精确远端源码的实际宿主复验

9fda187 在独立可写宿主跑完 TypeScript、两个实景输入与默认关闭、原冷启动回读。两个项目高度不同（−5/−17 与 −6/−18），都是两个独立原生身份；两组试走使用不同指纹名的游戏存档槽；输入丢失和中途篡改测试按预期拒绝。

- [两个不同输入、运行期拒绝原始回执](../checks/mountain-volume-lab/authored-two-fixture-browser-9fda187.json)（7958e0d）
- [首次工程两层冷启动与兼容性原始回执](../checks/mountain-volume-lab/authored-cold-restore-9fda187.json)（144c656）
- [本地 release 模式 Web 构建中隔离标志不存在](../checks/mountain-volume-lab/authored-trial-production-strip-9fda187.json)。未发布该构建。

这不验证正式地图、真实用户存档、安卓性能或斜坡交汇；下一档在隔离范围试连续高度接缝，不用竖直格阶代替坡面。
