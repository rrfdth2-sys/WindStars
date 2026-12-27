# 101 + 55 桌面 Web 私测说明

本包仅在私有目录保存，未发布。原 96 包及其存档继续单独保留。新包无内置进度，首次从风语草原出生。解压到新目录，先阅读 START-HERE.txt。Windows 准备 Node.js 22 或 24 与 Edge 或 Chrome，双击 Start-WindStars.cmd，其他桌面系统可在包内运行 `node play.mjs --high`。启动器会创建单独的 R8-101-Stop55-Isolated 资料目录，请勿复制原包的档案。

**探索后请在同一次游戏里回乘原车，建议驶回正常车站下车保存再退出。** 若离车保存后重载，角色可恢复在原地面，车会回到 3.60 米起始站。没有验证从离车位置步行回站。随停离车只验证了北环一小处天然干地，不能在任意位置下车。面板不显示轨道里程，手动对位可能需要几次。包内有操作指引。

两次实际触控测试都是 Linux 软件渲染，使用不同的隔离资料，从一次正常步行生成的站台档开始。测试档没有随包分发。已验证北环下车、步行、返登和再开，以及短途调速、自动返站与站台下车。844 × 390 屏幕步行时，顶部性能和复制按钮可能挤在一起。解压包高画质空档实测到出生，首张自动截图超时，未继续验星图和游记操作。银岭完整线路本次只在原生物理回归验证。Windows、macOS、实体 GPU、Android 与设备帧率未验证。

| 校验项 | 值 |
| --- | --- |
| ZIP | WindStars-R8-101-Stop55-Unified-D-Web-Private.zip |
| 字节数 | 17,863,034 |
| ZIP SHA-256 | `5d643dccf445aac2a7181126842628d8bc9aaf6a6fc2a83eb2eb42a59c1f26ae` |
| 解压后运行 `node play.mjs --verify` | `OK 101 8f4c748acd67bd7522f91d62f39583c7ceb607a872567e5d756787d5d4c99712` |

Windows 可在下载目录用 PowerShell 运行 `Get-FileHash -Algorithm SHA256 .\WindStars-R8-101-Stop55-Unified-D-Web-Private.zip`。Linux 可把同名 .sha256 文件与 ZIP 放在一起，运行 `sha256sum -c WindStars-R8-101-Stop55-Unified-D-Web-Private.zip.sha256`。校验结果不一致请停止运行。回退时关闭本包，从原 96 目录启动。
