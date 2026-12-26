# R8-72 核验入口

**处置为 HOLD。** 不进入 Windows 试用或默认启动。保留 69 的目录和原始启动器。所有交互校验都在独立临时目录、离线临时浏览器档案和合成输入中完成。未读取或提交真实玩家存档。

## 仓库内复算

在本目录执行 `node audit.mjs`。只读现有脱敏差异和统计。会重算 4 次原生、4 次正式 Web 的窗口，核对 9 个回退、3 轮结果、构建与恢复摘要，并在内存中拒绝 17 份故意改坏的数据。成功只代表所记录的 HOLD 一致，不解除发布限制。

## 私有构建

需 Node.js 24、Git、Python 3 以及已在同一云端校验过的来源。依赖、打包运行时和工件不入库。脚本按内容校验输入，路径为参数。准备独立空父目录，所有写入目标必须尚不存在。与 69 临时输入使用同一文件系统，复用依赖和只读的未变文件。仅四个源码文件复制后编辑。

|参数|输入|
|---|---|
|CHECKS57|57 的 `checks/r8-unified-20261226`，含固定摘要的 `inputs.mjs`|
|BASE69|真实 69 ON 私有工作目录，含 coach、web-coach、run69.mjs 及校验清单|
|STAGE69|已验证的 69 私有打包目录，含原构建脚本、运行时、启动器和 package-proof.json|
|REC、SEED|原 54 恢复目录和核对过的合成种子|
|SEAL67|67 的私有 seal 夹具目录，含校验固定的 yard.mjs、host.ts、input.json|
|CHECKS69、NATIVE65|69 的 checks/p0-local-20261224/69-r8 和 65 的私有原生夹具工作目录|
|OUT、CHROMIUM_BIN|独立新父目录和云端已固定版本的 Chromium 可执行文件|

```sh
node build.mjs "$CHECKS57" "$BASE69" "$REC" "$OUT/on" on
node build.mjs "$CHECKS57" "$BASE69" "$REC" "$OUT/gate" gate-only
node build.mjs "$CHECKS57" "$BASE69" "$REC" "$OUT/off" off
python3 package.py "$STAGE69" "$OUT/on" "$OUT/stage" "$OUT/held.zip"
node "$OUT/stage/WindStars-R8-72/play.mjs" --verify
```

原 34 个开关均保留，67、65 严格选项保持打开。只在 on 加入 `VITE_WS_PRIVATE_P0_TRIP_72=1`。gate-only 在差异存在时关闭 72，仍有共享代码。off 在编译前撤销整个差异，所有源文件与产物分别和 69 逐项比较。不要在原目录上运行补丁。若只需要恢复体验，继续使用原 69 目录与启动器即可。

## 私有测试与提取

下面给出生成相同报告的路径约定。原生在原模拟中从恢复点走到站台，使用原 UI 事件、真实控制器、Three.js 场景和 Rapier。Web 从 65 的合成站台起点启动，无预造列车、车座或授权。浏览器通过 Playwright 操作实际按钮，走路与防误触测试沿用 69 的合成键盘事件。整个过程不覆盖时钟或位置。首次筛选与最终对照分开存放。下列各参数均由调用方在本地展开。

```sh
native72_run() {
  node native.mjs "$1" "$2" "$CHECKS57" "$SEAL67" "$BASE69" "$3" "$REC" "$SEED" "$OUT/$4"
}
native72_run A brake "$BASE69/coach" A1
native72_run B brake "$OUT/on/coach" B1
native72_run B brake "$OUT/on/coach" B2
native72_run A brake "$BASE69/coach" A2
native72_run B trip "$OUT/on/coach" trip
node measure.mjs native "$OUT/native-ABBA.json" "$OUT/A1" "$OUT/B1" "$OUT/B2" "$OUT/A2"
node route.mjs "$OUT/A1" "$OUT/trip" "$OUT/route.json" --record-hold
node residual.mjs "$CHECKS57" "$OUT/on/coach" "$OUT/trip" "$OUT/residual.json"
for fault in unknown geometry door pose speed pin occupied owner wrongzone
do
  native72_run B "$fault" "$OUT/on/coach" "$fault"
done
node measure.mjs faults "$OUT/faults.json" "$OUT/unknown" "$OUT/geometry" "$OUT/door" "$OUT/pose" "$OUT/speed" "$OUT/pin" "$OUT/occupied" "$OUT/owner" "$OUT/wrongzone"
export CHROMIUM_BIN
web72_run() {
  node web.mjs "$1" "$2" "$CHECKS69" "$3" "$NATIVE65" "$OUT/$4"
}
web72_run A brake "$STAGE69/WindStars-R8-69" webA1
web72_run B brake "$OUT/stage/WindStars-R8-72" webB1
web72_run B trip "$OUT/stage/WindStars-R8-72" webB2
web72_run A brake "$STAGE69/WindStars-R8-69" webA2
node measure.mjs web "$OUT/web-ABBA.json" "$OUT/webA1" "$OUT/webB1" "$OUT/webB2" "$OUT/webA2"
```

`route.mjs` 默认对已知释放回退返回状态 2。显式 `--record-hold` 仅用于存证。Web 的 trip 分支会核验实际回退，在此后按原游戏继续走完整个下车流程。发车和往返中途仍严格要求无回退。故障夹具只改独立测试输入或实际受监控写入，后者在下次求解前还原。原文件没改动。控制器授权、道岔、轨头、障碍、门边检测没有短接。基于历史私有运行目录的 `node measure.mjs history OUT_JSON R1 R2 R3 A1 B1 B2 A2 WEB_R2` 仅用于核对三轮历史，不要求重跑前两轮或另建第四版。

## Windows 状态

`windows.mjs` 用 [69 的 RX 7700S 入口](https://github.com/rrfdth2-sys/WindStars/tree/c9b4fbb5a25ac7d1b27d5de3788cfd8b8c0bf9e1/checks/p0-local-20261224/69-r8-rx7700s-20261226) 和原站台脚本生成独立工具，保留原供电检查、Edge 版本、1280 × 720、RX 7700S D3D11 和真实启动器摘要检查。云端只执行过 `node windows.mjs "$CHECKS69" "$RX69" "$OUT/win-check"` 的生成和语法校验。该命令不打开浏览器。生成的 adapter.local.mjs 和私有输入只留本地。因释放回退与稳态和紧停风险，**未接入 Windows，未交付新包，未运行真机验收**。
