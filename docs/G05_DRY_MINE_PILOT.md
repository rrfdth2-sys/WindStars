# G05 原矿区首批：灯龛和检修角

底座是 B17 环境修正 `d36caa63` 与已验连续工坊 `399c7fc5`。灯龛保留已有西线旧灯，在干西廊深度 114 m 复用老灯托挂载接口；将原配方柱子替换为原岩壁，不新增灯源、碰撞、文字、指路 HUD。检修角保留巡矿环线的齿轮和高横架，加入一件铜条备用料；拒绝原配方可能占道的箱、厚木堆。铜条初试沿走向没有一个完整支承点，横转 90° 后找到旧梁顶合法陈设位置。只有 `Copper_Bar` 新入本地图的小包，同图集、标称尺寸 1、乾燥 L-1、无碰撞；已对照 M23 `565142f1` 与 M24 `3405067c` 的相同审批记录。其余十余款不加载。

原 ZIP SHA-256：`e716d480bca8a03103a76917d6dd036fd1f52a9f6cf17798fad041722a9aecdd`。
`docs/g05-source` 中源文件保存 22 场景、6 类审美规则、愿望清单和三个示例，只供设计复核，不当作运行地图，不执行原 ZIP 的检查代码。矿工休息区、铜矿脉、遗迹/天空等未测试，不在本批。矿工休息点尤其不能把只准陈列的资产当可坐家具、不能放到泥地旧脚点中。

### 构建候选和独立验收

准备仓库要求的冻结模型及本机 Chromium 后：

```sh
mkdir -p .studio-build/g05-scout
BASE=studio/examples/g05-b17-base-project.json
node tests/g05-candidate.mjs "$BASE" .studio-build/g05-scout/baseline.json BASE
node tests/g05-candidate.mjs "$BASE" .studio-build/g05-scout/candidate.json G05
node tools/forge.mjs generate .studio-build/g05-scout/baseline.json .studio-build/g05-baseline
node tools/forge.mjs generate .studio-build/g05-scout/candidate.json .studio-build/g05-candidate
node tests/g05-live.mjs .studio-build/g05-baseline/districts.json .studio-build/g05-candidate/districts.json .studio-build/g05-live
node tools/forge.mjs trial .studio-build/g05-scout/candidate.json studio/examples/s6b-continuous-tour.json .studio-build/g05-candidate
```

### 本检查点状态

TypeScript / Forge 静态门禁通过：B17 原始地区数据 `5bba64c1…`，叠合连续工坊 `b5389f78…`，本批候选 `94fe1983…`；移去 G05 两项声明，地区数据逐项等于叠合前。未进入主分支或任何 APK。实际场景核验见下方；不等于真机或全图验证。

### 两个首批场景的实际核验

- 原干线 3,723 物理帧，6 旧脚点恢复得出隔离冷启约 1.0 mm；原槽未写。
  岩壁灯体实景可见、固定离原墙 12 mm，最低净空约 3.278 m。固定机位绘制 434→436，未新增灯源或碰撞。详见 `checks/g05/observed-post-recovery.json`。
- 检修角补齐同机位比较：实际加载原图及铜条，B17+Forge 和 G05 的 121 地面样本与 9 高位无脚点样本逐值相同；支承面的高度差为 0，灯数和碰撞体数量相同。固定机位绘制 1468→1469，108 个增量三角；正式图集复用，仅按引用新增两个文件共 5,385 B。详见 `checks/g05/maintenance-live.json`。
- 补测复现：在工作区按上文生成 `.studio-build/g05-baseline` 与 `.studio-build/g05-candidate` 后，执行 `node tests/g05-maintenance-live.mjs`；原实景 PNG 原件可再生成。第一轮广域双场景整体比较因工作区重连没有返回最终结果，本验收只使用实际收集到的干线、岩壁及后续检修角配对证据。未称其它二十处、Android 真机或完整联合发布通过。
