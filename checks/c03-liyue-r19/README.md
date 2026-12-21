# C03 云上演武场 R19 安卓开屏修复

基于 36a6f14，Web 资源版本 5576a8acd3b26dd0，体验包 art.windstars.court.r19，桌面名称「云上演武场 R19」。使用独立临时签名，和 R18、正式版分开安装。保留 R18 动作、模型、场地和输入。无需删除任何存档。

## 故障与改动

旧包在 Android WebView 的离线入口 https://appassets.androidplatform.net/index.html 加载模块时，地图选择代码要求存在正式矿道。独立练习场不含正式地区，导入阶段抛出异常，尚未执行 boot，原有加载失败处理无法捕获。localhost 开发测试未进入这个分支。

只在明确编译为 C03 演武场、空地区且非正式溪谷或 M02 世界的条件下免于加载正式矿道。普通安卓入口仍要求正式矿道。开屏提示区分引擎、角色、场地和首帧。演武场构建在主模块之前注册加载错误提示。没有使用网址参数或用户存档来选择测试模式。

![相同离线地址，上为 R18 开屏停滞，下为 R19 初始画面](Android.jpg)

## 复测

Debian Chromium 156，SwiftShader，844×390 触屏模拟。直接从签好名的 APK 读取 HTML、脚本和模型，以 Android 外壳同源路径与 MIME 类型离线响应，禁止外部请求。未启用开发注入或跳过游戏渲染。R18 复现异常。R19 加载完首帧，点击剑钮命中一次，归位后恢复零命中，无缺少的资源或未捕获的页面异常。尚未验证 Android 真机安装、WebView 兼容性和性能。

- [旧包复现](logs/before.txt) · [修复包运行](logs/after.txt) · [正式入口保护](logs/entry.txt)
- [构建](logs/build.txt) · [安装包版本、签名及资源检查](logs/package.txt)

```sh
node tests/c03-apk-entry.mjs
BASELINE=1 node tests/c03-apk-boot.mjs /path/to/WindStars-Court-R18.apk v03-shots/boot
node tests/c03-apk-boot.mjs /path/to/WindStars-Court-R19.apk v03-shots/boot
VITE_C03_COURT=1 npm run build
```
