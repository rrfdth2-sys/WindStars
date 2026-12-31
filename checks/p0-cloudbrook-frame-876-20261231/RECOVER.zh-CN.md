# 876 云溪逐帧记录 · 私有离线复建

游玩只需压缩包内的启动入口。以下说明供复建人员使用。

原包为 WindStars-Mirror-K-CloudBrook-Private-20261231.zip，SHA-256 为 `f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3`。保留这份已独立核验的完整包。它包含原版源码、原版与生态增量、依赖、旗标和资源封存。诊断包仅增加可撤销的构建脚本、诊断源码和编译结果，不重复存放此离线输入包。

在 Linux x86-64、Python 3.11+、Node 24.24.0、Git 下，将原包和诊断包解压到不同目录。以下路径均采用绝对路径。BASE 是原包解压后含 rebuild-brook.py 的目录，ZIP 是上述原 ZIP 路径，REC、WORK、AUDIT 是尚不存在的目录，SCRIPTS 指诊断包 kit 或本阶段 GitHub 目录。

```bash
set -eu
umask 077
python3 -B "$BASE/rebuild-brook.py" "$REC"
cd "$SCRIPTS"
python3 -B build.py "$REC/base" "$REC/build" "$WORK" build
python3 -B assemble.py "$REC/build/CloudBrook-Private" "$WORK"
python3 -B package.py create "$WORK" "$ZIP"
python3 -B package.py check "$WORK/WindStars-CloudBrook-876-Trace-Private-20261231.zip" "$AUDIT"
```

仅使用全新输出目录。重建后应得到 876 份相同源码、57 项有效配置、29 个入口可达模块块、101 项 Web 清单。基线清单 `df1be56ee50f45b8656c6f781482c472be0a85fb7af144b202ec68acb158e72e`，测量清单 `aade8792df3757ac7a3f66cb8e0491c335f3654b866ff53488359317aa43cf92`。ZIP 字节复现还依赖 Python 和压缩库版本。优先核对成员哈希与分支证据。

两种启动方式均不修改原产品。原有 120 个文件逐字节比对，原命令移至 kit/stock-command.txt 避免误用旧档。原始 play.mjs 仅供 trace.mjs 核对基线，勿单独启动。control.mjs 只改浏览器资料目录名。trace.mjs 将原 70 项固定资源和 31 项观察版输出合成独立清单。对照世界没有逐帧观察器。卸载诊断时关闭本包，停用本目录即可，不需要清理原用户数据。
