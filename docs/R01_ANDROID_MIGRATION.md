# R01 · 保留原版安装与存档的 Android 更新

> 本页是原包名覆盖路线的历史记录。原包名当时仍无可用签名；后来另设的一次性正式应用已签发 Build 12，见 [正式 Android 连续更新基线](R01_OFFICIAL_CONTINUITY.md)。

**当前没有可直接覆盖安装的新版 APK。** 此次已构建并核对原包名的对齐无签名输入。原签名的实际私钥/可用的签发服务没有核实，不能把未签名包、不同包名的体验版或重新生成的钥匙冒充升级。无需卸载旧游戏、清理数据或更改手机安全设置。

## 历史身份：版本画面不是设备证书

|项目|包名 / versionCode / 展示版本|签名与证据|
|---|---|---|
|V0.2 开发审查源包|art.windstars.realm / 2 / 0.2|授权 ZIP 只有源清单，未含 APK、未能验签。历史阶段签名报告另查，不能据源码证明用户设备。|
|旧 0.3.2 Build 6|art.windstars.realm / 6 / 0.3.2|历史源/签名记录，原证书 36c3ec34…b356b51。原 APK 未重取核对。|
|旧 0.3.2 Build 7|art.windstars.realm / 7 / 0.3.2|历史源/签名记录，同证书。历史 APK SHA256 0f205111d25c68ba96d787aab0bb3194f173fac303e138ece2a10724e741edfb；未重取原 APK。|
|旧 0.3.3 Build 8|art.windstars.realm / 8 / 0.3.3|历史记录同证书；APK SHA256 adbde6c362b91251693d0a7f6d7e6bac1511702a22db27443ee082d605f4f93a，未重取验签。|
|Build 9 原包名回签套件|art.windstars.realm / 9 / 0.3.4|本次重验是未签名输入，不是已成功签发的发行版。|
|Build 9 / 10 / 11 体验版|art.windstars.realm.s2x / 9、art.windstars.realm.s2x.cablefix / 10、art.windstars.realm.v040 / 11|本次实际 APK 证书均与原版及彼此不同；看附表完整 SHA。不能升级原版。|
|R01 待原签名|art.windstars.realm / 11 / 0.4.0|原包名、对齐、目标至少高于 6 和 7；无签名，不可安装。|

首屏显示 0.3.2 不能区分 Build 6 和 7，两者公开历史记录签名一致。原设备的确切 APK、包名和证书还需本机核对。完整原证书 SHA-256：36c3ec34b38cf914c2e72d6e225f891f07bd79417240436cfcc165fd0b356b51。证书与指纹是公开标识，**不能从中还原私钥**。已知旧签发记录不等于当前可访问或可签发。没有验证出原签名密钥已丢失，也没有当成可用。

历史锚点：[Build 6](https://github.com/rrfdth2-sys/WindStars/tree/0c01d184788b4fcc7351dd3d1b26809ea8bf98e9) · [Build 7](https://github.com/rrfdth2-sys/WindStars/tree/f3532f0aecabf103fb30ab9c58f4f9591bde2717) · [Build 7 签名与哈希](https://github.com/rrfdth2-sys/WindStars/blob/f3532f0aecabf103fb30ab9c58f4f9591bde2717/checks/visuals/assets-check.txt) · [Android 官方更新条件](https://developer.android.com/google/play/app-updates)。

## 升级持久层与验收边界

原始身份、同一证书、递增 versionCode 并且 Android 接受覆盖安装时，应用数据沙箱不会切换。旧 B6/B7 与新 manifest 的入口类仍为 art.windstars.realm.Game；Game.java 未变，加载 https://appassets.androidplatform.net/，DOM storage 未变。windstars.save.2、历史备份槽和 windstars.content.1 保持原库。本候选的 DEX 与 G6 Build 11 体验版字节一致、21 个生产资源逐项匹配精确 Web 清单；R01 没有改游戏、回档逻辑或内容协议。APP 升级只更换代码与已打包的永久地图；.wind.json 只是在游戏内启停声明式扩展，不更新代码或证书。

核验结果分别记录实物包、脚本门禁（含不匹配拒绝）及浏览器迁移。Android 签发正向链路、Package Manager 真正安装、原机 WebView 数据保留均**未测且不作保证**。验收需在原签名有权人本地先核对 APK、先导出备份，再用不含唯一存档的测试设备或备份设备按计划验证覆盖安装、设置、地图扩展和探索。不能用 Android 模拟器、桌面 Chromium 或过去的体验版安装代替本步骤。包名/证书错误时停止，不卸载、不降级、不清数据。签名身份完全没有对应时没有绕过途径。

## 由原签名持有人安全发布

1. 本机用有授权访问的原签名发布环境。历史原 APK 可使用当时的交付文件，或由设备所有者仅在本机用平台工具读取已装原 APK：adb shell pm path art.windstars.realm；再把返回的 base.apk 路径以本机 adb pull 复制到电脑。不读存档、不上传 APK 或私钥。先核对文件确实来自手里那台旧应用。
2. 解压 R01 签发工具包到电脑正常本地磁盘，检查 SHA256SUMS.txt，安装 Node.js 22+、JDK 17+ 和 Android SDK Build Tools 35.0.0。把 BUILD_TOOLS_DIR 指向该目录。本机签名库必须位于项目、Git 工作树、聊天、Library 和工具包之外。密码仅输入 keytool/apksigner 的本机交互提示；不要放入命令、环境变量、工单或聊天。工具不导出私钥，不把路径、密码或证书主题写到项目。若同一签名由原发布服务托管，只有有权限、同证书并可受审操作的发布者使用其官方签发流程。
3. 先运行 node sign-upgrade.mjs inspect original.apk 核对旧 APK；然后运行 node sign-upgrade.mjs sign original.apk "/your/local/keystore" "EXISTING_ALIAS"。签名前核验输入哈希、包和对齐、旧版证书与版本、本机公证书；签后要求 v2/v3 正确、原 cert 一致，再原子输出 WindStars-0.4.0-B11-Original-Upgrade.apk。已有输出不覆盖。只发签好的 APK 和公开签名指纹/哈希，不发密钥。最后可运行 node sign-upgrade.mjs verify WindStars-0.4.0-B11-Original-Upgrade.apk 再验签、包身份和对齐。
4. 先在旧版「设置 → 世界扩展与存档」导出存档，另存可信的原 .wind.json 文件及版本；建议在正常地面或稳定地标存档，保留一份独立备份。仅当系统明确提示**更新现有应用**才继续。安装后先检查进度、位置、已启用扩展、画质和音量，关闭重开再核对。安装失败停止，保留旧应用和旧档。
5. 如果确实不能经合法原签名发包，本阶段保留原应用不动。未来仅在用户确认新正式发布身份和所有权之后，做一次手动迁移：保留原导出存档及原扩展文件，新的正式应用先按原顺序安装已用扩展，再导入存档；本地存档有设置、进度和扩展引用，没有扩展文件正文，不可只复制 JSON 就声称地图已迁移。导入前可检查新端备份；暂未装的旧扩展可能使对应位置回退。现在不创建新包名、不生成新密钥，也不将体验包推荐成覆盖更新。

长远正式发布只维护一套批准的 applicationId 和正式签发链：优先续用原身份；需变更时另行确认，不在这个阶段产新随机密钥。由所有者使用可信签发服务或受保护本机，保留可验证的加密恢复备份和权限变更记录；存档验证与签名恢复演练分开进行。公开分支只记录 cert 指纹、版本、流程与非秘密实测结果。

## 固定构建与复验

- 游戏本体固定 [G6 455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c](https://github.com/rrfdth2-sys/WindStars/tree/455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c)，G5 的功能输入未改变。构建按 V040_RELEASE.md 的试玩提交和生产签发流程复原，并在独立检出以 WS_PREVIEW=0 WS_UNSIGNED_ONLY=1 WS_DELIVERY=成品目录 bash android/build.sh。严禁调用该历史脚本的默认临时签名模式来制作原版更新。
- 精确无签名输入 SHA-256：22d387866666f1c057064beb9881c5b86ce0c848dec59cfad87b12ffd00ec61d（13,396,295 B）。相同生产清单 fb429968a29322ba70d9c5e0fa1144c74a7b24c04382357e88cf90e01ca75dfc；引擎 956536f97ea0251cc4b58455540ca7751ae49fb339bed78b538872920092516c。重新编译时 ZIP 元数据可能不同，不能拿不同字节冒用此签发工具；一并重新签发版本化证据和核验脚本。
- 人工复验二进制：node --test tests/r01-policy.test.mjs ；python3 tests/r01-apk.py 未签名APK G6已签体验APK G6生产目录 BuildTools目录。浏览器复验入口 tests/r01-migration.mjs，输入连续使用同一可复现 B7 源构建与精确 B11 Web 目录。日志说明是重建的 B7 Web 非实测 B7 APK。
- 本次仅写 feature/r01-android-migration，不改 main、develop、构建冻结分支或后续地图分支。


### 最终浏览器证据

- 重建旧 Build 7 实际版本 `f3532f0aecabf103fb30ab9c58f4f9591bde2717`，39 个适用依赖与其锁文件版本相符，非旧设备二进制；新版为 G6 实际 21 文件。旧 Web 的同源存储测试中以旧 UI 导入合成 legacy 进度、安装原哈希的客栈/云渡星台，实进暮云台，调整画质、音量和相机设置再真实导出。场景 Shader/3D 实际加载。
- 接收一：旧页退出，新 Worker 真正启用，断网冷启动，核对旧扩展库每项 SHA、历史槽、探索星光与访问、旧备份、位置与偏好。接收二：独立全新浏览器配置在 UI 先装两扩展再导入旧导出文件，断网实查地图位置与设置，导出新端导入前备份；篡改存档的测试文件被拒，之后冷重载数据不变。离线逻辑及碰撞之外的原位覆盖仍须 Android 验证。
- [原始日志](../checks/r01/BROWSER.txt) exit 0。此提交仅加复验工具和证据，之前封存的工具包和未签名输入未改。只有经合法原渠道签名并完成实机核验才可说覆盖升级已交付。

长期单安装、两边档案分别保留、正式签名保管与后续发布门禁见 [R01 单一正式安装](R01_SINGLE_INSTALL.md)。
