## 38 · C18 Windows 实验包

**只供本机对照，保留 A 版。** [真实配对](37-results.md) 未证明整帧提速。稳定 A 包 SHA-256 保持 `9bb9dc4d0ed713bdef5f7495d2630bed9e27101de6ee12e90fb58dd259a8fa6f`。既有桌面配置、原安装与真实存档未访问。

- 实验文件 `WindStars-R20-C18-Experimental.zip` 为 16,511,162 字节，SHA-256 `d37db60ae06eadfb743a83170989726f9f05e7f0a0f27e5a7c1b2f4c54d12959`。仅存 M02 本机。请解压整个文件夹到短且可写的新目录，双击 WindStars.exe，保留 game 和三个 DLL。需要 Edge WebView2。回退关闭实验进程后使用原 A，勿用实验包覆盖旧目录。
- [打包脚本](38-package.mjs) 只接受第 37 阶段同一份通过跨界、召车、车内拒收板和退储刷新守卫的构建。复用已核对的原宿主和许可。解压后 111 项逐个核对一致，包含完整的 103 个 Web 文件。排除个人配置、存档、缓存、日志与签发材料。
- [打包回执](38-package.json) 的 webviewLaunch 只记录打包时点。[随后实际自检](38-windows.json) 在全新短目录 W38 运行同一 ZIP 的 WindStars.exe --check。WebView2 已加载，READY 记录为 24.3 seconds，退出码 0。只打开临时检查配置，交互与帧率由独立 Edge 采集。未测长路径、Windows 持续驾驶、实际手机与 Android。
- [复验脚本](38-Windows.ps1) 需要本机既有交付和全新测试目录，先核对 ZIP、宿主和解压清单，避开 P0 浏览器槽。源码输入及开关见 [36-memo.json](36-memo.json)。C18 只新增两份运行差分和 VITE_WS_PRIVATE_P0_CLEAR_MEMO=1，不加载第 17 阶段或反射试验。
