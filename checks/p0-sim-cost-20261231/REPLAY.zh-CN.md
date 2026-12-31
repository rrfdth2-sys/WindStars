# 数据复核与私有复现

## 仅核对记录

在本目录运行以下命令。Python 使用 3.11，关闭字节码写入，保留断言。现有脚本从相邻阶段读取原始 Web 摘要。

~~~sh
sha256sum -c SHA256SUMS
python3 -B analyze.py
~~~

P 为归因，A1 与 A2 为同一原始构建，B 在 Vite 转换前只替换一次源文件。每个进程的同名 JSON 与带 -times 后缀的 JSON 是同一行记录的两个部分。脚本按 [原始 SHA-256](original-hashes.json) 重组，检查固定步、输入、状态、草场、建图计数、异常恢复与编译收据，重算汇总和 CSV 后逐字节比较。未进行统计显著性推断。

- 每个 `steps` 数组使用同文件 `headers`，`jump.before/after` 按 `snapFields`，第 121 步的菜单操作独立于常规步。
- 每个 `-times.json` 数组依次是 21 段 CPU 微秒、21 段墙钟微秒、各段查询次数、各段完整索引刷新次数、整步 CPU 微秒、整步墙钟微秒。段顺序见 `seg` 和 [源定位](tap.mjs)。独立四舍五入会给分项总和带来微秒级差值。所有窗口按 [analyze.py](analyze.py) 的回调号取样，原始数据没有删尾。
- `rows` 的 sim 计从 renderer.info.reset 到表现阶段入口，包含逐步记录额外开销。cpu 计到回调返回，wall 为对应的经过时间。cover 另计地被调用附近的主线程时间。`examples` 只采首个同类栈。`builds` 来自本地索引 rebuild 钩子，记录回调、下一计时步序号、所属段、CPU 与墙钟微秒。它不覆盖启动阶段，也不能替代 sealed-cells 自身 fullIndexes 计数。
- [运行夹具](runner.mjs) 校验原有 env.mjs 后仅在内存中适配 R8-69 的 CSS 文件名和隔离数据库名。读取的 63 个资源路径集合各轮相同。原生宿主对可选安装版本标签 `__windstars_installed_build.json` 报缺，原启动器在没有安装版本时返回 204。没有第二个资源缺失。设置和快旅均调用游戏本身的处理函数。回调间隔由计时脚本给定，无法用于换算实机 FPS。

## 复原私有试件

[回读摘要](restore.json) 记录私有压缩文件的大小、独立回读、原件和替换件摘要。完整备份由以下配对文件和对应依赖构成。Git 只收脱敏差异、脚本和数据。

| 输入 | SHA-256 |
|---|---|
| WindStars-R8-69-Solver2m-HOLD-Source849-Private.zip | `fb984e23944d23af8f06b5f8b87db0d33913aeb68ec00ffa191c6bce29754f2d` |
| WindStars-R8-69-Web.zip | `0c039de41eeb90444675a22a5985cf91869a28508239317f54dae5fe69698671` |
| 原依赖锁 | `42709e94cc046b50e3cc48bd459e8b8b19d0668e77df05e8fe71bee9c64de30f` |

首件包含原私有源码压缩文件、替换源文件、正反补丁、锁、资源配方和恢复脚本。第二件是已有 Web 原件，提供 70 项固定资源及其余原始输入。没有重新发布 Web 或复制 node_modules。依赖需与 [原 8 个版本、Three 摘要和 34 开关](../p0-meadow-source-20261231/recovery.json) 匹配。Linux、Node 24.24.0、git、cc、Python 3.11。在仓库外选全新的私有目录，先把 ARCH、WEB、DEPS 分别设为以上两个私有文件和已安装 node_modules 的绝对路径。DEPS 的父目录应包含原锁文件。原始档案保持只读。

~~~sh
set -eu
umask 077
Z=$PWD
T=$Z/../p0-meadow-source-20261231
X=$Z/../p0-mobile-present-20261230
K=$(mktemp -d)
D=$K/new
echo "fb984e23944d23af8f06b5f8b87db0d33913aeb68ec00ffa191c6bce29754f2d  $ARCH" | sha256sum -c -
python3 -B -m zipfile -e "$ARCH" "$K/receipt"
python3 -B "$K/receipt/checkpoint.py" restore "$WEB" "$DEPS" "$D"
python3 -B -c 'import json,sys; assert json.load(open(sys.argv[1]))==json.load(open(sys.argv[2]))["freshTree"]' "$D/restored.json" "$Z/restore.json"
C=$D/original/coach
(
  cd "$C"
  nice -n 8 taskset -c 8 node --v8-pool-size=1 "$Z/proof.mjs" "$D" "$D/proof.json"
  nice -n 8 taskset -c 8 node --v8-pool-size=1 "$Z/check-type.mjs" "$D/B/web" > "$D/type.json"
)
cmp "$D/proof.json" "$Z/proof.json"
cmp "$D/type.json" "$Z/type.json"
python3 -B "$T/build.py" "$D/original" "$D/on" "$D/check-raw" d9103807459653b2a9f9ef7bc1081d1f856255cb4a67365ea4786fb48e2a9b02
~~~

恢复过程检查两份来源、执行原启动器回读、在新目录依次正向、反向、再正向应用补丁，每次都比较完整树。重新取回的私有备份与保存前字节相同。新工作区重跑小型绑定测试与类型检查的两份输出均与本目录逐字节一致，TypeScript 5.9.3 检查 332 个文件、0 错误。单独的无探针 B 构建生成 100 项，其中原 70 项固定资源逐字节匹配，合计 82 项路径和内容均相同。index.html 与 17 项产物路径有变化，不能用作像素相等的证明。原 A 无探针构建 100/100 与锁定交付物一致。没有保存可安装版。

## 以相同方式另行复测

仅当需要重新实测时，在同一个 shell 继续。以下命令生成新的测量记录，耗时随主机状态变化。所有运行使用同一个可用 CPU 核，本次为 8。每个输出目录或文件都要求不存在。

~~~sh
cc -O2 -fPIC -shared -o "$D/thread.node" "$X/thread.c"
python3 -B "$T/build.py" "$D/original" "$C" "$D/first"
for m in profile A B
do
  python3 -B "$Z/observe.py" "$D/original" "$C" "$D/first" "$D/$m" "$m"
done
for r in P A1 B A2
do
  case "$r" in
    P) m=profile ;;
    A1|A2) m=A ;;
    B) m=B ;;
  esac
  nice -n 8 taskset -c 8 node --v8-pool-size=1 "$Z/runner.mjs" "$D/$m" "$D/thread.node" "$D/$r.json" "$r"
done
python3 -B "$Z/analyze.py" --pack "$D" "$D/redacted"
python3 -B "$Z/analyze.py" "$D/redacted"
~~~

回退只需继续使用原 A 输入。试件文件不在原始树中，原版加载路径不会导入试件。所有结果限于本版、此路线和给定的测试存档。禁止把私有目录、真实玩家档或完整构建产物随证据提交。
