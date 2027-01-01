# WindStars 877 · A06 Android 离线诊断源码增量

本增量供私有开发复建。它沿用已交付的 877 项游戏源和 A04 宿主，保留 P1 存档、驾驶与客车控制、地形查表、五处永久小记、七段直线路基和完整高画质地图。排除 A05 导览和待验启停优化。包内无安装程序、签名、玩家档、完整游戏源或 Windows 运行包。

## 离线复建

在 Linux x86_64 的可执行本地文件系统准备至少 1 GiB 余量。验证环境为 Python 3.12.16、Node.js 24.24.0、Git 2.56.1。把下列三个原私有 ZIP 保持原样放在本目录上一级。输入的完整摘要和字节数在 inputs.json，脚本会再次验证。请在全新目录操作，勿把输出放进本目录。禁止使用 Python 优化模式，以免跳过断言。

```sh
sha256sum --check --strict SHA256SUMS
python3 -B build.py \
  ../WindStars-DryBank-Terrain-Offline-20270101.zip \
  ../WindStars-Journal-Straight-Offline-Delta-20270101.zip \
  ../WindStars-DryBank-Terrain-Android-Source-A04-A05.zip \
  ../fresh-A06
```

脚本只取第三包的 A04 模板和对应校验信息。它离线还原 877 项游戏源，验证 103 个源码锁与固定依赖，对模板应用十文件差量，反向还原后再应用，编译独立的诊断 Web，生成 ../fresh-A06/AndroidProject 并对照 107 项内容。不会调用 Gradle、签发、安装或联网取依赖。已有输出目录、输入身份错误、补丁叠加或成品摘要不符均停止。

游戏源以 android.json 的 source 为准，桌面 Web 仅作血缘参照。Android Web 的 101 项清单摘要是 androidWeb，完整工程有 projectTree 和 project-files.json。前者按文件路径排序后依次哈希路径、空字节、内容、空字节，后者逐文件列出 SHA-256。构建工具内固定的读入清单与产物校验不依赖外部工程目录。

## 隔离与撤回

独立应用标识 art.windstars.drybank877.trace6。旧应用数据不自动进入本应用。仅支持经正常存档入口由使用者明确选择、预览并确认的兼容 v2 文件。诊断导出和存档分别走不同接口。A06 使用独立本地键，勿改键、扫描旧应用、复制浏览器档或以诊断文件替代存档。

撤回时停用独立输出，保留原三包和原工程。build.py 在新工作目录内验证 A06 模板能退回 A04 及 877 游戏源能退回地形版，结果见 rollback.json。无需改动任何旧工程或玩家档。A04 读取器与 A06 记录器身份不同，务必使用配对工具。

采集方式见 DEVICE.zh-CN.md。本轮只确认源级、Web 编译、模拟接口与离线读取边界。尚未执行 Android 安装、真实存储选择器、系统 WebView、设备帧时或整局回归。
