# 复验与数据范围

## 只读数字核对

在本目录运行 `python3 -B verify.py`。仅使用已提交的哈希、数字表和计时配对函数，不需要私有项目或 Android。当前结果来自固定版本的签名包和受控输入。校验现有数字记录不能替代重新验证 APK。

## 分析现有手机 JSON

在有文件的本地终端执行 `python3 -B pairs.py "$REPORT"`，其中 REPORT 指向一次真实导出的原始 JSON。工具读取单个不超过 2 MiB 的 MK127K-Android-Perf-1 v2 文件。它检查构建、行数、状态、计数、分位数、FPS 和 jsEstimate 公式，打印最长五个间隔对应的本行和前一行。输出不带坐标、区域名、层名、文件名或全文。没有写入或上传动作。

- 行号从零计。第一行没有前一行，差值留空。signedDifferenceMs 等于本行 raf 减前一行 frame，负值不截断。手机上的 GPU 时间仍未知。
- status 为 cancelled 或 interrupted 只说明中断前的内容。少于 20 个样本时最近秩 P95 等于最大值。enoughForTwenty 仅是数量和完成状态检查。
- over100ms 统计超过现有 100 毫秒推进上限的间隔，sixFixed 统计固定步为 6 的行，两者不等价。cameraMovesNoHold 保留发生过画布移动、采样时手指已不在画布上的行。导出不含摇杆序列。
- 只在本地使用原始文件。若需分享数值，先核对输出并另行授权。请勿把设备原始 JSON、位置或用户档提交到仓库。

## 有原始私有输入时重现

MOBILE 指向交付对应的 mobile 根目录，BASE 为 k-mirror-perf-android-20261230 证据目录，TOOLS 为已安装的 Android 35 Build Tools。HERE 为本检查目录。OUT 必须是新建的私有输出目录，TEMP 指向不存在的临时目录。使用 Python 3.11 以上、Node 24、原工程依赖、Java、Git、unzip 及现有 Android 验包工具。不要替换输入树或正式包。

```sh
python3 -B "$HERE/audit.py" "$MOBILE" "$BASE" "$TOOLS" "$OUT"
node "$HERE/logic.mjs" "$MOBILE" "$OUT" "$TEMP"
python3 -B "$HERE/fixture.py" "$TEMP" "$OUT"
node "$HERE/types.mjs" "$MOBILE/coach" > "$OUT/types.json"
```

audit.py 在本地只读检查下载副本、交付副本、签名、清单、DEX 的 WebView 调用、全部资产与构建校验。它读取 GitHub 交付证据的本地副本并核对对应 blob 标识。仅执行离线启动器的 --verify，不启动服务器。静态检查覆盖已列的 API 和字面标记。系统、厂商和驱动层可能有自己的限制。

logic.mjs 从锁定的签名 APK 直接读取入口模块，提取计时器、输入事件、画布、页面可见性、RAF 循环首尾等片段。原 TS、隔离 TS 和原包计时器分别连接这些片段。输入由替身事件对象提供，界面、时间、场景、求解、查询与渲染由可计数的确定性函数替代。没有用这些读数给设备打分。没有调用真实导出、从系统加载档案或运行浏览器。测试脚本仅对 TEMP 中的单个临时文本应用差分，检查拒绝重复、反向恢复，并在内存里编译候选。TEMP 中生成的合成样例不属于设备日志。

初次把 TS 计时器和循环放在同一作用域时发生变量重名。隔离循环作用域后，三个版本都从头完成。追加空基准记录、行数上限和输入调度检查时再次对照，150 行主样例逐字节不变。types.mjs 只在 TypeScript 编译器内存中替换同一处表达式，不写回游戏。fixture.py 核对受控延迟与前后行关系，并拒绝错误版本、缺行、统计篡改、非有限值和布尔值类型错误等七个反例。

本目录仅含差分、定位和校验逻辑、摘要及合成结果。不要上传完整 APK、打包脚本原文、地图和模型、源树、签发资料、用户档或原始设备记录。
