# R8-57 · 完整世界预览

[生产构建](web-coach.json) 与[空档启动](native-survey.json)通过。唯一候选采用 [P0-56](https://github.com/rrfdth2-sys/WindStars/commit/c6e61934069dfb3be57b28180effd37d9bfe5fb6)、[M02-48](https://github.com/rrfdth2-sys/WindStars/commit/3e5097fc8f43ddb9e1676ced600eff539823afa1)、[C03 联合操作](https://github.com/rrfdth2-sys/WindStars/commit/a6d9b67274b53a4d51b7aee5cf97edc41df17426)。另保留所有原版和独立候选。

| 检查 | 实测 |
|---|---|
| 全源码 | 845 份，SHA-256 `71dcc47395b65427456f9c203408846aba61cf77e35541b11c61294cb4a783d8` |
| 单一生产 Web | 97 个文件，28,033,697 字节，清单 SHA-256 `4eaa38c48f4e9bf6215eb569a2e03e99ba4fa635cc853e725a2945f385fa1c13` |
| 原 R8 对照 | 70 个固定资源与整份世界来源逐项相同。TypeScript、30 项存档作用域与 6 项读前拒绝通过 |
| 原生模拟 DOM 首启 | 24 步 / 24 次 Rapier，风语草原出生，距站 322.090 m，站台面板隐藏 |
| 挂载 | 3 条原服务、5 辆车、2 台升降机、2 个挡架，Forge 7,784 个碰撞体，起步活动 106 个，56 查询守卫已装载 |

## 来源与边界

[清单](pinned.json) 固定输入提交、文件、Git blob、29 个开关和私有角色路径。启动前清除环境干扰，使用 R8 原生产入口一次构建。故意传入的旧开关和关停值均被隔离。生产工具内部生成世界与路径参数。保留真实入口 `https://appassets.androidplatform.net/index.html` 和原 V2 只读复制逻辑，未引入 47 的站台出生、localhost 或旧前缀。

在私有 P0-56 副本反查公共 P0-55，按 M02-48 已验配方只提取 47 的车辆服务。核回原客车摘要再应用不相交的五文件查询补丁。M02 最后一次提交只更新文档和测试。C03 的 `joint` 导出保留已有输入归属，验证 11 份顺序差分与反向回退，调整九个文件。客车使用 `.m02-coach-panel`，全部 22 条默认站台选择器均排除它，保留 `.coach-actions`。未叠加其他动作美术、地图或误攀实验。

初版检查器按 55 时代分块名查找矿车模块而报错。实际 56 将其编入 `p0-query56`，帧观察器还有一次读取。现按可达分块与实际安装点各核一次，原产物未改，使用 `--verify-existing` 补验。初版原生驱动引号错误在实跑前修正，未改游戏文件。

## 复验

`node review.mjs` 可离线核对阶段回执。私有重建需 Node 24、Git、本机匹配依赖、已有完整 P0-56 候选、R8 恢复资料、C03 c8c6189 的 host.ts 与 yard.mjs、专用合成种子。以下目录均在所有专项工作树以外，输出须为新目录。也可按清单分别从对应固定提交取文件至 INPUTS，以清单键名保存并核对 blob。

```sh
set -eu
umask 077
node collect.mjs "$REPO" "$INPUTS"
node prepare.mjs "$P056" "$INPUTS" "$REC" "$WORK"
node build.mjs "$WORK" "$REC"
node native.mjs survey "$WORK" "$INPUTS" "$C03" "$REC" "$SEED" "$WORK/survey"
```

GitHub 只放合流代码与裁剪后的回执。私有资源、游戏构建、完整轨迹、种子和存档均留在私有环境。回退只需关闭候选，切回原有独立目录。保留正式地图、原 A、B25、G、5.8 m NO-GO 和 1,040.45 m 封闭 Forge，新增轨道 0 m。未改主分支、develop 或 PR 1–6。未安装、签发或测试 Android，未测 RX 7700S、GT Pro 或用户存档。当前阶段未判定联合版乘降与全网通车。
