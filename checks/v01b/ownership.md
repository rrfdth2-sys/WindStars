# V01-B11 · 私有双屋来源与卸载边界

**范围**：仅 S101 单层屋和阁楼屋的 DEV 接收件，沿用 B10 入口和 F02 地图，不修改正式地图、资源池、存档或发行；没有把原生成器整套导入游戏，也不把这次验证算作 4 个新增正式素材。Android 真机 NOT RUN。

## 来源

[四件追溯表](provenance.json)由 [只读校验器](../../tools/v01b_source.py) 生成。候选附带来源声明：原 ZIP 的 windstars_v01b/LICENSE_AND_PROVENANCE.md 声明 CC0-1.0，允许项目及《溪风村》使用、修改、分发，声称无外部模型或贴图。核对 ZIP、声明、生成模块、配置、原始与派生 GLB 和嵌入 PNG 的 SHA-256，不把原文声明当成独立权属判决。恢复时依表定位私有原件；不在此处发布原件及模型。

4 件派生 GLB 均保留原始版权标记、无外链；2 个 LOD0 各少一张旧烘焙铁把手图，剩余 6 + 5 张 PNG 均与原件逐字节对应。由同一配方和种子去掉固定门板以适配活动门，COL 使用唯一的门锚和核验过的实际盒体。B07 檐部饰面修整只作用于内存中的几何。**这批模型不是原始文件的原样拷贝**；请按表中的 candidateSha256 校验，不要拿 originalSha256 直接比部署件。

## 实测

[缺陷对照](ownership-hold.json) · [修复后](ownership-after.json)。同一真实 F02 宿主从旧区 240,132 出生，鼠标转向双屋加载纹理，3 轮挂接、卸载与独立失效测试。该组为生命周期证据，不是行走或帧率测试。

- 每轮 2 屋 11 张纹理均实际上传。两版本卸载后 renderer 统计均从纹理 25→14、几何 448→431，碰撞移除 76。B10 卸载后由观察器保留引用的 11 张 ImageBitmap 全部仍有尺寸；B11 为 0。未声称实测堆泄漏或内存节省字节。每轮 45 个可见资源均各收到一次 dispose。
- 悬空地基负例：仅在单独空场景尝试以错误高度挂接原屋，仍报 foundation unsupported or buried，零新增碰撞。已解码的 5 张位图卸载后仍有尺寸 5→0。后附访客物件原来被误 dispose 几何、材质、纹理 3 次，现为 0；它的位图仍可用。旧 release 回调可解除后挂一代的缺陷同样保留为负例，现按挂接批次引用拒绝。
- 仅捕获私有 GLB 解析时和活动门创建时的实际资源，不再于卸载时遍历任意外接子树。两次独立 parse 均 settled 才处理任一失败；出错与卸载共用幂等释放。边界明确：本批只适用于经过文件指纹确认的内嵌 PNG，全局 Three Cache 未启用；禁止外部引用屋体材质作为共享池。调用者仍需主动解除自己的家具与交互。
- [实际游戏再次行走](ownership-walk.json) 沿原 B05/F02 通道双屋开合、撤退、重新读档。X240 进新区再返回共 5,555 步、275.925 m；两次跨界，未飞行/攀爬。真实冷启位置误差为 0.198、0.099 mm。B10 的门洞/偏航回执属前次独立完整采样，镜头文件未改，不把第二次步行当成重复的逐帧门洞检测。TypeScript 及 Vite 构建通过，生产 20 件、18,435,611 B 整树与 [F02 基线](portal-guards.json) 相同。中途试图从旧路线上一处门前圆整坐标直接 DEV 出生，被安全出生检查拒绝；没有绕过，改回原生 240,132 起点。不能据此推断任意落点可恢复。
- **HOLD**：B05 原 [台阶边 60.003 mm](joint-step-hold.json) 仍超过 50 mm。原生 restore 在验证位置后用中心竖直地面射线恢复高度；台阶转角可能由胶囊侧底承托，中心点仍在低处。后续若获单独授权，建议保留原区域与安全检查，在受验实体地基的局部恢复接口增加胶囊承托采样，并复验夹角负例；本批未改通用读档，没有拿新通过位置替代旧失败点。G 设备、F03 桥、B25 候选与真机需各自验收。磨坊和阁楼上层、美术及正式准入仍 HOLD。

## 增量取用与复现

F/B25 若已适配 B10，取 studio/forge/rustic-probe.ts 的私有生命周期范围及 rustic-lots.ts 中 release 的同代检查，保留联合版自己的锁定/地图适配。不要替换录入表或复制整个分支。除原试验显式开关外无新入口。撤销只需恢复 B10 这两项；回退将恢复本页记录的资源风险。

按 [B05](joint.md) 与 [B10](passage.md) 配置同一环境、私有 GLB、图与试验前缀。before 只在独立 B10 (0156d9a5cf2ff2ab874b84483c44b507fb80a78c) 副本使用本版两个 ownership 测试文件，after 与 walk 则在本版。保留各自输出，不覆盖旧证据。

```sh
python3 -B tools/v01b_source.py "$PRIVATE_V01B_ZIP" .studio-build/v01b-private
node tests/v01b-ownership.mjs before
node tests/v01b-ownership.mjs after
V01_GUARD=1 V01_OUT=.studio-build/b-proofs/owner11 node tests/v01b-joint.mjs
node_modules/.bin/tsc --noEmit
node_modules/.bin/vite build --base=./ --outDir .studio-build/new11
diff -rq "$F02_OUTPUT" .studio-build/new11
```
