# M02 第 46 阶段 · 花径界石短触误攀

**原生回放 PASS，完整联合版推广 HOLD。** 唯一运行差分是 [46-walk-climb.patch](46-walk-climb.patch) 中的 `src/game.ts`。它在独立副本上修改角色决定起攀的时机。默认关闭。保留已经交付的 A 包，未改 D19、E21 或 P0 工作树。

## 复现与判断

基准是用户原始工作区快照和实景模型。历史输入取自 [45-interrupted.json](45-interrupted.json) 在 `135f68550eee432a012bc9f0a33a8e166fe2a28f` 的前两条草地记录，Git blob `f9d35a93d77bdb27f3f2b581b3cc6e3048603940`。以记录中首个固定步为相对 0，每行相隔 6 步。按键步号来自事件前一行。按当时 yaw 0 的 D、A 方向，在原生程序中从游戏出生点走完整条路线，不写入目标位置或接地状态。

回放用原 `valley`、`populate`、`scenery`、`Adventure.tick`、`Physics.move`、Rapier 控制器与 32 米地形流式加载。GLTFLoader 读取用户原模型，原场景函数建立实体。测试检查花径界石碰撞体的位置、半尺寸、实体状态、侧面和顶面命中。无渲染，不解码纹理像素。只运行这条路径所需的场景子集。原生基准按采样所在步的步前位置和接地值作 SHA-256 比对，44 + 48 行全部吻合。回执的逐步诊断表记步后物理状态，两个口径相差一步。

| 历史输入 | D 按/松、A 按/松 | 返程换块 → 侧面接触 | 触墙后离地步数，原版 → 开启 | 松键后 120 步中离地步数，原版 → 开启 | 原版从接触处抬升 |
|---|---|---|---|---|---|
| D19 | 0 / 42 / 60 / 120 | 105 → 115 | 40 → 0 | 35 → 0 | 0.576 m |
| E21 | 0 / 48 / 66 / 138 | 117 → 127 | 30 → 0 | 19 → 0 | 1.042 m |

两组换块至触墙的 11 个步后状态均有实际支撑。原版下一步触发 3.28 m/s 的自动攀爬，E21 输入又在第 137 步触发一次。开启后，接触前轨迹和换块步号不变，短触与松键期间保持控制器支撑、角色接地和竖向速度为零。没有改写 grounded、移动胶囊或过滤地形。

## 行为与边界

- 仅 `VITE_WS_PRIVATE_M02_WALK_CLIMB=1` 且 `VITE_WS_M02_UNIFIED=1`、无 Android 铁路预览范围时生效。沿用原有的墙面、能量、动作与移动资格判定。地面首次起攀要连续保持方向输入 12 个固定步，即 0.2 秒。松键、反向、失去资格、清理步行操作及重置出生位置会清除计数。不对空中续攀、现有承载或阶梯添加延迟。
- 有意长按从第 139 步开始攀爬，最后获得原界石顶面的真实支撑。第 139 步改按 D 可走开 3.006 m，第 155 步跨回原块。松键后短按、调用原 `resetFootActions()` 后短按均不误攀。原 `press("jump")` 在第 139 步产生 6.6565 m/s 竖向速度，落稳后末 24 步持续接地。
- **PASS** 首次提取缺少工程类型依赖，已从同一归档补齐。TypeScript 5.9.3 全源 `--noEmit` 通过。关闭时两路线每步记录与基线深度相等。反向补丁恢复源码字节一致。加强跨块断言后再次运行，所有运动记录相同。Rapier 0.17.3 原始初始化有弃用警告。
- **HOLD** 归档物理源为 `e01b862a…`，与后续 P0-22 记录的 `cde4c537…` 不同。没有将历史变体或私有 874 项输入拼装到这里。完整联合版的可视表现、全场景手感、OFF 整包字节一致性仍未验证。本改动会让符合条件的地面起攀等待约 0.2 秒，实机需确认这一手感。
- **NOT RUN** 新补丁下的 Windows/Edge、完整 Web 入口、真实同车召唤与步行回乘、联锁和旧键回读、Android、FPS。第 45 阶段 E21 独立车场结果只作历史参考。本次没有修改铁路、存档、R20、正式地图、轨接、挡架、物理求解/调度、P0-53 或 APK。

## 在隔离副本复现

使用 `WindStars-Local-Workspace-20261223.zip`，SHA-256 为 `26b33bf6d49e63a65ec6a7366d24fec174cf86bd56b508af6a9cec0656665811`。在新目录保留原来的 `source/`、`inputs/field-habitat-v1/districts.json`、`preview/{pavilion,pavilion-far,scenery}.glb` 层级。源码要含 studio 的类型声明和 checks/v01-f 的布局输入。原模型、私有输入和依赖不随补丁上传。使用 Node 24.24.0、Three 0.180.0、Rapier compat 0.17.3、esbuild 0.25.12、TypeScript 5.9.3。让 `source/` 可解析这批已有依赖。

在新副本的 `source/` 下运行，`M02` 指向本目录的绝对路径。首次运行先确认原文件哈希。测试自动运行原版、关闭、开启和五条操作变体，无需启动浏览器。

```sh
set -eu
echo "9015aef736a75e971b55c2b477b8404bd5f31dc62b82aea86f8d4d897406ba81  src/game.ts" | sha256sum -c -
cp -n src/game.ts ../46-game.original.ts
git apply --check --whitespace=error-all "$M02/46-walk-climb.patch"
git apply --whitespace=error-all "$M02/46-walk-climb.patch"
node "$(node -p 'require.resolve("typescript/bin/tsc")')" --noEmit -p tsconfig.json
node "$M02/46-replay.mjs" ../46-game.original.ts > ../46-native.json
git apply --reverse --check "$M02/46-walk-climb.patch"
```

运行时回退可撤去 `VITE_WS_PRIVATE_M02_WALK_CLIMB` 再构建。源码回退在确认没有其他编辑的副本执行 `git apply --reverse "$M02/46-walk-climb.patch"`，再用 `cmp src/game.ts ../46-game.original.ts` 校验。若原文件哈希不匹配，先隔离审查差异，不覆盖原文件。

[原生回执](46-native.json) · [复现程序](46-replay.mjs) · [运行补丁](46-walk-climb.patch)

| 文件 | SHA-256 |
|---|---|
| 修改后 src/game.ts | `ddd4b17d4c0b78518e0e938c71f615967133ed6ed0fa38d1da54e6684679ba40` |
| 46-walk-climb.patch | `a60613827a6e00c8c375591bb34d5c30e28f82e290ced344ebb580a14177e946` |
| 46-replay.mjs | `4dd33d1bdf84c216ca5096495beaa72904d08a52dc8191c8cd1f077bb732d242` |
| 46-native.json | `3217ffe0832e0ba6f5fca169ecddfd28f5a78a36becccfb845ddf23679efb4ca` |
