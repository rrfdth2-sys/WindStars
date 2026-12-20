# M02 用于真机采样的独立 Android 宿主

`art.windstars.realm.m02previewperf` 版本 `0.4.0-m02diag.1`，Android 9 或以上。不可覆盖原试玩或正式版。银岭入口保留原试玩场景作为参照，不包含诊断面板；潮汐入口应使用通过验收的诊断 Web 构建。两个入口使用独立 Android 进程、私有 WebView 目录和合成开场，不可互通。

宿主只加载包内精确清单中的资源、不联网、无原生存档导入或导出、无 WebView 远程调试；不读取上一试玩或正式存档。菜单可查看设备 WebView 版本。无 Android 权限。

Android SDK 35 下用 ECJ Java 8 + D8 编译 `src/`，AAPT2 编译 `res/` 后用该清单链接。归档组装：

```sh
python assemble.py verified-old-preview.apk accepted-shaft-web manifest.apk classes.dex unsigned.apk SHA256
```

第六个参数是已验潮汐产物全部文件的相对路径字节序排序 `sha256sum` 清单的 SHA-256；旧试玩的包哈希固定，银岭资源及两个合成起点按原字节提取。对齐后仅用诊断包专用测试密钥签名，签名和私钥不进 Git。首次签名和同包后续原位安装需要相同密钥；不使用正式或其他预览证书。

本仓库的编译、资源、签名检查不等同 Android 真机、模拟器或安装验证。诊断不是性能修复，也不是铁路贯通包。
