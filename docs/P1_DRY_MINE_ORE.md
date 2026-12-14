# P1 旱矿区补景 · 原矿样陈列

以 G05 已验 `6bbcfc861679814e04613b55c53cfdba6c6fa7fc` 为底座，继续保留 B17 正式环境提示、G03/G04 地质与原轨道和运力。用 G05 铜矿露头配方的正式美术件
`kaykit:resource-bits:Copper_Nugget_Large`，接入现有 Forge 旱边龛机制，不加生成器。按最新可核对 E10-B 注册表 `504e77b48a77e8204d560102a6ae4a74516189cb` 校验 CC0、原比例 1、L-1 旱区、无碰撞，表示已筛选的矿样，不是新开矿脉、掉落或采集。

在巡矿环线旧横架西端 `[-123.75,-6.255,-104.75,L-1]` 放一件，离既有工位铜条约 2.28 m；作为旧工人将原矿石和加工料分别放置的环境线索。未增加路牌/灯光/地形，不放置到合法脚面。原配方拟用大石作为基座，既无本地下落位验证，又会遮挡，改沿用原有木梁，不新增物理台。折光矿厅休息点的旧瓶旁及整个调查旧壁没有能撑住小餐碟的合格点；正式资源侧既有椅凳/破桌只允许不可站的陈列，不作可坐家具。故本批**不落地休息位**；等下次能提供原可站通路旁真实非占道桌台再做。

当前提交通过 TypeScript 和 Forge 静态门禁。候选 `ad7bb3427d72304143adcfbce78909a860276620c29c92d761e58e528d0363b9` 除新增一条陈设引用外逐项等于 G05 `94fe1983…`；湿层、占脚面及与旧物重叠的编辑被拒绝。屋梁实际支撑与实景尚需下面入口复核；不代表 Android 真机或全区联合发布，未签 APK、未合并或修改其它分支。

## 独立复现

准备仓库既有模型和兼容 Chromium 后：

```sh
mkdir -p .studio-build/g05-scout .studio-build/p1
node tests/g05-candidate.mjs studio/examples/g05-b17-base-project.json .studio-build/g05-scout/accepted0.json G05
node tools/forge.mjs generate .studio-build/g05-scout/accepted0.json .studio-build/p1-base
node tests/p1-ore-candidate.mjs .studio-build/g05-scout/accepted0.json .studio-build/p1/project.json
node tools/forge.mjs generate .studio-build/p1/project.json .studio-build/p1-candidate
node tests/p1-ore-live.mjs
node tools/forge.mjs trial .studio-build/p1/project.json studio/examples/s6b-continuous-tour.json .studio-build/p1-candidate
```
