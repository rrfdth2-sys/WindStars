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
