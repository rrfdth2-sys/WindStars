# 复核与回退

本目录是独立试验记录，未授权作为运行源。保留原始 [R8-96](https://github.com/rrfdth2-sys/WindStars/commit/dca786730f968879a06f839a26b68c697d42f74e)，无需在主工程或玩家设备上应用任何改动。

## 已脱敏数据

在本目录启用 Python 断言，执行以下命令。校验内容包含构建身份、原版开关配置、三路比较的顺序和通道、每侧提交数与游戏记录的关系、采样范围、Alpha、帧时、物理及存档观察值。范围外的差异从不扣除范围内差异。相同的 A 两次有差异也保留。归档仅含数字、摘要和检查代码，无图像或图像缓冲，不能从摘要反演原像素。

```sh
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - result.json
python3 -B negative.py | cmp - negative.json
python3 -B account.py
python3 -B review.py
```

## 授权云源重跑

仅使用既有输入。CHECKS104 指 [104 的 prepare.py 所在目录](https://github.com/rrfdth2-sys/WindStars/tree/bccdebad36ed314b561183d7af50cb5aa4c36788/checks/p0-local-20261224/104-grass-20261227)，SOURCE96 指原合流 B 的源码目录，含 coach、manifest.local.json、flags.json 及原依赖。CHECKS96 指 [96 观察器目录](https://github.com/rrfdth2-sys/WindStars/tree/dca786730f968879a06f839a26b68c697d42f74e/checks/unified-69-8385-20261227)。INPUTS 指原地区与植被目录，同级有 fixed。LOCAL 是新建私有输出目录，其下 stock 指向已核对的原 96 启动目录。BROWSER 为 SHA-256 已锁定的云端 Chromium 可执行文件。

```sh
python3 -B pin.py "$CHECKS104" "$SOURCE96" "$LOCAL/stock" | cmp - source.json
python3 -B serial.py "$LOCAL" "$BROWSER" stock scan
python3 -B survey.py "$LOCAL/scan/record.json"
for mode in on off rollback
do
  python3 -B build118.py "$CHECKS104" "$SOURCE96" "$CHECKS96" "$INPUTS" "$LOCAL" "$mode" || exit 1
  cmp "$LOCAL/$mode/candidate.json" "$mode.json" || exit 1
done
node guards.mjs "$LOCAL/on/coach" "$INPUTS/field-habitat-v1/districts.json" "$INPUTS/flora.json" "$LOCAL/scan/record.json"
node horizon.mjs "$LOCAL/on/coach" "$LOCAL/scan/record.json"
python3 -B serial.py "$LOCAL" "$BROWSER" on audit2
python3 -B verify.py "$LOCAL/audit2/record.json"
python3 -B serial.py "$LOCAL" "$BROWSER" on account-2
python3 -B account.py "$LOCAL/account-2/record.json"
```

真实输入离线打开正常 Web 入口，并使用全新临时浏览器资料、八个合成旧键。启用原版高画质，关闭自适应，用捕获后的真实指针接口转镜。未重写时钟或游戏步长。CPU 守卫脚本用原 atmosphere 和真实地区重建水面，只替换绘制终点，数据不计为游戏帧。horizon.mjs 在九个实测相机之间插值并以浮点上传矩阵独立裁多边形，作为数学回归。几何插值也不计入 Web 计时。

新一趟的动画步和时间不确定。重放时先在单独的检查副本内用本趟 survey.py 输出替换 survey.json，再执行 guards.mjs 及 horizon.mjs。它们校验的是同一趟记录的原始摘要。随后只在检查副本内用 verify.py 的输出更新 evidence.json，重算 result.json。不要把旧的文件校验清单当作新实测。若画面、相机或保护值变化，先查看原始差异，保持 HOLD。构建脚本从原目录只读导出到规定的新目录，大体积输入与私有包都不随试验分发。


account- 前缀在同一入口选择单独的同目标补测，不写入主实验的三路数据。account.py 和 review.py 作为本次归档的核对程序，包含已观察到的数字和异常，若新一趟出现不同计数、差异模式或新告警，应保留并另行审查。verify.py 要求转离镜头的原计数告警保留。它只输出试验的 HOLD 状态，不会从短测推算通过或发布。日志中的私有文件路径、角色坐标、图像、浏览器用户目录、绝对时间戳和线程编号未进入归档。
