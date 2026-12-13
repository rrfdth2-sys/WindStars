# V0.4.0 Build 11 · 集成候选

此分支只供测试，**不要直接覆盖或卸载旧应用**。先在原游戏的设置中导出存档，另存一份。不要向开发者发送私人存档或签名密钥。

## 安装与旧档

- Android：安装 `WindStars-0.4.0-B11-preview.apk`，独立标识 `art.windstars.realm.v040`，最低 Android 8 / API 26，需要支持 WebGL 2 的系统 WebView。临时测试证书不能给原版签名；不要求卸载旧应用，新版也不能读取旧应用的私有目录。已检查证书、V2/V3 签名和字节对齐，**未做安卓真机安装、操作、帧率或内存验收**。
- Web：解压整个离线包。Windows 运行 Start-Windows.cmd；macOS/Linux 运行 `python3 Start.py`。Python 3.9+，无第三方依赖。默认只监听本机 `http://127.0.0.1:41319/`。不要直接打开 HTML。正常开局在风语草原；同一地图已包含栖灯谷。用 `python3 Start.py --showcase` 或 `/#showcase=jade-valley` 快速进入谷地试走，使用标签页独立存档。
- 跨设备或新应用：先用“本地扩展”重新选择原有的 .wind.json 包，再导入存档。缺失地点会回落到可用区域；导入前请先备份当前进度。望灯台为独立的协议 1 示例，不是必装补丁。不要把工程、素材 ZIP 或源码当成游戏扩展。
- Web 同浏览器更新：保留相同地址和端口，先备份。打开新版本使浏览器获取新离线壳，随后关闭旧站点的全部标签再重新访问。旧壳退出后会切换，不要清浏览器数据或破坏原 IndexedDB。换端口或浏览器不会自动迁移进度。

## 协议与保护

应用版本 CORE=0.4.0，协议 1 内容 ABI **固定为 0.3.5**。requiresCore 和 windstars.base 依赖同时按此能力版本解析。通用 SemVer、协议号、来源信任、哈希、依赖排序和可写保护不变；既不扩大版本范围，也不把 0.3.x 和 0.4.x 两种能力并集放行。应用版本不能用作新能力承诺。后续如需新协议，须另行设计能力、迁移与拒绝测试。

五个 Build 10 原包的精确字节与基座实跑生成的测试存档见 `tests/fixtures/v040/Build10-SHA256SUMS.txt`。桥上存档为测试用浏览器自行产生的空白账号进度，不含真实玩家数据。自动接收测试、备份/恢复、错误文件、两个云港版本的更新与回滚见 `checks/v040/G5-legacy-files.txt`。自动更新源仍需原有的可信签名配置；此构建不主动开启公网推送。

## 从源码复验

使用 Node 24（本轮为 24.24.0），安装 npm 依赖和本机 Chromium。测试可设置 CHROMIUM 为 Chromium 可执行文件，WS_NAV_TIMEOUT=180000，FAST=1 仅改变测试画面尺寸/截图，不跳过物理断言。软件渲染环境请串行运行。

```sh
npm ci
npm run build
npm run test:protocol
npm run test:storage
npm run test:remote
node tests/v040-compat.mjs
npm run test:update
npm run test:forge
node tests/v040-studio-water.mjs
npm run forge -- generate
npm run forge -- trial
node tests/forge-export.mjs
npm run forge -- export
npm run forge -- build
npm run forge -- pack
```

最后一次 build 输出的 `DELIVERY .studio-build/core-...` 才是带验收区域的发布树；普通 `dist/` 不含注入的工坊工程，不能误拿来发包。以下示例中 D 是该目录，P 为 pack 输出的 .wind.json 路径。每次重建使用新目录，保留旧证据。

```sh
node tests/v040-release.mjs "$D"
python3 tools/forge-web-zip.py "$D" Web-Offline.zip
python3 tests/forge-launcher.py Web-Offline.zip
node tests/forge-production.mjs "$D" "$P"
WS_DELIVERY="$D" WS_PREVIEW=1 bash android/build.sh
python3 tests/v040-packages.py Web-Offline.zip WindStars-0.4.0-B11-preview.apk
```

Android 依赖 SDK 35 / Build Tools 35.0.0、JDK、zip、openssl，设置 BUILD_TOOLS_DIR 和 ANDROID_JAR；无 javac 时可指定 ECJ_JAR。不要把测试密钥提交或打包。测试签名按构建生成，因此另一轮 APK 的外层字节会不同，必须按交付清单逐个比对内部游戏文件。原包签名不在当前交付范围；历史 B9/B10 原版签名说明不用于此版本。

## 候选被拒和修复

- 第一份候选因 S4 石材把两个开发端素材 ID 带入 JS，被 E09 门禁拒绝。没有放宽扫描。运行时改为只读同一已批准 GLB 的节点名，构建时反核两个稳定 ID、节点、来源哈希与批准状态。另一份在改动中进行的试走因引擎指纹更改作废。保留 `G5-rejected-candidate.txt`、`G5-abi-and-invalidated-trial.txt` 作为失败记录，不能计为签发证据。
- 有效签发记录为 `G5-accepted-candidate.txt`、`G5-jade-trial.json`、`G5-delivery.json` 与 `G5-release-gate.txt`。栖灯谷试走 9,165 步；64 个地形采样吻合、3 个受遮挡、36 个未采样，不能据此宣称所有屋檐、细部几何均无穿模。发布门禁拒绝错误 ABI、不同引擎、缺试走、错误哈希和额外编辑器资产。实际文件摘要见文档所列交付记录。
