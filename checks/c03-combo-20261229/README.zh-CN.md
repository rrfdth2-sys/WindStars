# C03 · 四击提示、坡边通行与贴墙起跳

**组合保持 HOLD，默认仍为 [Four D](https://github.com/rrfdth2-sys/WindStars/commit/63de75b59f15aaf1cebbc80daa60313360e010ab)。** 5 条完整场景原生短测、2,394 步和 156 个输入事件通过。各路线均与对应单份候选的逐步记录一致。共享渲染锁非阻塞尝试一次即忙，未启动浏览器。组合 Web 试玩、实际触屏、Windows、Android 和人工手感均 **NOT RUN**。

[独立补丁](../../forge/c03-combo/combo.patch) · [可逆组合配方](../../forge/c03-combo/recipe.py) · [八种源码摘要](source.json) · [构建回执](build.json) · [测试记录与单份撤回摘要](runs.json)

## 只解决一处逻辑重叠

以 [e235855 中的三个独立补丁](https://github.com/rrfdth2-sys/WindStars/tree/e2358554173e7790b4d6baff8698436c92552336/forge) 为输入。每份均先应用到干净的 D，验证与单独发布的源码树一致。Cue 只改变命中反馈何时清空。Corner2 和 WallJump 共同修改原第 854 至 855 行的攀爬判定。合并后先检查原攀爬输入，再检查竖直速度小于 2 米/秒，最后排除符合 Corner2 条件的擦边接触。

贴墙起跳资格只从真实攀爬开始。之后必须保持攀爬输入、求解后仍贴墙、离地向上，且没有其他动作、爆发或滑翔。擦边过滤不会单独赋予该资格。主动跳仍沿用原 6.82 米/秒起跳速度，离墙后恢复开翼判定。未加入 CrestLand、铁路 K 或其它候选。

## 五条对照

| 原生输入与实测记录 | 对照版本 | 组合结果 |
|---|---|---|
| [金属灵体及两次取消，897 步](cadence.json.gz) | [Cue](../c03-input-20261229/CUE.zh-CN.md) | 四击命中，提示和战斗状态逐步相同 |
| [冲刺擦过侧坡，第 300 步后按跳，315 步](match.json.gz) | [Corner2](../c03-slope-20261229/README.zh-CN.md) | 第 255 步为冲刺，第 301 步起跳。D 此处先攀爬再开翼 |
| [正面上墙，315 步](head.json.gz) | Corner2、D | 第 239、248 步触发攀爬，第 310 步站稳 |
| [第 406 步后按跳，415 步](jump406.json.gz) | [WallJump](../c03-metal-20261229/README.zh-CN.md) | 第 405 步攀爬，第 406 步仍贴墙上升，第 407 步起跳。D 此处开翼 |
| [第 443 步后按跳，452 步](jump443.json.gz) | WallJump、D | 第 443 步已离墙，第 444 步开翼 |

每次由原生宿主从草原空白新资料启动，使用完整世界资源、原始输入绑定、原角色和敌人 AI、Rapier 与车辆控制。无中途传送、状态注入、存档回放或替代伤害。四条移动路线只截短了末尾，采样保持每个 60 Hz 求解步一条，不跳过中间步骤。原生触控事件由适配器派发，实战的攻击与取消沿用原键盘绑定。原 Web 触点仅作为侧坡路线的输入来源。

**战斗记录**　从草原向 (36, 76) 移动，接触原 95 血金属灵体。第 635 步遭到攻击，角色生命 100 → 82。第 667、687、712、748 步命中，敌人原始生命读数为 95 → 76 → 52 → 23 → −11，总伤害 106。最后一击使目标消散。D 的四次命中提示分别保留 2、2、2、29 步，组合及 Cue 均为 20、25、29、29 步。与 D 比较，897 步中仅提示字段有 68 步不同。

**取消边界**　目标消散后，另一次普攻和踏风突进分别在第 798、857 步后按闪避，第 803、862 步进入闪避。两次都在原世界同一会话完成，未测有存活敌人追击时的取消。贴墙第 406 步试验止于第 415 步，未覆盖原 WallJump 报告中后续碰到屋檐的问题。其余场景、持续攀爬姿势、长途乘车与新组合的实际帧率未验证。

## 完整性与回退

- 组合仅改 `src/game.ts` 及 `tools/m04-69.mjs` 中对应源码的摘要，共 857 个文件里 855 个完全不变。所有 8 种组合的 83 项校验均有效。原物理、地图、存档、模型、动画、画质、车辆联锁和双挡架均未改。新轨 0 米，无 APK。
- TypeScript、29 个可达模块、30 项存储检查、6 项读取前拒绝和原 `play.mjs --verify` 的 101 项入口校验通过。70 个静态资源、D 模型及运行库散列不变，Web 总量增加 1,199 字节。未上传私有整包或游戏源码树。
- 配方验证 6 种添加顺序和 6 种撤销顺序，覆盖全部 24 个单项增删方向。三份撤回补丁均从完整组合分别应用，又逆向恢复。所有 857 个文件与组合逐字节一致。双份候选验证的是源码与校验摘要，未逐一编译试玩。

| 仅撤回一项 | 保留 | 配方编号 |
|---|---|---|
| [撤回 Cue](../../forge/c03-combo/drop-cue.patch) | Corner2、WallJump | 7 → 6 |
| [撤回 Corner2](../../forge/c03-combo/drop-corner2.patch) | Cue、WallJump | 7 → 5 |
| [撤回 WallJump](../../forge/c03-combo/drop-wall-jump.patch) | Cue、Corner2 | 7 → 3 |

三份撤回补丁都要求起点是完整组合。不能将它们彼此串接。任意其它起止状态可用配方生成，编号取 Cue 1、Corner2 2、WallJump 4 的和，D 为 0。原 D 无需撤销，停用独立副本即可。

### 复核

在证据分支根目录执行第一条命令即可离线核对旧输入、原生逐步结果、预期差异和校验清单。使用 Python 3.10 或更高版本，禁用优化会保留全部断言。后续命令仅供已持有原版的独立工作区使用，D 指向含 coach 与 flags.json 的原版根目录，I 指向新工作区。配方只向新建目录写入。

```sh
python3 tests/c03-combo/check.py
PATCH="$PWD/forge/c03-combo/combo.patch"
python3 forge/c03-combo/recipe.py "$D/coach" "$I/Combo" --stage --verify-patch "$PATCH"
python3 forge/c03-combo/recipe.py "$D/coach" "$I/drop-cue" --source 7 --target 6 --verify-patch "$PWD/forge/c03-combo/drop-cue.patch"
```

如需在已应用组合的干净副本中撤回，使用以上 PATCH 的绝对路径。全部撤回时不设置 DROP。仅撤一项时，将 DROP 指向表中选定的单个补丁。先做预检，预检失败则停止。撤回单项后可用同一 DROP 的反向操作恢复完整组合。

```sh
cd "$I/Combo/coach"
if test -n "${DROP:-}"
then
  git apply --no-index --check "$DROP" && git apply --no-index "$DROP"
else
  git apply --no-index --reverse --check "$PATCH" && git apply --no-index --reverse "$PATCH"
fi
```

重跑游戏还需要原私有构建、世界资源和此前三份原生适配器。[run.py](../../tests/c03-combo/run.py) 校验适配器和输入散列，从 I/Combo 下已核验的构建运行。Q 指向含 cadence-cue、slope、metal-face 的 C03 本地测试目录，D、Q、I 为环境变量。逐项运行 `python3 tests/c03-combo/run.py match`，其余用例名为 head、jump406、jump443 和 cadence。每项要求新的输出目录，已有记录不会被覆盖。
