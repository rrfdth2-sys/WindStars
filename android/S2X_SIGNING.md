# 原版覆盖安装包 · 仅供原签名持有人本地生成

**本 ZIP 不是可安装应用。** 其中的 `aligned-unsigned.apk` 未签名，无法直接安装。原应用识别名 `art.windstars.realm`，本次目标 0.3.4 / versionCode 9；对照旧版为 0.3.3 / 8。

## 只想试玩？

保持原版安装，不卸载、不清空数据。先在原版「设置 → 世界扩展与存档」导出存档，并另外保留原先导入的内容包。安装单独交付的 `WindStars-S2X-0.3.4-B9-preview.apk`（不同包名，独立存储），在体验版先导入原有内容包，再导入存档。可选“朝露西庭”最后装。两套进度不会自动同步。切勿把本套件的未签名文件当成体验版安装。

## 已有原版密钥？

在原开发者自己的电脑上解压，保留脚本和未签名文件在同一目录。需要 Node.js 22 或更高版本、JDK 17 或更高版本和 Android SDK Build Tools 35.0.0。**密钥只保留在本机，无需发送、上传或放入仓库；密码只在 Android 签名工具交互提示中输入。**

Windows PowerShell（按本机安装位置修改）：

```powershell
$env:BUILD_TOOLS_DIR = "$env:LOCALAPPDATA\Android\Sdk\build-tools\35.0.0"
node .\sign-upgrade.mjs "D:\private\original.jks" "原密钥别名"
```

macOS / Linux：

```sh
export BUILD_TOOLS_DIR="$ANDROID_HOME/build-tools/35.0.0"
node ./sign-upgrade.mjs "/path/to/original.jks" "原密钥别名"
```

只有一个条目时，可略去最后的别名。脚本检查下方文件哈希，调用本机 Android SDK 完成签名，重新验签与核对齐，只在**单个签名证书与仓库 Build 8 完全一致**后，才输出 `WindStars-0.3.4-B9-upgrade.apk`，并打印新文件的 SHA-256。已有同名输出时拒绝覆盖。请先确认手机原应用的签名与记录一致、版本码低于 9，且已成功备份，再打开通过核验的升级包。遇到签名冲突请停止，不要卸载或删除原数据。

- 原版证书 SHA-256：`36c3ec34b38cf914c2e72d6e225f891f07bd79417240436cfcc165fd0b356b51`；来源：仓库 `checks/connected/editor/signature.txt`。
- 未签名输入 SHA-256：`b10f86c27867d55b0e2b1313397e976242d8bc940ba8cc791fa10502aa5a1c85`。
- 已验证：对齐、清单、DEX、压缩包完整性、21 个 Web 资源逐字节一致、错误证书拒绝输出及清理临时副本。未使用原签名密钥，原签名正向签发、Android 真机安装与覆盖升级均未实测。
