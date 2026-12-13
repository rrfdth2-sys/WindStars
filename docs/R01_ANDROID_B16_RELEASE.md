# WindStars · Android Build 16 验收与交接

**状态：独立分支已签、可私下交付。Android 系统覆盖和用户手机上的存档复验未执行。** B16 针对正式「风与群星之境 · 新版」B14 做原位更新。B12 的 `.official`、更早版以及体验版是其它应用，不属于本次覆盖范围；不卸载、不清数据，也不需要重新导档。

## 冻结源码与地图范围

- 运行源码：[4da5acd40fd9dcf7951806bd16b71894e621d769](https://github.com/rrfdth2-sys/WindStars/commit/4da5acd40fd9dcf7951806bd16b71894e621d769)，Git 源树 `a041b6c86ca0eb8d426745fcfd411653b1690769`。以 [B14 长期线的预检提交](https://github.com/rrfdth2-sys/WindStars/commit/21a2811e46028b50eca74fbc570316a4ddc8cc42) 为父，纳入 [固定导航](https://github.com/rrfdth2-sys/WindStars/commit/852eafe8d7fd0de613f18eef8bb7c98dfe7d43e8) 和 [接缝＋旱区两件](https://github.com/rrfdth2-sys/WindStars/commit/457d74b39e5dbf90c3a87e7f7491006f515bf17c)。岩相已在后者内，不重复应用。仅有进度文档合写冲突，保留全部专项记录；没有改主分支。
- 原五层地图的小地图和路牌导向区分步行、转乘、可选潜水和旧快速传送；点目标不会瞬移或自动走。沉星阶道向潮汐祭场的远端旧蓝壁及接缝用原岩面变化，环、蓝柱、水体、楼层和碰撞没有重做。折光大矿厅旧箱旁新增一件棕陶瓶，巡矿环线的原梁上新增一件备用齿轮；均为审过的静态陈设。
- 从验过的 B14 两区 Forge 工程附加 `studio/examples/s6b-tide-hall-finish.json` 到地下区 `caveStudy.tidalFinish`，以及 `studio/examples/s6b-tide-dry-nooks.json` 的 `dryNooks` 到同区。去掉两个编译后增量字段，全量地区 JSON 与已验 B14 一样。复用原全部两条 tour，重新跑 `forge generate`、`forge trial`（每区一次，取本次回执）、`forge build` 与 `tools/verify-delivery.mjs`。旧实测票不作为本次构建票。具体验收依据：[路网](S6B_WAYFINDING.md)、[接缝](S6B_TIDE_HALL_FINISH.md)、[两件陈设](S6B_TIDE_DRY_NOOKS.md)。
- `CORE=0.4.0`、声明式内容 ABI 0.3.5、Java/DEX、原生资源、存储和协议未变。Android 仍从 `https://appassets.androidplatform.net/index.html` 的正式入口读同一存档键 `windstars.save.2`、同 IndexedDB `windstars.content.1`，没有把工坊模式或独立槽放入交付。原灯托三文件不变，两件新增只带五文件、45,407 字节；总计 3 项资源、8 个引用文件，不带全素材库。

## 验证摘要

| 检查 | 结果 |
|---|---|
| 两区门禁、类型检查 | 栖灯谷 9,156 步，双向矿梯与召回；地下干路 3,723 步，原西廊到星泉密殿；地图标记/交通设施无缺项；TypeScript 通过。一支并行试走有开发 Vite HMR 端口告警，但两试走进程均 exit 0、产出新回执并通过正式门禁。 |
| 合立后原水路 | 旧地表—沉滩/密室—回到地表 4,679 帧；旧下矿—东支—回光密道—安全返回 14,714 帧。两条均无档位变更，采集原 7 地标。 |
| 从实签 B14 → 确切 B16 资产 | 同一个隔离磁盘配置、Android 原生资产域、实际 Chromium 进程退出并冷启，以合成测试进度。未导档或清库：旧位置差 0.04590 米，探索/物品/任务/星标/设置/旧备份与云渡星台扩展原件及索引保留；改音量后再冷启仍保存。 |
| 触控与场景 | 真候选选择「星泉密殿」后只出现引导，不移动角色；路牌开关和目标冷启保留，清除后正确隐藏。8 个获批对象均实际请求；1024×512 低档定焦前后图，B16 棕陶瓶和齿轮在各自原锚点可见，旧档位置精确一致，无调试入口。 |
| 封包和签名 | AndroidManifest 的唯一语义变化为 versionCode 14→16；应用 ID 和唯一 RSA3072 签名证书同 B14；APK v2/v3 和 16 KiB 对齐通过；签前后 33 条目逐字节一致，29 份生产 Web 资源逐文件 SHA 对上正式清单；无新增权限，也无实人存档。 |
| 尚未验证 | 没有 Android Package Manager 或物理设备安装/覆盖，不能用 Chromium 替代 Android 真机；没有游戏内联网更新。 |

## 交付指纹

|标识|值|
|---|---|
|应用 / 版本 / API| `art.windstars.realm.release` / vc16 · 0.4.0 / min 26 · target 35 |
|已签 APK 文件 / 字节数| `WindStars-0.4.0-B16-S6B-Release.apk` / 13,503,378 |
|已签 APK SHA-256| `e366f4f51d032810497238f6094b8671c5abc5710184d1796cd844f9ad8de809` |
|未签输入 SHA-256| `74a6a8f5bb3228b2895de958b705cb516de4aa969f68da257a76322bed1570bb` |
|公开证书 SHA-256| `1bf07bcb9a4d56968f89082c5dd29bb1390bad86a9e66c6fe10f38c3244c3393` |
|生产 Web 清单 SHA-256| `1b8a11b86a37b038e58171f300862039206fbb9469a868261e0ad6e3a701ddc0` |
|两区编译数据 SHA-256| `716a13b99097c67ca10523e5d9f399d49f847de41178ea2c35144e9ef0fb00a6` |
|确切 B14→B16 测试凭证 SHA-256| `7e63924023b8178715c1c468bfb9819ba39e31c6298ebd59aa09e482f2af2e1f` |
|定焦陶瓶 / 齿轮 B16 图 SHA-256| `aa53cf61c403e587756557a3f52e32a1686a9ff968158103e435fe9ae413eae4` / `9e5be29cd267e7f99370f973253824743c1aa77ed23352b933679c8099e9dded` |

APK 仅私下交付，不附于 GitHub、公开 Release 或开发证据。本记录不保存签名材料或任何玩家数据。手机端在原「新版」上确认系统更新，再开同一个图标核对旧位置/探索和新版小地图；若出现新档或明确的安装冲突，停并保留优先档案。B15 只为已封存结构探针；B16 已占用，后续继续同包、同证书且自至少 vc17 起。更多细节见 [正式应用线和原位更新方法](R01_ANDROID_PERMANENT_B14.md)。
