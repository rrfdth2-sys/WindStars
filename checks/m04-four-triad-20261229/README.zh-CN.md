# Four D · 镜月湖与交通提示三项组合

**可作为下一次私测的构建输入。组合版游戏内验证 NOT RUN。** 从 [63de75b](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab) 恢复的干净 Four D 开始。只使用下表中的三份功能差异。构建器额外更新一行合成后的 CSS 摘要。只读保留原包，本目录没有可运行整包、用户档或私有源码树。

| 项目 | 精确输入 | 作用 |
| --- | --- | --- |
| A | [27f8b16](https://github.com/rrfdth2-sys/WindStars/tree/27f8b162a3f680c775b34cb618b6b55fc5cbbb8a/checks/m04-mirror-four-20261229) · [mirror.patch](mirror.patch) | 双鲤活动和视觉，复用茶棚入口 |
| B | [3f21849](https://github.com/rrfdth2-sys/WindStars/tree/3f21849854d31a52ba3066e50abc96fc8e99fbe2/checks/m04-mirror-red-20261229) · [lake-notice.patch](lake-notice.patch) | 依赖 A。湖岸消息标记、三段响应式规则及校验 |
| C | [8b673fd](https://github.com/rrfdth2-sys/WindStars/tree/8b673fd4662f97d06b3eaa0137c47b3ca45a8e85/checks/k-four-transfer-20261229) · [coach-toast.patch](coach-toast.patch) | 仅最终版的四处选择器替换，不叠初版 |
| H | [bind-style.patch](bind-style.patch) | 仅 B 与 C 并存时应用，更新一行 `tools/m04-69.mjs` 摘要 |

[输入 Git 对象](upstream.json)和[各阶段整树摘要](reversal.json)可核对补丁身份。C 的 Git 对象为 `94f8ea6ca9081e9fad0ea55741bf773026f648e9`，SHA-256 为 `e4c2ce4fdfa7d4294484fafd4904a05dcea4c2e93d252359f412d38598c0aff9`。同名旧文件不适用。未加入坡顶、其他铁路、角色、渲染或性能候选。原有私测选项随 Four 保留，未改联锁、双挡架、0–5.8 米禁行段、物理、存储代码或画质。新增轨道 0 米，活动未新增碰撞和实时点光源。未发布、签发、创建 PR 或合并。

## 原文重叠和回退

B 在 `src/style.css` 插入湖岸规则。C 修改其后原有的四个诊断布局选择器。两者可直接按原文应用。B 已将样式加入文件校验，组合后唯一失配路径为 `src/style.css`。H 将其摘要从 `9524ca7f…` 改为 `a0ba8930…`，没有绕过检查。原 83 个路径全部保留，82 个原摘要不变，茶棚入口摘要随 A 更新，另加 3 个镜月湖文件和样式，共 87 项。

| 希望保留的内容 | 从 ABC 完整组合开始依次反向应用 |
| --- | --- |
| 镜月湖及提示 AB | H、C |
| 镜月湖及交通样式 AC | H、B |
| 仅交通样式 C | H、B、A |
| 原版 Four D | H、C、B、A |

每一步在隔离副本中执行 `git apply --no-index --reverse --check` 后再去掉 `--check` 执行。H 和对应的 B 或 C 一起撤销，中间状态不用于构建。A 是 B 的依赖，移除 A 前须撤销 B。三种合法加载顺序 ABC、ACB、CAB 的最终源树完全相同，三次完整回退都逐字节恢复原 857 文件。重复应用 C、带着 B 先删除 A 均在检查阶段被拒绝。

## 构建与入口

- [编译与入口记录](audit.json)覆盖 TypeScript、Vite production、57 个有效开关、7 处各挂载一次、29 个可达脚本块、30 项存储范围检查及 6 项读取前拒绝。原始与组合入口均经 `node play.mjs --verify` 检查 101 项。保留原 70 份固定资源及 17 份运行组件。体积超过 500 kB 的脚本块仍有 Vite 警告，未调整打包策略。
- 组合源树 SHA-256 为 `e2ba5f071004503e47025010d4596a477268214acf879bd7ed8dffb9a1e07e92`。组合 Web 清单为 `de588435c3fb7df6c1aba94cc5b4010307407f9082affb439e2bd97371fcbf76`。隔离的启动器副本仅替换清单和资料目录名。
- [与朱鲤版对照](comparison.json)中 85 项同名且同字节。CSS 增加 436 字节。14 个脚本块改名，反向替换生成的资源文件名后，29 个脚本块及 HTML 逐字节一致。去除三段合计 747 字节的湖岸规则后，CSS 与 C 单项的编译产物一致。
- B 使用原 `#toast` 和 2900 毫秒计时器，每次湖岸消息只保留一个子节点。普通消息用原 `textContent` 替换并清除标记。C 只在对应面板条件下作用于诊断工具条。原入口的 `walk.css` 仍只内联一次，未重复追加。普通站前面板只扩展隐藏按钮的匹配范围，紧凑布局仍限定原测速面板、客车或潮汐矿车，横屏高度不超过 520 像素。
- [组件记录](components.json)用 Node 隔离对象核对 13 项，包括原提示函数、地图回调分派、设置开关、性能记录的开始与取消、复制回退及再次隐藏。另复验 [25 项活动组件约定](contracts.json)与 [7 项提示及地形检查](ui-check.json)。地图绘制、真实系统剪贴板、采集帧率和用户存档读写均未测试。

## 静态布局对照

[矩形核对](rectangles.json)使用上游真实读数，组合页面没有重新采帧。旧帧不透明度为 0 时只比较几何。湖岸 12 个记录对照性能按钮、地图、导航文字及摇杆，矩形没有相交。交通 20 个记录含 38 次可用控件读数，诊断按钮与所列可用控件没有相交，原地图、设置及性能按钮命中读数均为真。

| 既有记录 | 结论与边界 |
| --- | --- |
| 湖岸 992×600、844×390、667×375、568×320 | 提示框与性能按钮垂直间距分别为 24、11.812、14.5、9 像素 |
| 站前 740×360、844×390、640×360 | C 初版站前隐藏复制按钮仍占 76×46，最终版为 0×0，无命中 |
| 客车及矿车 | 初版与最终版在客车和潮汐车条件下选择器等效。初版只引用对应状态的记录，站前改用最终版。客车三条可见公告与诊断按钮相距至少 21.39 像素 |
| 普通步行公告 | 992×600 的“已设置导航 · 蕨林东口”框仍与性能按钮相交，交叠 4691.88 平方像素。该帧目标不透明度为 1，实测为 0，仅判断矩形 |

渲染锁非阻塞获取返回 73，未等待或另启浏览器。**组合 Web 游戏内点击、实际行车、双鲤重跑、组合截图、真实硬件及 Android 均为 NOT RUN。** 此处不能替代同一版本的端到端验证。后续可在空闲窗口短验地图、设置、诊断、普通消息接管及站前切换，无需重跑两条长路线。

### 独立可选试样，未装入 ABC

[仅调整普通文字的顶边](optional/idle-gap.css)，限定宽度至少 640、高度 360–832 像素的横屏，步行诊断按钮可见且报告收起时生效。排除交通面板、湖岸标记、有子节点的公告、镜头、隐藏界面和打开的对话框。无 JavaScript 改动。独立副本只增加 505 字节 HTML，移除该样式可还原原文。[独立入口检查与推算](optional/optional.json)仅证明编译、清单及基于旧按钮矩形的预计 9 像素间距。未运行浏览器，长文本、刘海和短屏下方遮挡未验。不要将该试样计入组合清单。

## 复现

仓库内可直接运行 `python3 -B verify.py` 校验证据。构建须使用[原 Four 恢复材料](../k-127-four-20261228/README.zh-CN.md)及 [A 的复现说明](https://github.com/rrfdth2-sys/WindStars/blob/27f8b162a3f680c775b34cb618b6b55fc5cbbb8a/checks/m04-mirror-four-20261229/REPLAY.zh-CN.md)中同名原输入。Node 24.24.0 和依赖版本见 audit.json。FOUR 含 coach、flags.json 与 source.json。ENTRY 为原 Four 启动目录。A_DIR、B_DIR、C_DIR 指向表中各提交对应的 checks 子目录。AB_ENTRY 只用于比对，为 3f21849 的私有 runner。HERE 是本目录。所有变量使用绝对路径。OUT 和独立的 OPTIONAL_OUT 为尚未创建的同盘私有目录，固定文件以硬链接只读复用，切勿原地改写。

```sh
umask 077
python3 -B "$HERE/assemble.py" "$FOUR" "$OUT"
python3 -B "$HERE/build.py" "$FOUR" "$ENTRY" "$PUBLIC70" "$INPUTS" "$OBSERVER" "$WALK_CSS" "$OUT"
python3 -B "$HERE/compare.py" "$OUT" "$ENTRY" "$AB_ENTRY"
node "$A_DIR/geometry.cjs" "$OUT" "$INPUTS"
node "$B_DIR/ui-check.cjs" "$OUT" "$A_DIR"
node "$HERE/components.cjs" "$OUT"
python3 -B "$HERE/rectangles.py" "$OUT" "$B_DIR" "$C_DIR"
```

可选试样只在另行执行 `python3 -B "$HERE/optional/check.py" "$OUT" "$OPTIONAL_OUT"` 时产生。撤销时直接改用 OUT 下的 runner，或回到原版 ENTRY。所有私有目录留在本地。
