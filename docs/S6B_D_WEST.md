# S6-B / D：原西侧余段

基线 C `6454abffc63f1cddce0d4f2b5ea7a70dd1cd925e`。本段未启用正式地图，不再做
旧西线首件录像，不更改 Android 包。选中续段仍装同一个已通过的西线 V2 两处
岩墙，短段主网格摘要完全一致。本次给范围之外的三个原区段类别续做真实穹顶与两侧岩壳。

- 59.3–72.9 m 月脉矿道：沿原坡穿过水迹和旧支护之后见真实上部矿岩，旧入口不动。
- 109.7–140.3 m 沉钟长坡：真实连续错口石拱与旧铜梁，保留原坡和 -126 处原层判断。
- 143.4–164.8 m 夜镜旱岸进湖；171.4–203.4 m 的水道后半、古室：只凿旧水位上面的
  高岩肩和顶部，约 97.6 m 共四段。保留中间原水帘、旧石门、新旧东侧接缝、原鱼/流场与站点。

西廊以原横断面，而非东侧米格，直接输出同一宿主 WebGL/Rapier 主壳。新增三角面
3110（662 → 3772），相同 collider 数。最低新顶距原坡 6.385 m，最低移动过的
湿段顶距原水位 9.817 m。旧地下假湖在窄干矿道仍会从下方盖住真顶；新增收窄的
试样干镜头护罩，基于真实旧地形床及 West 横断面，不改变真实水体或碰撞。

采用 M9 原批准的一件岩壁铁灯托（Kay Lousberg，CC0）；只加载与稳定 ID
`kaykit:dungeon:torch_mounted` 匹配的 3 个原哈希子件，总 32,791 B，未批/未用的
资产不包含。复用 E10 既有 loader。真实安装在 120.2 m 处干燥 L-1 的侧壁高处，
用 Rapier 射线测得壁距 3.917 m，正面朝廊，背面离真壁 0.012 m，原走面上最小
净空 3.278 m；不生成碰撞、交互或主动灯光。未放地面碎石，也未放其他已批模型。

## 验收

14,343 条旧判定（9,570 合法及 4,773 旧负例；其中 6,019 合法湿位与 2,411 旧湿负例），
原位差 0 m；4520 真实侧壁/纵断射线仅 397 个浮点表示差（≤6.021 µm）、4 个真实
上部形变，未改变低位接触或可游带。3955 同源水域采样（685 在水中），停站、标记、
现有区 ID 一致。基线 SHA `c65bbda7253cadca9c175eca503283d6668a826086542d2a591cd07a724ca7cd`。

最终完全选启（包括这一个灯托）连续实际键盘/仿真步：L‑1 月脉→L‑2 旧夜镜湖，
水面被原来的硬石帘阻挡，深潜从下方南北双向穿过，再徒步爬回原地区。
共 5036 步，1759 游泳步，最深 −31.7 m；原正式槽未读改，试走实际重载落定差
1.107 mm。拍摄三个本批新视野范围，画面和确切姿态见 C 同级 `checks/s6b/D-*`；
保留有意保留的柱、梁和真正水面，不造假水瀑，也不重新拍前一轮的西线。

```sh
mkdir -p .studio-build/production/D
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-D-recipe.json .studio-build/production/D/project.json
node tools/forge.mjs generate .studio-build/production/D/project.json .studio-build/production/D/compiled
node tests/s6b-west-long-gate.mjs /path/to/old-C /path/to/West-V2-districts.json studio/examples/s6b-D-survey.json --baseline .studio-build/production/D/gate
node tests/s6b-west-long-gate.mjs /path/to/old-C /path/to/West-V2-districts.json studio/examples/s6b-D-survey.json .studio-build/production/D/compiled/districts.json .studio-build/production/D/gate
WS_WEST_LONG=1 node tests/s6b-west-long-game.mjs .studio-build/production/D/compiled/districts.json
node tests/s6b-west-art.mjs .studio-build/production/D/compiled/districts.json
```

规范运行数据 `59f488f73d743261e13ad5ed53b84af18ba3cb7a09463f87e1a7a4de89fc5b3c`。
物理新域施工只改四段输入和同数据模板；本轮下一步为后来获授权的另一个独立画面改造：
悬瀑望台的视觉水帘复用已有 S4 瀑布管线。不会把它变成暗河台面的真实流体，也不改水生态。
