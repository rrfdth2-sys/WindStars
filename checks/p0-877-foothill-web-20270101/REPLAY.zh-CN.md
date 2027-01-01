# 原包上的小增量与复核方法

本目录只保存复建脚本和测试证据。产品改动是父提交 [9aa9443a 的 dock.patch](../p0-877-foothill-contact-20270101/dock.patch)。不要把该目录的调试脚本、旧接线、单独的模块副本或本轮测试脚本放入产品。

## 先验证证据

在本目录执行以下命令。默认使用相邻的父提交证据目录及 p0-877-fixed-presentation-20270101。仅验证归档时无需启动游戏、访问存档、使用网络或申请渲染锁。

```bash
sha256sum -c SHA256SUMS
python3 -B verify.py | cmp - result.json
```

父目录的 `verify.py` 可独立回读旧版卡住的实录、候选五条路线与运动机构负例。本轮脚本从其中三份原记录直接核对用于跳跃的干地落点、原卡住位置、补丁和历史摘要。

## 面向整合者的应用与撤回

仅在独立、干净的南线客车 877 源码副本应用。以下 CHECKS 指向本提交的 checks 绝对路径，WORK 指向独立副本，STOCK 为带原启动器和锁定依赖的未改恢复输入。不要直接在原交付目录操作。必须先用 `identity.py` 验证原输入，再确保副本的 source/coach 与原输入一致。若整合已带入补丁，重复检查应当拒绝。

```bash
set -eu
P="$CHECKS/p0-877-foothill-contact-20270101"
D="$P/dock.patch"
python3 -B "$P/identity.py" "$STOCK" | cmp - "$P/identity.json"
printf '%s  %s\n' 10116cb538a20012d0530961a5e332644dcd4c45935ffbf154fcfc4d19636f40 "$D" | sha256sum -c -
cd "$WORK/source/coach"
git apply --no-index --whitespace=error --check "$D"
git apply --no-index --whitespace=error "$D"
```

单独回退时在该副本的同一目录运行下列命令，再用原参数重建 Web。不能只撤源码后继续使用已打出的候选 JS。

```bash
git apply --no-index --whitespace=error --reverse --check "$D"
git apply --no-index --whitespace=error --reverse "$D"
```

## 从原输入独立复建

可用下列流程**替代**上方手工应用。需要原 kit、原 public、原离线 Node 环境和真实南线恢复树。沿用父提交的 NODE_PATH 和 Node 24。以下均为绝对路径，BUILD、ENTRY、PROFILE、UNPACK 是不同且尚不存在的路径。CASE 为全新私有工作目录，放置本目录的脚本和旧启动器摘要，不能带已有输出。

```bash
set -eu
umask 077
P="$CHECKS/p0-877-foothill-contact-20270101"
W="$CHECKS/p0-877-foothill-web-20270101"
mkdir "$CASE"
cp "$W/"*.py "$W/"*.mjs "$W/old-launcher.json" "$CASE/"
cd "$CASE"
python3 -B rebuild.py "$STOCK" "$KIT" "$PUBLIC" "$P" "$P/dock.patch" "$BUILD" "$CASE"
python3 -B direct.py "$STOCK/WindStars-South-Coach-20270101" "$BUILD/production/runner" "$ENTRY" "$CHROMIUM"
cmp apply.json "$W/apply.json"
cmp launch.json "$W/launch.json"
node "$ENTRY/play.mjs" --verify
```

`rebuild.py` 先核对全部原始输入与补丁，正向应用、拒绝重复、逆向应用并逐字节核对，再应用后只运行一次锁定的 build128.py。构建的时长与内存可变，其他身份必须匹配前一阶段。源码摘要按 source/coach 相对路径排序，依次拼接 UTF-8 路径、零字节、原字节、零字节计算 SHA-256，不含根级 node_modules，依赖单独计算。Web 摘要使用原启动器的 101 项清单规则。

`direct.py` 只在 ENTRY 新建测试入口，沿用 P1 启动器、端口、命令文件和原运行时。仅对启动器绑定新的 Web 预期摘要、全新的测试配置名与自校验，反向替换后须逐字节回到交付启动器。生产文件始终走其本地请求校验，未替换游戏代码。运行文件为只读用途的硬链接，ENTRY、BUILD、STOCK 应位于同一文件系统。此目录不作为玩家下载包。

## 如需复现浏览器路线

这部分是单独的可选验收，不属于只读复核。先结束其他共享实绘任务。测试只在隔离云端 Linux 目录运行，使用已有离线 Chromium 及 P1 自带的 Playwright，不接触真实用户配置。

```bash
python3 -B "$P/verify.py" --extract "$UNPACK"
cd "$CASE"
node fixture.mjs "$UNPACK/native" "$P" reserved "$BUILD/source/coach" > fixture.json
cmp fixture.json "$W/fixture.json"
python3 -B probe.py "$PROFILE" "$CHROMIUM" "$ENTRY" "$BUILD/source/coach"
```

`fixture.mjs` 从父提交按摘要核实的原轨迹取干地坐标、起跳朝向与同一组设置，生成合成空进度数据。触控脚本用原格式生成 v2 文件，须由原设置菜单和真实文件选择器交给游戏的 decodeSave、查看确认信息和恢复并重启。只有文件选择器的供件使用测试 API，动作必须来自 Chromium 触控事件。测试不直接写网页存储、不设置角色位置或接地、不暂停引擎、不替换时钟与游戏回调。入口自带高档设置初始化先于触控记录。一次会话内仅允许一次确认和一次由游戏触发的主文档重载。

每个隔离会话只申请一次非阻塞互斥锁，检测已有渲染器、可用内存和临时盘。单次测试硬上限 820 秒，另有按动作设定的更短限制。正常运行时，起跳前检查脚下位置与两按钮可点性。先同时操作跳键和摇杆，空中松开，待接地后向上轮卡住位置再次推杆。原路线为按键与相机转向，本轮为触屏摇杆，两条输入序列不可逐步混同。每段在 finally 松杆，退出时关闭自己的隔离会话。

`lease.json` 记录锁、资源和结束码。`menu.` 前缀是首次尚未选档前的设置菜单超时记录。保留 `initial.mjs` 以便逐段核对恢复过程。后续会话把事件等待移至控件滚动、定位和覆盖检查之后，运动触控、采样与原有通行判定相同。以 `evidence.json` 的分块顺序拼接各块去掉末尾换行后的 Base64，解码后用 XZ 解压，复核字节、行数和 SHA-256 即可还原行日志。record 是事件与同帧既有只读数据，runner 是宿主输出。ms 为进程内经过的墙钟毫秒，at 为各文档的 performance.now，不能跨文档直接相减。n 为该文档可见的累计求解步，不应将相邻观测当作每一个固定步或硬件帧率。fixture、launch、lease 报告均不含用户档。

## 落点几何与隔离乘降反例

已有证据可分别按 `evidence.json` 的 record 和 `seat-evidence.json` 的 observations 解压。前者为恢复会话原始 JSON 行，后者为本次乘降的额外观测。两种均有完整 SHA-256 和字节数。`edge-query.mjs` 必须以归档的原始 record 为输入，不能换成另一次触摸。按以下方式复核同版编译装配体。不会写入角色或浏览器。

```bash
cd "$W"
python3 -B - "$CASE/observed.jsonl" <<'PY'
import json,sys,lzma,base64,hashlib,pathlib
p=pathlib.Path
r=json.loads(p('evidence.json').read_bytes())['record']
raw=lzma.decompress(base64.b64decode(b''.join(p(n).read_bytes().strip()for n in r['parts'])))
assert hashlib.sha256(raw).hexdigest()==r['sha256']
with p(sys.argv[1]).open('xb')as f:f.write(raw)
PY
node edge-query.mjs "$BUILD" "$P" "$CASE/observed.jsonl" | cmp - edge-query.json
```

独立乘降诊断使用相邻的 [e03f477 检查目录](../p0-877-fixed-presentation-20270101/REPLAY.zh-CN.md)，记作 F。沿用其 MERGED、HELPERS 和原生输入 REF，REF 只需 dom.json、pins.json、detail.json。若 REF 不存在，按原说明生成 dom.json，使用 F 的 pins.json，并根据 F/raw.json 的 detail.json 分块按原字节解压，不能把原 JSON 重新排版。STOCK 仍是南线客车原树，只用于验证 7 个源文件身份。SEAT 为尚不存在的新路径。无需再次实绘。

```bash
cd "$W"
python3 -B seat-observe.py "$F" "$REF" "$MERGED" "$STOCK" "$HELPERS" "$SEAT"
node seat-negative.mjs "$MERGED" | cmp - seat-check.json
```

第一项用原夹具回放 1,221 步，在原 bench 调用起止读原有计数，额外记录实际失败的叶片和查询。脚本核对输入、轨迹、角色、资产、守卫、末态等原断言。以 seat.json 的记录为准，不比较插桩时长。第二项只在局部真实绑定中构造 8 对反例。两项都不向产品文件写入任何更改。旧宿主关于多个 Three 实例、旧初始化参数及 Node 实验性 TS 语法去除的警告有保留。

- reads 每项包含当前步号 n、角色胶囊启用位、索引年龄、四次查询列表、迫使更新的运动叶片 stop、原因 reason、四个真实布尔结果 readout，以及该次建树和守卫读数差。
- queries 各行为方法、范围是否已知、年龄、显式失效位、射线长度或空、是否显式排除角色。stop 各行为方法、是否为玩家胶囊、叶片启用位、年龄、显式失效位、run83、seat83、revoked83、上次索引位置、实际位置、是否有证明、是否为射线、射线长度。
- seat-check.json 的 live 与 reference 分别为原时点结果和强制同步后的结果，依次为座面承托、站位承托、站位净空和躯干净空。early 两类是在观察器安装前取得原绑定写方法，求解后才执行写入。结果仅用于拒绝不安全方案。
