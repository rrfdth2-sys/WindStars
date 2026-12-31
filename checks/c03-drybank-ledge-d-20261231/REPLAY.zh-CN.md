# 只复算或在新目录重建

本分支只存脱敏证据和关闭的 D 差分。不要覆盖任何已交付版本。原始输入是 WindStars-K876-DryBank-Private-20261231.zip，104,604,866 字节，SHA-256 为 `45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef`。不需要个人档、签名或设备。

## 无游戏复算

在本目录使用 Python 3.12 和 GNU coreutils。原生原始流为 JSON Lines，经 gzip 后 Base64 保存。Web 文件是直接记录的 JSON Lines。校验程序锁定本次实际回执，明确要求重现了 HOLD 反例。复核成功不代表游戏修复通过。

```bash
set -eu
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - summary.json
```

## 匹配原离线输入

Linux x86_64 glibc、Node 24.24.0、Git、支持硬链接及符号链接的同一文件系统。使用新的空目录，保留至少 1 GiB。各路径均用绝对路径。ZIP 是原私包，BASE 是其解压后的顶层目录。REC、WORK 尚不存在并位于解压目录之外。EV 是本证据目录。OBS 是私有复核增量内的 observer，PRIOR 为其中的 prior。也可以从 [daf8788](https://github.com/rrfdth2-sys/WindStars/tree/daf878889d3f5b1e05b7306fe8511be6045c13df/checks/p0-cloudbrook-frame-876-20261231) 取 build.py、overlay.mjs、frame-core.mjs，从 [aac67d8](https://github.com/rrfdth2-sys/WindStars/blob/aac67d80b9b4e3bb91247b0b53e72f7543282415/checks/p0-mobile-present-20261230/env.mjs) 取 env.mjs 放在 OBS，再从 [99e1b9a](https://github.com/rrfdth2-sys/WindStars/blob/99e1b9acfade01f7d25c18e7eaf350fb7794eef1/checks/c03-cloudbrook-876-controls-20261231/native.mjs) 取 native.mjs 放在 PRIOR。脚本先核这几项的固定摘要。

PREV 是 [d68acd7 下的旧 A/C 证据目录](https://github.com/rrfdth2-sys/WindStars/tree/d68acd7b9765813b485b30948a6749c22c82d9a3/checks/c03-drybank-stone-20261231)。只读取清单、几何计算工具及原始结果，旧补丁不参与构建。无游戏复算无需 PREV。需要复算全部来源时按该提交取齐 31 项与 SHA256SUMS。取同一分支本次提交下的同级旧目录也可。

```bash
set -eu
umask 077
mkdir "$WORK" "$WORK/survey"
(cd "$BASE" && python3 -B rebuild.py "$REC")
KIT="$REC/baseline/base"
CLOUD="$REC/baseline/build"
A="$REC/patched"
D="$WORK/candidate"
cd "$EV"
python3 -B bake.py "$A" "$PREV" "$WORK/survey"
cmp ledge.patch "$WORK/survey/ledge.patch"
cmp bake.json "$WORK/survey/bake.json"
python3 -B build.py "$ZIP" "$KIT" "$CLOUD" "$A" "$D"
cmp "$D/receipt.json" build.json
python3 -B prepare.py "$OBS" "$KIT" "$CLOUD" "$A" "$D" "$WORK/cpu"
cmp "$WORK/cpu/observers.json" observers.json
python3 -B basis.py "$PREV" "$EV" "$A" "$D" "$CLOUD" | cmp - basis.json
python3 -B audit.py "$A" "$PREV" "$EV" | cmp - geometry.json
python3 -B audit.py "$A" "$PREV" "$EV" web | cmp - web-geometry.json
```

本次复用现有恢复目录和原依赖，在独立位置构建 D 一次。原私包验完整 104,604,866 字节，原启动目录 120 项、工程 876 项和 3,234 份依赖受摘要约束。构建时重复应用被拒，逆向复原和重新应用均核到字节。D 启动器仅更新 Web 摘要和隔离 QA 目录名。回退直接使用未改动的 A，不在正式目录应用差分。

|清单|A|D|
|---|---|---|
|工程|34267cc88a3c14bd32276e876be7d350b503556814c215638df50d0540e6d145|6d216453c11fc514327e0903eaa03cfe4e886a64887c1c096c25eac0c361ff6a|
|Web|574e2a40605c3647f4a923c9104b78c85f83a2d3c0a764126ae6c4fca6fe28ee|61b9c614db28cb6d6b3cc6df0c0e853b49ab1becdb38108ab086b11bd8be091e|

## 仅供受控重现

当前已收口。以下手段供未来查证，不能据此启用 D。输入回调和观察器均从锁定工具派生。CPUOnly 由原游戏更新角色和碰撞，观察器保留固定步和状态采样，未测 GPU。两条路径在独立进程串行执行。脚部采样由读取的实际骨骼局部矩阵重建，不回写角色。局部显存和完整模型数据均未存入证据。原运行环境提供 CPU 0–7 的亲和性。

```bash
mkdir "$WORK/recordings"
bash serial.sh "$EV" "$WORK" "$CLOUD" "$OBS/env.mjs" "$PRIOR/native.mjs"
python3 -B collect.py "$WORK" "$WORK/recordings" native
node feet.mjs "$WORK" "$CLOUD" "$A" > "$WORK/recordings/feet.json"
```

实绘要求与 lease.json 摘要一致的 BIN 和空闲独占锁。单页全新隔离目录，仅 D 的原启动器，浏览器真实触摸事件交付步号可能随负载变化。锁忙立即退出。程序记录启动、输入、原始读数和退出，禁止覆盖旧流。

```bash
python3 -B once.py "$A/CloudBrook-Private" "$D/CloudBrook-Private" "$BIN" "$WORK/web"
python3 -B collect.py "$WORK" "$WORK/recordings" web
```

`frame` 的列顺序见 native.json，每行首项是类型。其余原生行中，`contact` 依次为步号、控制器触地、游戏触地、墙标记、实际相对位移和返回碰撞列表。碰撞项依次为是否界石、形状、法线、见证点、有无父刚体、是否传感器。`terminal` 记录额外查询前后状态、八向射线及球扫、七处落点。geometry.json 的 seats 依次为 x、z、D 射线高度、D 剑技高度、D 法线 y、模型顶面、代理顶面、C 剑技高度、C 法线 y。空值表示无有效结果。胶囊正间隙截于 0.10 米，负值保留。Web 窗口以 step 为准，wall 单位毫秒。屏幕读回异步跨越多步，未将截图当作指定单步姿态。观察值与程序时长均不作硬件帧率依据。
