# A03 复核

- 在仓库中同时保留相邻的 A02 检查目录。执行 `sha256sum -c SHA256SUMS` 和 `python3 -B verify.py`。roundtrip.gz.b64 含两份原生记录和历史三份动作/采样摘录。可把 9b693874 的 routes.json.gz.b64 原文件作为 verify.py 的第一个参数校验摘录。
- 脱敏报告不含游戏、依赖和完整源码。获授权时使用 A02 的 contract.json 中固定的 DRYBANK、A01、P1、DRIVING 原 ZIP 和 [A03 15 项增量](delta.json)。Linux x86-64，Node 24.24.0，Python 3，Git，独立可执行输出目录。执行 `python3 -Bu replay.py "$DRYBANK" "$A01" "$P1" "$DRIVING" "$A03_SOURCE" "$NEW" "$API35_JAR" "$ECJ_JAR"`。最后两个参数用于 Java 和回调检查，可同时省略。不得使用 Python -O。
- 原 A01 模板、原输入、工具和观察记录均先校验。恢复 A02 后只在新树应用差量、校验反向撤回、重放，锁定 3 项变化的源码钉和转换后的主模块。类型检查、两套 Vite 输出、两目标小场景挂点校验、独立 Android 源目录及读取器都在 NEW 内。release/job/brook/coach 是编译源，额外 CSS 在编译后按固定字节添加。handoff/AndroidProject 为工程源码。仅校验源码与合成数据，不运行 Gradle。
- 原录像用 CPU 宿主复算时，对每个 `K=pc` 或 `K=mobile` 指定全新 SESSION 目录。执行 `python3 -B session.py "$NEW/base" "$NEW/release" "$SESSION" "$DRIVING" "$K"`，再执行 `NODE_PATH="$NEW/base/kit/node_modules" node --v8-pool-size=1 world.mjs "$NEW/base" "$NEW/release" "$SESSION" "$SESSION/raw.json" "$K"`。计时受机器影响，只有确定性字段可逐项比较。无需执行此步骤来阅读已有证据。
