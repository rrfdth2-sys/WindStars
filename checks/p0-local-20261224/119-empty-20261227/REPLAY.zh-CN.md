# 复算与回退

仅限已获授权的云端源。全部在新的私有目录运行。旧版玩家档、地图和安装入口不参与试验。所有文件均保留在检查目录，候选为试验差分，禁止将此目录当游戏包。

## 仓库内复算

```sh
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - result.json
python3 -B negative.py | cmp - negative.json
```

本次仓库仅有原版诊断、构建、CPU 逻辑检查及资源让出记录。以下三路像素和计时方法为后续可复验流程，当前运行没有产出修正版 timing.json 或 pixels.json。若后续采集到小差异，复核脚本保留纹素序号和通道值。无网页包、源码树、玩家坐标、存档、浏览器资料、图像、凭据、授权资产或绝对时间轴。像素指纹不能用于反演原图。没有实测文件时复核程序只核对已完成部分，保持 HOLD。

## 从原云源重建

CHECKS104 为 [prepare.py 所在目录](https://github.com/rrfdth2-sys/WindStars/tree/bccdebad36ed314b561183d7af50cb5aa4c36788/checks/p0-local-20261224/104-grass-20261227)。SRC96 为原合流 B 源目录，含 coach、manifest.local.json、flags.json 和锁定依赖。REF96 为 [observe.mjs 所在目录](https://github.com/rrfdth2-sys/WindStars/tree/dca786730f968879a06f839a26b68c697d42f74e/checks/unified-69-8385-20261227)。INPUTS 为原地区与植被输入目录，与 fixed 同级。LOCAL 下 stock 为已核对的原版入口只读指向。POSES 是 118 原版九个镜头的私有 record.json，摘要见 [原扫描](https://github.com/rrfdth2-sys/WindStars/blob/5cd542eb0d82f4da8e3f6fcfd1dc279877e278e4/checks/p0-local-20261224/118-footprint-20261227/survey.json)，不需要 118 的候选源。BROWSER 为 serial.py 锁定的原 Chromium。

```sh
set -eu
umask 077
python3 -B pin.py "$CHECKS104" "$SRC96" "$LOCAL/stock" | cmp - source.json
python3 -B serial.py "$LOCAL" "$BROWSER" stock scan
python3 -B survey.py "$LOCAL/scan/record.json"
for mode in on off rollback
do
  python3 -B build119.py "$CHECKS104" "$SRC96" "$REF96" "$INPUTS" "$LOCAL" "$mode"
  cmp "$LOCAL/$mode/candidate.json" "$mode.json"
done
node guards.mjs "$LOCAL/on/coach" "$INPUTS/field-habitat-v1/districts.json" "$INPUTS/flora.json" "$POSES" | cmp - guards.json
python3 -B probe.py "$CHECKS104" "$LOCAL" | cmp - probe.json
python3 -B serial.py "$LOCAL" "$BROWSER" probe complete2
python3 -B verify.py "$LOCAL/complete2/record.json"
python3 -B verify.py "$LOCAL/complete2/pixels.json"
```

在全新检查副本中把最后两个命令的输出分别存为 timing.json 和 pixels.json，再单独运行 verify.py。archivedRun 只描述本次让出记录，不随新一趟实测重写。availability.py 可对本趟保留的私有日志复验。新运行的时序、三角形和漂移会变化。保留每一组实际数值，禁止拿老清单充作新回读。退出测试只需关闭独立会话。原入口没有修改，若在私有副本上撤销，必须逆向完整差分并重建，验证清单与 rollback.json 相同。

## 计时和图像分离

预热结束后才能进入测量。A 为同一候选中将镜面判定临时置空，走原反射实现，B 调用正式候选条件。两侧同一套 59 和完整游戏循环。真实右键按下，捕获后发送相同的移动序列，保留游戏相机、RAF 和物理步。未覆写游戏时钟。远离镜头做交错 ABBA 与 BAAB，真实俯仰往返按整段 ABBA，每侧两个完整来回。整帧按游戏帧表计，线程 CPU 按 Chromium 同一 FireAnimationFrame 中从 sky.reflect 入口到 Grade.apply 返回的线程时间差计。us 保留相对回调起点的墙钟入点、出点、总长与线程 CPU 入点、出点、总长，单位微秒。镜面段包含全部守卫，主相机调用含阴影。P95 用最近秩，小样本常等于最大值。另列 RAF 间隔和整个回调线程 CPU，不把软件渲染的墙钟当 GPU 时间、显示器呈现速度或原机 FPS。

三路图像对照在结束额外计时跟踪后进行。每帧先按 A₁、B、A₂ 调用真正的 sky.reflect，三侧使用同一张尚未更新的太阳图。A 的写目标映射到同规格独立镜面，B 保留真实原目标并延续上帧。再按相同顺序分别运行主相机及后期，逐侧将对应镜面交给原着色器。GL 计数依次为 drawElements、drawArrays 和各自的实例版本，独立核对 Three 帧表，同时查目标绑定、清屏、世界矩阵遍历及 renderer 帧序。三侧读取同一游戏步的相机、时间、日照和降雨。额外观察绘制单列，从不进入三路计数或性能样本。

转离时在主相机完成更新后按 9,150 个真实索引复算湖面、支流分离余量并查询真实水面样本。转回时先验证原目标上本帧确实绘制了镜面，再比对主图、后期和太阳图的全部 RGBA8 像素。镜面全图差异逐组保留，左下原点的序号 j 对应 x = j mod 768，y = floor(j / 768)，之后 8 个数是两侧 RGBA。A/A 自漂移独立列出，不相减。

若可能见水且有少量差异，在三路读回后另做一次同帧主相机重放。保持实际水面深度测试、顶点、投影、扰动、流速、雨况及洞口舍弃逻辑，在采样位置额外检查差异纹素的并集。硬件双线性取样可读范围为夹边后的 uv × 尺寸 − 0.5 到纹素中心各轴距离至多 1，检测扩至 2.01。用同一个诊断程序关闭颜色和深度写入，先只保留该扩张范围，再放开范围作阳性对照，随后原水面正常绘制。只有阳性对照通过且范围内 ANY_SAMPLES_PASSED 为零，才把这些离屏差异排除在该镜头的可见读取之外。查询不参与候选逻辑，不能把阳性命中直接当作最终像素变化。未通过的样本保留为未决。
