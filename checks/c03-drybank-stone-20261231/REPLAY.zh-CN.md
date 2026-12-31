# 只复算或在新目录重建

本分支只存脱敏证据和关闭的 C 差分。不要覆盖任何已交付版本。原始输入是 WindStars-K876-DryBank-Private-20261231.zip，104,604,866 字节，SHA-256 为 `45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef`。不需要个人档、签名或设备。

## 无游戏复算

在本目录使用 Python 3.12 和 GNU coreutils。原生原始流为 JSON Lines，经 gzip 后 Base64 保存。Web 文件是直接记录的 JSON Lines。校验程序锁定本次实际回执，明确要求重现了 HOLD 反例。复核成功不代表游戏修复通过。

```bash
set -eu
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - summary.json
```

## 匹配原离线输入

Linux x86_64 glibc、Node 24.24.0、Git、支持硬链接及符号链接的同一文件系统。使用新的空目录，保留至少 1 GiB。各路径均用绝对路径。ZIP 是原私包，BASE 是其解压后的顶层目录。REC、WORK 尚不存在并位于解压目录之外。EV 是本证据目录。OBS 是私有复核增量内的 observer，PRIOR 为其中的 prior。也可以从 [daf8788](https://github.com/rrfdth2-sys/WindStars/tree/daf878889d3f5b1e05b7306fe8511be6045c13df/checks/p0-cloudbrook-frame-876-20261231) 取 build.py、overlay.mjs、frame-core.mjs，从 [aac67d8](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs) 取 env.mjs 放在 OBS，再从 [99e1b9a](https://github.com/rrfdth2-sys/WindStars/blob/99e1b9acfade01f7d25c18e7eaf350fb7794eef1/checks/c03-cloudbrook-876-controls-20261231/native.mjs) 取 native.mjs 放在 PRIOR。脚本先核这几项的固定摘要。

```bash
set -eu
umask 077
mkdir "$WORK"
(cd "$BASE" && python3 -B rebuild.py "$REC")
KIT="$REC/baseline/base"
CLOUD="$REC/baseline/build"
A="$REC/patched"
C="$WORK/candidate"
cd "$EV"
python3 -B build.py "$ZIP" "$KIT" "$CLOUD" "$A" "$C"
cmp "$C/receipt.json" build.json
python3 -B prepare.py "$OBS" "$KIT" "$CLOUD" "$A" "$C" "$WORK/cpu"
cmp "$WORK/cpu/observers.json" observers.json
python3 -B geometry.py "$A" "$EV" | cmp - contact.json
python3 -B support.py "$A" "$EV" | cmp - support.json
python3 -B scope.py "$A" "$EV" "$C" "$CLOUD" "$CLOUD/public" | cmp - scope.json
```

实际使用本地现成的已恢复输入，核对外包完整摘要、120 份入口文件、876 份工程文件、3,234 份依赖和锁定工具，再从独立副本构建 C。构建脚本验证重复补丁被拒、反向逐字节恢复及重应用。候选启动器只替换 Web 摘要和私有目录标识。回退直接使用未动过的 A，不要往原包应用差分。C 无正式激活入口。

|清单|A|C|
|---|---|---|
|876 项源|34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145|7f0360c2a9fc664b68b43b17af3061f2fa68053e56996b8fb0ffb287be477025|
|101 项 Web|574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee|e1476c214767ffcddbd514f279e1adb22c281c8020565d9191bd2da63bb5cc6c|

## 需要复现实验时

```bash
export NODE_PATH="$CLOUD/node_modules"
for arm in A C
do
  mkdir "$WORK/route-$arm"
  node native.mjs "$WORK/cpu/$arm/stock" "$OBS/env.mjs" "$WORK/route-$arm" "$arm" "$PRIOR/native.mjs"
done
mkdir "$WORK/neutral" "$WORK/recordings"
node neutral.mjs "$WORK/cpu/C/stock" "$OBS/env.mjs" "$WORK/neutral" C "$PRIOR/native.mjs"
python3 -B collect.py "$WORK" "$WORK/recordings"
python3 -B seal.py "$WORK" "$WORK/recordings" neutral
```

如需重新实绘，BIN 指向 lease.json 锁定摘要的 Chromium。独占锁冲突立即退出，两个版本串行运行。实测每帧命中 6 个固定步，浏览器输入交付时间与设备负载有关，重放时检查事件接收步号，允许不同墙钟。请勿使用个人资料目录或并发启动。

```bash
python3 -B once.py "$A/CloudBrook-Private" "$C/CloudBrook-Private" "$BIN" "$WORK/web"
python3 -B seal.py "$WORK" "$WORK/recordings" web
```

原始摘要对应本次测量。触摸时间、闭锁原因、截图哈希及程序计时均保留，不用软件耗时推断硬件性能。重新采集请存到独立路径，勿以新流覆盖旧失败记录。
