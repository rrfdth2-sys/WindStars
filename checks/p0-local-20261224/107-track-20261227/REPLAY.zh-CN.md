# 在原授权环境复核 P0-107

本目录只有两处游戏文件的差分、核验脚本和脱敏摘要。使用现有获授权的 96 资料，保留原工作目录只读。不要把模型、场景、原始逐步记录、浏览器资料或存档上传到仓库。所有命令在本目录的独立副本运行，使用空的临时输出目录和启用断言的 Python。重新采样会产生新的耗时及记录摘要。

## 资料

[上游文件与版本摘要](source.json)记录了两批核验程序的固定提交和逐文件 Git 对象，均与本地回放使用的文件逐字节核对。

- 基线为 [dca7867](https://github.com/rrfdth2-sys/WindStars/commit/dca786730f968879a06f839a26b68c697d42f74e)。A 表示 [104 的核验目录](https://github.com/rrfdth2-sys/WindStars/tree/bccdebad36ed314b561183d7af50cb5aa4c36788/checks/p0-local-20261224/104-grass-20261227)，P 表示 [归档 105 的核验目录](https://github.com/rrfdth2-sys/WindStars/tree/25d91a56e9bc294d9b98e7ebcf82a819fcb716a1/checks/p0-local-20261224/105-yard-20261227)。只取原校验程序、原始入口和测试观察器。脚本对所用文件验证 SHA-256，不应用这两批的候选差分。
- S、B 分别是已核验的 853 项主源父目录和 96 的生产复建目录。F 是对应 inputs，O 为对应 observe.mjs。N 是 B1 原生测试目录，含 yard.mjs、host.ts 和合成 input.json。E 是同一授权夹具使用的合成 seed.json。C 是校验通过的 Chromium 可执行文件。具体资料定义见 [105 原有说明](https://github.com/rrfdth2-sys/WindStars/blob/25d91a56e9bc294d9b98e7ebcf82a819fcb716a1/checks/p0-local-20261224/105-yard-20261227/REPLAY.zh-CN.md)。
- L 为本次空白私有目录。把 `$L/stock` 只读指向已核验的原版 96 离线入口目录，包含原 101 项 Web、17 项 runtime 和 play.mjs。目录可直接复用 104 或 105 的 stock。请勿指向旧的观测副本。浏览器对照需 Pillow。脚本链接现有依赖，不下载整棵工作树。

## 隔离重放

```sh
sha256sum -c SHA256SUMS
python -B verify107.py
python -B build107.py "$A" "$S" "$B" "$F" "$O" "$L" on
cp "$L/on/candidate.json" on.json

run_track_case() {
  python -B native107.py "$A" "$P" "$L" "$S" "$N" "$F" "$E" "$1" "$2" "$2-$1"
}
for scene in near ride
do
  for variant in A B
  do
    run_track_case "$variant" "$scene"
  done
done
python -B count107.py "$L"
python -B stats107.py "$L" ride

python -B web107.py "$A" "$L"
cp "$L/identity.json" web-identity.json
for variant in B A
do
  python -B "$L/serial.py" "$L" "$C" "test$variant" "web-$variant"
done
python -B webstats.py "$L"

for variant in B A
do
  run_track_case "$variant" walk
done
for mode in off rollback
do
  python -B build107.py "$A" "$S" "$B" "$F" "$O" "$L" "$mode"
  cp "$L/$mode/candidate.json" "$mode.json"
done
for scene in far brake
do
  for variant in B A
  do
    run_track_case "$variant" "$scene"
  done
done
run_track_case off near
for variant in B A
do
  run_track_case "$variant" repeat
done
python -B stats107.py "$L" walk far brake off repeat
python -B verify107.py
```

`ride` 与 `repeat` 都走完整乘降，后一对调换顺序并单独计量 Rapier 内层解算。`walk` 使用实际控制器摇杆从站台落到轨道，不设置玩家位置。`brake` 在速度超过 0.65 米每秒时向站台区放入真实阻挡盒，读取双车制动直至静止。`far` 另在站台、东侧两区依次放入和撤下阻挡。运行时原有旧键仅以合成副本提供。

`on` 保留隔离候选开关，`off` 只移除该开关，`rollback` 对相同差分反向应用并比对完整源和入口。首阶段否决版只保留证据和历史提交，不再用于候选。核验脚本只检查摘要之间的关系，真正的游戏断言在重放中执行。新复测用各自的原始记录重新生成摘要，不以墙钟或原始记录哈希相同为通过条件。
