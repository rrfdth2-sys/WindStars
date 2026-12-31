# 离线复建和回退

## 已验证的源码入口

准备 Linux x86-64、Python 3.12.16、Node 24.24.0、Git 2.56.1。启用断言。需要本机支持执行的临时目录，建议留 1.5 GiB。只用已授权的两个私有 ZIP，脚本无需联网。先和外部交付清单核对两个 ZIP 的 SHA-256，解压本增量至新目录。保留 DryBank 原件为 ZIP。

| 输入 | 期望值 |
| --- | --- |
| DRY | `WindStars-K876-DryBank-Private-20261231.zip`，104,604,866 字节，`45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef` |
| ADD | 本增量解压后含 `prepare-source.py` 和 `CONTENTS.sha256` 的目录 |
| NEW | 父目录已存在、目标尚不存在的独立输出路径 |
| 内含上游工具 | `inputs/TraceSource.zip`，131,481 字节，`922c891a845f636218adb0ea1cc31f4186557b7c935e7e02b9e240e2fc715c4f` |

以下路径变量均指向绝对路径。ZIP 内的 `candidate` 是宿主和构建期观察程序的校对副本。程序会从上游原件重新应用变更并核对，拒绝把旧版 Web 或其他候选直接替换进来。内嵌上游的历史测试样本只作输入见证，不计入本次验收。

```bash
set -eu
umask 077
cd "$ADD"
sha256sum -c --quiet CONTENTS.sha256
python3 -B audit.py samples
python3 -B prepare-source.py "$DRY" "$NEW"
python3 -B project.py --verify "$NEW/AndroidProject" | cmp - project.json
cmp "$NEW/receipt.json" project.json
```

单次准备入口是上面的 `prepare-source.py`。输出完整工程目录和 `receipt.json`，没有 Android 制品。项目应为 107 项，其中 101 项诊断 Web、4 项宿主、2 项工程配置。Web 根目录是 `app/src/main/assets/`，入口 `index.html` 由宿主以 `https://appassets.androidplatform.net/index.html` 加载。没有 Web 资源嵌套目录。保留 Java 包名与活动全限定名。AGP 8 的应用标识放在模块配置，源清单副本仅去掉 package 属性，补回该属性即可逐字节还原四个原始宿主文件。九个拒绝用例见[反例回执](guards.json)。

## 后续独立授权后的单条打包命令，当前未执行

仅在另获 Android 构建授权后使用。先准备本地 JDK 17、Gradle 8.9、Android SDK 35 和已缓存的 Android Gradle Plugin 8.7.3 及依赖。在未被 IDE 修改的干净工程上复核上一节，确认应用 ID 为 `art.windstars.drybank876.trace1`，没有其它版本的包名、资源或测试入口。以下仅为离线未签名 release 说明，未配置证书、未验证 AGP 构建。未提供或调用签名、安装命令。

```bash
gradle --offline --no-daemon -p "$NEW/AndroidProject" :app:assembleRelease
```

本轮没有运行 Gradle、资源编译、DEX、封装、签发、安装或设备操作。缺本地缓存则保持待验。后续仍需独立核对最终清单、资源、包名、安装共存、原生桥、实际系统文件写入与读回及设备性能。未签名输出不能直接安装。不要把 CPU 目录或本 ZIP 当作包资源。

## 可选的开发复核

要单独重放源码与桥检查，设 STAGE、BRIDGE、LAND 为尚不存在的输出目录。架构和版本同前。Java 类和夹具另需 OpenJDK 21.0.13.1、API 35 的 android.jar 与 ECJ 3.39.0，后两者的 SHA-256 固定在 [java.json](java.json) 中。此增量不含 SDK、JDK 或编译器。

```bash
cd "$ADD"
python3 -B rebase.py "$DRY" inputs/TraceSource.zip "$STAGE"
python3 -B bridge.py "$STAGE" "$ADD/samples" "$ANDROID_JAR" "$ECJ_JAR" "$BRIDGE"
python3 -B guards.py "$NEW/AndroidProject" inputs/TraceSource.zip
```

如需独立新采样，用另一全新 STAGE 运行以下命令。这个入口只用于复核短局。受主机速度、事件循环、记录 ID 和计时影响，重测的原始 JSON、长度、分块数和摘要可变，应使用同次实录配对核对。不要用归档样本替换当前运行。

```bash
cd "$ADD"
python3 -B rebase.py "$DRY" inputs/TraceSource.zip "$STAGE" --qa
python3 -B short.py "$DRY" "$STAGE" "$LAND"
python3 -B bridge.py "$STAGE" "$LAND" "$ANDROID_JAR" "$ECJ_JAR" "$BRIDGE"
```

`audit.py` 默认只复核仓库回执。带 `samples` 参数会按本次原始 SHA-256 检查归档的两份记录并重比对 450 个值。两份短记录都应被 `check-report.mjs` 标为部分窗口，退出码 2，review 为空。桥验收只在无设备的 JVM 与模拟 DOM 上运行，不包含手机触控。

## 撤回与复建依据

- 最简撤回是继续使用未变的 DryBank 原包，弃用独立输出目录。无需迁移档案、删除原件或改动正式工程。
- `rebase.py` 对临时副本先还原两条上游来源，应用 `drybank.patch` 后拒绝重复应用，再执行反向校验、完全撤回及重新应用。仅对独立 STAGE 的 `trace` 子目录适用。不要对游戏源树或原包执行补丁。游戏源临时副本也验证了地湖差异的反向及再应用，最终锁定修复后树。
- 需要检查反向补丁时，在任意新生成的 STAGE 外用绝对路径运行 `git -C "$STAGE/trace" apply --no-index -R --check "$ADD/drybank.patch"`。此命令只检查可撤回性。
- 源树摘要按相对路径排序，依次拼接路径 UTF-8、零字节、内容、零字节计算 SHA-256。Web 清单是按相对路径排序的 name、bytes、sha256 三字段 JSON 数组，以无空白 UTF-8 计算 SHA-256。参见 `rebase.py` 的 dig 和 manifest。
- 外部交付清单和回读记录发布在独立证据分支。私有增量只含八项宿主与构建程序、上游输入、验证程序、脱敏回执、两份独立测试样本和完整性清单。完整世界源码、贴图、依赖保留在独立底包。
