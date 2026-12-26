# R8-57.1 桌面私有包

单一生产版本。在 [57 的实际联合结果](https://github.com/rrfdth2-sys/WindStars/commit/1721f7ee1776c265394e8f72b60ab42722b830e7)之后，仅加入 [M02-49](https://github.com/rrfdth2-sys/WindStars/commit/5b7086fc695a6cd5f1036d8f3a252e0368b41948) 的 12 行客车按钮焦点处理。该提交直接接续 3e5097f。先验 C03 joint，再检查正向、反向和重新应用。285 份 src 的摘要从 46ab1a75 变为 2916a025。唯一改变是 `src/cartography/m02-coach-service.local.ts`。没有坡道动作实验、额外地图或美术替换。

| 核验对象 | 值 |
|---|---|
| [私有包](package-proof.json) | `WindStars-R8-57.1-Web.zip`，17,783,629 字节，120 项 |
| ZIP SHA-256 | `b02bca263fcd44fd023191e5b87bcbbf15ad9ff9498bdd2c5c2a056366116dfc` |
| 源码摘要 | 845 份，`83ab8ce0e2baeba8e9354da1c91fc58e047a38ee39cafa93eb9aee9488ba7061` |
| 生产 Web | 97 份，28,034,021 字节，原 70 份固定资源完全一致 |
| [逐文件清单](web.manifest.json) SHA-256 | `115666963551236a7ffcf549cc7da03f54802e892ca47fbf45fcd213817fca9a` |
| 原始生产回执 SHA-256 | `5cdc15a86e5c01d3cddd6b509f389d2a909d53f364679e5567cb606b70be348c` |
| 生产构建说明 SHA-256 | `79c5de845902ce355d674e2a62caa7b594d4c0a3246811df7e522c13a1b43d00` |

只交给用户本人。解压后用 [Windows 入口](Start-WindStars.cmd) 或 `node play.mjs --high`，首次通过游戏设置开启高画质，后续沿用个人设置。需要安装 Node 22 或 24 与 Edge 或 Chrome。使用专属浏览器资料目录，禁止复用真实存档做回归。按 [试玩说明](START-HERE.txt) 进站和乘车。桌面版无原生安装版本、导出和拍照保存功能。另有三份元数据放在 web 同级目录，未写入游戏文件。

## 同机 RX 7700S 实测交接

1. 核对压缩包大小与 SHA-256。完整解压后在 `WindStars-R8-57.1` 目录运行 `node play.mjs --verify`，会遍历全量游戏与本地启动组件。可直接对 `web.manifest.json` 求 SHA-256，按名称、大小、摘要逐项核对 `web/`。另有原始 `web.receipt.json` 与构建说明 `web.json`。
2. 对照测试只指向同一 `web/`，使用隔离浏览器拦截原入口 `https://appassets.androidplatform.net/index.html`，关闭服务工作线程。保持合成档、八键隔离和 `windstars.u01-g-m02-unified-copy-v2.`。原始空档必须从风语草原开始。勿用 localhost 或旧 47 站台出生。
3. 对比 [既有 49 的硬件口径](https://github.com/rrfdth2-sys/WindStars/blob/66a72f7554bc6ae1f01c19da995597f6f3260c33/checks/p0-local-20261224/49-rx7700s-20261226/README.zh-CN.md)时单列 Q1 1280×720、DPR 1、固定倍率和相同场景。试玩入口默认高档属于另一组。记录实际显卡、画布、服务、`__p0SealedRead`、`__p0Query56`、`__p0Dock55` 和回退原因。飞行、主动 Q 与客车开门后的全量回退须单列。禁止用矿车门证书替代客车证书。
4. 软件 Chromium 已从解压内容在离线上下文进入高档正常世界，地表出生时三条服务、五辆车、两个升降机、双挡架及 7,784 个 Forge 碰撞体均在，活动 106。PC、手机与净帧率等待对应实测。未发布网站，未签发 Android，未改正式地图、5.8 米禁入挡架或封闭区权限。新轨 0 米。
