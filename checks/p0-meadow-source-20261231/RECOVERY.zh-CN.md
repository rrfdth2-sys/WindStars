# R8-69 早期完整世界的独立复建

目标是为地表草场试验找回可重复、可回退的原始输入。用两份原有私有文件重新构建，TypeScript 检查通过，生产 Web 与历史交付的 100 项逐字节相同，原启动器回读通过。未使用 APK。证据见 [输入](recovery.json) 与 [构建](first.json)。

| 私有输入 | SHA-256 |
|---|---|
| WindStars-R8-69-Source849-Private.zip | `7a2f9466734facf28ea540f55ecccec07e39c3a18a63ed7cb4f1300f55234170` |
| WindStars-R8-69-Web.zip | `0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671` |
| 849 项原树 | `87aa56313129457671257ca308a2fafa9a08ff3c3e49364aa21604533746c82f` |
| 100 项 Web | `809381dba46ef1643a5ef86352706da4e96d5b29323122f6156e4eb4979e592a` |

[原 69 交付核验](https://github.com/rrfdth2-sys/WindStars/blob/f9ce431b961a466cb44cfa655973a391966fcc55/checks/p0-local-20261224/69-r8/README.zh-CN.md) 中 source.json 和 web-coach.json 两个 Git 对象与私有包对应件一致。原始锁文件、8 项环境版本、4 项 Three 摘要和 34 项应用开关全部核对。源码包内地区与植被两个输入、配套 Web 中回程、井区、原角色模型三个输入均与 resources.json 一致。70 件固定资源只从配对的 69 取用。原版构建器另需早期现场快照和原本地路径，未找回，未修改、未运行旧构建器或出具其收据。

本次按[项目独立复建方法](https://github.com/rrfdth2-sys/WindStars/blob/ce6086ec6d53c1ebe3cc816f04604ca18d37642a/checks/p0-128-four-20261229/build.py)从固定的实物输入直接运行未修改的 vite.m02-world.config.ts，使用本版原始选项。只在 **100 份输出逐项匹配** 时认可该参照。没有移植 Four 的地图、选项或产品脚本。

## 复核

Linux、Node 24.24.0、Python 3.11，依赖见 [recovery.json](recovery.json)。将 SRC 和 WEB 指向本人原私有文件，DEPS 指向与 package-lock.json 同目录的已安装 node_modules。两个输出目录必须不存在，私有目录勿放进 Git。

~~~sh
set -eu
umask 077
D=$(mktemp -d)
python3 -B baseline.py "$SRC" "$WEB" "$DEPS" "$D/original"
python3 -B build.py "$D/original" "$D/original/coach" "$D/first"
cmp recovery.json "$D/original/recovery.json"
~~~

原启动器 `node play.mjs --verify` 在独立目录返回 OK 100 及同一摘要。类型检查和构建分别用时 15.146、7.735 秒。该记录仅说明 R8-69 原版可恢复，尚不能直接复原 861 文件的 437291b 或 870 文件的 454818c。请保留这些版本的原始校验，缺失文件须以原始输入或经过检验的差分逐级补足。未触及其他工作目录、正式地图、冻结线、主线或玩家档，未上传私有包和模型，未发 APK，新轨 0 m。
