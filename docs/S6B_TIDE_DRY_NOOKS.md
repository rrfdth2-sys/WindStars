# S6-B · 地下旱区既有资产的小范围陈设

延续潮汐岩面候选 `817f6fd60197a7cc9599841e0d89d60bdc923fb8`。这里仅审
两个点位，不表示全地下铺满。原 B14 安装包、主地图发布、分层引导、外部站点、
正式存档、水体及交通均未变。

| 地点 | 审批资产 ID | 原来就有的支承锚点（米） | 设计 |
|---|---|---|---|
| 折光大矿厅北侧，原废箱上方 | `kaykit:dungeon:bottle_B_brown` | `[-108.123,-7.095508,-84.133,L-1]` | 老陶瓶靠原石龛；旧 S6-B 的 M13 小样，沿用审过的尺度与西廊灯托共用的 KayKit Dungeon 贴图；B14
原候选角落碰到一真实合法高脚点，故只把瓶横向改移约 49.4 cm 到复测安全支承，
不迁移玩家、不改变旧岩。 |
| 巡矿环线转入北路前，原上部矿架 | `kaykit:resource-bits:Parts_Cog` | `[-120.51,-6.255,-104.76,L-1]` | 备用矿用齿轮，采用旧矿架上约 3.445 m 高的既有水平支承面。不是可动机械、矿物或奖励，不发光，也不拦路。 |

两个条目来自既有 CC0-1.0 审批清单：M12
`ce926e7bd1779dc05812157e6f81207df1016803` 和 M13
`793c5107bd3a9915fd6b48bca4bb0e46c0811563`，陶瓶旧试样
`eebd6057ed675b646b7347c18531a22406030ff5` 的挂载器复用。
没有新下载或推进其他候选。现有同段 Forge E09 使用四款/25 实例
（`Rock_Medium_3` 7、`Rock_Medium_1` 2、`Prop_Crate` 1、`Fern_1` 15），
另有原批准的西廊灯托；本步实际加入两款/两实例，不把批准库数量当做地图使用率。
源对象按引用点入包，原灯托三文件 → 三款八文件；旧灯托与陶瓶共用原 1,024
像素 atlas，此次只多 45,407 B，没有新灯、碰撞、可交互实体。只准原尺寸、
获批标识和已测旱 L−1。L−2 目前只保留上一提交的岩面效果及原有遗迹环/柱，
没有把干 L−1 审批向水边或其他层放开。

## 产线及复现

Forge 在父合立输入的区域增量 `dryNooks` 上检查审批、区域、范围、尺寸、锚点、
水与可走空间；水/路线注册表和传统地图未变。运行时复用一个 ApprovedAssetPool，
原 Rapier 表面提供九点真正支承/净空，确认这些高面本就不能站人，非新造架子。
普通 Three.js 批次不剥离 UV、贴图；沿用 41m 距离显隐，不需要另一个 renderer。
正式/预览的资源裁切入口复用 `approvedForDistricts`，候选对象不随批准名册全量打包。

先按 [潮汐接缝步骤](S6B_TIDE_HALL_FINISH.md) 生成纯接缝基线，再在全新的工作目录运行：

```bash
node tests/s6b-tide-stage.mjs .studio-build/tide-baseline/project.json .studio-build/dry-nooks-review studio/examples/s6b-tide-dry-nooks.json
node tests/s6b-tide-nooks.mjs .studio-build/tide-private-review .studio-build/dry-nooks-review .studio-build/dry-nooks-review/pics
node tests/s6b-tide-camera.mjs /local/exact-b14-web .studio-build/dry-nooks-review/web .studio-build/dry-nooks-review/packaged-pairs nooks
```

从照片进入的是真游戏、旧档合成测试数据、相同摄像位姿和同低档视口。
位置检查、双向实走、各资产实际面数、真实纹理和裁距证据见
`checks/s6b/tide-dry-nooks/`。所有状态只限浏览器/Rapier 与隔离 Web
候选，不代表 Android 真机验收或已经更新用户 B14。

## 封存验收

运行实现：`457d74b39e5dbf90c3a87e7f7491006f515bf17c`。规定的两张
B14 同机位低画质对拍与候选真游戏输出均实看。棕瓶在废木箱左侧，备用齿轮
在横梁上沿。实际浏览器网格 144/192 面，原 UV/纹理和 40.8/41.2m 的
真显隐均通过。旧环/导向保持；两场景 98 站点中 93 个旧合法位、5 个旧负例
和另外 18 个原高处负例均保持，实测每处新灯光、碰撞增加为零。1,017
物理步经同一条旱路往返，真实页面重载稳定后 X/Z 相同、最大三维差
0.103 mm，原槽无写入。由于两次重启采样相位不同，宿主原本的落地初帧
离地量不作为改动；完整状态和 SHA 在
[`verified-render.json`](../checks/s6b/tide-dry-nooks/verified-render.json)。
本项没有 Android 真机或正式发布。
