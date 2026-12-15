# M01 铜脉线 · 独立 Android QA1

本体验是独立小游戏安装包，不是 B25 更新。源于实际触控验证 [c4e4cd0](https://github.com/rrfdth2-sys/WindStars/commit/c4e4cd07b2ef71d02ee2210d516e9594f9373046)，复用同一轨道编译、沿轨车辆、联锁、角色坐姿、Rapier 扫掠查询及画面实现。借用现有 Android WebView 壳，打开本地 index.html 直接到站台，不需要输入链接或开启调试。

- 桌面名称：**矿车试玩**；包名 art.windstars.realm.railpreview；0.4.0-m01-qa1，versionCode 1。无联网权限，与发布版并存，不读取发布版存档。
- 长按「右▶」走到金色标记，点「上车」→「牵引」。站内先制动停稳再点「换向」或「下车」。回到分岔前可换到支线，锁道时会说明。右上「回到起点」重启这次试走。
- 使用专用临时 QA 证书。未来若独立试玩使用不同临时证书，仅旧试玩应用不支持同签覆盖；不要卸载正式 WindStars。不是原证书升级包，也没有发布/账号绑定。
- Android 真机安装、操作与帧率均 **NOT RUN**。只检查签名包的结构、权限、资源字节及其真实生产页面浏览器触控行为。

## 重现

先按原仓项目规范安装依赖、获取 SDK 35 构建工具和授权的生成版 public/liora.glb。构建不会请求、读取和使用正式应用密钥。Android 壳原文件及正式 Vite 入口不改。单独 Vite 配置同时要求专用 mode 和编译常量，避免共享角色代码在试玩壳里错误要求正式矿道数据；普通构建的地图门禁不受影响。

    mkdir /absolute/private/rail-qa-output
    WS_RAIL_QA_OUTDIR=/absolute/private/rail-qa-output \
      ANDROID_SDK_ROOT=/absolute/AndroidSDK \
      bash android/build-m01-rail-preview.sh

按本地环境可覆盖 BUILD_TOOLS_DIR、ANDROID_JAR。没有 javac 时设置 ECJ_JAR 指向现成的 Eclipse 编译器 JAR。脚本只接受已有、非源码目录；不覆盖已有 APK，不保留临时证书。首次脚本在无 javac 的环境停止于编译壳，设置 ECJ_JAR 后成功。

    CHROMIUM=/absolute/chromium \
      BUILD_TOOLS_DIR=/absolute/AndroidSDK/build-tools/35.0.0 \
      node tests/m01-rail-apk-touch.mjs /absolute/private/rail-qa-output/WindStars-M01-CopperVein-QA1.apk

此测试从已签 APK 直接读资源，按原壳本地域名兜底规则提供内置资源，拦截任何外部请求；检查真实渲染循环中的触屏上车、牵引、制动和从根页面重启，不调用游戏的调试步进。签发与安装包数据见 [验收回执](../checks/m01game/android-qa1.json)。签发使用随机 QA 证书和临时 ZIP 内容时间，重建的完整 APK SHA 不保证一致；请比较实际本次交付版本的 SHA-256。
