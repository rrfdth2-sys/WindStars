WindStars R01｜仅供原签名持有者本机签发
============================================================
本 ZIP 中没有可安装的 APK。请不要把未签名文件发给手机安装。
目标：保持 art.windstars.realm 的身份和旧应用存档，升级至 0.4.0（versionCode 11）。
无原签名权限，不能签发可覆盖 APK；不要卸载、清数据或重签旧安装。
============================================================

所需：本机 Node.js 22+、JDK 17+、Android SDK Build Tools 35.0.0、可用的原签名和设备对应旧 APK。
将本 ZIP 解压至电脑正常本地磁盘（NTFS/APFS/ext4），不用 FAT/exFAT U 盘。在该目录打开终端。
保留旧版导出存档与以前安装的确切扩展文件，再进行签发或更新。

PowerShell 示例：
  $env:BUILD_TOOLS_DIR = "$env:LOCALAPPDATA\Android\Sdk\build-tools\35.0.0"
  node .\sign-upgrade.mjs inspect "D:\backups\old-original.apk"
  node .\sign-upgrade.mjs sign "D:\backups\old-original.apk" "D:\owner-private\original.jks" "EXISTING_ALIAS"

macOS / Linux：
  export BUILD_TOOLS_DIR="$ANDROID_HOME/build-tools/35.0.0"
  node ./sign-upgrade.mjs inspect "/path/to/old-original.apk"
  node ./sign-upgrade.mjs sign "/path/to/old-original.apk" "/owner-only/original.jks" "EXISTING_ALIAS"

不要发送密钥、保管路径或密码。只有在本机 SDK 的签名交互提示中输入密码；没有 --password 参数。
签名工具检查原 APK 和本地公证书、包名、版本升序、候选固定 SHA、签后证书、v2/v3 及文件对齐。只在
全部通过时输出 WindStars-0.4.0-B11-Original-Upgrade.apk，不会覆盖既有输出。
再次校验：node sign-upgrade.mjs verify WindStars-0.4.0-B11-Original-Upgrade.apk
对方只需要这个 *签好* 的 APK，绝不需要私钥。手机仅当系统提示更新已有应用时继续；有冲突就停止。
SHA256SUMS.txt 为工具包清单。应用和进度安全说明见 ANDROID-MIGRATION.md。
原证书 SHA-256：36c3ec34b38cf914c2e72d6e225f891f07bd79417240436cfcc165fd0b356b51
本次未实际使用原密钥、未签出升级 APK、未在 Android 上执行覆盖安装。

