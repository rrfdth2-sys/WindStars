# 风与群星之境 V0.2 · 审查与修改入口

> **V0.4.0 Build 11**：[集成验收、测试边界与恢复位置](docs/V040_FINAL_HANDOFF.md)。本文中的历史版本说明不作为本版发布步骤。


这是安卓试玩版对应的游戏源码和 WebView 外壳。打包脚本已改为可配置 SDK 路径，默认使用临时签名。当前 Git 版本由生成器恢复模型，省略截图、依赖目录、编译产物和签名密钥。

## 先跑起来

使用 Node.js 22 或 24，在含 package.json 的目录运行。

```sh
npm ci
npm run build
node tools/audit.mjs
npm run dev -- --host 127.0.0.1 --port 3100
```

打开 http://127.0.0.1:3100/ 。操作和资产再生成见 README.md。回归测试见 TESTS.md。verification 中的日志是原版基线，不能当作修改后的测试结果。先看日志再决定是否重跑耗时的浏览器测试。

## 按改动目标追踪代码

- 操作和帧循环从 index.html、src/style.css 与 src/main.ts 入手。boot 初始化，simulate 推进游戏，follow 更新镜头，animate 驱动渲染。改触控时同时验证摇杆和视角的多指输入。
- 移动与战斗沿 src/game.ts 的 Adventure 追到 src/physics.ts、src/character.ts 和 src/effects.ts。物理固定步长为 1/60 秒。区分模拟时间和绘制帧，检查掉帧时的位移、冷却及落地。
- 改人物造型和动作先读 tools/rig.mjs 与 tools/model.mjs，再对照 src/character.ts 的动画名称和骨骼引用。改楼阁看 tools/house.mjs。重新生成 GLB 后运行模型审计。
- 地形改动从 src/land.ts 开始，对照 src/physics.ts 的碰撞、src/map.ts 的地图和 src/valley.ts 的地标。存档键 wind-stars-v1 使用地点和星光编号，重排时需兼容旧进度。
- 渲染与性能先看 src/main.ts 的画质设置，再读 src/render.ts、sky.ts、nature.ts、eco.ts、batch.ts。资源路径由 src/assets.ts 与 android/Game.java 共同决定。增加文件格式时检查 MIME、相对路径和离线读取。
- 原版尚无安卓真机帧率数据。把移动端 WebGL、退后台恢复、存档与横屏布局列为实机复测重点。

## 重新生成安卓测试包

Linux 或 WSL 下准备 JDK 17 或 21、Android SDK Platform 35、Build Tools 35.0.0、Bash、zip 和 openssl。先完成网页构建，再运行以下命令。

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
bash android/build.sh
```

输出 WindStars-review.apk。自定义安装位置可设置 BUILD_TOOLS_DIR 与 ANDROID_JAR。可选 ECJ_JAR 指向 Eclipse 编译器 jar 以替代 javac。脚本每次默认生成新的临时签名，无法覆盖原签名应用。建议在独立测试设备或修改 application ID 后测试，卸载旧版会清除存档。需要连续安装更新时请自行保管单条目密钥库，设置 WS_KEYSTORE 和 WS_STORE_PASS，密钥与库密码应一致。不要向模型上传密钥或密码。

## 可直接发给审查模型

请先阅读 START_HERE.md 和 TESTS.md，再按我的需求追踪源码。审查时按影响排序，给出文件、行号、复现条件和建议。修改时只改相关源文件，保留既有存档和安卓离线加载能力，运行可执行的构建及相关测试，说明实际结果和未验证项。
