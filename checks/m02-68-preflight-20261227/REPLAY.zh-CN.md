# 如何复核 M02-68

## 用仓库内的记录复算

在本目录运行。使用 Python 3.12，保持断言开启。`SHA256SUMS` 覆盖同目录除自身外的全部文件。

```bash
set -euo pipefail
sha256sum -c SHA256SUMS
python3 -B check68.py --mutations | cmp - verified.json
```

[check68.py](check68.py)从三份记录重新核对游戏版本、观察器指纹、时间顺序、帧序号、帧内步数与求解数、关键操作、控件、真实脚位和车辆变化。再在内存拷贝中逐项修改 46 个字段，要求全部被拒绝。它也会按明细重算 Web 和运行依赖的清单摘要。通过只表示已保存的证据内部相符。无法从公开摘要恢复游戏本体、原旧键或独立验证未提交的原始字节。

- [empty.json](empty.json)、[station.json](station.json) 和 [resume.json](resume.json) 分别为全空、合成高站及同一高站资料冷启。每个文件的 inputs 行依次为累计步号、事件、键或控件、浏览器可信标志、横坐标、纵坐标和鼠标键。开局选档早于监听器，未列进 54 个可信事件。
- frames 是连续渲染帧末的游戏观测，marks 记录操作附近更多字段。n 是该进程的累计固定步，frame 是渲染计数。fixed 与 solves 为当次帧计量。stock 前三项是服务标识、沿轨 s 和速度，tide 的第 7 到 9 项是实体中心 XYZ。角色 xyz 是世界脚点，saved.position.xyz 为存档的区域相对坐标。脚点距离、沿轨里程、垂直升程不可相加代替同一测量。
- 空档第 12→13、52→53 帧的累计步差为 6、12，对应帧表仅有 5、6。两处都紧随星图操作。原主入口在星图暂停期间重设计时器。保留 7 步差额，没有按帧推补物理状态。首尾样本外的装载、关页过程没有逐帧证据。
- [storage.json](storage.json)来自正常关页后对两个已封存的合成目录的单个短日志复读。逐条校验物理记录头的掩码 CRC32C，空档 6 条、高站 5 条全部匹配。按有序键值比对八个旧字符串的原字节、主副本末值和导航偏好。原始日志留在本地。[storage68.py](storage68.py)只接受本次三个内部记录和两份日志的指定摘要与格式，不能用于其他浏览资料。没有扫描或改动日常玩家目录。

## 仅供持有授权原件的复核者

游戏目录、依赖、浏览器、个人资料和合成旧档均未包含在仓库内。普通复核使用上面的两条检查，不需要再开游戏。以下变量只表示已授权且能逐项核验的原件，没有替代输入时应保留 HOLD。请勿使用个人存档。

- C63、C113、C103 表示三份原候选的私有根目录。Z103 是已交 103 的原 ZIP。LOCK63 是原 63 报告目录，CSS105 是已交入口的 walk.css。CHROME 是已锁定的离线 Chromium 158。SEED、EXTRA 为既有的两份合成测试输入，摘要见 [station68.mjs](station68.mjs)。TEST 是另一个全新私有父目录，empty 和 station 两个子目录必须都不存在。
- [pin68.py](pin68.py)仅做前后核验，读已交原包但不启动或提取。源树排除顶层 node_modules。每项按相对路径排序，以 UTF-8 路径、单个零字节、文件原文、单个零字节顺序更新树摘要。Web 与依赖使用紧凑 JSON 清单摘要。120 项由 101 个 Web 文件、17 个运行依赖、play.mjs 和将根目录 manifest.json 按 web.manifest.json 计入的同一份原字节组成。原始字节差异优先于文件名归一化对照。
- [observer68.mjs](observer68.mjs)仅指定测试目录、浏览器、窗口和离线渲染条件，调用原启动器的 `openWorld` 高档入口。仅在第二轮游戏启动前写入一次八键合成数据。其余交互经 Playwright 键鼠事件，读原页面、只读探针、控件及存档。无动作回调代打、时间加速、位姿或车位写入。运行环境是 Node 24.24.0 和原有 Playwright 1.66.0。
- 以下为原采集顺序说明。不要在已存历史资料的目录执行。验收的三次浏览器进程均已结束，未重复采集。重新测量时启动时间、步号、摘要、内部分辨率均可能改变，不能覆盖或套用原日志结果。

```bash
set -euo pipefail
umask 077
python3 -B pin68.py "$C63" "$C113" "$C103" "$Z103" "$LOCK63" "$CSS105" | cmp - preflight.json
node empty68.mjs "$C63" "$CHROME" "$TEST/empty"
node station68.mjs "$C63" "$CHROME" "$TEST/station" "$SEED" "$EXTRA" station
node station68.mjs "$C63" "$CHROME" "$TEST/station" "$SEED" "$EXTRA" resume
python3 -B pin68.py "$C63" "$C113" "$C103" "$Z103" "$LOCK63" "$CSS105" | cmp - preflight.json
```

[export68.py](export68.py)仅整理脱敏观察结果并拒绝已知敏感标识，导出后须继续检查内容。三轮观察和报告分开保管。采集过程没有录屏、重建场景或请求玩家真实数据。完整内容有单独的授权边界。
