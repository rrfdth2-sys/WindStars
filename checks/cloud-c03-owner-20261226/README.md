# C03 控制源码移交 · P0-56 / M02-48

供唯一合流负责人在私有候选上使用。基于 [4930ce4](https://github.com/rrfdth2-sys/WindStars/commit/4930ce4f4e72a263efb2a665a0da37794b16519c) 的 [11 份原差分及哈希](../cloud-c03-timing-20261226/anchor.json)。[补丁](overlay.patch) 28,410 字节，[来源与目标清单](manifest.json) 锁定源码树、入口、Vite 配置和补丁。[实测回执](receipt.json) 覆盖源码、类型及冲突停止。合流 Web、原生乘车和战斗、Android、签发均 **NOT RUN**。整体验收仍为 HOLD。

## 使用

保留本分支已有的四个 C03 检查目录。需要 Node 24 和 Git。先从原 M02-48 客车候选（P0-55 宿主）在空目录准备 P0-56 的五文件查询差分。已有同摘要的合流候选可直接从 `check` 开始。不要叠加 P0-55、47 演示入口、46 标牌实验或美术缓冲。脚本不改输入目录。

```sh
set -eu
umask 077
: "${COACH:?原 M02-48 客车目录}" "${Q56:?P0-56 的 query56.patch 绝对路径}"
C="$PWD/checks/cloud-c03-owner-20261226"
T=$(mktemp -d)
printf '%s  %s\n' d2a6769dbcc568bfb8ac82a7d6e9226dd268b5b655693eb59dab277ef7ebe44e "$Q56" | sha256sum -c -
mkdir "$T/host"
cp -R "$COACH/src" "$T/host/src"
cp "$COACH/vite.m02-world.config.ts" "$T/host/"
git -C "$T/host" apply --check --whitespace=error-all "$Q56"
git -C "$T/host" apply --whitespace=error-all "$Q56"
profile=joint
node "$C/control.mjs" check "$profile" "$T/host"
node "$C/control.mjs" apply "$profile" "$T/host" "$T/with-control"
node "$C/control.mjs" rollback "$profile" "$T/with-control" "$T/restored"
diff -qr "$T/host" "$T/restored"
```

如果 `COACH` 是已带触摸适配的 M02-48 目录，使用 `profile=jointTouch`。两条路径会生成相同源码。保留导出目录的 `c03-origin.json`，它决定回退时是否保留客车样式。只将导出的 `src/` 交给同源的私有构建流程，沿用宿主 Vite 配置、入口与开关。导出目录不包含资源、构建依赖或玩家数据。原宿主始终可直接切回。

|profile|输入|输入归属|客车隔离|变更文件数|
|---|---|---|---|---:|
|joint|M02-48 原客车 + query56|保留|补入|9|
|jointTouch|M02-48 触摸客车 + query56|保留|保留|7|
|m0248 / m0248Touch|以上两种客车，未叠加 query56|保留|补入 / 保留|9 / 7|
|p056 / clean|独立 P0-56 / 干净 R8|补一次|原站台 CSS|8|

## 差分边界与停止条件

1. 源序列为 `input-ownership → short-walk → pose-cost → camera-elapsed → foot-transfer → charge-feedback → blade-trace → release-ownership → charge-turn → touch-layout → timing`。M02-48 已有第一步，Git blob 为 `7bee0a53616a2d83f978a025304ed5a3ad279fa5`。按序复验时在临时文件上反向再正向核对这一步。第八步处理松手队列，仍需保留。最后一步只涉及 game.ts 与 animation/motion.ts。
2. `overlay.patch` 按原客车起点压成一份。客车 main.ts 只改镜头时间步与蓄力显示，保留大世界启动、V2 复制、车厢视角、P0 挂载与 Service Worker。复用 M02-48 的 touch.mjs 结果，客车服务仅加 `m02-coach-panel` 类，22 条站台选择器均排除它。`.coach-actions`、车辆和联锁逻辑不改。已有适配时同时跳过服务和 CSS。无客车时使用原输入差分及原站台 CSS。不要把原 C03 的 main.ts 或 style.css 整文件覆盖到客车候选。
3. 使用 [control.mjs](control.mjs) 执行。它先核对清单、原补丁、完整 src 与 Vite 配置，在临时目录验证压缩补丁、反向恢复和 11 步独立重放逐字节一致，再导出到新目录。来源不符、重复应用、文件漂移、反向来源错误、目标已存在均停止。不要忽略冲突、拼接半份布局或强制套用。若宿主继续演进，先重新确认差分边界并更新指纹。
4. `before/after` 为 src 相对路径和内容 SHA-256 的有序二元组数组，紧凑 JSON 再取 SHA-256。合流前 `joint` 为 `4230b4d5…`，`jointTouch` 为 `c1efc793…`。合流后 285 份 src 均为 `46ab1a752fe39cc9586989b32becaa3acfaeeca94dd2f64ed07d2edc0c0bb907`。按 P0/M02 全源码口径，用原宿主其余文件拼合计算 845 份为 `71dcc47395b65427456f9c203408846aba61cf77e35541b11c61294cb4a783d8`。清单的 `full` 记录各起点全源码摘要，日常导出只需 src 和 Vite 配置。

## 复核

[verify.mjs](verify.mjs) 接受四个完整只读源码起点及查询补丁，借用 M02 本地依赖。以下命令不会运行游戏或浏览器。首次单独类型检查因临时目录缺少两份 studio 引用的布局 JSON 失败，补上原 checks 只读引用后通过。脚本已包含该引用。

```sh
node "$C/verify.mjs" "$CLEAN" "$P056" "$M0248" "$M0248_TOUCH" "$Q56" > "$T/check.json"
cmp "$T/check.json" "$C/receipt.json"
```

本次核对六种起点、两种合流回退、十项拒绝、TypeScript 严格检查和 CSS 静态解析。既有 53/53、24/24 与触摸数据见[原 C03 回执](../cloud-c03-timing-20261226/README.md)，不能替代合流后实测。保留既有空连与短移 HOLD。未调整物理、伤害、正式地图、挡架或新轨，未更改 B25、原 G、Android 或签发。
