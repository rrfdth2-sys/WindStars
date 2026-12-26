# M02-49 · 客车面板焦点与银岭坡道复核

**交给 P0-57 的唯一运行差分是 [49-focus.patch](49-focus.patch)。** 原样 DOM 回归通过。银岭持续前推时，0.2 秒判定依旧误攀，不加入候选。整体仍为 HOLD。

## 合入顺序与回退

接续 [M02-48d](https://github.com/rrfdth2-sys/WindStars/commit/3e5097fc8f43ddb9e1676ced600eff539823afa1)。让 [C03 a6d9b67](https://github.com/rrfdth2-sys/WindStars/tree/a6d9b67274b53a4d51b7aee5cf97edc41df17426/checks/cloud-c03-owner-20261226) 先按原清单完成导出，再在测试副本应用面板补丁。回退先撤面板补丁，再按原 C03 标记回退。两份清单及其输入验签保持原样。没有新的构建开关或存档变更。

只在 `src/cartography/m02-coach-service.local.ts` 的 `.coach-actions` 上增加 12 行。指针点按产生有次数的原生点击时，仅释放仍由该按钮持有的焦点。Tab 聚焦后，Space 或 Enter 的按下留给按钮，浏览器执行原生激活，长按的重复按下取消默认动作。松键照常到窗口清理按键状态。没有过滤零坐标点击，没有合成点击，也没有拦截全局 Space。原座位、相机、角色、手柄、调度和物理代码不变。

| 核验对象 | SHA-256 |
|---|---|
| 补丁 | `17d8af58e15cf7badb1bbc7ebd64ca57caddebea5b19f576ae90f8546bf857fd` |
| 客车服务原件 | `5cb01ca87327c31e87a219699e26e18f1c101618283fb7f3f99d68b74fb9b9ca` |
| 客车服务候选 | `e76e5a47f1820e57bffa489ca16f619de611fb7113a0349187d174810bb590c1` |
| C03 joint 原 285 文件 src | `46ab1a752fe39cc9586989b32becaa3acfaeeca94dd2f64ed07d2edc0c0bb907` |
| joint 仅叠面板后 src | `2916a025c5c7cb53cfabf2b1576ca0615b0232fece746523391bb5353248b5f2` |

[复核记录](review.ndjson) 包含 C03 的 `m0248` 与 `joint` 两组。TypeScript 5.9.3 均无错误，正向和反向应用均还原文件。后者以当时 P0-57 的只读源码为输入，仅在临时文件和内存中替换面板，未修改 P0 工作树。上表是叠加当时的摘要，后续 P0 的其他修改会改变整体值。

## 真实浏览器输入

[48 的 83 条事件](../48-r8/browser-sample.json) 中，两次点按观景后，第 2,506 步的一次 Space 按下和松开紧接一次无指针点击。记录没有 `repeat`、焦点或默认行为取消状态。[本次对照](focus.json) 采用相同的 Chromium 158.0.8127.0、Playwright 1.66.0、880 × 480 和设备像素比 0.35。原 CSS 下观景键矩形相同，触点复用 (450.671875, 399) 和 (540, 399)。对照和候选各用一个离线临时上下文。

- **单次 Space 的原异常未稳定复现。** 对照组依次输入 E、Q、Z、R、Space、X 后按钮仍获焦，但这次没有第三次点击。另测按住 Space 并产生两次重复按下，原窗口取消了首次按下的默认动作，重复按下均未取消，松开后多出一次受信的 (0, 0) 观景点击，真实相机层切到车外。该机制能复现相同结果，不能据此断定 48 的单次点击由重复键造成。
- **候选回归通过。** 同样的两次点按切到车外再回车内，焦点回到文档。随后单按或长按均为零次额外观景点击。鼠标点按后再按 Space 也保留当时视角。
- Tab 聚焦观景键，Space、Enter 各测单按和两次重复按下，四组每组只触发一次原生点击，保持按钮焦点，零角色指令。按住按钮 Space 时改用触摸，只切换一次。按住 W 和 Space 期间点起身，松键回到步行，未切镜头。步行 Space 和触摸跳跃各发一个 `jump`。步行按下 Space，再 Tab 到落座键才松开，角色收到松键，没有落座。键盘落座、起身均各一次。
- [测试器](focus.mjs) 直接打包原客车服务、座位过渡、Three.js 车窗与相机、原样式、`StandardPad` 和 `main.ts` 原输入段。[隔离环境](panel-host.ts) 给出固定的靠站、支撑和净空应答，用计数器观察角色命令。相机检查同时读文字、`aria-pressed` 与真实相机层。座位和手柄的输入路由保留，模拟标准手柄 A 在座不跳、步行只跳一次。程序化无指针点击可往返，单列为非受信。未接实体手柄或读屏器，未渲染整张地图，未测跳跃高度、设备帧率或完整 R8 乘降。

## 银岭最外一级仍会误攀

[短段记录](ramp.json) 来自完整 R8 的 P0-55 + M02-48 私有候选，先叠 C03 `m0248` 和面板补丁，再仅在临时试验副本加入 [46](../46-walk-climb.patch)，以 0 和 1 各走到首次选车。真实场景、角色、地形、聚落、Rapier 和原输入，模拟 DOM，60 Hz 固定步。未开车，未复跑草地长链。

| 连续前推 | 触壁步 | 起攀步 | 距站中心 m | 竖速 m/s | 离地步 | 可选车步 |
|---|---:|---:|---:|---:|---|---:|
| 关闭 | 456 | 457 | 4.806041 | 3.28 | 457–477，共 21 | 686 |
| 开启 | 456 | 468 | 4.811942 | 3.28 | 468–488，共 21 | 697 |

复现时读取 48 的站外合成 V2，正常恢复并等 24 步。按 [drive.mjs](../48-r8/drive.mjs) 的原摇杆策略走到 `point(4.1)`，再持续推向 `point(.35)`，最后到 `anchor`。两组第 446 步到坡脚，第 456 步接地位置同为 (−57.809692, 30.014926, −202.129639)。触壁前逐步摘要一致，接触点高出步前脚底 0.339107 m，法线 Y 为 −0.000010，超过原 0.32 m 高度门槛。按 `m02-transfer-civils.ts` 的七个台阶中心比对，唯一吻合的是 `m02.ridge-tide.exchange.exit.6`，水平误差约 0.000003 m。这里按几何位置定位，未给碰撞体注入标签。

这次前推一直保持到满足 12 步，起攀只晚了 11 步，离地没有减少。[S14](../48-r8/S14.zh-CN.md) 的短擦碰结论不能直接用于此处。两次均能站稳选车，八个合成旧键保持原值，活动 Forge 碰撞体为 106。首轮“无误攀”断言失败，保留两份原始报告并用原测试摘要核回反例。**不交付 46、不提高阈值、不改地形或碰撞**。未为这项已拒绝的试验新增主动攀爬或乘降结论。

## 复核命令

在专项分支根目录运行。无私有输入时只需第一条 Node 命令。其余命令使用 C03 已导出的独立源码副本 `SUBJECT`，配套原依赖、`studio`、`checks`、`tsconfig.json` 和 `package.json`。保留导出前的原客车文件供对照。下列 `TMP` 为新建私有临时目录。

```sh
set -eu
umask 077
M="$PWD/checks/m02/local-m02-train-ux-20261224/49-input"
node "$M/review.mjs"
node "$M/review.mjs" "$SUBJECT"
P=src/cartography/m02-coach-service.local.ts
cp -n "$SUBJECT/$P" "$TMP/coach.before"
git -C "$SUBJECT" apply --check --whitespace=error-all "$M/49-focus.patch"
git -C "$SUBJECT" apply --whitespace=error-all "$M/49-focus.patch"
CHROMIUM="$BROWSER" node "$M/focus.mjs" "$SUBJECT" "$TMP/coach.before" "$TMP/focus.json"
git -C "$SUBJECT" apply --reverse --check "$M/49-focus.patch"
```

上述最后一条只检查回退。实际撤销用 `git -C "$SUBJECT" apply --reverse "$M/49-focus.patch"`，再用 `cmp` 核对原文件。

[坡道脚本](ramp.mjs) 仅供重现反例。使用另一份含 49 面板的 `m0248` 临时副本 `TRIAL`，不用 P0 工作树。`R8_WORK` 的 `path2` 是原 48 站外回放保留的 `yard.mjs`、`host.ts` 和合成 `input.json`，相同目录下已有 `web-coach` 静态资源。`REC` 与 `SEED` 沿用 [48](../48-r8/README.zh-CN.md) 的只读输入。脚本校验原始摘要并截断在选车点，已生成的两组私有报告可在最后追加 `--from-existing` 仅做汇总，输出目录中不能已有同名汇总文件。

```sh
git -C "$TRIAL" apply --whitespace=error-all "$M/../46-walk-climb.patch"
node "$M/ramp.mjs" "$TRIAL" "$R8_WORK" "$REC" "$SEED" "$TMP/ramp"
git -C "$TRIAL" apply --reverse "$M/../46-walk-climb.patch"
```

P0-57 继续独占整体合流、客车开门与飞行保护回退。未知状态保持安全全量。B25、原 G、正式地图、站牌、挡架、0–5.8 m 禁入段、主分支及 PR #1–6 均未改动。新轨 0 m。未构建或签发 Android 包。私有资产、存档、完整轨迹和浏览器目录不随回执提交。
