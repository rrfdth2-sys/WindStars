# 仅复建独立源码与 Web 资源

在干净目录中获取本项全部文件，保留 LF。私有底包均只读，不需要重装依赖。首先执行 `sha256sum -c SHA256SUMS`，再使用 [contract.json](contract.json) 中 inputs 的字节数及 SHA-256 核对下表四份原件。以解包前的 ZIP 作为输入。

|变量|原件|
|---|---|
|DRY|WindStars-K876-DryBank-Private-20261231.zip|
|A01|WindStars-K876-DryBank-Android-Trace-Source-HOLD-20261231.zip|
|P1|WindStars-DryBank-Desktop-P1-Delta-20270101.zip|
|DRIVE|WindStars-DryBank-P1-Driving-QA-Delta-20270101.zip|

本轮环境为 Linux x86_64、Python 3.12.16、Node 24.24.0、Git 2.56.1。目标父目录应为已有私有可执行文件系统，保留至少 950 MiB 临时空间。指定未占用的输出路径。关闭 Python 断言会被拒绝。仅使用原锁定输入和可信工具链。

```sh
python3 -B prepare.py "$DRY" "$A01" "$P1" "$DRIVE" "$NEW"
python3 -B prepare.py --verify "$NEW/AndroidProject"
cmp contract.json "$NEW/receipt.json"
```

完整离线验收另指定一个不存在的路径及已核验的 API 35 android.jar 与 ECJ，两个摘要见 [java.json](java.json)。本轮 OpenJDK 21.0.13.1，ECJ 面向 Java 8。全流程没有 Android 构建命令。

```sh
python3 -B prepare.py "$DRY" "$A01" "$P1" "$DRIVE" "$CHECK" --class-tests "$PLATFORM_JAR" "$ECJ_JAR"
diff -qr "$NEW/AndroidProject" "$CHECK/AndroidProject"
for p in "$CHECK"/proof/*.json
do
  cmp "$p" "$(basename "$p")" || exit 1
done
```

只使用成功退出且再验通过的输出。两个入口都导出 AndroidProject、receipt.json 及旁置 reader。AndroidProject 只含两个 Gradle 配置文件、四个原生源及资源文件、101 项实际诊断 Web。没有 wrapper、密钥、用户档、测试钩子或 CPU 替代入口。选用 --class-tests 时附带 proof 并在临时副本中复建 A01。回退直接继续使用 A01 未动原件，无需改写新旧档。树摘要以相对文件名排序，逐项更新 UTF-8 名、零字节、原文、零字节。清单摘要为同序 name、bytes、sha256 的紧凑 UTF-8 JSON 数组摘要。

## 授权实机的后续记录口径

1. 记录工程摘要、应用 ID、版本、WebView、机型、系统刷新率、电源与温控条件。独立空档，完整地图、横屏、高档 2、动态分辨率关闭、比例 1、GPU 计时关闭。记录每帧实际画布宽高、pixelRatio 及 DPR。沿用原渲染器，不强制设备面板分辨率。
2. 暖机并等首屏与分区稳定。地表原地连续转视角，手动点“记录 10 秒”。完成后“看 JSON”并导出，等待系统写入回执再进行下一个窗口。地下按真实流程停靠，关菜单、等停稳后独立记录 10 秒。两次均留原始 JSON、操作说明及定位，勿把传送、切层、后台或中途中断混入。记录落地是单独入口。
3. 在离线工作站只读取一份明确导出的文件。两区分别执行，保留原字节及下列命令的输出。

```sh
node "$NEW/reader/read-trace.mjs" "$ONE_JSON"
```

退出 1 为不合格输入或读取器错配，2 为 HOLD（不报可比较帧率），0 仅表示记录内部一致。严格核对原 schema、D876-A02、DryBank-876-P1-Driving、完整 source、原时序和累积步数。用有效间隔数除以首尾 rAF 时间差（秒）计算平均回调 FPS，即 1000 × (N−1) / Δms。帧距 P50、P95 用最近秩，保留最长间隔及相邻帧 ID、前帧分项、超过 50/100 ms 的次数、固定步总量、模拟秒与实际耗时。前帧分项仅定位相关性，嵌套时间不能相加。不推测 GPU 或 GC，不将渲染提交当屏幕呈现。记录器无法认证真实机型、驾驶动作、停靠或热稳态，须结合实机现场核对。两段短记录不证明稳定 30 FPS。旧 86% 比例、688×310 两区记录不作为整图对照。
