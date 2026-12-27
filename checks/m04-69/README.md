# M04-07 · 稳定 69 私有游记候选

[基线 69](https://github.com/rrfdth2-sys/WindStars/commit/f9ce431b961a466cb44cfa655973a391966fcc55) 与 [M04-06](https://github.com/rrfdth2-sys/WindStars/commit/97debe97a421b4aa2603a4465ca3a841a817f89f) 的隔离差分。仅供持有原私有输入的集成人在独立目录复核。默认关闭，正式合入和发布 HOLD。仓库不含私有地图、角色资源、浏览器资料、存档或 Web 成品。

## 接口与边界

[来源与回退](stage.json) · [七文件补丁](tour-on-69.patch) · [供体回读](donor.json)

- 先复核 849 个输入、34 个原开关、100 个原 Web 文件。M04 旧宿主的 38 项接口锁中 34 项一致。保留 69 的 `src/main.ts`、`src/game.ts`、`src/cartography/m02-dual-entry.ts` 和 `src/cartography/m02-world-ride.ts`。原预热、角色控制、客车镜头、坐席输入接管及 P0 近区保护仍由 69 负责。
- 原有 A/B 视觉模块和配方逐字节复用。A 校验审定计划，B 通过现有 Forge 编译并核对两处矿壁计划。D 按供体更新三份预览文件，游记只加 guide 和 paths。原有工具仅挂接一个可选构建插件。在 Vite 内存转换阶段向原入口插入视觉、已有菜单、方向提示和渲染后观察。无第二物理循环、碰撞注册、移动指令或调度写入。
- 不引入旧版 `FORGE_COLD_COHORT`、旧构建器或其他分支试验。原生地形、角色、铁路、正式地图及存档模块未改。保留封闭接收端、双挡架和 0–5.8 米 NO-GO，新轨 0 米。B25、G、主分支及已有 PR 未改。未制作或签发安装包。

## 独立重建

使用 Node 24.24、Git 和 69 原依赖。CHECKS57 为原 57.1 校验目录，WORK69 为含 `coach`、`web-coach`、收据和 `recipe.json` 的 69 ON 私有工作目录。M04 为上列 97debe9 检出根，REC 为原核验恢复目录，BUNDLE69 为已核验解包目录。NEW 是与 WORK69 同文件系统的全新私有同级目录。不要修改硬链接。

```sh
umask 077
mkdir "$NEW"
node stage.mjs "$CHECKS57" "$WORK69" "$M04" "$NEW/work"
cmp "$NEW/work/tour-on-69.patch" tour-on-69.patch
node build.mjs "$CHECKS57" "$WORK69" "$NEW/work" "$REC" "$NEW/web-off"
node build.mjs "$CHECKS57" "$WORK69" "$NEW/work" "$REC" "$NEW/web-tour" tour
node launcher.mjs "$BUNDLE69" "$NEW/web-tour" "$NEW/bundle"
node "$NEW/bundle/play.mjs" --verify
```

构建工具清除继承选项，末参数 `tour` 才增加私有构建开关 `WS_M04_69=1`。原 `tools/m02-unified-web.mjs` 执行生产构建。两版均通过 TypeScript、30 项存档隔离、6 项错误入口读取前拒绝及单挂载检查。主相机画质参数不变。

| 模式 | Web 文件 | 总字节 | 与原版同名同内容 | 固定资产 |
| --- | ---: | ---: | ---: | ---: |
| [默认关](off.json) | 100 | 28,063,063 | 100 | 70 |
| [仅此候选开](tour.json) | 101 | 28,181,983 | 78 | 70 |

关闭版的 Web 总摘要和构建收据均与 69 一致。开启版增加 118,920 字节，地图来源收据不变。补丁在独立副本中逆向、正向、再次逆向均逐文件还原。源级回退恢复原 849 项。使用时关闭候选、重新打开原 69 即可，两个启动器分开保存测试资料。

[启动器核验](launcher.json) 复用原 17 项运行组件和原 `Start-WindStars.cmd`。仅为候选修改 Web 摘要、项数和独立资料目录名。必须通过 `play.mjs --high` 的离线入口进入。不要直接打开 HTML、接入真实档案或将私有构建上传。
