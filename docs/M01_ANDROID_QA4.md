# M01 铜脉线 · 自由视角 Android QA4

基于 [QA3](https://github.com/rrfdth2-sys/WindStars/commit/c85faab455e7a0a68236bd7f5007182e618e28a3) 的同一条隔离样线。桌面应用仍为「矿车试玩 2」，包名 art.windstars.realm.railpreview2，独立 QA2/QA3 同证书、versionCode 4。符合覆盖 QA3 的签发身份条件；Android 真机安装、覆盖与帧时均 **NOT RUN**。B25、QA1、正式地图与存档不变。

## 操作

- 拖动游戏画面即可自由看四周；第三人称绕车转，第一人称从真实人物头部位置自由看。右上「第一人称／第三人称」切换、↺ 重置镜头。拖镜头不控制前进、后退或道岔。
- 保持原两键驾驶、松手滑行、反向先停车。点下车先收力、真实停稳后核对步道承托及两侧净空；只能在可安全到达的一侧离车。道岔未选线路会在占用区外停车，占用后拒绝改线。
- 两向车身倾角提高至约 9°，车身、人员和轨道同步，高差仍为 1.30 m；相机横滚只轻微跟随，第一人称维持水平。相机的球扫掠使用同一 Rapier 世界中实际地形、石块、挡墙及步道表面/结构，不添加影响车辆运动的力。第一人称仅在自己的相机切换可见层，人物仍在场景中。
- 轮组仍是沿轨半物理的可视标架，不是上新逐轮动力学。前后轴用各自真实路线位置和切向/横坡对齐，不改车辆弧长的唯一积分。修整遮到邻轨的少量步道和过高的支撑顶边。
- 环线扩展与升降机不在本包。

## 复验、旧问题范围

固定 QA3 包和源码，已执行其中原始的坐姿、坡段和非站台乘降真实浏览器验收；QA3 不支持拖动轨道相机，因此不存在旧版的双端转镜测试。QA3 左右弯/坡绘制按对应轮架和轨面标架取样，曾发现轮底沿局部轨头法线最低超过轨面约 16.8 mm，且实景可见并线处少量步道遮到邻轨。不把这些已复现问题冒认成用户遇到的每一个位置，也不把外观标架测量冒充逐轮真实物理。

新版本用实际 [精确签名 APK 回执](../checks/m01game/rail-qa4.json) 复验相机两端角度、触控并行、行进切换、真实挡墙收镜、正负倾角、遮挡/落脚正负例和停靠保护：

    QA3_APK=/absolute/retained/WindStars-M01-CopperVein-QA3.apk \
      CHROMIUM=/absolute/chromium node tests/m01-rail-qa4-geometry.mjs

    WS_RAIL_QA_OUTDIR=/absolute/private/qa4-out \
    WS_RAIL_QA2_KEYDIR=/absolute/private/m01-rail-qa2-signing-existing \
    ANDROID_SDK_ROOT=/absolute/AndroidSDK \
      bash android/build-m01-rail-qa4.sh

    CHROMIUM=/absolute/chromium BUILD_TOOLS_DIR=/absolute/AndroidSDK/build-tools/35.0.0 \
      node tests/m01-rail-qa4-touch.mjs /absolute/private/qa4-out/WindStars-M01-CopperVein-QA4.apk

仅复用已验证的独立 QA 证书，不生成替代证书或使用正式密钥。真实 Chromium 按正常渲染循环触控精确签名包内容，无调试入口，不是 Android 原生安装证明。
