# R01 · 一次迁移，之后只更新同一个正式 Android 安装

> 正式 Build 12 已独立验签，后续应以 [正式 Android 连续更新基线](R01_OFFICIAL_CONTINUITY.md) 为准。本页早期的双设备辅助路径并未用于这次发行。

## 当前决定和限制

- **用户希望保留全部进度，只迁一次；后续 APK 更新同一个正式应用，兼容地图内容包走游戏内，不再发临时包名的新应用。**
- 旧 0.3.2 的覆盖升级卡在原签名不可用，R01 候选仍未签名。现有 Build 11 体验版也无法长期原位更新：实际构建 [G5 验签日志](https://github.com/rrfdth2-sys/WindStars/blob/455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c/checks/v040/G5-release-gate.txt) 明确未传既有钥匙，生成一次性证书 0630c3ffe11188eb27af226b22751111e21654856b93e4047f4dba27212aad68；正常退出清理了临时签名目录。原版证书和体验版证书都不等于可用密钥。没有尝试读回私钥。
- 如果原签名服务确实不能合法找回，只在所有者确定并能持续控制正式签名与加密恢复备份后，**一次性**确定新正式包名和签名。现阶段没有挑定新包名、没有创建或接触密钥、没有新增安装包。现有两版保持安装。

## 保存所有档案，不要覆盖

1. 在旧 0.3.2 和已有进度的 Build 11 体验版，各自进入「设置 → 世界扩展与存档」，分别导出当前存档；若出现「导出上次备份」，也分别导出。保存不同文件名，例如“旧版-主档”“体验版-主档”和各自备份。重要档留两个本地副本；不要将私人存档分享到公开仓库。
2. 另外保留曾安装的确切 .wind.json 原文件和版本。若已经找不到包文件，先核对旧版扩展面板的包名和版本，再找对应来源；安装不同版本可能令旧位置回落。存档包含探索进度、位置、偏好和启用包的引用，并非打包所有素材。现有码只维护一个活动进度与最近一次导入前备份；**不会把多个进度 ID 或坐标集合自动合并**。所有历史档单独保留，由用户选择首个主档，存档槽扩展需单独授权。
3. 新正式安装可用后，首次打开先确认离线加载正常，安装原有可信、兼容的扩展，最后导入选定主档。比较同一地标、已解锁记录、设置、扩展名称和版本；退出再返回检查。核对成功以后仍保留旧版和独立导出，避免唯一存档只剩应用私有目录。
4. 后续不重复迁移。App 功能、永久世界、游戏运行时变更才发同包名、同正式证书、递增 versionCode 的正式 APK；兼容的声明式内容走设置里的 .wind.json 导入，按升级流程替换包，保留存档并核对是否有旧版本。不能把核心补丁伪装为内容包。当前 Android 离线版不含自动联网下载 APK 功能，没有改动可执行内容权限。

## 发布门禁（只做核验，不签名、不安装）

正式构建**禁止**调用现有 build.sh 的默认体验签名来代替长期发布。新增 `android/r01/formal-preflight.mjs` 是独立、可选择启用的发布前后核验。配置必须由所有者短名单确认，保存在自己的发布环境，**仓库未预配**。缺少批准的规范、此前 APK 或可验证签名，拒绝继续；预览 ID 和三张历史临时证书不能作为正式发布。正式 APK 由有权人使用已批准签发链另行本机完成，不通过聊天、仓库或工具传递密钥。

配置是必须 SHA-256 钉住的**公开元数据** JSON：kind 固定 windstars.android-identity/1，applicationId、certificateSha256、ownerCustodyConfirmed、backupCertificateMatched、purpose、previous 和 next。两个布尔字段必须经所有者实际确认；工具不能保证钥匙实际存在或备份真的可恢复。建立新正式身份才可选 purpose “first-install” 且 previous 为 null；后续 purpose “upgrade”，previous 应包含上一正式 APK 的 versionCode 与 apkSha256。next 指定计划中的 versionCode/versionName。原包名 art.windstars.realm 仅接受原证书与已存在的正式历史。不要填入任何密码、密钥、保管位置或推定身份。

- 令 WS_FORMAL_IDENTITY_SHA256 等于经确认的身份 JSON 的原始文件 SHA-256。该值必须来自独立的审查记录，不要自动对随手收到的 JSON 重算并当作有权批准。
- `node android/r01/formal-preflight.mjs plan <identity.json> <previous-official.apk 或 ->`：只检查是否具备发布计划条件。首次正式安装必须使用实际的 `-`，不声称覆盖任何已装应用。
- 有权人签出候选后，`node android/r01/formal-preflight.mjs verify <identity.json> <previous-official.apk 或 -> <signed-current.apk>`：要求实际 APK 通过 SDK 验签 v2/v3 对齐，旧包 SHA、包名及证书与已批准的持久身份严格相同，版本码严格增加。只会输出公开指纹与版本，不触碰任何 keystore。通过仍需真的 Android 验收后才能发布。
- 测试 `node --test tests/r01-formal.test.mjs` 使用合成元数据验证误签、临时身份、复用或降低版本、配置未钉住与网络权限。无已配置正式身份；未签发、未安装新的 Android APK。

## 后续确认：正式首装准备

所有者选择华硕 Windows 本机保管，已固定 .official 正式包名和 Build 12 未签名输入，不再增加临时应用。执行、保管、测试和一次迁移步骤见 [正式首装 R01](R01_OFFICIAL_FIRST_INSTALL.md)。未签发，不可在手机安装；游戏内容仍是 G6，不是 S6。
