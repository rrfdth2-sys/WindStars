# 完整世界存档版复核

## 组装

从 [e6d14ae 的复现说明](../k-mirror-desktop-20261229/REPLAY.zh-CN.md) 取得已授权的修复版树 `UNIT`、原 Mirror K 源码目录 `CODE`、原始 70 项资源 `PUBLIC70` 和原 Mirror K 私有 ZIP `OLD`。`UNIT` 即上次构建的 unit 目录，`CODE` 为原 stage/source/coach，`REF` 指向 e6d14ae 的 checks/k-mirror-desktop-20261229。构建脚本核对引用证据的摘要并运行离线复核，无需再做全套存档往返。不要包含真实用户档、资料目录或密钥。

使用 Linux、Python 3.10 以上、Node.js 24.24.0、Git 和原依赖。所有路径为绝对路径，`HERE` 为本目录，`TEMP` 指向新的私有工作目录，位于版本库和输入目录之外。

```sh
set -eu
umask 077
mkdir "$TEMP"
python3 -B "$HERE/pack.py" "$UNIT" "$REF" "$OLD" "$PUBLIC70" "$TEMP/delivery" "$TEMP/open"
cmp "$TEMP/delivery/receipt.json" "$HERE/receipt.json"
RUNNER="$TEMP/open/WindStars-127K-Mirror-K-Saves-Preview"
(cd "$RUNNER" && sha256sum --quiet -c SHA256SUMS && node play.mjs --verify)
```

脚本从已验目录逐字节复用 120 个运行文件，从原包读取历史路线和两张图，再加入新版说明及校验文件。清单与游戏内容来自同一构建。归档使用固定时间及排序，压缩库差异可能影响压缩文件摘要，入口试验限定本次精确归档。

## 复核解压目录

`STATION` 只能是 e6d14ae 中 Profile A 真实导出的合成站台文件，807 字节，SHA-256 为 `5352230252e643abde802e809c8e4cf5f7283f45b119d62b5b40932d0ddbe6eb`。该文件只留在私有测试工作区，未打入 ZIP 或提交版本库。没有此输入时请保留未测结论。不要使用玩家资料。浏览器为相同云端软件图形 Chromium，系统路径及摘要沿用上次验证。

```sh
flock -n -E 73 /tmp/windstars-render-serial.lock nice -n 12 ionice -c3 taskset -c 0-6 python3 -B "$HERE/launch.py" "$REF" "$CODE" "$RUNNER" "$CHROMIUM" "$STATION" "$TEMP/smoke"
```

锁忙退出码 73，资源不足为 72，立即停止。差分只应用于私有临时目录中的测试驱动副本。运行 Play-High.cmd 末行对应的 Node 主程序和 `--high` 参数，额外预加载外部观察及输入驱动，测试分支未启用。仅将浏览器二进制和显示选项适配到隔离的 Linux 云端，使用无头软件图形及关闭沙箱的测试环境。包内 Windows 启动器的沙箱配置未改，未在 Windows 验证。云端的离线处理、档案隔离、导出和导入均按原逻辑执行。只在可信的隔离环境运行测试驱动。游戏内事件和状态只读，鼠标键盘按真实控制输入，选档走应用文件选择器。

自然出生和站台之间有明确的菜单导入与重载。两段不能合成从草原到高站或地下的连续联程。完整档案往返依据同一运行树的旧证据，Windows 双击、Android、真实玩家旧档及车辆动态净空不在云端短测范围。

## 核验原始记录和下载文件

同一输入重新运行后，可用下列命令逐项检查新记录。文件名带随机值，运行步数、采样时机和导出摘要可能与留档不同。

```sh
python3 -B "$HERE/verify.py" "$TEMP/smoke"
```

仅核验本次留档时不需要完整源码或浏览器。下载后把 `DOWNLOADED` 设为实际 ZIP 的完整路径。校验器只读，不解压也不执行包内程序。

```sh
cd "$HERE"
sha256sum --quiet -c SHA256SUMS
python3 -B verify.py | cmp - gate.json
python3 -B verify-download.py "$DOWNLOADED" | cmp - library-check.json
```

`release.json.gz` 解压后是本次菜单、按键、车站按钮、状态摘要和渲染帧的原始脱敏记录。每个文档分别计步，渲染帧采样不覆盖所有内部求解步。`run.json` 另存进程关闭后的文件摘要。记录只含合成测试数据的必要字段与摘要，无可直接导入的存档。

## 撤回

关闭游戏和启动器，从原包的独立解压目录打开旧版。两版资料目录各自保留。不要混装新旧启动器、网页、运行依赖或复制 Profile。源码层回退按上游复核说明逆序进行，本次不改游戏代码。
