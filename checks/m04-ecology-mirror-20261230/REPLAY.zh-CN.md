# 在授权本地副本复核

使用 [bcba724 存档版](../k-mirror-save-preview-20261229/REPLAY.zh-CN.md) 对应的已核对输入和 [e6d14ae 构建说明](../k-mirror-desktop-20261229/REPLAY.zh-CN.md) 中的授权工具链。此处只包含差异、复核脚本与摘要。需要 Linux、Python 3.10 以上、Git、Node.js 24.24.0 和原依赖。脚本在本地工作，不下载、安装、发包或导入存档。

- `HERE` 为本目录，`SOURCE` 含存档版的 `coach`、`flags.json` 和已安装的 `coach/node_modules`，相邻 `build/observed.json` 供比对。
- `BASE` 为解压后的原存档版入口目录。网页清单的 SHA-256 为 `41bd43c07a33c6ba583bd92fac18774ae8a87337bee21f25aa0d3a4fef0cdd16`。
- `PUBLIC70` 含原 70 项静态资产，`INPUTS` 含编译用 `flora.json` 和 `field-habitat-v1/districts.json`。`REF` 含原 `observe.mjs` 和 `walk.css`。
- 使用绝对路径。`OUT` 必须是尚不存在的独立私有输出路径。为节省磁盘，未改文件用同文件系统硬链接，依赖使用链接。**输出中的已有文件也按只读对待**，编辑前另建副本。

```sh
set -eu
umask 077
python3 -B "$HERE/build.py" "$SOURCE" "$BASE" "$PUBLIC70" "$INPUTS" \
  "$REF/observe.mjs" "$REF/walk.css" "$OUT"
GOMAXPROCS=1 node "$HERE/check.cjs" "$OUT" "$INPUTS" "$PUBLIC70"
for f in audit.json contracts.json geometry.json
do
  cmp "$HERE/$f" "$OUT/$f"
done
```

`build.py` 在变动前校验原树、静态资源、入口和依赖，验证不能重复打补丁，反向应用后核对 860 个原文件，再次正向应用并构建。原始入口和候选均执行 `node play.mjs --verify`。构建工具只替换私有测试启动器中网页摘要及测试资料目录标识。运行依赖、原样式、地图挂载、主循环及存储检测保持不变。测试目录仅用于临时核验，不能作为交付包分发。

正常撤回直接继续使用原包。若要在未编辑的隔离源码副本中撤回增量，先停用候选，再执行下列命令，命令不涉及存档。已有构建不会随源码撤回自动改变。

```sh
cd "$OUT/coach"
git apply --no-index --reverse --check "$HERE/bower.patch"
git apply --no-index --reverse "$HERE/bower.patch"
```
