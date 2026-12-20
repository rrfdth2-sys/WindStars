# 溪风村 · F04g 本地试走入口（开发分支，非发行包）

沿用 F04f adf3c8663bbaca09d038dd6e9cf3e7a867a08717 的游戏运行源码：B24 + F03 湿地与实桥 + B07 两户 + G6b 试验小田 / G9 解码。B10 相机、家具和灌溉不在这里。无需在控制台注入地图或坐标。启动器只准备一次会话快照，仍由原游戏启动、流式加载、物理、地图和存档处理。

## 离线输入

仅在独立工作树、可信的本机账户中使用。Node 24.24，按仓库锁文件准备依赖；B24 的七份运行资源按 checks/v01-f/runtime-assets.sha256 核对。另需两份已授权、未公开的目录，不能拿网上同名模型替代：

- PRIVATE_V01B_DIR：B07 的 v01b-private 缓存，四份 LOD0 / 碰撞 GLB，参照 studio/forge/rustic-probe.json。
- PRIVATE_V01G_CACHE：G6b 的 v01g 缓存，含 batches/garden、objects、textures。只用 garden-layout.json 绑定的一批 14 个实例，不读其它批次。
- 38 件输入共 767,702 B。逐文件路径、字节数和 SHA-256 由暂存脚本生成在忽略目录，清单 SHA-256 为 75ba009a823151f282af85f02a1ebdf29d5337dc874b6bdc53904e3e1164abc6。缺件、摘要变化、已有文件内容冲突时停止，不能关闭检查、打包或改用占位物。试走文件和素材不提交，不上传，不开局域网或外网端口。

## 复现步骤

在该分支的全新隔离工作目录、预先设置两个输入目录变量后运行：

```sh
set -eu
sha256sum -c checks/v01-f/runtime-assets.sha256
mkdir -p .studio-build/prism
node tests/prism-support-candidate.mjs studio/examples/prism-b19-base-project.json .studio-build/prism/loading-bay.json loading
node tools/forge.mjs generate .studio-build/prism/loading-bay.json .studio-build/production-probe
V01_OUTPUT=.studio-build/f/roads V01_RECIPE=studio/examples/creekwind-s4.json node tests/v01-e-layout.mjs
node tests/v01-f-stage-private.mjs "$PRIVATE_V01B_DIR" "$PRIVATE_V01G_CACHE"
node tests/v01-f-local.mjs
npm run studio -- --port 5278 --strictPort
```

只在本机浏览器全新、无其他扩展包的临时配置中打开。用 Vite 打印的 http://127.0.0.1:5278 加上倒数第二条命令打印的完整路径，直接粘贴到独立新标签页地址栏。不要使用带 opener 的窗口、内嵌框架或直接打开文件。若有旧试走、存档、备份或回滚标记，入口拒绝启动并保留内容，不要清空已有存档。进入后可用原触摸摇杆、移动按键和交互键；停止时关闭自己的试走窗口、在终端按 Ctrl+C。该预览不是正式升级，不能将站在新区的进度导入正式包。

从旧区 (240,132) 向东过 X=248，在西路口 (296,113) 向北可达第一户门前 (303,94)。退回路口，走北侧主路至 (315,94) 再向南到第二户 (322,106)。进门后避开门扇再关门。菜地入口在 (307,115) 附近；沿东侧支路上桥 (344,85)，到对岸 (356,60) 后原路过桥，沿环线回到旧地图。坐标为 X/Z 米，仅供路线识别，不是传送命令。完整 47 点轨迹见 checks/v01-f/lots/settlement.json。

## 验证与限制

```sh
# CHROMIUM 指向本机可用的 Chromium。先关闭手动试走服务。
export V01_OUTPUT=.studio-build/f/lots/local-fresh
node tests/v01-f-local-test.mjs
node tests/v01-f-local-verify.mjs --from-run
node tests/v01-f-local-verify.mjs
```

第一条测试使用独立 loopback Vite 和 Chromium 158.0.8127.0 触摸视口（844×390），从实际启动文件进入。无手动注入地图、无位置重写；摇杆由浏览器可信触摸事件驱动，按固定 60 Hz 调用宿主 simulate，不是屏幕帧率。38 个私有文件命中，未发送跨源 HTTP 请求。六类会话哨兵独立拒绝，既有 localStorage 存档哨兵未改。

初测固定往返各 218 tick 再各滑行 24 tick，双向过界但下坡多走约 0.753 m，超过原 0.40 m 终点要求，保留 launch-before.json。改为回程观察实测 X≤240.30 后松杆滑行；人物参数、碰撞和阈值未改。475 tick 全程同数实际移动，过界两次，无自动攀爬、离地、飞行、涉水或传送，终点水平误差约 0.060 m。新回执见 launch.json；第三条测试只读已归档回执并拒绝 12 个篡改样例。

独立试走不是正式地图、全村交付、已发布网页或 Android 包。任意门阶存档、门口相机平滑、旧区更远端来路、完整生态、W11 动态水文、水磨、安卓真机仍未由本批验证。回退到 F04f 可删除本批入口代码依赖，不必移动原始资源、旧档或正式地图。
