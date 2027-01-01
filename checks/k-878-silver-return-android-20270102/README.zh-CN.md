# 银岭返程版 · Android A06 源码对齐

**已完成离线复建和有限接口检查。** 交付内容是 [8,261 字节的源码适配器](align.py)、[玩家版 Web 清单](silver-web.json)、[逐文件锁](project-files.json)和脱敏证据。在已有私有 A06 输入上运行，可生成独立的 878 诊断工程。没有打包、签名、安装、启动 Android 或测得硬件帧率。

## 身份与撤回

本机留存的 [A06 原记录](https://github.com/rrfdth2-sys/WindStars/tree/01931e1726b73a64b9c7978bc93b26067052c258/checks/k-877-journal-straight-android-20270101) 仍指向 877 源 `c0fb5bfd…`，在核对范围内未找到匹配的 878 Android 工程。沿用 A06 原模板、编译依赖和诊断功能，仅按以下顺序更新至已交付的[玩家版](../k-878-silver-return-player-20270101/README.zh-CN.md)。

1. [南站至客车步行指引](../k-877-south-coach-walk-20270101/walk.patch) 对应 `94a55e14…`。
2. [山麓轨顶卡步修复](../k-878-south-foothill-20270101/dock.patch) 对应 `60324d9f…`。
3. [银岭返程指引](../k-878-silver-to-tide-20270101/return.patch) 对应 `5cb5bdcd…`。

三步均测试了拒绝重复应用，随后逆序退回 877 并逐字节比对，再正向恢复。总计 10 项游戏源码变化，与实际玩家构建使用的 878 项源码完全相同，未加入其他候选。模板中 8 个文件只更新构建标识、版本文案与锁定摘要，均验证了反向替换。原游戏与 A06 目录只读保留。需要撤回时停用新目录，继续使用旧工程和它配套的读取器。没有改变正式工程、冻结地图、C03、主干、PR、真实档案、联锁、双挡架和 0–5.8 米禁接段，新增轨道 0 米。

|对象|数量|SHA-256|
|---|---:|---|
|玩家游戏源树|878| `5cb5bdcd19431db0ccfe3d9c0e7ce5f7bf16382f828192f9c4afca26a22bb219` |
|桌面 Web 参照|101| `781bdc8e9b83e1d8d3b1b0cc7d8eeadac86451729c1a91cbcfea27db0089ac62` |
|Android 诊断 Web|101| `44ad28e8591236b51feea7f468daffc06e2367acaac33d43570771f21bd13b42` |
|Android 工程文件树|107| `1e1ebe63ff38ddafc6ed7a24a3b097632b780ce239659777f68914e03852e8f4` |
|配套读取器文件树|2| `80150869759319771ac7ad9779277a33134814b5937eee517d7ee4fa9a11eefd` |

[来源与回退](lineage.json) · [构建身份](android.json) · [首次编译](build.log) · [独立复建](independent.log) · [桌面启动器校验](desktop-check.log) · [逐字节对照](verification.json)

## 离线重建

使用 Linux x86_64、Node 24.24.0、Python 3 和 Git。准备原 31,887 字节 A06 私有 ZIP，SHA-256 为 `1324610094427d940231054aca139cc5b3a73173341cb589a763843e9cfd32fc`。第二个输入是按 [A06 离线说明](https://github.com/rrfdth2-sys/WindStars/blob/01931e1726b73a64b9c7978bc93b26067052c258/checks/k-877-journal-straight-android-20270101/DEVELOPER.zh-CN.md) 还原的完整 A06 工作目录，包含 inputs、android-kit、AndroidProject 和 compilation。该目录可复用。保留当前分支的 checks 相邻目录结构，三份已锁定补丁均在其中。输出使用全新目录，预留至少 460 MiB 可执行临时空间。

```sh
sha256sum --check --strict SHA256SUMS
python3 -B verify.py
python3 -B align.py /private/WindStars-Journal-Straight-Android-Source-A06.zip /private/fresh-A06 /private/new-Silver-A06
python3 -B verify.py /private/new-Silver-A06
```

结果位于新目录的 AndroidProject 与 android-kit/reader。配对离线读取使用 `node android-kit/reader/read-trace.mjs 指定的诊断文件.json`。退出码 2 表示保留诊断而不可作为正常游戏帧率，1 表示文件或版本校验不通过。原 877 与本版诊断记录需要各自对应的读取器。

## 验收证据与边界

- 从 GitHub 回读 `28e7748e867ff8a7440b59f03b58d452b8f45a70` 的适配器、锁和上游差量，改用另一份原 A06 输入独立复建。[比对脚本](compare.py) 检查两个输出中的源码、工程、模板、读取器均为独立文件且字节相同。桌面版原启动器返回 OK 101。两代 Android 工程和桌面版的 70 项固定资源共 22,782,773 字节，逐字节一致。驾驶 CSS 相同。高档 2、动态关闭的新档默认值以及原分辨率规则仍存在。
- 核实 105 项源码锁、3,234 项固定依赖、40 个输入开关、57 个有效设置、29 个可达分块。初次比对命中了旧观察器锁，差异仅为 transformedMain。采用已交付桌面版的真实观察摘要 `e6670753…` 后整份观察记录一致。未更改画质、测量逻辑或控制器。
- 独立诊断应用仍为 `art.windstars.drybank877.trace6`，versionCode 仍为 1，标识为 `878.DryBank.Silver.Return.Trace.6`。存档命名空间保留 A06 前缀，9 项核心文件一致。编译时执行了 30 项 v2 存储范围检查，含 6 项读前拒绝。原生档案导出和逐帧记录的端口分离，未接入 PC 下载服务。保留旧诊断包名意味着两版不支持并排安装。本轮未试安装或覆盖升级。
- [短测工具](bridge.py) 复用此前 A06 的独立 QA 夹具和 API 35 桩，输入摘要见 [桥检查](bridge.json)。只编译 Java 的 16 个类，未链接 Android 资源。[编译入口片段](compiled.json) 在模拟 DOM、计时与接口下通过 28 项检查。诊断、落地等待与 GPU 计时默认关。模拟的四帧样本经过 [Node 与 Java 内存通道](wire.json) 传输了 5,691 字节，字节相同。五类错误消息头均被拒绝，空流、写入、刷新、关闭失败均受保护。
- 初次离线读取仍绑定 877 校验器摘要 `5c6965cc…`，读取新记录返回 1。已将独立读取器改为绑定新校验器 `918e4ac6…` 并验证。修正前后 107 个 Android 工程文件完全相同，模拟样本 SHA-256 均为 `5495dd75e1e5e760c12445f09fc9b2547bbbe105514f55d1501408ab989b466b`。配对读取返回 2，原因是模拟、窗口不足和传送，gameplayIntervals 为空。旧 877 记录由当前读取器拒绝。
- 本轮没有运行 Gradle、签发或安装 APK。Android WebView 实际启动、系统文件选择器、真机触控与存档、GPU、FPS、Windows 硬件和完整铁路联程均为 NOT RUN。没有发布新的玩家 ZIP。
