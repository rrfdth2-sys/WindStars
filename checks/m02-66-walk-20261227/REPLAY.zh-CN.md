# M02-66　证据复核

## 仅凭本目录即可复核的项目

在本目录使用 Python 3.10 或以上版本，保留断言。实际使用 Python 3.12.16。前三条命令只读，不启动游戏、浏览器或外部服务。

```sh
sha256sum -c SHA256SUMS
python3 -B verify66.py
python3 -B check66.py
```

* `verify66.py` 对每个 gzip 压缩块和解压后内容分别验 SHA-256，检查 6041 + 4418 行连续步号、等量求解、位置差、接地状态、伤害、重叠、干燥、控制器计数、端点与 18753 个地面测点，复算并比对 `audit.json`。另将坐标、求解计数、按钮、缓冲器等 44 项在内存中改坏，要求断言逐项检出。其数值断言用于检测本次数据变动，并非通用的游戏安全阈值。
* `check66.py` 交叉核对 54 个转向点和离地点、50 组轨道与端点距离见证、10 个水体的范围、原失败记录、第一阶段 31 个文件指纹与 SVG 结构。原进度文件只核对其第一阶段前缀。检查远端时以指定 Git 提交为准，本地散列清单不包含清单自身。
* 在独立副本内执行 `python3 -B plot66.py` 再运行 `sha256sum -c SHA256SUMS` 可重绘并逐字节核对 SVG。平面以 X、Z 等比绘制，局部图每格 0.025 米，曲线由实际坐标按像素间距抽稀。蓝黄底色按实测高度分组，红色为测绘姿态重叠。轨道只显示既有参考线，未绘制禁接段。高程图使用正向完整三维步长累加与实际 Y。
* 本目录仅含脱敏观测。完整私有逐步日志、旧路线全量历史与原地图素材未上传。公开数据可核对最近点见证的坐标、距离、步号、原始散列和局部轨迹。重做全量最近邻搜索或原始日志导出需要原本地输入。

## 如何读逐步记录

[第一轮](one/run.json)和[第三轮](three/run.json)中的 `files` 给出每一块的文件名、行数与双重散列，`ledger` 和 `rawSha256` 对应完整私有原始记录。`commands` 是方向目标、静置或只读测绘指令，`tape` 是实际到达时的脚点、下表面与站端按钮状态。读取第一轮接缝前后各一步可用以下命令。

```sh
python3 -B - <<'PY'
from verify66 import BASE,readrun,record
rows,meta=readrun(BASE/'one')
for step in rows[5486:5489]:
    print(record(step))
PY
```

| 字段 | 解释 |
| --- | --- |
| n，leg，x/y/z，stepM | 同会话固定步号，当前方向段，世界脚点 XYZ 与三维步长。空段名可为静置。位置保留 9 位小数。 |
| vx/vy/vz，grounded，computed，air，anim | 游戏速度状态，物理接地，Rapier 控制器接地，游戏离地状态与动画。真实移动速度另以步长乘 60 计算。 |
| floorY，normalY，surface，landY，centerContactM，hits | 从脚点上方 0.31 米向下 1.55 米的首个实体命中高度、法线 Y、类别，原地形函数高度，射线命中实体对胶囊的可选接触距离，控制器碰撞分类。空接触值表示该查询无返回。 |
| headRayM，east/west/south/north | 从脚点上方 0.1 米向上测至脚点上方 5 米，从胶囊中心沿四个方向各测至 2 米。无阻挡记量程上限。 |
| dry，overlap，hp，coachCall，tideCall | 原水体查询，真实胶囊与其他启用的非传感实体相交，生命值，原客车和原潮汐召车入口状态。 |
| solves，capsule，active，buffers，oldKeys，layer | 求解次数、角色胶囊是否启用、激活对象数、双挡架是否有效、受保护旧键数、世界层级。 |
| stickX，stickY，yaw | 该步输入采样。实际位置由控制器解算。无键盘跳跃、飞行、攀爬、乘车、补位或二次恢复。 |
| castDownM，castSurface，castUpM，minUpperM | 仅第三轮有值。实际角色胶囊向下最多 0.5 米和向上最多 3.28 米扫掠，附加上身胶囊沿四轴方向各扫 1 米，取最小值。向上与侧向无命中时记量程上限。 |

原全身胶囊半柱高 0.56 米、半径 0.30 米，中心在脚点上方 0.86 米。上身探针半柱高 0.36 米，半径 0.30 米，中心在脚点上方 1.06 米。真实角色每步查询重叠，转向点另取原生 `canStand`。静态测绘由 Y = 42 向下 32 米，对首个实体上方 0.93 米处试放同形胶囊，不挪动角色。网格第 i、j 列的 X、Z 分别为 −87.5 + 0.025i、−185.8 + 0.025j，索引见[测绘记录](one/survey.json)。

## 有原本地输入时的复核

本次按三轮预算执行完毕。以下记录原流程，离线校验无需重新启动游戏。

1. `E` 指向本目录的独立副本，`S` 为 M02-63 原生高站正例驱动目录，含 `yard.mjs`、`host.ts`、`input.json`。`CC` 是原 63 候选根目录，`IN` 提供原生场景的栖息地与植被输入，`SEED` 是原合成测试夹具。各路径均为绝对路径。Node 24.24.0，Rapier 0.17.3，Three 0.180.0。其他模块版本、854 个源码和 120 个运行文件的指纹见 [pins.json](three/pins.json)。Vite 仅用于原生模块加载，无浏览器或 Web 页面运行。
2. `native66.py` 核验上述三个原驱动文件的原始散列，在独立目录拼入 `walk66.js`。第一轮 `ORIGIN=high`、`CAST=no`。第三轮 `ORIGIN=safe`、`CAST=cast`，增加 `cast66.js` 只读探针。仅在恢复前准备合法合成存档，经 `WorldCore.restore` 与 `canStand` 校验后执行游戏正常加载定位。加载完成后，游戏和物理的再次定位入口均改为断言失败。旧存储使用进程内副本，初始化各写 1 次候选键，旧 8 键保持不变。存档恢复时原游戏会为落站留出高度，前 48 步包含最初 3 步自然落地。
3. 需要复现某一轮时用空的私有父目录，`SESSION` 末级是尚不存在的 `one` 或 `three`，与对应的 `ORIGIN` 和 `CAST` 配对。导出脚本的第二个参数使用新的独立目录，保留原证据。下面示例从已经选好的轮次读取原动作。所有方向段都由原摇杆与逐步反馈完成，未向角色写入目标位置。

```sh
export E S CC IN SEED SESSION ORIGIN CAST
tag=$(basename "$SESSION")
python3 -B -c 'import json,sys; [print(json.dumps(x,ensure_ascii=False)) for x in json.load(open(sys.argv[1]))["commands"]]' "$E/$tag/run.json" | bash "$E/launch.sh"
python3 -B "$E/export66.py" "$SESSION" "$OUT/$tag"
```

4. 本次从原私有日志离线再次导出，所有压缩与解压数据均可一致复核。不同时间重新运行游戏会有新的墙钟时间和耗时字段，不应要求原始日志的时间字段跨次相同。首轮启动外壳曾在运行时加入可选参数，导致结束后的末次指纹命令中断。已用新外壳的默认参数重新构造比对，驱动及原始记录一致。第二轮失败见 [two-hold.json](two-hold.json)。第三轮使用已初始化碰撞体所属模块的构造器，未改游戏物理。
5. 对照原场景时，先在独立副本中从逐步记录生成报告，再运行下列离线命令。`GEO` 为尚不存在的私有几何输出，`OLD62` 为保存旧原始记录与证据索引的 M02-62 本地根目录，`PINS63` 和 `PINS65` 为原提交的两份指纹。几何检索额外使用 NumPy 和 SciPy。几何构造只在内存编译原线路函数，无车辆操作。

```sh
cd "$E"
python3 -B verify66.py --write
node geometry66.cjs "$CC/coach" "$GEO"
python3 -B route66.py "$GEO" "$OLD62"
python3 -B protect66.py "$CC" "$PINS63" "$PINS65"
python3 -B plot66.py
python3 -B check66.py --from-old "$OLD62"
sha256sum -c SHA256SUMS
```

各提交的验证证据只保存在独立分支。逐步全接地的原判定继续保留，实际可玩性仅对应有完整证据的行走输入。
