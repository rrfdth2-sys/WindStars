# R01 · WindStars Android 正式首装（Build 12，待所有者签名）

> 本页记录未签名构建准备。随后 Build 12 已用所有者 Windows 本机签发并通过独立验签，实际证书、同一正式应用的续签条件和未验收项见 [正式 Android 连续更新基线](R01_OFFICIAL_CONTINUITY.md)。

**游戏内容与 0.4.0 Build 11 G6 一样，不是 S6 预览，也没有新增地图。** 本阶段把临时体验路径收束到一个正式应用。早期试用不应把本文件误当手机安装包。现有原版和体验版均保持安装，正式签发完成以后只进行一次选择性导入；两个应用的私有进度不会自动互读。

## 唯一正式身份

- 包名 art.windstars.realm.official，Android versionCode 12，游戏版本 0.4.0。系统桌面名「风与群星之境 · 正式」。原 app ID art.windstars.realm 和临时 ID .s2x / .s2x.cablefix / .v040 均不再用来发新的正式签名。此应用 ID 在已读 WindStars 工程及发布记录中此前没有出现（GitHub 默认分支检索与本地 G6/R01 冻结树）；不能替代用户设备实际安装检查。
- Java 主入口仍 art.windstars.realm.Game。DEX 和 21 个正式资源文件逐字节与 G6 一样，应用私有运行时仍用 https://appassets.androidplatform.net/。Android 根据新包名创建独立的应用私有数据，本版**不携带、复制或尝试读取真实玩家旧档**。复验用合成数据，不把它放进 APK。最低 Android 8 / API 26，target SDK 35，保留离线及无新增权限。
- 入口不是签过的 APK。对齐的 Build 12 输入 SHA-256：b4019f3b1a4296628953e17913e5328d3ccd7421fff66e37876014a0454a6338，13,396,275 字节。封套内不含签名、密码、证书备份或玩家进度。
- 首次正式 APK 必须由所有者在选择的华硕 Windows 上操作。**优先使用自己长期可控的既有发布签名；确无合适密钥才在自己的电脑执行一次 create-key。** 这不调用以前临时体验密钥，不在云端造钥匙或托管秘密。由所有者主动建立使用强密码的签名库、独立的加密第二备份，并核对恢复时能打开同一私钥条目。签发人把公开证书 SHA-256 与身份文件 SHA-256 分别留在独立持久记录。

## 给所有者的简洁流程

1. 先在 0.3.2 和已有进度的 0.4.0 Build 11 分别导出存档和可用的「上次备份」，留可信原 .wind.json 与版本。不要上传存档或密钥，也不要卸载任何旧应用。
2. Windows 解压工具包，安装本机 Node 22+、JDK 17+、Android SDK Build Tools 35.0.0，按 README 的 PowerShell 路径变量和交互命令先校验 APK。若没有自己控制的既有签名，只有在 Windows 交互终端执行一次 create-key 并输入本机提示密码。签名库始终留在受保护的本地目录，不放项目、Git、Cloud Library 或工具 ZIP。
3. 实际挂载所有者控制的另一加密设备并复制完整签名库。enroll 要求两份加密容器字节一致且位于不同 Windows 盘符；还须用 keytool 在另一盘打开备份验证确有 PrivateKeyEntry，并钉住本机正式身份。不同盘符本身不证明设备分离/加密，必须由所有者亲自确认。这一步不签发 APK。
4. 以之前记录的身份文件 SHA-256 执行 sign：严格核对原始 APK 哈希、名称、SDK、包名、对齐、同 cert、备份仍可验证且从未签发 Build 12。随后本机 Android SDK 交互签发，验 v2/v3 和证书、包名、版本、对齐，签发回执持久只写一次，最后原子输出 WindStars-0.4.0-B12-Official.apk。密码只在 JDK/Android SDK 的交互提示输入；脚本不收集、不记录、不发送。文件或磁盘异常时停止，不删除回执或重新登记来绕过。
5. 仅把验好的正式 APK 发给手机。第一次正式版会与原版和体验版并存。先安装以前确切可信扩展，再导入选定主档；其余档案单独追溯保留，不自动合并。进入后比对原地标、收集与设置，退出重开，成功前始终保留旧安装。后续正式 APK 要对比上一正式 APK 的完整 SHA、同一签名和包名，版本码必须大于 12，按同一个正式安装更新。兼容地图 .wind.json 继续进游戏内安装，非 APK。

## 开发复验与范围

源码基础为 V0.4.0 G6 `455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c`；固化的 Web 生产树摘要 `fb429968a29322ba70d9c5e0fa1144c74a7b24c04382357e88cf90e01ca75dfc`。在隔离开发检出、已通过生产门禁的 G6 目录重建：
```sh
WS_DELIVERY="<exact-delivery-dir>" WS_OFFICIAL_OUTDIR="<new-empty-external-output-dir>" bash android/r01/build-official-unsigned.sh
python3 tests/r01-official-apk.py "<unsigned-b12-apk>" "<original-G6-B11-preview-apk>" "<exact-delivery-dir>" "<linux-build-tools-dir>"
node --test tests/r01-policy.test.mjs tests/r01-formal.test.mjs tests/r01-official.test.mjs
```

已有旧 Android 构建脚本及游戏运行时不变。本脚本只输出对齐未签输入，不调用 keytool 生成密钥或 apksigner 签名。核验确认原名及新版本，ZIP CRC 正确、只允许 25 个文件（21 个实际成品资源和 4 个 Android 壳条目）；所有 21 项和 DEX 逐字节一致，公证实未签名。仅 R01 工具和文档推送，不把 APK 提交 GitHub。

**未验收**：华硕 Windows 上 JDK/SDK 实际交互、准备/恢复真实签名库、成功正向签发、包管理器安装、荣耀 Android 真机手动导入和下一版覆盖安装。云端 Linux 已执行只读证实实际 APK、正式门禁及错误拒绝。签出正式 APK 后仍需受控真机核验才能称完成正式交付。
