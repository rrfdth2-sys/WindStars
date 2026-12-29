# 127K Four Mirror K · 完整世界独立预览

本阶段完成四项组合、构建核验及回退验证。**这项构建检查没有判定游戏内流程通过。** 独立云端 Web 结果另记。没有覆盖原 Four D、上传私有源码树或提交可运行整包。

## 输入和差异

| 位置 | 完整版本 | 核对结果 |
| --- | --- | --- |
| Four D | [63de75b](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab) | 原 857 项，原 Web 清单以 `c1c06468` 开头 |
| [上游组合](../m04-four-triad-20261229/README.zh-CN.md) | [39f0a0d](https://github.com/rrfdth2-sys/WindStars/commit/39f0a0dfe20dc15397b52277fa28e2cfcd41496b) | 镜月湖 27f8b16、湖岸提示 3f21849、最终交通按钮选择器 8b673fd 和合成样式摘要 |
| [坡沿差异](crest.patch)及[对应校验](crest-pin.patch) | [8b673fd](https://github.com/rrfdth2-sys/WindStars/tree/8b673fd4662f97d06b3eaa0137c47b3ca45a8e85/checks/k-four-transfer-20261229) | 仅 `src/game.ts` 和 `tools/m04-69.mjs` 中的单行 game 摘要，均使用原文 |

三项源树为 `e2ba5f071004503e47025010d4596a477268214acf879bd7ed8dffb9a1e07e92`。四项源树为 `5673107994cd51982fa64cfd7daeb3dafd47df4c0b1cbb60e0d9be22f5451ae7`。[构建实值](stage.json)含原始开关、所有新增校验路径、两项前后摘要和两个启动文件的最终标识。已有样式摘要保持原值，未加入可选步行提示样式。重复应用 K 在检查阶段被拒绝，去掉两份 K 差异后 860 个文件逐字节恢复三项，再加 K 后也一致。

### 构建与组件验证

- 原 83 个路径均保留，茶棚入口和 game 更新，新增 3 项镜月湖文件和 CSS，共 87 项，逐一验值。原 57 个开关、生产入口变换及 7 处单次挂载保持一致。原存储代码不变，30 项存储校验及 6 个读取前拒绝通过。TypeScript 无错误，Vite 29 个脚本块均可达。仍有单块大于 500 kB 的警告。
- 原版与新版本分别通过 `node play.mjs --verify`。完整 101 项含 70 项原资源，原 17 个浏览器运行组件不变。Web 清单 `a2026983a823e9bb30962fb1ce716eff692b690c5c15e23a44146146e3d5ac73`。沿用原 `Play-High.cmd` 和本地入口，仅更新启动器校验值、标题和独立 Profile 名。
- [13 项组件验证](components.json)基于新编译页面和本次源文件，含普通提示接管、菜单分派及诊断显隐。组件使用独立对象，不代表真实浏览器点按、系统剪贴板或性能测量。
- [复现与撤回](REPLAY.zh-CN.md)列出编译、输入准备、短测和逆向回退顺序。没有采用 CrestLand、58ac76f 的 C03 四项、0c50f86 的导出改动、任何新增渲染或物理候选。保留原交通联锁、正式地图和画质、0–5.8 米双挡架，新增轨道 0 米。未操作 Windows、Android、签发、主线或 PR。

### 既有证据的适用范围

原版 Four D 的 [18fb2ae 原生两趟](https://github.com/rrfdth2-sys/WindStars/commit/18fb2ae) 和 [8b673fd 生产 Web 同页联程](https://github.com/rrfdth2-sys/WindStars/commit/8b673fd) 均为之前版本。后一项到矿车再次召动和急停，未涵盖第二趟 Web 到站。K 和最终交通样式的独立构建另有 203.187 米步行、18.900 米矿梯、坡顶松杆后直接走出的记录。**底层逐步接地依旧 FAIL**，跳回重落地风险仍在。历史接缝一步离地保留，静态路线不能证明车辆运行期间的动态净空。均不作为这次四项组合的同局证明。桌面本地入口无 Android 桥时，导出仍可能提示“安卓导出尚未就绪”。
