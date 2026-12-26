# R8-69 · 银岭客车停站保护

**私有 Web 候选，发布 HOLD。** [65](https://github.com/rrfdth2-sys/WindStars/tree/3196df181c9a7b7fb4c4e5f3a46300c5d47aafe6/checks/p0-local-20261224/65-r8) 的真实 848 项源与 100 项生产 Web 均已独立复核。只应用一次 [67 严格单件](coach-strict-on-65.patch)，从 [原 67 固定提交](https://github.com/rrfdth2-sys/WindStars/tree/fd96766c2486beccd369215e2cca68d988a8f69f/checks/p0-local-20261224/67-r8) 的 proof.mjs 重新生成，24,545 字节，SHA-256 为 `bb78742aa9aa0ce8288de63d4ec8e1f19a8e977f411d57f71f2da787bc70cc8f`。与原云端单件逐字节一致。仓库只保留差异、工具与脱敏证据。

## 玩家入口与回退

完整解压本人私有包至新目录。在有 Node.js 22 或 24 和 Edge 或 Chrome 的 Windows 上，双击 `Start-WindStars.cmd`。首次使用游戏菜单选高画质。先从草原正常开始，按包内 START-HERE.txt 从东侧坡道步行到银岭站台。选择「召唤客车」，停车后点击「开门放踏板」，跟随箭头沿过道走至靠窗座位，点击「靠窗落座」。同站短测直接点击「起身」，沿原路下车，完全离开踏板再收起。若需恢复 65，关游戏并等命令窗口退出，再打开原 65。两个版本分别保存自己的资料，无需迁移。

- 使用 `node play.mjs --verify` 复核 100 个 Web 文件和 17 个运行组件。启动器只在离线浏览器上下文内从包内响应 `https://appassets.androidplatform.net/index.html`。直接打开网站或 HTML 无法启动完整游戏。
- `Check-First-Turn.cmd` 在临时资料目录复测冷、热转镜。`Check-Q2.cmd` 复测踏风突进、步行返回再突进。把原 65 的目录拖到相应命令上可单独测基线。请串行复测，只保留脱敏 JSON。
- [完整包校验](package-proof.json) 129 项，17,813,464 字节，SHA-256 为 `0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671`。本地 ZIP、启动目录和个人文件库回读件逐项一致。中文及空格目录下验证缺网页入口、缺运行组件和两处错版本拒绝，恢复后自检通过。原版与新版启动器也分别独立通过自检。

## 三组真实构建

[构建脚本](build.mjs) 以真实 65 工作目录和 57.1 校验器为输入。只复制三个修改目标，新增一个模块，845 个未动源硬链接只读复用。[文件摘要](source.json) 和 [生产检查](web-coach.json) 均保留。验证所有原脚本、依赖、Three r180、地图来源与 70 个固定文件。每组均运行原 tools/m02-unified-web.mjs、类型检查、30 项存档隔离和 6 项读取前拒绝。未对产物做替换。

| 配置 | 源文件 | 开关 | Web 字节 | 与原 65 同名同内容 |
| --- | ---: | ---: | ---: | ---: |
| [on，交付版本](on.json) | 849 | 34 | 28,063,063 | 82 / 100 |
| [gate-only，保留代码只关开关](gate-only.json) | 849 | 33 | 28,056,130 | 82 / 100 |
| [off，逆向撤销且关闭](off.json) | 848 | 33 | 28,055,334 | 100 / 100 |

显式启用 `VITE_WS_PRIVATE_P0_COACH_67=1`，保留 62 的 `VITE_WS_PRIVATE_P0_S43_62=1` 和修订版 61-R 的 `VITE_WS_PRIVATE_P0_WARM59=1`。沿用后一个名称仅为接口兼容。原 61-R 准备模块与 65 产物逐字节相同。未加入显示试验、66、64、60、旧预热或 68。仅关编译开关会保留通用停靠守卫改动，产物多 796 字节。严格恢复请使用默认 off，脚本先应用并核验差异，然后执行反向检查、撤销和独立生产重建，完整比较原 65 的所有文件及收据。

## 物理范围及原始记录

[复算](compare.mjs) · [原生摘要](native-recheck.json)。本阶段重新读取 67 的原生记录与 4,264 个计时样本，使用原 proof.mjs 逐步核对严格版私有原始记录与 B1。没有重复长跑或把历史样本计入新 Web 测量。

| 67 原测 ABBA，A 为 65，B 为补强前的 67 | A | B |
| --- | ---: | ---: |
| 开门按钮回调，毫秒 | 30.22 | 45.78 |
| 开门后首步模拟，毫秒 | 507.60 | 32.55 |
| 按钮与首步合计，毫秒 | 537.82 | 78.33 |
| 1,379 至 2,444 步模拟均值，毫秒 | 27.57 | 15.39 |
| 其中 Rapier 求解均值，毫秒 | 16.67 | 6.68 |
| 同段查询树重建次数 | 1,078 | 80 |
| 同段查询接口调用次数 | 29,552 | 61,712 |

按钮回调增加 15.57 毫秒，模拟步均值下降 44.18%。严格版另一次 2,444 步记录均值 16.11 毫秒，统计区间同上，重建 80 次。开门时的 106 仅指活动 Forge 碰撞体，原受保护集合为 7,784 件。机车、客车地板、14 件车内构件、踏板共 17 件另计。门板和车轮沿用路径动画。保留必要碰撞及近区预唤醒，乘坐时由原座椅控制器接管角色。未改变多核调度。

补强前四次回放均包含 562 个步行接地步、8,992 次直接检测，无负接触距离。另有 55 步座椅控制。严格版状态和接触摘要与 B1 相同，8 个合成旧键未变。缺失状态和证明读取异常均在严格版实测中恢复全量。未知身份、跨区、错位、异常移动及封门出发沿用补强前的独立原测。封门出发在第 1,645 步因新增实体门槛触发 `new-attachment`，恢复 7,784 件。停站收益不能外推到载客行驶、整条线路或实际设备帧率。

## 独立复验

使用 Node 24.24、Python 3、Git，路径指向固定提交对应的既有私有输入。CHECKS57 为 57.1 原始校验器，CHECKS67 为固定提交的 67-r8，WORK65 为双开私有工作目录，REC 为核验过的恢复输入，STAGE65 为原 65 最终打包目录。NEW 为同一文件系统的全新同级私有目录。不要直接编辑硬链接。

```sh
node "$CHECKS67/proof.mjs" --patch "$NEW/strict.patch"
cmp "$NEW/strict.patch" coach-strict-on-65.patch
for mode in on off gate-only
do
  node build.mjs "$CHECKS57" "$WORK65" "$REC" "$NEW/$mode" "$mode" || exit 1
done
node compare.mjs "$CHECKS67"
python3 package.py "$STAGE65" "$NEW/on" "$NEW/dist" "$NEW/WindStars-R8-69-Web.zip"
BUNDLE="$NEW/dist/WindStars-R8-69"
node "$BUNDLE/play.mjs" --verify
python3 verify-package.py "$NEW/WindStars-R8-69-Web.zip" --test-stage "$BUNDLE" "$NEW/启动 检查"
```

原 G、B25、正式地图、玩家原档、封闭接收端、0–5.8 米 NO-GO 和双挡架保持不变。新增轨道 0 米。无签发、Android、APK、main、develop、已有 PR 或发布变更。严格反射零差、稳定帧时、Windows 桌面与 RX 7700S 实机均保留待验。
