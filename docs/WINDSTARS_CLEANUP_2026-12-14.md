# WindStars 本地资源清理与续跑 · 2026-12-14（UTC+8）

## 清理结果

同一工作盘紧邻清理前后实测。单位 GB 采用十进制。

| 项目 | 实际容量 |
| --- | ---: |
| 清理前可用 | 4,582,707,200 B（4.58 GB） |
| 清理后可用 | 7,386,480,640 B（7.39 GB） |
| 净释放 | 2,803,773,440 B（2.80 GB） |
| 11 套旧验收中的重复 npm 安装与可再生 Vite 缓存 | 2,459,709,440 B（2.46 GB） |
| 3 套与保留副本逐文件字节相同的 E10-B 重跑缓存 | 344,064,000 B（0.344 GB） |

盘点中最大几类目录（不与上面的已释放量相加）：旧地下验收约 2.85 GB、E10-B 工作目录约 2.39 GB、旧集成工程约 1.63 GB、安卓验收/构建约 1.56 GB、E09 缓存约 1.02 GB。以上各含原始文件、工作树或证据，不按目录整体删除。

删除前分别验证：目录在工作盘且非软链接；工程目录没有指向删除目录的软链接，抽查未发现当前源码依赖对应目录；旧验收依赖按完整非 Vite 文件对照、保留一套实际可用的完全相同安装，仅允许 Vite 可再生缓存变化；三个模型重跑缓存连清单与依赖全部逐文件一致。没有删除整个仓库、Git 分支或证据目录。无法确认等价的工作树、候选素材、原包、媒体、旧构建证据、浏览器及系统缓存一律保留；独有价值 **UNKNOWN**。未发现可清理目录中有不可再生文件。快照之外是否有孤立文件 **UNKNOWN**。

当前快照未找到 B20/B21 APK 或 ZIP（文件名搜索），没有报告删除或释放其容量；本地版本禁用和 B22 起点已核对。未删除用户文件库任何资源、签名材料或存档。未强杀进程：独立开发工作保留，未发现需要终止的确认残留。

## 保留与恢复方式

- B22 已交付 APK SHA-256 `16186e9efc4a49c3e3473a98976c500ae94ba75df8c42044c4b5c08ac2b97809` 再次核验；不重复发布，保留签名连续性。旧 S3-E 未提交成果的单独备份通过 ZIP CRC；与远端验证版字节不同，不能判定等价，不合入也不删除。
- E10-B 正式 83 款；Castle 76、Bridging 5 为独立技术入库。素材来源、许可、原包哈希和 E10 处理复现分别见 [Castle](https://github.com/rrfdth2-sys/WindStars/blob/5852c71212ce1f4f36a9f6dfdb8125ee955e9a87/docs/E10B_M31_CASTLE_COMPLETION.md) 与 [Bridging](https://github.com/rrfdth2-sys/WindStars/blob/19b48e68128bb20bddab4640831a1856115f6ef4/docs/E10B_BRIDGING_STRUCTURAL_INTAKE.md)。保留原档、标准化库和 CAS，未正式准入不作为删除依据。
- 依赖按兼容锁定版本保留一份可重用的安装，活跃工作树仍使用清理前的兼容依赖，旧重跑用其保留对照或锁文件恢复；不要通过共享缓存写入工作树的独有变更。资产继续使用现有 E10-B 哈希对象缓存和增量导入，原包只读，按选中模型解包/渲染，项目保留独立输出；优先浅取必要 HEAD，关键回执随 Git/总账而不是只放临时目录。没有另建新工具系统。
- 清理后检查：四条活跃工作线均能解析锁定 Three、Rapier、Vite 和 Playwright；Chromium / Blender / Python / Node 可运行；P1 TypeScript 检查、P4 五项设计检查通过。全量构建、全库重导、安卓真机 **NOT RUN**。

## 继续开发的真实断点

- **P1** [左侧装卸台 `4101c4b`](https://github.com/rrfdth2-sys/WindStars/blob/4101c4bb8695b81c374c822f0dabd5f7ccf9c519/docs/PRISM_LOADING_BAY_RECOVERY.md)：用既有的两根落地柱承托斜撑，台面及右侧顶撑保留；496 处台底、旧地面/高处测试通过，真实试走 3,723 步及重载通过。下一门禁为结合矿区既有场景回归与玩家美术评审；未合并或打包。
- **P2** [木阶接缝 `31ecee8`](https://github.com/rrfdth2-sys/WindStars/blob/31ecee8964f8c71ccff9487a822fefa3e1334fd4/docs/E10B_BRIDGING_STAIR_JOIN.md)：410/410 接缝有支撑，中心和 ±0.62 m 双向通过，±0.82 m 有离地、抬脚异常，继续扣留；下一项是可见实体护边的近边及斜入复验。未重导或改正式准入。
- **P3** [山体试片 `8cd2643`](https://github.com/rrfdth2-sys/WindStars/blob/8cd26432ff807129799dd7992406969b51a56a9a/docs/MOUNTAIN_P3_RECOVERY.md)：横坡压到 0.055m，独立室外阶梯和贴壁栈道在真实游戏双向试走通过；不是正式山体或真实岩壁落位。同 XZ 的 12m 两层洞道仍只能有一层有效，下一项隔离验证多高度区间，不将官方洞道提前改造。旧 6,591 步证据保留。
- **P4** [设计门禁 `acc4aac`](https://github.com/rrfdth2-sys/WindStars/blob/acc4aac5b585a4573511f2717ea88a501f024c20/docs/G07_RECOVERY_GATES.md) 与 [西矿轨负测 `9e4ac28`](https://github.com/rrfdth2-sys/WindStars/blob/9e4ac28bb3abf0803aeecffa11f6caed86bb2380/docs/G07_WEST_INTERFACE_GUARD.md)：预算修正 7/9；B22 西矿轨现场跑了 1,041 步，东侧岩墙不通，西侧通的是既有支廊，不是新接驳。下一项为检查可保持旧锚点及 6.5m 岩层隔离的新线型，其他新接驳 **NOT RUN**。原四点 3,822 步/100 点及 G07 v2.3 原件均保留。

本轮没有改主线、正式山体或发行版本，无需用户介入。
