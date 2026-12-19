# C03 · P0 Web 触屏与技能

[测试说明](../../docs/C03_TOUCH.md) · [日志](logs) · [改前采样](before/samples.json) · [改后采样](after/samples.json)

固定步长采样。地面列为水平速度（米/秒），位移见采样文件。技能列标注实际状态。

|项目|5d4c766|P0|
|---|---|---|
|微推|![微推](before/micro.jpg) 0.855|![微推](after/micro.jpg) 0.474|
|起步|![起步](before/start.jpg) 3.082|![起步](after/start.jpg) 3.396|
|松手|![松手](before/stop.jpg) 0.902|![松手](after/stop.jpg) 0.110|
|反向|![反向](before/turn.jpg) 1.546|![反向](after/turn.jpg) 3.405|
|窄路|![窄路](before/bridge.jpg) 1.005|![窄路](after/bridge.jpg) 0.615|
|坡面|![坡面](before/slope.jpg) 4.617|![坡面](after/slope.jpg) 4.610|
|台阶|![台阶](before/steps.jpg) 4.611|![台阶](after/steps.jpg) 4.607|
|起跳|![起跳](before/jump.jpg) air|![起跳](after/jump.jpg) air|
|落地|![落地](before/land.jpg) land|![落地](after/land.jpg) land|
|一段|![一段](before/cut1.jpg) slash1|![一段](after/cut1.jpg) slash1|
|二段|![二段](before/cut2.jpg) slash2|![二段](after/cut2.jpg) slash2|
|三段|![三段](before/cut3.jpg) slash3|![三段](after/cut3.jpg) slash3|
|四段|![四段](before/cut4.jpg) slash4|![四段](after/cut4.jpg) slash4|
|蓄力|![蓄力](before/charge.jpg) charge|![蓄力](after/charge.jpg) charge|
|释放|![释放](before/heavy.jpg) heavy|![释放](after/heavy.jpg) heavy|
|下落|![下落](before/plunge.jpg) plunge|![下落](after/plunge.jpg) plunge|
|触地|![触地](before/impact.jpg) plungeLand|![触地](after/impact.jpg) plungeLand|

## 触控提示与站台交接

![松开提示](rail/charged.jpg)
![站台](rail/station.jpg)
![落座](rail/seated.jpg)
![离车](rail/exit.jpg)

## 跨输入复测 · c295007d0264fabc

[按住与释放、交接记录](logs/final-handoff.txt) · [36 项技能回归](logs/final-combat.txt) · [新版构建](logs/final-build.txt) · [水下中性输入](logs/neutral-dive.txt)

|蓄满提示|上车前|
|---|---|
|![蓄力](rail/charged-ui.jpg)|![站台](rail/station-ui.jpg)|
|落座|离车|
|![落座](rail/seated-ui.jpg)|![离车](rail/exit-ui.jpg)|
