# DryBank 876 · P1 驾驶版 Android 帧记录源码对照 A02

**源码复建和离线回归通过。设备实测 NOT RUN。** 这是保留已交付 Web 玩法的对照入口。没有改写 A01、用户档或原包。未运行 Gradle、生成或签发 APK，未安装应用。此处没有手机帧率。

## 同版的依据

- [原 DryBank](https://github.com/rrfdth2-sys/WindStars/commit/692fa1d6ac7d09ae0341f8dae4adf3def902e9fe) 经 [A01](https://github.com/rrfdth2-sys/WindStars/commit/1774c9e5a58766dc1c99aac8d7ee3a5c51ff49a3) 的原始锁定流程还原，核对 5,984 项、3,234 项依赖、102 项源锁和 57 个有效配置。完整 876 项源文件、101 项原 Web 和 70 个固定资源先验原值。见 [contract.json](contract.json)，其中 sourceLocks 指复建前的原版。
- [P1](https://github.com/rrfdth2-sys/WindStars/commit/1562f6b25bb3306324770446625490b6fcf17795) 的四件桌面增量只用于对照。读取更新表还原 15 个变更，独立把原 [preview.patch](preview.patch) 应用到 src/core/manage.ts。复编未插诊断的 Web 与更新表结果 101/101 逐字节一致。存档读入期间锁按钮、失败移除预览，下一次有效预览清理旧失败或取消提示，保留无关错误。
- [驾驶 QA](https://github.com/rrfdth2-sys/WindStars/commit/a9e4a211a48fcca73199523e6539434be4a6cc77) 在服务响应给 CSS 追加换行及 674 字节。对照和 Android 直接在编译后的该文件追加同样字节，拒绝重复应用。source 是将同一段规范化追加到 src/style.css 后的玩法源摘要，compilerInput 是实际编译时只含 P1 的源摘要。两者都与诊断 Web 的摘要分开。未引入其他性能试件。
- 最后复用原 A01 观测器，调整应用、报告与存储身份。原传输实现和诊断默认关闭行为保持。诊断版有独立宿主、观察与隔离逻辑，不能以纯 Web 的摘要直接验诊断版。原资源 70/70 和驾驶 CSS 实际字节不变。

|项目|SHA-256|
|---|---|
|P1 与驾驶 CSS 规范化玩法源码|906370fc1e32ea02dfb4cc3952fe2e159cd37da4e4099956779bed46de560c95|
|对照 Web 101 项|61871e5a08240f0b2014306e0e886a54e9c8dc8874f5b91cf5b6464734653d3e|
|A02 诊断 Web 101 项，28,339,045 字节|b69eddfbc42e15312607fa4a565657d227804facada3756e1b6ebe253343150d|
|A02 Android 源码工程 107 项|3539f261f6062af4490887aceefe4b011444017decb7ae8b96623653863363f2|

## 原生桥与隔离

应用 ID `art.windstars.drybank876.trace2`，版本 `876.DryBank.P1.Trace.2`，版本号 1，活动仍为 `art.windstars.realm.Game`。无权限声明，关闭备份及明文流量。最低 API 26，目标和编译 API 35。GLES 3、硬件加速与原横屏保持。只在原安全本地页面的顶层、就绪并可信点击时启动记录。默认也关闭可选 GPU 计时。

- 诊断使用 `windstars-frame-v1`，存档仍为 `windstars-export-v1`，保留手动文件选择和明确确认。未带入桌面启动器、桌面存档服务或更新表。共享 files.ts 中原有本机票据探测仍存在。Android 版本响应是 HTTP 200，无法提供桌面专用的 204 票据。桩测缺存档端口时拒绝导出，不会错误走诊断通道或桌面写盘。
- 新前缀 `windstars.drybank876.trace2.` 包括存档、停车与寻路，IndexedDB 名 `windstars.content.1.drybank876-trace2`。无自动迁移。用编译后的真实存档菜单和存储逻辑在隔离 VM 检查 [22 项](save-menu.json)。24 个合成旧键的值均未读写，命名空间发现可枚举键名。没有访问真实用户档或系统数据库。平台沙箱实效待设备核验。

## 验收与边界

|证据|实测范围|
|---|---|
|[独立复建](independent.json) · [回退](rollback.json) · [拒绝](refusals.json)|两个新目录逐文件核对 107/107，文件节点独立，七份共有回执相同。临时树反向恢复 A01 的源码、Web 和工程摘要。拒绝 12 个身份、目录或内容反例。|
|[编译入口](compiled.json) · [原回调](ui.json)|原回调和实际编译入口截取段通过相同 28 项。含开关、错误来源、后台停止与未收到保存回执。使用模拟 DOM，未模拟真实触屏成功。|
|[Java](java.json) · [身份](identity-test.json) · [系统回调](callbacks.json)|ECJ 仅做类校验，16 个类。拒绝两份原 A01 记录及错身份。同源系统回调 19 项，使用假系统服务。|
|[传输](wire.json) · [读取器](metrics.json)|两份带标记的合成记录分别 104,971 和 5,358 字节，五块和一块，Node 消息通道至 Java 内存逐字节相同。模拟 picker 与回执，含流失败。合成记录不产出 FPS。|

未做 Android 资源链接、打包、系统选择器和真实落盘、Android JsonReader、WebView、WebGL、真触屏、设备帧率或稳定性验证。离线测试不覆盖这些环节。没有改动正式地图、冻结角色美术、物理、联锁、双挡架或禁接段，新轨 0 米，无主干或 PR 修改。

[复建、撤回及后续设备记录办法](REPLAY.zh-CN.md)
