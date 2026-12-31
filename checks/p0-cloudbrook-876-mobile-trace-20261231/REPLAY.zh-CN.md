# 隔离复建、验证和撤回

本阶段只准备 Android 工程源码和 Web 资源清单。命令到 Java class 检查与离线夹具为止。不要把 QA 宿主或源码压缩包当作安装文件。

## 输入

- Linux x86-64、Git、Python 3.12.16（启用断言）、Node 24.24.0、OpenJDK 21.0.13.1。JAVA_JAR 指向已授权 Android 35 的 android.jar，ECJ 指向 3.39.0 的 ecj.jar。两个输入都按 [android-check.json](android-check.json) 固定 SHA-256，未把 SDK 放入补充包。
- 私有底包 WindStars-Mirror-K-CloudBrook-Private-20261231.zip，100,073,354 字节，SHA-256 `f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3`。包含完整源码、资源、锁定依赖和复建程序。BASE 是解压后含 rebuild-brook.py 的目录，ZIP 为该原件。
- 私有增量 WindStars-CloudBrook-876-Android-Trace-Source-HOLD-20261231.zip。ADD 指向含 kit、original、old、observer、qa、candidate、samples 的解压目录。只需补充包即可复查原始记录、宿主和端口。全世界重建另需上面底包。各路径均为绝对路径。H 与 REC 用尚不存在的输出目录。避免在旧工作区直接运行补丁。
- kit 对应分支本目录。original 仅含三份受权 Android 原件。old/mobile.patch 固定为 b1a71eb 的原差分，只取 Android 段。observer 的三份输入固定为 daf8788。qa/env.mjs 固定为 aac67d8 的 CPUOnly 工具。candidate 仅用于逐字节比对。samples 为本次隔离样本，无个人档案。

## 快速重放

```bash
set -eu
umask 077
cd "$ADD"
sha256sum -c CONTENTS.sha256
cd "$ADD/kit"
sha256sum -c SHA256SUMS
python3 -B verify.py "$ADD/samples"
mkdir "$H"
python3 -B prepare.py "$ADD/original" "$ADD/old/mobile.patch" "$H/host"
diff -r "$ADD/candidate/android" "$H/host/android"
cmp restore.json "$H/host/restore.json"
python3 -B compile-check.py "$H/host" "$JAVA_JAR" "$ECJ" "$H/classes" > "$H/android-check.json"
cmp android-check.json "$H/android-check.json"
mkdir "$H/rig"
java -Xmx192m -jar "$ECJ" -1.8 -proc:none -encoding UTF-8 -classpath "$H/classes" -d "$H/rig" PortRig.java
java -Xmx128m -cp "$H/rig:$H/classes" art.windstars.realm.PortRig
node wire.mjs "$H/rig:$H/classes" "$ADD/samples" "$H/wire.json"
node ui.mjs "$ADD/candidate/overlay" "$H/ui.json"
python3 -B callbacks.py "$H/host/android/Game.java" "$H/classes" "$ECJ" "$H/mocks" > "$H/callbacks.json"
for n in wire ui callbacks
do
  cmp "$n.json" "$H/$n.json"
done
```

callbacks.py 只抽取方法测试。模拟类中的 send 未直接调用会产生 ECJ 警告，分块接收另由 PortRig 验证。已有 GitHub 证据单独运行 `python3 -B verify.py` 可复算摘要，不需要下载底包。

## 全图 Web 输入复建

```bash
set -eu
umask 077
printf '%s  %s\n' f7d3949eae1bb9028b2b41117a4ec4445441afe2aacf1a4b9f28a4b57454fae3 "$ZIP" | sha256sum -c -
python3 -B "$BASE/rebuild-brook.py" "$REC"
cd "$ADD/kit"
J="$REC/build"
python3 -B stage-web.py "$ADD/observer" "$REC/base" "$J" "$H/mobile" build
diff -r "$ADD/candidate/overlay" "$H/mobile/overlay"
cmp web.json "$H/mobile/build/trace-build.json"
python3 -B assets.py "$J" "$H/mobile/build" > "$H/assets.json"
cmp assets.json "$H/assets.json"
```

若已有验证过的 550da8e 等价复建路径，可复用对应 base 和 build。脚本校验 5,984 项封存清单、原源码树、观察配置和依赖。构建时使用临时 Vite 插件，不在原工程改文件。后续授权使用原宿主时，AndroidManifest.xml、res、Game.java 与 FrameTransfer.java 取自 H/host/android。以 H/mobile/build/web 的 31 项和 J/public 的 70 项作为同一个 assets 根的两个不相交来源，保留相对路径。根目录下直接为 index.html。入口为 `https://appassets.androidplatform.net/index.html`。清单 SHA-256 应为 `6ecaabf3b2051bf28ebace09b4369efe606f56f725183573746a928e6be3ab34`。没有 Windows 启动器依赖。严禁把下段 native 产物当 Android 资源。

## 可选的无光栅路线

```bash
python3 -B stage-web.py "$ADD/observer" "$REC/base" "$J" "$H/mobile" native
cmp native-build.json "$H/mobile/native/trace-build.json"
mkdir "$H/route"
export NODE_PATH="$J/node_modules"
export UV_THREADPOOL_SIZE=1 RAYON_NUM_THREADS=1 OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
timeout 180s nice -n 11 taskset -c 7 node --v8-pool-size=1 --max-old-space-size=3100 mobile-native.mjs "$H/mobile/native" "$H/route" "$H/route/result.json" "$ADD/qa/env.mjs"
node check-report.mjs "$H/route/manual.json"
node check-report.mjs "$H/route/travel.json"
node wire.mjs "$H/rig:$H/classes" "$H/route" "$H/replay-wire.json"
```

核 7 仅为本次云端调度，可按可用核替换。真实墙钟和随机记录 ID 会变化，不能拿新运行的文件去硬匹配本次时间或摘要。未来实际设备导出的完整文件用 `node check-report.mjs 文件路径` 单份校验，并核对 recorder 为 C876-A01、reason、状态、帧数和轨迹。退出码 2 提示记录不完整或存在错配，不能用于对照。

## 撤回

直接停用独立输出，原工程和已交付物仍可使用。需要检查逐层撤销时，prepare.py 与 stage-web.py 内置逆向恢复、重复应用拒绝与重新应用比对。前者从新宿主退回旧独立宿主再回到原件，后者还原原观察器。不要在主线、真实用户目录或已有安装上执行撤回。
