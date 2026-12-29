# 矿道东壁批处理工具

在独立工作区运行。默认输入为 M04-B 原始铜矿东壁，保留原岩层几何、原坐标与原有通行联锁。输出是两个可编辑的同址局部样板。操作与共享网格注意事项见 [GUIDE.md](GUIDE.md)。

## 依赖与环境变量

所有输入都使用授权的现有只读副本和现有依赖，本目录不提供角色、地图或外部模型。以下为已验环境。请设置绝对路径。

| 名称 | 输入 |
| --- | --- |
| WS_FOUR | 63de75b59f15aaf1cebbc80daa60313360e010ab 的 Four/coach 快照，含 857 个受核验文件以及预装 node_modules，包括 vite、three、Rapier 和 @napi-rs/canvas |
| WS_FIELD | field-habitat-v1/districts.json 原世界数据 |
| WS_STUDIO | 7af70d50a5335db3a90c691e0fb26a9b685c16b4 的 Studio 工作树，含原 studio.html 及预装 Vite 和 Playwright |
| WS_WEB | 此 Four 私有 Web 资源目录，含原 scenery.glb、pavilion.glb 与 pavilion-far.glb |
| WS_MINE_TEMPLATE | 已核验的 WindStars-M04B-Dry-Mine.blend |
| WS_CHROMIUM | 现成无头 Chromium 可执行文件，已验版本 158.0.8127.0 |
| WS_NODE、WS_BLENDER | 可选，默认 node 和 blender，已验 Node 24.24.0 和 Blender 4.3.2 |

Python 3.11 或更新版本，保留断言。工具拒绝覆盖任务目录、输出包或输入文件。Studio 的编辑器与场景模块逐字节对齐 Four。两个版本的编译器对两份本地工程分别验算，结果一致。请勿直接用全图数据替代局部测绘工程。

## 新建一次批处理

在已有的私有工作目录下指定全新名称。预设见 [tools/seeds.json](tools/seeds.json)。可用 --config 传入同结构文件，每批 1 到 4 项，name 使用不同的 2 至 24 位小写字母、数字或短横线，以字母开头。种子为互不重复的 1 到 2147483647 整数，密度限于 0.58 至 1.1。超出实测组合时仍须通过逐项验收。

```sh
python3 -B tools/batch.py --job "$PRIVATE/copper-run" --output "$PRIVATE/copper-review.zip" --stills
```

依次核对输入、运行原生 G04 与 M04-B、导入和下载 Studio 工程、按真实岩面解析支撑、创建 Blender 文件、用新进程重开核对、选做静帧并打包。只打包已有验收成果时增加 --package-only。工具确认各阶段的种子、密度、配方、工程、装配和 Blender 哈希一致，随后回读压缩包。

Linux 下 Chromium 测试由 tools/serial.py 独占 /tmp/windstars-render-serial.lock。仅在外层已经持有这把锁的子进程可传 WS_RENDER_SERIAL_HELD=1，以免重复加锁。遇到占用或内存不足会停止测试，不终止任何其他应用。Blender 离线单线程，两个原生 CLI 运行在独立工作目录。

## 验收边界

工坊原生项目存储测绘信息。挂灯、木架与晶簇由 M04-B 和原 fitMine 视觉构件装配，另带匹配的配方与数据。保留 KayKit 火把与矿块的待审状态，未另行替换。岩面嵌色的 3 毫米偏置单独检查。通行带高 2.23 米。静态承托与高程通过不能代替游戏试走。

未修改已冻结的原图、轨道、车辆、角色、存档、安装包和正式分支。无新轨、无新增游戏灯光或碰撞。美术签核为 HOLD，正式游戏试走与 Android 真机为 NOT RUN。仓库只包含工具和脱敏验收数据。

## 可选测绘视口

仅在锁可用时才可尝试 --check-view。此处为独立实验插件，未改动原 Studio 文件。插件按原生区域摘要匹配 L-1，显式切换近景或远景后显示本地三维装配，返回测绘时恢复参考视图。两次排队未取得共同渲染锁，该可选检查暂列 HOLD，未纳入原生入口通过统计。

可先执行 `WS_JOB="$PRIVATE/copper-run" node tools/view-unit.mjs`。该命令只取已生成的装配与原生编译结果，用真实 Three.js 实例和模拟的控件、绘制回调核对层级切换、标签与相机恢复、资源回收和摘要匹配。需要原工作目录及 WS_STUDIO。未启动浏览器、WebGL 或 Studio 页面，不能据此判断帧率或 GPU 渲染结果。

## 独立的 Blender 顶点回传测试

[风梢草操作说明](GRASS.md) 与 [回读记录](checks/grass.json) 给出实际 E10-B 候选登记、按 ID 导出、原生预制组重新放置及独立 Blender 重开流程。该试验使用单独的 CC0 短草，未将矿壁或游戏内其他素材重新登记。

## 仅待审预览

[风梢草 Studio 操作指南](CANDIDATE.md) 介绍独立 V2 开发入口、两份林径工程的保存与重开、版本快照和正式发布边界。开发入口使用专用参数，原 Studio 正常启动时不加载这些脚本。
