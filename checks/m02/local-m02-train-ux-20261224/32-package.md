# 32 · 独立 Windows / Web 可复用包

**PASS** 采用已通过 29、30 实测的 web-ordered-abd。复用已有的 Windows WebView2 宿主及三个依赖，不改其二进制。保留 WebView2 许可和原游戏许可。解压后 111 个文件完全匹配，含 103 个原 Web 游戏文件。不含浏览器配置、真实存档、日志、缓存或 SDK。私有包和模型仅保存在本机工作区，GitHub 仅留源码、散列、检查与脱敏回执。

**请在短路径解压整个文件夹**，例如磁盘根下的 WS 目录。双击 WindStars.exe，保留同级 game 与 DLL。需要 Windows 和 Edge WebView2 运行时。实际入口仍为宿主映射的 appassets/index.html。新包使用自己的 desktop-profile，不要复制旧存档或覆盖旧目录。回退时关闭进程后使用原独立预览。

- 本机包 `WindStars-R20-FullMap-20261224.zip` 为 16,508,000 字节。SHA256 `9bb9dc4d0ed713bdef5f7495d2630bed9e27101de6ee12e90fb58dd259a8fa6f`。
- [打包脚本](32-package.mjs) 在 M02 根目录执行，只接受干净新路径。[打包回执](32-package.json) 记录打包时状态。后续 [Windows 实测](32-windows.json) 验证同一 ZIP。
- 长目录下测试配置的数据库清单路径预计 269 个字符。IndexedDB 下未建库，原存档保护提示候选存储不可写。宿主退出码 2。仅改用较短路径的全新解压副本，数据库清单路径为 239 个字符，实际建库，WebView2 159、GPU 可用，30.9 秒进入 READY，退出码 0。该对照支持路径长度是影响因素，未测量通用路径上限。
- [检查脚本](32-Windows.ps1) 带参数 `-Unpacked W32` 时只取对应散列的 ZIP 和新的临时目录，按原 WindStars.exe --check 入口运行，不接入其他浏览器。玩家实际 desktop-profile 未启动。PC 流畅度、超长目录和全线实景仍 HOLD。Android 与 APK NOT RUN。
