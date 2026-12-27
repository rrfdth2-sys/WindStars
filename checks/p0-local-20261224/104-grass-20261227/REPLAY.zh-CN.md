# P0-104 草原固定步 · 隔离复测

仅接收 R8-96 合流候选。以 [base.json](base.json) 列出的提交为准，须在原授权环境提供以下输入。

* `SOURCE` 指含有 coach、flags.json 和 manifest.local.json 的 853 项合流源目录。使用该源已核实的依赖。
* `BUILT` 指已复核的同一生产构建目录，含原构建回执及完整 Web 和 runtime。
* `ARCHIVE` 是原 R8-96 候选包，按 SHA-256 和 ZIP 校验值检查。只在本地临时目录展开离线启动所需文件。
* `LOCAL` 是新建的空白私有目录。使用已核实的云端软件浏览器 `BROWSER`，与其他浏览器负载串行运行。

```sh
python prepare.py "$SOURCE" "$BUILT" "$ARCHIVE" "$LOCAL"
python serial.py "$LOCAL" "$BROWSER" timed profile1
python serial.py "$LOCAL" "$BROWSER" stock control1
```

prepare.py 对 101 项 Web 和 17 项运行时逐字复核。计时副本只按 positions.json 的 Unicode 字符位置插入分段读数。脚本在写后逐处移除插入内容并比对，原启动脚本的离线白名单只替换清单摘要，原包及原构建不写入。原包对照从 stock/play.mjs 启动。每趟均使用新的测试资料。不得将临时目录、程序包、截图或存档上传。

同一个离线入口使用原设置菜单的高画质，动态分辨率关闭，时间流动开启。测试夹具使用空位置 V2 和 7 个旧槽占位值，正常出生于 L0。原生右键按下捕获画布指针，按渲染回调分段派发 W 和移动事件，最后释放右键。程序保持原 RAF、固定步累计器和求解器。采样结束后读取帧记录，四张画布图只供本地核验。当前目录不包含可运行的游戏或分发包。

分段计时使用主线程 performance.now()，相邻点做差。小于本机时钟粒度的单步应结合总耗时和调用次数判断。frame 是程序内计时，raf 包含帧间等待。执行截图的帧可能影响其后的间隔。禁止据此推断实体设备帧率。

## 只改变遥远、空闲、不可见的车场诊断发布

以 `BUILT/public` 的 70 项固定文件和同一份已核实的 `INPUTS` 场景输入编译，`OBSERVER` 为上游同一分支 checks/unified-69-8385-20261227/observe.mjs。先用第一阶段的 entry.mjs 运行前两趟。第二阶段保留原入口，在第三趟额外记录车场读数、做只读分层检查及慢走。

```sh
node idle.mjs "$SOURCE/coach"
python -B build.py "$SOURCE" "$BUILT" "$INPUTS" "$OBSERVER" "$LOCAL" on
node fallback.mjs "$LOCAL/on/coach"
python -B after.py "$SOURCE" "$LOCAL"
python serial.py "$LOCAL" "$BROWSER" after candidate1
python -B summary.py "$LOCAL/profile1"
python -B summary.py "$LOCAL/control1"
python -B summary.py "$LOCAL/candidate1"
```

主入口仅提供读取原累积器的回调。车场 tick 只在当前步之后必然还有下一步、远离站台、面板隐藏、上一次诊断已存在、调度处于 idle、无待办、无占用、无移动且两车均在原泊位时，省掉末尾一次 dataset.m02UnifiedYard 序列化与其专用读数。保留事件、按钮状态、站台判定、载具控制、乘降、物理及保存流程。此分支的同名数据只有诊断工具读取。回读的玩家位置是每步处理角色运动之前的位置。不得拿该字段与角色本步结束位置直接对比。

`candidate.patch` 只适用 [identity.json](identity.json) 指定的 853 项源。为保留原构建的白名单校验，同步增加一个私有构建开关并精确更新入口哈希。脚本先逆向撤销、核对 853 项源，再重新应用并构建。完整恢复请用原包，或在原始候选源上执行 `git apply -R --unidiff-zero candidate.patch` 后核对总摘要与原 36 个开关。单独移除选项时需要匹配关版白名单，可用独立目录以 `off` 构建。不要在本机正式目录或其他在研工作树操作。

本轮首个分析器错误地要求全程碰撞体数固定。原版横跨 x=0 的 32 米驻留块边界，从 21,798 切换为 21,792。修正后按原路线检查两个挡架、驻留数量和切换帧，保留原始记录。等待候选复核。
