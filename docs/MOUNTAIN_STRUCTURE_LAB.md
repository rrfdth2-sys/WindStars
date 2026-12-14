# 山体改造前置：独立结构试验

只作 B17 + 现有 Forge / Rapier 技术试片；正式世界、核心代码、APK、六元素和雪山均不改。无正式资产准入。

| 项目 | 可核证结果 | 未完成／不能外推 |
| --- | --- | --- |
| 木栈道结构 | 使用既有 `timber` 有柱木结构；实际 Chromium 游戏隔离槽中的 Rapier 表面 87/87 可站，左右栏杆射线距离各 0.619997 m。在 4.638–4.792 m 岩沟落差处，4 根柱在近沟底及半高均命中。 | 只证明此小试片的步行与静态支撑，不涵盖动态载重或贴壁悬挑。 |
| 石桥 | 原生 `stone` 同一测试，87/87 可站；相同栏杆与 4 柱命中，最大桥面误差均 0.000000839 m。 | 未通过长跨、湿区和正式地图视觉审批。 |
| 阶梯 | 独立 Chromium Rapier 跑原 `tests/f01-stairs.mjs`，三趟木屋上下回环，3.6 m 楼板及中间踏高稳定。 | 没有室外石阶技术验收。M20 六个源模型仍未批准承重：源木板厚 0.02 m，小于现有 0.03 m 最小盒高；五阶不能假设四盒覆盖。[原审计](https://github.com/rrfdth2-sys/WindStars/blob/daf8c30/checks/e10b/production-m20-support-source.json)。 |
| 建筑支撑 | 工坊仅生成一个平整地基的原生木屋，9 个基础点地表到建筑原点均 0.140 m；实际键盘开门入内，木屋脚点恢复误差 0.0119 m。 | 首趟在门前距互动半径差约 0.14 m；修正后整条路线通过。此表不声称验证所有房间、悬崖托梁、跨空地基或 Android 真机。 |

两座桥原始观测均来自实际 WebGL 游戏中真实 `phys.canStand`、`phys.surface` 和 Rapier `phys.ray`。初次外层断言因合批后不保留场景对象名称以及试前假设垫层上限 .12 m 而失败；不是上述底层数值未采集。执行主机随后回滚。重建后直接断言与两种真实键盘路线均再跑并通过，见证据文件。

工坊例子和试走脚本放在 `studio/examples/mountain-structure-lab*.json`，保持试验输入。静态工坊曾通过；其中桥面最大坡度检查另用 13 m 中点负例，检测超坡并拒绝。复验使用原工程公开 GLB/Basis 资源及 Chrom(i)um：

```sh
node tools/forge.mjs generate studio/examples/mountain-structure-lab.json .studio-build/mountain-lab
CHROMIUM=/path/to/chromium node tools/forge.mjs trial studio/examples/mountain-structure-lab.json studio/examples/mountain-structure-lab-tour.json .studio-build/mountain-lab
CHROMIUM=/path/to/chromium node tests/f01-stairs.mjs
```

后续按落地柱栈道、室外石阶、独立桥、临崖建筑分组；路线所有接缝需连续正反走，侧缘实体护栏、柱脚触地或岩锚需另查，禁止靠摆放美术网格改导航或存档。完成矿洞验收、结构证明和素材储备后再决定实际施工。

## 追回的实走证据

云端恢复后重新从远端工程跑仅两桥的子路线，在实际 B17 WebGL 游戏中，角色由西向东上木桥、东向西过石桥并返回出发点，共 **2,033** 个固定步长，最低 Y=8.01 m，全程 L0、未游泳或飞行。木桥与石桥上的旧格式定位各恢复误差 0.0122 m，返程 0.0121 m；隔离冷重启 0.0000 m，保护用旧槽标记不变。43 个可采地表格全对齐，1 个非线路采样受遮挡，37 个未测点不作断言。详见 `checks/mountain-structure-lab/bridge-keyboard-receipt.json`。未运行 Android 或真机性能。

完整工坊路线以正式游戏入口开门入屋、两桥（木桥向东和石桥向西）及返程，全部 **2,732** 固定物理步，L0、无飞行或游泳、最低 Y=8.01 m；四处阶段存档恢复最大偏差不超过 0.013 m，隔离冷重启 0.0002 m，保护标记不变。地表未测区域、悬挑承重及手机性能不放行。见 `checks/mountain-structure-lab/full-keyboard-receipt.json`、`checks/mountain-structure-lab/rapier-probes.json`，后者可用 `CHROMIUM=/path/to/chromium node tests/mountain-structure-lab.mjs` 重跑。
