# 私测构建与撤回

以 [P0-129 的归档提交](https://github.com/rrfdth2-sys/WindStars/commit/ada39e68bec4483f47605fc520a4ce9323850833) 为证据分支起点。[candidate.patch](candidate.patch) 直接适用于 [5494666 对应的 R8-63 原源码](https://github.com/rrfdth2-sys/WindStars/commit/54946666744e73fb7a04f08e4ecc4f8946621537)，不依赖 129 的补丁。只在隔离目录、明确打开 `VITE_WS_PRIVATE_P0_STATIC132=1` 的构建中执行。未打开时选择原版。只在当前私测渲染器可用的 `__p0Static132.active=false` 还允许在同一会话内立即停止使用批次。正式回退可直接取原包或运行 off 构建。

## 构建核对

- [原料核对](identity.json)重新验证 854 项源文件、原交付包 SHA256SUMS 共 126 项、101 项 Web、17 项运行时和启动器，以及固定依赖版本。原料没有写入。
- [开启](on.json)的补丁哈希前缀是 `31e24418`，Web 清单是 `2b424072`。仅增加静态盒体模块，修改已有 P0-59 挂载点、三个视觉创建点和私测构建白名单及文件哈希。70 项固定资源、17 项运行组件保持原样，30 项存储、6 项拒绝测试及 29 个可达代码块通过。启动器只换了 Web 清单摘要。
- [实测构建](measured.json)使用补丁 `ca392569`。首次关闭开关时 Rollup 在原渲染模块保留了一次无用的阴影类型和图层读取，关闭版的字节检查拒绝了它。最终补丁在该条件前显式加编译期开关，并同步更新文件指纹。重新打包后，开启构建与已测构建的完整 runner 经 `diff -qr` 逐文件相同，Web、运行组件、启动器哈希均一致。
- [默认关闭](off.json)和[逆向撤回](reverse.json)各自构建并通过 TypeScript 和入口 `--verify`。两者均复现原交付的全部 101 项 Web、17 项运行时和启动文件。逆向应用还恢复原 854 项源码。未改动地图、路权、物理或存档。

## 复核命令

在本目录执行。参数定义沿用 [P0-129 构建说明](../p0-129-draw-20261228/BUILD.zh-CN.md)，保留同级 129 证据目录以复用 `identity.py`。目标目录需尚未创建，且与输入允许硬链接。脚本仅为有变化的文件创建独立副本。不要原地编辑输出目录中的其他硬链接。

```sh
python3 -B build.py "$BASE63" "$DELIVERY63" "$INPUTS" "$OBSERVER" "$NEW/on" on
python3 -B build.py "$BASE63" "$DELIVERY63" "$INPUTS" "$OBSERVER" "$NEW/off" off
python3 -B build.py "$BASE63" "$DELIVERY63" "$INPUTS" "$OBSERVER" "$NEW/reverse" reverse
node guards.mjs "$NEW/on/coach"
```

也可在只包含本次补丁的独立源码副本中，执行 `git apply --check -R candidate.patch` 后再执行 `git apply -R candidate.patch`。本目录只含私测差分、复查脚本与脱敏记录，不含原包、画面、存档或浏览器资料。
