# 本次复核方法

## 只使用提交中的小文件

从本目录运行下列命令。使用 Python 3.11 或以上和 Node.js 24，开启默认断言。

```sh
sha256sum -c SHA256SUMS
python3 -B recheck.py
node verify-north.mjs
node verify-touch.mjs
node negative-touch.mjs
python3 -B rim.py
```

复核会保留额外高画质空档测试的 PARTIAL 状态。已有包的保管人可将 ZIP 与同名 .sha256 放在一起，用 `python3 -B check_private.py 路径/文件名.zip` 读取本次提交的回执，核对包、成员、目录、启动器、说明与清单。脚本不运行包内程序。

## 需要原有私有材料的重建

以下是本次按顺序使用的入口，用于核对来源。检出的脱敏仓库没有运行资产、源树、存档、浏览器配置、原始观测和游戏包。重建需要和上次相同的授权工作区，以 101 的 checks/unified-96-speed53-20261227 为 PYTHONPATH，版本见 source.json。所有输出指向全新独立目录，输入取自 upstream.json 指定的精确对象。

1. `compose.py compose` 依次接收原 101 工作目录、52 的 local、53 的 local/candidate、55 和 56 各自的工作目录、83/85 观察器目录、原 96 ZIP 和新目录。以相同参数执行 `compose.py candidate` 和 `compose.py reverse`，得到候选与实际撤销树。第二个新目录只执行 compose 和 candidate。原有静态资源只读共用。
2. `build_tests.py` 使用 101、52 的 checks、候选、52 的 local、96 B1、原种子和独立输出目录。用 `north.py` 按 55 工作目录、候选、私有驱动目录生成适配器，以 `drivers.py` 按 101、55 和 56 的 checks、候选和同一驱动目录补充 Web 驱动。控制器走 regression.mjs。运动物体用 55 的 moving.mjs 加载候选验证。
3. 北环驱动 drive.mjs 的参数为 52 的 local、候选和 north 输出目录。cold.mjs 同样加载，输出到同级 cold，并再传 north 目录名。export_north.py 读取私有目录、55 工作目录和另备有 build、reverse、source、moving 等记录的脱敏目录。
4. 银岭用 build_tests.py 生成的 silver.py run，依次传入 96 B1、候选、52 的 local、同一原种子及独立输出目录。compare_silver.py 对已采集结果复算，锁定原主入口与本版主入口两份摘要，并分别比较 B1 和 101。没有重跑路线来筛选结果。
5. 真实浏览器按 101 的 run.py 保护条件，逐个运行驱动、候选、52 的 walk、离线 Chromium、独立输出路径和宽度 844。北环使用 again.mjs，关页后执行 legacy.py、export_touch.py 的 tools 与 export。原站台使用 web.mjs，关页后用 audit_web.py 复核。前两次执行均从历史正常步行生成的同一站台档起步，各自新建浏览器资料。
6. pack.py 只接受逐项相同的两批候选、原 96 ZIP 和新建包目录。首次预检查因北环完成状态名不同停止，改为严格检查 NATIVE_COMPLETED 与实测源、Web、步数和键数后才生成文件。first_launch.py 从 ZIP 临时解压，打开实际入口 high 模式，无站台档。首次截图超时，保留该次错误与最终画面摘要。没有追加第四次浏览器运行。
7. postflight.py 从私有记录再次生成并比较 20 份脱敏输出，核对原 101、原 96 ZIP、逆向构建及两份候选。inspect_output.py 从压缩包读取生产代码，核实游记片段和导入别名，另以实际失败日志生成 first-partial.json。后两项均不启动游戏。

第二、三阶段没有改变候选游戏代码。时间、真实轨迹和原始摘要属于这一次采集。新机器上的新测试应单独记录实际值，不应套用本次成绩。
