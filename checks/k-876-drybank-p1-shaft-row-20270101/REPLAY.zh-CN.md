# 独立 UI 候选与复核办法

这次只改矿车面板上两个岔道键出现时的排列。原生 P1 的动作栏会居中，岔道键原来加进同一排后把前后按钮推向左侧。补丁让原动作排靠底，利用一条不接收输入的空 flex 换行项把两个岔道键排在上方。隐藏岔道键时不产生换行项。其余车辆没有这两个 data-m02-shaft 元素。没有延时吞键、屏蔽手指或改变任何游戏回调。

## 版本与回退

* 仅供隔离验收，默认不启用。原 P1 的 Play-Desktop.cmd、desktop.mjs 和原档案保留。检查的是独立目录里的 row.mjs，用户收到的包未改。
* 源码输入为已授权的 DryBank 876，先应用 1562f6b 的 checks/k-876-drybank-desktop-preview-20270101/preview.patch，验证树摘要与原 P1 相符。shaft-row.patch 单独应用一次即可，全树仅 src/style.css 有变化。verify_source.py 对同一份文件反向应用补丁并比对全树摘要。
* 实测 Web 直接沿用原发布物。build-row.mjs 在另一空路径中复用已校验的 124 个只读输入文件，另建独立候选入口和增量，沿用原流程在内存还原 101 个文件，只向原 CSS 末尾加入换行及 shaft-row.css 原字节。原 CSS 文件名保留以免改动 HTML 引用。没有重编 JS 或更改原游戏逻辑，候选使用独立 Profile，所有游戏脚本、原 70 项素材和另外 100 个 Web 文件不变。build.json 提供实际摘要。这里没有声称重新跑过全量源码构建。
* 回退时直接使用原入口。源码树用 `git apply -R shaft-row.patch`。仅在对应基线使用。不要在旧运行目录内生成候选或向任何运行文件写入数据。构建器同卷硬链接原文件以避免复制大包，输出路径必须全新。

## 一次性复核

原 P1 运行目录仅包含原 web、runtime、play.mjs、Play-High.cmd 和 4 个 P1 新增文件。无玩家目录。DRY 为原私有 DryBank 包，DELTA 为 P1 增量，PROOF 含原 preview.patch。需要相同 Chromium、Node.js 24 及 Python 3.11 或更新版本。以下操作仅用于用户授权的隔离 QA 环境。

```sh
python3 -B verify_source.py "$DRY" "$DELTA" "$ORIG" "$PROOF" "$CHROMIUM" | cmp - source.json
node build-row.mjs "$ORIG" "$PILOT" | cmp - build.json
python3 -B dom-run.py "$NEW_DOM" "$CHROMIUM" "$PILOT"
mkdir -m700 "$NEW_GAME"
cp identity.json build.json "$NEW_GAME/"
python3 -B game-run.py "$NEW_GAME" "$CHROMIUM" "$PILOT"
```

两个运行器分别只尝试一次非阻塞锁。原始日志需留在每次的新目录，不能替换已交付的证据。

## 两类证据

1. dom.mjs 从实际发布资源取得面板原模板、原按钮文案、原 HTML 与原 CSS，去掉游戏脚本后创建隔离页面。仅重现按键捕获、松手、显隐和菜单示意。按钮变化由夹具指定，触摸来自真实 Chromium 输入系统。每次在原触点按下和松开，不移动手指。该对照可证明浏览器的目标、布局和多指差异，不能证明车辆运动、拨道成功或真实菜单逻辑。
2. signal.mjs 运行完整高档 Web。只在开局用一次地图从草原接近 L-2 潮汐廊站。随后点击原“上车”，前进到原信号，保持原位松手，检查停靠面板有无误开，再用新的触摸分别尝试原控件。计数、显示位置、指针和许可均由被动观察者记录，无预填进度或注入车辆与物理状态。多指和取消事件仅由 DOM 对照覆盖。

原版已在 2a0fa51c4e8dd87d78e106c0d3fa53e42b4aa6ee 的 checks/k-876-drybank-p1-lift-20270101/probe.jsonl.xz 记录第 554 步的额外停靠点击。首局在点击后结束，未观察后续菜单。该实录仅作历史对照，不拼入候选会话。
