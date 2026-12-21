# C03 璃月 R13 · 普攻换脚、转身与收剑

Web 0.4.0 独立体验构建 45b832f30d9323ac，基于 feature/c03-touch-skill-polish 的 388114b。沿用 R12 角色、剑柄挂点、地面解算、输入和战斗时钟。

## 看动作

![上排 R12，下排 R13，同一时刻的拔剑、换脚、转身与收势](Links.jpg)

[连续三次接剑，每行自左至右](Sequence.jpg) · [地图内触屏四剑](Game.jpg)

- 拔剑和归鞘时，src/animation/sword.ts 让剑尖经过腰侧的中间方向，再贴合掌心。减少拔剑时剑尖先落向靴面的折返。
- 横斩接反挑、反挑接下劈、下劈接转身时，src/animation/actions.ts 分别用 86、109、102 毫秒衔接上身关键帧，保留上一剑的运动方向并限制外推幅度。转身从第四段第 52 毫秒开始，用 332 毫秒完成一周。
- src/animation/swordSteps.ts 让骨盆与双脚延续上一段回收速度，落脚前减速。脚已离地时减少第二次抬脚，出剑后让腿先回收，肩腕顺势跟上。自由站立或移动时上身可以继续收势，跳跃、受击、闪避和其他技能会切走，不延长输入锁定。
- 原四段的伤害、判定、连按窗口及碰撞体位移逻辑均未改。未动地图、存档和签名配置。

## 采集与复现

使用同一 GLB 和 R13 的 tests/c03-liyue.mjs 分别运行 R12、R13。测试场每秒模拟 60 步，156 步中每隔两步录一帧。地图内用 Linux Chromium、SwiftShader 和 Playwright 移动视口，四次触屏轻点产生四次顺序判定。每个机位缓存背景，实时绘制角色、武器和特效，共 40 帧，15 Hz。固定采样不能代表设备实际帧率。未测 Android 真机、实体手柄、全地图及所有移动中出剑情形，未签发 APK。

[构建记录](logs/build.txt) · [输入及地形回归](logs/links.txt) · [Node 回归](logs/math.txt) · [地图触屏记录](logs/touch.txt) · [录制规格](logs/video.txt) · [地图录像规格](logs/game.txt)

安装依赖并准备原有游戏资源和 Chromium 后执行以下命令。旧版原始数据见 [before.json](before.json)，新版见 [after.json](after.json)。只采样时可用 COMBO=sample。

```sh
npm run build
node tests/c03-math.mjs
node tests/c06.mjs
COMBO=smooth OUT=v03-shots/r13/after node tests/c03-liyue.mjs
node tests/c03-flow.mjs checks/c03-liyue-r13/before.json v03-shots/r13/after/combo.json
node tests/c03-combo.mjs checks/c03-liyue-r12/before.json v03-shots/r13/after/combo.json
TOUCH_CHAIN=1 SHOTS=v03-shots/r13/live node tests/c06-capture.mjs
```

## 结果

[同帧比较](logs/flow.txt)中 156 步的动作状态、判定计时和控制器位置全部相同，四次判定落在样本 19、42、69、106（从零开始）。[弓步回归](logs/stance.txt)沿用 R11 的对照组，R13 四次判定时双踝前后间距为 69.5、61.4、75.0、80.9 厘米。与 R12 相比，判定时的踝间距和骨盆前送差值均小于 5 毫米。

以换段样本 29、54、81 为中心，分别取前后三步和当步。计算相邻两步位移向量之差，取七步均方根，比较 R13 相对 R12 的降幅。这个指标反映短时间内方向和速度的变化，不能直接换算为观感评分。

| 接剑 | 剑尖 | 骨盆 | 双脚 |
| --- | ---: | ---: | ---: |
| 横斩接反挑 | 47.6% | 73.7% | 52.6% |
| 反挑接下劈 | 67.5% | 73.7% | 45.3% |
| 下劈接转身 | 63.0% | 80.4% | 30.5% |

剑尖在拔剑与末段收势的同一指标分别下降 59.2% 和 65.4%。46 项剑术与地形检查通过，含前三段各自停手、提前和延后接剑、10 与 15 Hz 采样，以及斜坡、台阶和墙边。斜坡上的靴尖标记最低低于地面 0.92 毫米，未检测整只靴子的所有顶点。另有 27 项 Node 用例通过。构建通过，Vite 仍提示部分产物大于 500 kB。
