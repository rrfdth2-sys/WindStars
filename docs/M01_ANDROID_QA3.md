# M01 铜脉线 · 立体样段 Android QA3

这是第一段立体化试走，不是正式 B25 更新，也不是新的铁路网络。基于 [QA2](https://github.com/rrfdth2-sys/WindStars/commit/427ac8fc94f3fc85fcc2c627a8bd3b9385508af1)。

- 左上标记 QA 3。仍是桌面应用「矿车试玩 2」、art.windstars.realm.railpreview2；versionCode 3。同一独立 QA2 证书，满足对 QA2 的 Android 版本升级身份条件；未在真机验证覆盖安装。不会覆盖 QA1 或 B25。
- 仍是按住前进或后退；松手滑行，按反方向先制动再倒车；行进点下车先控停。双侧有实体落脚检测及换侧退路。未选线停在道岔前，占用不允许变轨。
- 沿同一批准样段放置三段式钢轨（底、腰、头）、实体枕木底座、开口矿车、车底架与随弧长旋转的轮组。高差仍是实际 1.30 m，先上坡再下坡；弯道设置最大约正负 5.5° 的横坡，端口回到零。头轨高差峰值约 0.102 m，车体、角色座位和轨道渲染共用同一个三维标架。
- 相机移到自然斜后方，独立缓动并限制实际横滚在约 1.1°。环境增加可从多个角度观察的起伏地面和岩块。仅场景视觉与真实轨道几何改善，不重写 Rapier 物理积分。Rapier 负责原有扫掠和实体站脚/路径检查。
- 路网环线、跨层升降机、正式矿区接入均不在这一包。Android 真机、手机帧率和覆盖安装：**NOT RUN**。

## 复验

使用与 QA2 相同的固定 SDK、依赖和原始角色资产，密钥必须是已验证的专用 QA2 Key；脚本拒签证书不一致的文件，不产生新密钥或读正式密钥。输出在已有的私有、独立目录：

    WS_RAIL_QA_OUTDIR=/absolute/private/qa3-out \
    WS_RAIL_QA2_KEYDIR=/absolute/private/m01-rail-qa2-signing-existing \
    ANDROID_SDK_ROOT=/absolute/AndroidSDK \
      bash android/build-m01-rail-qa3.sh

    node tests/m01-rail-qa3-geometry.mjs
    CHROMIUM=/absolute/chromium node tests/m01-rail-qa2-contract.mjs
    CHROMIUM=/absolute/chromium BUILD_TOOLS_DIR=/absolute/AndroidSDK/build-tools/35.0.0 \
      node tests/m01-rail-qa3-touch.mjs /absolute/private/qa3-out/WindStars-M01-CopperVein-QA3.apk

[实际验收回执](../checks/m01game/rail-qa3.json)：APK 原样提取资源，在真实 Chromium 正常渲染循环中驱动触控；不是模拟安装或真机证据。画面前后对比记录 QA2 原截图和 QA3 正负倾角的实际帧。没有调试入口，也不修改用户存档。
