# R8-61 首转复验方法

[构建和保守回退](DESIGN.zh-CN.md) · [结果](README.zh-CN.md) · [启动与画面记录复算](verify.mjs)

## Windows 原机

完整解压到新文件夹，保留原 R8-61。使用 Node.js 22 或 24 和已安装的 Edge 或 Chrome。两个版本分别使用专属目录。普通试玩双击 Start-WindStars.cmd，首次进入仍由原菜单选择高画质。回退只要退出再开旧版。复测命令与普通玩家入口分开。

1. 关闭其他游戏和测量窗口。双击 Check-First-Turn.cmd，等到打印脱敏报告的路径。默认用 Q1 中画质完成 12 点两圈。将旧版解压后内含 play.mjs 的 R8-61 文件夹拖到此命令文件上可单独跑对照。两个启动器都先验证哈希。
2. 高画质在候选目录执行 `node retest.mjs 2 detail`。旧版对照用 `node retest.mjs 2 detail "旧版根目录"`。要尽早拖动用 `node retest.mjs 1 rush`，直接跳到第三点用 `node retest.mjs 1 snap`。各轮串行执行，建议交替先后顺序并保留所有结果。
3. 原机入口只选择 native。记录 engine、version、khr、queue 以核实 Edge、RX 7700S 与 D3D11。未提供扩展或未装队列的结果仅代表回退。不要自行开启浏览器实验选项。只需保留 turn- 开头的脱敏 JSON。浏览器使用新的临时资料目录，禁止导入或上传存档、资料夹、原始追踪和截图。
4. 对比时先看首点、第三点及第七点的移动提交和随后的 rAF 间隔。再核对程序第一次使用前是否已经完成，以及启动至可操作、前三点、完整冷圈和二圈重访。单个热点缩短无法替代总等待和完整路线检查。保留原错误检查，检测不到完成或遇到错误时维持 HOLD。

## 生产入口与时钟

- [probe.mjs](probe.mjs) 复用每版 play.mjs 的 openWorld、包内 Playwright Core 和逐项校验。离线访问原应用地址 `https://appassets.androidplatform.net/index.html`。计时运行不改 Web 文件、GL 返回值、着色器、原始输入处理、碰撞或模拟。每次由新资料目录建立独立 V2。冷指新页面尚未走过该视角。没有清理操作系统、驱动或已有用户缓存。
- 页面为 1280 × 720，DPR 1，渲染倍率 1。就绪后由相同的游戏设置控件关闭自适应、镜头晃动、模糊和时钟流动，时钟 10.35，天气 0。修订版短测用 Q1 默认中画质。可选 Q2 由独立启动器经原设置选择高画质，启动阶段包含默认 Q1。每档保持原分辨率、反射、阴影和材质。每次检查 52,211 个 Forge 部件、10 区、65 骨骼、28 动作、7,784 受控对象总数、封闭接收端和两挡架。不会强制固定渲染帧数或降频。
- 右键从 (820, 340) 按下，水平偏移顺序为 65、130、195、130、65、0、−65、−130、−195、−130、−65、0 像素。每步通过浏览器受信任鼠标事件驱动，等至少两个动画回调。逐点核对真实偏航、按住、相机移动计数与固定步。detail 同一页面重复两圈。修订版的 [clusters.mjs](clusters.mjs) 在新临时目录仅收缩采样位置和对应报表计数，沿 65、130、195、−65 的顺序各走两圈，不再重复无新键的其余角度。−65 对应原第七点，短测从 195 直接移到 −65。只在相同路线内比时间。prefix 只走前三点。rush 在就绪通知中发起前三点，snap 直接发往 195 像素，浏览器排队仍计入。clean 保留游戏帧计和渲染边界，去掉 WebGL 方法与 compile 包装。它的 GL 字段为未采集，不能据零值推断没有链接。
- 除 native 入口外，云端软件实验由 Chromium 158 的 ANGLE SwiftShader 运行。khr 组的两版仅在测试进程使用 `--enable-angle-features=enableParallelCompileAndLink` 取得真实扩展。stock 组不加此开关。云端 native 使用相同浏览器的默认后端。Windows 自动复测和正常试玩均不强制 ANGLE 后端或启用该选项。
- [report.mjs](report.mjs) 输出数值列、程序键 SHA-256 与保护结果。除 launcherReturn 使用 Node 调用 openWorld 到返回的独立计时外，页面时间均相对本次文档导航，以毫秒计。ready 是实际 data-ready，menu 是测试设置完成。inputIssued 是第一条右键拖动事件的 timeStamp，inputReceived 是可信事件处理时刻。firstTurnEnd 是该次主画面 render 返回，尚未计算后续高档调色和呈现。firstTurnNext、firstHotspotNext 和 firstLapNext 分别是首动、第三点和首圈末点之后下一次帧内重置的时刻。snap 只有一个目标。记录到回调的 CPU 时间无法替代显示器呈现或 GPU 计时。
- frames、moves、programs、batches 按各自 Columns 字段解读。每个移动的 nextRAF 使用下一帧游戏内置间隔。summary.elapsed 从本圈首个拖动事件发出到末点后续帧起点，包含脚本步进和中间全部帧。rafTotal 从本圈第一移动帧到末点的下一帧，按内置间隔实际求和。手势之间回调数量可能不同。热圈仍保留真实模拟和软件绘制积压。
- 生产诊断借 Three 的观察事件在调用前后记录时间。链接提交使用真实 linkProgram。37297、35714、35718、35721 分别是异步完成、链接成功、活动 uniform 个数、活动属性个数。[totals.mjs](totals.mjs) 按调用顺序比较首次读取与 true，处理同一帧内的先后。phase 中每项是次数、合计、最长耗时。batch 含内部的链接提交，不能相加。linkToTrue 是观测到完成的间隔，受轮询时机影响。trueToFirstLogStart 截至第一条程序日志查询开始。两者都不能代替驱动内部编译时间。原始代码、真实键字符串、浏览器资料、位置和像素数据不入库。

## 固定同一帧的图像实验

[pixels.mjs](pixels.mjs) 在独立临时页验证生产入口摘要，再在内存中延后已安装的准备函数并捕获场景，冻结后续游戏回调。此页只供画面核对，未纳入帧时。回放修订版 Q1 短测的实际姿态，在 0、1、2、3、7 点使用记录的位置、四元数和视场角。物理步和原场景保持不变。比较每个通道的 draw、三角、对象、几何、材质、面向和顺序，并逐 RGBA 像素读取主画面、反射和阴影。

先在不开队列的同一页面重复出生点和第三点。随后仅在这个测试实例内释放持有冷程序的所有材质的 Three 渲染资源，不删除场景对象。通过实际出生点重画，必须精确恢复原来的程序键集合，再启用真正的准备队列。检查准备过程每一帧、完成后的同角、末尾键集合与回调还原。每个缓冲保留两个摘要、变化像素数和最大单通道差。比较不设置容差。发现任何候选像素差异都会返回 2 并先保存证据。关闭队列的重复值只作参照，不能抹除差异或推断其原因。

[guards.mjs](guards.mjs) 使用同版本 Three 与实际候选模块，在独立小场景检查原生无扩展、双面透明、取消、离开出生区、释放材质、丢失上下文与故意错误的着色器。负例只在该检查中生成。完成标志不能作为成功标志。四次失败链接都必须保留真实程序日志与编译错误。

## 命令

以下命令面向复验者。基线和修订版分别使用全新路径。启动生产计时与生成脱敏记录时，保留未脱敏输入在本机。CHROMIUM_BIN 用于指定本次软件试验的 Chromium 可执行文件。

```sh
node verify.mjs
node verify.mjs "$PRIVATE_ZIP"
node clusters.mjs "$ROOT" "$SHORT" "$SHORT_REPORT"
node totals.mjs "$SHORT/run/raw.json" "$SHORT_REPORT" "$SHORT_TOTALS"
node probe.mjs "$ROOT" "$FRESH" khr 1 detail 0 2
node report.mjs "$FRESH/raw.json" "$NEW_REPORT"
node totals.mjs "$FRESH/raw.json" "$NEW_REPORT" "$NEW_TOTALS"
node guards.mjs "$NEW_WORK" "$NEW_GUARDS"
QUALITY=1 node pixels.mjs "$CANDIDATE" "$CANDIDATE_SHORT/run/raw.json" "$NEW_PIXELS_Q1"
```

短测将 detail 0 2 换为 prefix 0 1、rush 0 1、snap 0 1 或 clean 0 1。可选 Q2 另用 khr 2 prefix 0 1。计时组均串行运行。默认后端的包内命令检查与另一个固定帧图像试验有重叠，仅用作回退和脱敏功能验证。仓库离线复算只需要 Node 内置模块，不需要游戏源码和个人账号。重跑浏览器试验则要持有对应的私有包与真实依赖。
