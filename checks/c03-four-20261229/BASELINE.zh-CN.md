# C03 · 127K Four 的角色基线

当前已发 Web 包使用 D。F 仍为 HOLD。这里保留的是只读核验工具与小型检查记录，私包、完整工程、模型、用户资料和依赖不入库。

## 版本关系

- 原始 [R8-69](https://github.com/rrfdth2-sys/WindStars/commit/f9ce431b961a466cb44cfa655973a391966fcc55) 有 849 项源码。[AR2](https://github.com/rrfdth2-sys/WindStars/commit/5a8c65e3bb3f0176c917eca2e1eaad6a147a5b01) 和 [D](https://github.com/rrfdth2-sys/WindStars/commit/a19ea4ae877b9905ca404e7cfecbafed2573d068) 的四击、握剑和跟随配方已经生效。从 69 的原文件在内存重做两个角色源文件，和 Four 逐字节相同。只读核验 D 模型，未重烘。见 [配方回读](derive-D.json)。
- [Four 63de75b](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab) 整树已是 857 项，含 83 个上游锁定项。原私包 ZIP SHA-256 为 `57ea5f16fb6283ec742c7835789a96ab4fd03ee663e4c52723421d16511c5ec4`。核对了 ZIP、解压后 126 项、启动脚本、101 项 Web 和 17 项运行库。见 [模型、时序与各文件摘要](lineage.json)。
- [原生产构建](build-D.json) 以 40 项开关、57 项生效配置重建，Web 101 项全部逐字节一致，70 项静态资源不变。原 `play.mjs --verify` 通过。形象保留 91,612 顶点、169,202 三角形、65 骨、28 动作、1 图元及 1 材质。输入缓冲仍为 225、233、245、250 毫秒。
- [F](https://github.com/rrfdth2-sys/WindStars/commit/777790d000775312366733f84614427d29933073) 的历史落地相交由 3 面增至 4 面。只把原补丁应用到另一份副本用于比较，已验证可逆和重复应用被拒。见 [D](source-D.json) 与 [F](source-F.json)。没有覆盖已发版。

## 复核入口

在私有工作目录准备 [Four 上游复现资料](../k-127-four-20261228/REPLAY.zh-CN.md) 的 857 项 `coach` 源码、匹配的依赖、`flags.json` 和原包。下列 `OLD` 是 [上一轮校验快照](https://github.com/rrfdth2-sys/WindStars/tree/61ef4cddedbc843517e1d77a975d274d08208d40)，`R69` 是含 `coach` 的原 849 项目录。`OBS` 和 `CSS` 为原生产观察脚本和步行样式，构建前检查摘要。使用 Node 24.24.0。目标必须是未使用的目录。

```sh
f=forge/c03-four
node "$f/verify.mjs" "$FOUR" "$PACK" "$ZIP"
node "$f/derive.mjs" "$R69" "$FOUR" "$OLD" "$PACK"
node "$f/stage.mjs" "$FOUR" "$W/D" D
node "$f/stage.mjs" "$W/D" "$W/F" F "$OLD/forge/c03-ar3/stride-on-D.patch"
node "$f/build.mjs" "$W/D" "$PACK" "$R69/inputs" "$OBS" "$CSS" "$W/D"
```

本阶段只做来源与构建核验。保留已发 D 即可回退。地图、铁路、挡架、物理、存档和角色控制均无修改。没有打包、签发或合入。
