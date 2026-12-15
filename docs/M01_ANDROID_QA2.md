# M01 铜脉线 · 独立 Android QA2

桌面应用「矿车试玩 2」、art.windstars.realm.railpreview2、0.4.0-m01-qa2（独立 versionCode 2）。
不覆盖 B25、QA1，不读写它们的存档，不需要卸载。私有测试包，无联网权限。
沿用 QA1 相同路线、Rapier 查询与渲染，不重建车辆动力学。

## 玩家操作

- 长按右走到车旁，上车。驾驶只显示「前进」「后退」；松开是滑行，不是立即停车。
- 行进中按住反方向，先渐进制动。连续停稳 0.15 秒后、仍按住才向反方向启动。双方向冲突后需要全部松开重新按；失焦清掉所有方向命令并制动。
- 接近道岔才出现「主线 / 支线」选择。未选路线时即便一直按着前进，也会在占用区外停稳；占用后明确拒绝变轨。回程沿既定路线，不从已有分支瞬移。
- 走或停在样段任意有安全通道的位置，可上下车。行进中点「下车」会先受控制动停车，再找旁边有承托、有人体净空的落脚点；有一侧不安全会试另一侧。两侧都不安全则原地停稳留在车内，并提示。下车是短程过渡动作，不用远处站台传送。
- 「回到起点」重新开始这次试玩。

技术：游戏级半物理、按真实路程唯一积分；Rapier 做实体静态障碍与站脚/人物移动净空查询，不重复施力。双侧步道在同一已编译轨道上取样，视觉和碰撞共用顶面顶点。站位连续测量五点；乘降前另扫掠通路。两个实际分支共用道岔门禁，保留独立高保真轨道研究。
本包仅包含隔离样线，不宣称任何正式矿区安装回归、真机性能或全世界任意车辆乘降。

## 复验

依据 [QA1 生产构建基线](M01_ANDROID_QA.md) 安装封存依赖、已有生成的 Liora GLB 与 Android SDK 35。
QA2 使用专用构建命令：

    WS_RAIL_QA_OUTDIR=/absolute/private/qa2-out \
    WS_RAIL_QA2_KEYDIR=/absolute/private/m01-rail-qa2-signing-local \
    ANDROID_SDK_ROOT=/absolute/AndroidSDK \
    bash android/build-m01-rail-qa2.sh

输出目录须存在且在源码目录外；签名目录须是独立 0700 目录。首次创建专用 QA2 测试证书、读取仅限其明确的文件名，密钥与口令各以 0600 保存在本环境，不能打包传输、上传或写进项目。密钥不能用于正式应用或 QA1。无 javac 时可使用 ECJ_JAR。

    node tests/m01-rail-qa2-contract.mjs
    CHROMIUM=/absolute/chromium BUILD_TOOLS_DIR=/absolute/android/build-tools/35.0.0 \
      node tests/m01-rail-qa2-touch.mjs /absolute/private/qa2-out/WindStars-M01-CopperVein-QA2.apk

触控回执由已签 APK 自带生产资源、真实 Chromium 移动触控和正常逐帧循环生成；不用调试入口、坐标注入或模拟 APK 安装。Android 真机：**NOT RUN**。见 [QA2 精确签名包回执](../checks/m01game/rail-qa2.json)。
