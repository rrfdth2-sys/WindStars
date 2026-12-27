# 横屏 Web 复核

## 只读重算

在本目录使用 Python 3.11 或更新版本，保留断言。保持同一提交下的相邻目录 [unified-61-assist110-20261227](../unified-61-assist110-20261227/) 可读。无需启动浏览器或下载依赖。

```sh
sha256sum -c SHA256SUMS
python3 -B check.py
python3 -B old_check.py
python3 -B edge.py
python3 -B compare108.py
```

- [主检查](check.py)先核对父提交文件与同版原生参考，再按步号重建车位、控件、跨栏、C 路线、请求、空车和再次乘降。另在内存中逐一篡改 35 份副本，要求拒绝。加 `--report` 打印重算结果。
- [主表首段](frames-01.tsv)至[末段](frames-07.tsv)按帧连续。每行的 n 是帧尾累计步号，fixed、steps、solves 只计该帧。s 和 v 始终取原车。dx、dy、dz 均相对 C 路线测量原点。owner 为零时不从通用面板推断列车。缺值记为短横线。试停列 0、1、2 代表隐藏、可请求、可取消。召车列 0、1、2 代表隐藏、可请求、受理锁定。ui 与 text 关联 [ui.json](ui.json)。
- [旧控制检查](old_check.py)验证补测手势、拒绝下车、倒车、制动、选站返站和站外界面。全步行接地为假，三帧离地明列。[表面重算](edge.py)与[两版对照](compare108.py)独立核查。comparison.json 的 samples 每行依次为步号、帧号、接地、碰撞、忙碌、生命值、可上车、轨道面板数、原始 Y、相对 X、相对 Z、支撑面种类、高度、网格段号。input 依次为步号、事件、目标、可信、指针种类、触点 X、Y。
- Git 只留脱敏记录、脚本及摘要。浏览器档、原始 JSONL、截图、存档值及资源留在授权环境。清单不含自身。记录哈希用于区分会话，图像不随仓库分发。

## 原环境复跑

限定既有授权材料，依次单独执行。U、N 分别为原 113、110 工作根。A、B、C 分别为原 108、103、61 候选目录，F 为含 105 原 walk.css 的核验目录，W 是已验 52 合成起点目录，X 是原 Chromium 可执行文件。P 与 O 为两个尚未使用的绝对路径，分别存放私有记录和新导出。当前目录为本回执。需要原 Linux、Node 和 Python 环境。版本见 [identity.json](identity.json)。

```sh
set -eu
umask 077
mkdir "$P" "$O"
cp route.mjs "$P/"
cp route.mjs "$O/"
identify() {
  python3 -B identity.py "$U" "$F" "$B" "$A" "$C" "$N/private/candidate"
}
identify > "$P/identity-in.json"
cmp identity.json "$P/identity-in.json"
cp identity.json "$O/"
python3 -B prepare.py "$U" "$N" "$P"
python3 -B old.py "$P"
python3 -B prepare108.py "$P" "$A" "$U"
touch_run() {
  chrt --idle 0 ionice -c 3 nice -n 19 env -i PATH="$PATH" HOME="$P" LANG=C.UTF-8 \
    GOMAXPROCS=2 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 CHROMIUM_BIN="$X" node "$@"
}
touch_run "$P/drive.mjs" "$U/private/candidate" "$W" "$P/run1" > "$P/run1.log" 2>&1
python3 -B "$P/closed.py" "$P/run1" > "$P/run1-closed.json"
identify > "$P/identity-out.json"
cmp "$P/identity-in.json" "$P/identity-out.json"
python3 -B export.py "$P/run1" "$U/private/drivers/before.json" "$O"
touch_run "$P/old.mjs" "$U/private/candidate" "$W" "$P/old" > "$P/old.log" 2>&1
python3 -B "$P/closed.py" "$P/old" > "$P/old-closed.json"
touch_run "$P/base108.mjs" "$A" "$W" "$P/return108" "$U/private/drivers/before.json" > "$P/return108.log" 2>&1
python3 -B "$P/closed108.py" "$P/return108" > "$P/return108-closed.json"
identify > "$P/identity-final.json"
cmp "$P/identity-in.json" "$P/identity-final.json"
```

[生成器](prepare.py)只读旧触控模板和已锁版本信息，不导入旧 Web 帧。[摇杆路线](route.mjs)以实测位置控制触点。[补测](old.py)与[108 对照](prepare108.py)复用相同操作。所有档必须为空白新目录。仅首次启动前还原合成旧键。原始日志在程序失败时也应保留。

复算私有原件时把 check.py、old_check.py、edge.py、compare108.py 复制到新目录 O 后在该目录执行以下命令。实测由真实帧调度驱动。这里的对照断言严格针对本次记录，新跑步号或落脚位置可能不同，需另行判读。不能用旧采样填补新跑缺帧。

```sh
UPSTREAM="$U/checks/unified-61-assist110-20261227" python3 -B check.py --report
python3 -B old_check.py "$P/old"
python3 -B edge.py "$U/private/candidate" "$P/old"
python3 -B compare108.py "$P" "$A" "$U/private/candidate"
```
