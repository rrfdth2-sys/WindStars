# R8-57 · 完整世界预览

最新私有包请用 [57.1 桌面交接](PC-HANDOFF.zh-CN.md)。下文属于加入 M02-49 前的 57 原版联合回执，两次生产清单独立。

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

GitHub 只放合流代码与裁剪后的回执。私有资源、游戏构建、完整轨迹、种子和存档均留在私有环境。回退只需关闭候选，切回原有独立目录。保留正式地图、原 A、B25、G、5.8 m NO-GO 和 1,040.45 m 封闭 Forge，新增轨道 0 m。未改主分支、develop 或 PR 1–6。未安装、签发或测试 Android，未测 RX 7700S、GT Pro 或用户存档。全网权限保持关闭。

## 同版原生回归

第一次综合候选的可复验结果如下。Node 原生驱动实际加载完整 R8、Rapier、真实角色与车辆服务，以模拟 DOM 运行原输入处理。只用空档与隔离的合成 V2，不修改位置或时钟。网页触控、实机与 GPU 性能单列。

| 入口或操作 | 核验结果 |
|---|---|
| [空档](native-spawn.json) | 7,289 步。风语草原，自主飞行两段，中途落地回能，原七级坡道步行进站。全程未触发救援传送 |
| [站外 V2](native-ride.json) | 5,037 步。站外 13.104 m 恢复，站台面板隐藏，步行 14.283 m 后选车。8 个保护键保持原值 |
| 两次的客车 | 原矿车未变。客车原 5 个句柄，空驶 18.73929 m，载客往返 37.47858 m。车内拒收板，窗座落座，窗内→观景→窗内，东端禁止下客，同车返站。起身 40 步无攻击或输入排队。站上踏板拒收，离开约 0.709 m 后两次净空通过，再上原车，最终下车走出站。回读安全保存位置 |
| [空车紧停](native-brake.json) | 第 734 步速度 0.454294，下一步归零，无位移，保持 30 步，车门关闭 |
| [矿车](native-mine.json) | 1,388 步。客车禁用，矿车正常开关。8 个部件，碰撞体 1→9→1，重绑两次，活动 106，未降级 |
| [主动 Q](dash-comparison.json) | 原 R8 与合包从草原同点按 Q。两边都是 lunge，位移 2.831909 m，前 35 步六位小数位置摘要相同，第 99 步落点差 0 |
| [公开半径接口](native-fault.json) / [缓存原型接口](native-raw.json) | 两种只在测试施加的异常均在下次求解前恢复 7,784 个碰撞体，还原后仍保留全量。公开接口先触发 shape-change:setRadius，原型路径触发 query56-player-edit。首版测试曾混用两层原因，已拆开复核 |

**性能 HOLD。** 草原飞行第 45 步、正常 Q 第 36 步均进入 out-of-domain-or-motion。站外步行至召车保持 106，客车开门第 1,379 步进入 dock55-owner，恢复全量。矿车证书首开时没有被客车占用。客车第二节刚体与地板、车顶、墙、座椅、踏板仍需独立安全证明。8192 上限不变。不推算显卡性能。站外上坡仍测得 1 步误攀、21 步离地。

`node check-native.mjs` 逐项核验。按前述步骤完成 survey 后，使用同一 WORK 运行以下命令。对照需要 829 份原 R8 源码，摘要见 [来源](source.json)。

```sh
for lane in brake ride mine spawn dash fault raw
do
  node native.mjs "$lane" "$WORK" "$INPUTS" "$C03" "$REC" "$SEED" "$WORK/$lane"
done
node dash-reference.mjs "$ORIGINAL_R8" "$WORK" "$REC" "$SEED" "$REFERENCE_OUT"
```
