## 41 · D19 独立 Windows 实验包

**默认保留 A，D19 仅供对照。** [同画质真实运动](40-results.md) 显示 D19 的静止帧率提高，行走时帧间隔变长。原 A 和 C18 的文件未覆盖，SHA-256 分别保持 `9bb9dc4d0ed713bdef5f7495d2630bed9e27101de6ee12e90fb58dd259a8fa6f` 和 `d37db60ae06eadfb743a83170989726f9f05e7f0a0f27e5a7c1b2f4c54d12959`。不接入旧安装或玩家配置。

- 实验文件 `WindStars-R20-D19-Experimental.zip` 为 16,512,459 字节，SHA-256 `8ba568accb5244595a02d32187f130b11d16d061882abc54f62afd3c8e22af24`。仅存 M02 本机。请解压整个文件夹到短且可写的新目录，双击 WindStars.exe，保留 game 和三个 DLL。需要 Edge WebView2。回退时关闭实验进程，使用原 A，不要覆盖旧目录。
- [打包脚本](41-package.mjs) 只接受完成第 40 阶段跨界、召车、车内拒收板与退储刷新守卫的同一构建。复用原宿主和许可。解压后 111 项逐个核对一致，包含完整的 103 个 Web 文件。排除个人配置、存档、缓存、日志和签发材料。
- [打包回执](41-package.json) 内 webviewLaunch 记录打包时点。[随后实际自检](41-windows.json) 在全新短目录 W41 使用同一 ZIP 的 WindStars.exe --check。WebView2 已加载，READY 为 23.6 seconds，退出码 0。仅打开临时检查配置，交互和帧率由独立 Edge 采集。未测长目录、Windows 持续驾驶、手机和 Android。
- [自检脚本](41-Windows.ps1) 要求全新测试目录，先核对 ZIP、宿主和解压清单，避开 P0 浏览器槽。D19 在 [C18](36-memo.json) 上按 [39-stage.md](39-stage.md) 接入第 17 阶段及第 19 阶段计数修正。第 18 阶段停车缓存保留。未接入额外反射试验，未动正式地图或 APK。
