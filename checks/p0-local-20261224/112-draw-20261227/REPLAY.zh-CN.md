# P0-112 · 离线复核与回退

第一轮 [6 项回读](round1.json)固定原版普查。第二轮 [9 项回读](round2.json)固定差分、构建和合成检查。第三轮只增加证据与说明、加入 A/B 启动分支，不改第二轮差分。所有指令均从本目录执行。需要启用 Python 断言。

## 直接核对本次数据

```sh
sha256sum -c SHA256SUMS
python -B verify.py | cmp - result.json
python -B negative.py | cmp - negative.json
```

[verify.py](verify.py)从 [evidence.json](evidence.json) 复算分位、相邻配对、同帧展开摘要与实际计数关系、矩阵上传参数量、画质设置、求解步和安全状态，另核对四帧选型估计。脚本成功代表证据内部一致，发布判定仍为 HOLD。[反例](negative.json)在内存副本中分别篡改 30 项，应全部被拒绝。脱敏文件含像素和有序对象摘要、像素差异数值及原记录 SHA-256，不含原像素、变换、场景源树、存档或诊断资料目录。只凭摘要无法重新计算原像素。

## 原工作区重建说明

只在已有授权的隔离工作区使用。原程序、依赖、模型、地图、浏览器和完整包不随本差分分发。

* CHECKS104 指 [104 检查目录](https://github.com/rrfdth2-sys/WindStars/tree/bccdebad36ed314b561183d7af50cb5aa4c36788/checks/p0-local-20261224/104-grass-20261227)。只导入哈希已固定的 prepare.py 校验函数。
* CHECKS96 指 [合流检查目录](https://github.com/rrfdth2-sys/WindStars/tree/dca786730f968879a06f839a26b68c697d42f74e/checks/unified-69-8385-20261227)，含原 build.json 和 observe.mjs。SOURCE96 是原合流 B 工作树根目录，含 coach、既有 node_modules、flags.json 和 manifest.local.json。INPUTS 是原 M02 输入目录，同级有 fixed。
* LOCAL 是全新的私有工作目录，stock 指向已经核验的 96 原版离线目录，包括 play.mjs、web 和 runtime。构建对目录逐字校验，用原包 D 模型替代更早 fixed 内的对应文件。未使用其他试验补丁。BROWSER 为哈希已固定的云端 Chromium。如果 stock 为符号链接，直接调用启动器校验前先取真实路径。启动器按模块 URL 识别命令行入口，本次补充校验首次通过链接调用没有输出，改用真实路径后返回 OK 101 和原包摘要。build112.py 已在校验前解析此路径。
* [on](on.json)、[off](off.json) 和 [rollback](rollback.json) 均依次在独立新目录构建。工具先比对 853 项源和原包，再检查仅五处路径改变，正反向验证后构建。每次执行 TypeScript 无输出检查、30 项存档边界和 6 项读前拒绝。原 70 项固定资源和 17 项运行时均保留。打开候选为 37 个显式开关，关闭时恢复 36 个。关闭或撤销后均与原版 101 项 Web 和启动器逐字一致。撤销后源码摘要亦一致。

```sh
for mode in on off rollback
do
  python -B build112.py "$CHECKS104" "$SOURCE96" "$CHECKS96" "$INPUTS" "$LOCAL" "$mode" || exit 1
  cmp "$LOCAL/$mode/candidate.json" "$mode.json" || exit 1
done
node guards.mjs "$LOCAL/on/coach" | cmp - guards.json
```

本轮的两次启动已结束。下列为同一方法的复现入口。原包诊断在选择构件之前执行，候选只运行一次 A/B。serial.py 在浏览器空闲时低优先级串行启动，遇到第二个浏览器标记或资源不足会停掉自己的任务。只使用全新离线临时资料与 8 个合成旧键。路径必须尚未存在。不得与其他调试负载并发。

```sh
python -B serial.py "$LOCAL" "$BROWSER" stock census
python -B analyze.py "$LOCAL/census/record.json" > "$LOCAL/census.aggregate.json"
python -B serial.py "$LOCAL" "$BROWSER" on pair
python -B verify.py "$LOCAL/pair/record.json" > "$LOCAL/paired.aggregate.json"
```

在独立检查副本中将本次重算的 census.aggregate.json 和 paired.aggregate.json 分别作为 census.json 和 evidence.json，执行以下统计。split.py 只接受与当前 census.json 中记录摘要相符的私有原始记录。自然启动受 RAF、负载和动画时刻影响，不能要求跨趟像素哈希或帧数值完全一致。

```sh
python -B split.py "$LOCAL/census/record.json" > valley.json
python -B verify.py > result.json
python -B negative.py > negative.json
```

## 撤回

保持原版入口即可。没有替换正式程序。如果需要在实验树撤销，在与补丁完全对应的 on/coach 副本执行下列两步，PATCH 指本目录 candidate.patch 的绝对路径。不要在未核对摘要的工作树执行。

```sh
git apply -R --check "$PATCH" && git apply -R "$PATCH"
```

主程序没有修改 RAF、物理、输入或世界更新。主画面和反射按原顺序独立合批，影图继续使用原场景。严格视觉一致、真实设备提交与整帧消耗、完整乘坐和多视角操作仍需独立验证。未经验证不要将本候选放入正式构建。
