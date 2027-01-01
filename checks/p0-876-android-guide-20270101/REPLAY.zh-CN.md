# DryBank 地形版与导览版 · Android 源码差量

这是两套独立测试工程的源码，不含游戏资源、安装包或签名。以 A04 对齐统一地形版。A05 在 A04 的游戏源码上仅增加路牌复用和近牌 HUD 修正。两个入口分别生成，使用不同应用标识。不要把 A03 的桌面增量叠到新源，不要把 Android 挂点表用于桌面。

## 从已授权的原件复建

解压后在这个目录执行 sha256sum -c SHA256SUMS。使用 Linux x86-64、Node 24.24.0、Python 3.12、Git 和支持执行文件的独立输出目录。无需联网或安装依赖。输入依次为原 DryBank 开发 ZIP、A01 Android 源、P1 桌面差量、驾驶 CSS 差量、联合 P1 开发 ZIP。输入字节数和 SHA-256 见 inputs.json。

```sh
TOOL=checks/p0-876-android-guide-20270101
python3 -Bu "$TOOL/rebuild.py" a04 "$DRY" "$A01" "$P1" "$DRIVE" "$INTEGRATED" "$FRESH_A04" "$API35" "$ECJ"
python3 -Bu "$TOOL/rebuild.py" a05 --prepared "$FRESH_A04/base" "$INTEGRATED" "$FRESH_A05" "$API35" "$ECJ"
```

API35 和 ECJ 为固定 SHA-256 的两个 JAR，仅用于 Java 类编译及模拟回执。可以成对省略，完整源与 Web 资源仍会验证。FRESH 为不存在的新目录。结果位于各自的 candidate/handoff/AndroidProject，107 项。不要运行 Android 打包或安装。A04 绑定联合地形源 e1974c08，A05 绑定 b13e31e4。原有档不复制、不迁移。回退时直接选择 A04 独立源，或在与 A05 摘要精确匹配的隔离游戏源上用 git apply -R 撤回 inputs/guides/guide-mobile.patch，确认返回 e1974c08 后再选择 A04 的独立诊断桥。

## 给桌面合流线

仅在匹配 e1974c08 的独立目录应用 inputs/guides/guide-seed.patch。它在正式算法上生成原结果，待定表只用于离线校准。源变为 7f14a3e9，共 878 项。编译器保留 102 项文件锁、57 个开关，仅主模块转换摘要变为 d268dbc124ba438538e918c63009840a80b2f5da7dec7d7d993fedc860802c07。保留实际桌面原构建流程，单独重建 Web，不将未校验的结果交付。

将 CLEAN 设为干净的原 876 项 e1974c08 源目录，WEB 为已受权、本机生成且经审核的 101 项目标 Web，WEB_HASH 为该次构建的独立 Web 清单摘要。工具会在 Node 中运行目标 JS 的原岩壁及导览构造器，只在可信构建上运行。使用新目录 SEAL 和 CHECK。

```sh
python3 -B "$TOOL/target.py" seal "$CLEAN" inputs/guides/guide-seed.patch "$WEB" "$WEB_HASH" "$SEAL"
# 从另一份干净 e1974c08 源只应用 SEAL/guide.patch，重新走桌面构建，验证本次源码与 SEAL/target.json 的 expectedFinal 一致。
python3 -B "$TOOL/target.py" check "$CLEAN" inputs/guides/guide-seed.patch "$WEB_FINAL" "$WEB_FINAL_HASH" "$CHECK" "$SEAL/mounts.table"
```

只有 check 实际命中、零次搜索、落点原样、补丁与输入精确匹配时，才有目标端的挂点复用证据。若入口不匹配或实际有回归，撤回该目标补丁。A05 的 12,816 字节补丁已经过 Android Web 目标验证。桌面最终产物由联合线负责，本次未再构建。编译时符号会改变指纹，两个目标不能假定使用同一个应用或挂点摘要。

## 以后有授权设备时

诊断默认关。全图正常入口，原高档、动态分辨率关闭、缩放 1，记录真实绘图区和像素比例。暖机后地表静止转向、地下到站停驻分别手动记录 10 秒。每段保留原 JSON、实际动作和导出回执。可用“看 JSON”、复制或导出。前后台切换、手动停止、分辨率改变和传送落地记录应分开处理。调用 node inputs/a04/reader/read-trace.mjs FILE.json 或对应 a05 读取器。平均值按首尾 rAF 间隔，不代表屏幕实显或稳定 30 FPS。真机、APK、真实导出选择器和 WebGL 未测。
