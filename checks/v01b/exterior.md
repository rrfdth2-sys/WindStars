# V01-B / 04 · 两处真实地形按户入口复核（旧干版）

B 源 [9b7a817](https://github.com/rrfdth2-sys/WindStars/commit/9b7a8171553c1dbdde195f2923de2708137d516f)，参见 [原件范围](intake.md)、[本地准备与旧门](host.md)、[磨坊负例](geometry.md)。此处仅复用原来的候选门窗、两份建筑适配工具、校准后的原型和旧证据。所有 GLB、原件、截图及试验存储均私有。当前独立分支自 [F02](https://github.com/rrfdth2-sys/WindStars/commit/265e196926f5c8cce382faa4bb0fb450b3979950) 起步；未改基准地形、道路、水系、存档、正式地图及应用版本。Physics 新增的选择性不攀爬集合默认空，只标记候选门碰撞体。

[原始回执](exterior.json) 来自较早的 A + E earth-v1 干版宿主，不是 F02 湿版，也不是跨区试走。2ef6898 是单个 District 压缩 JSON 的 SHA-256 前缀，不是提交。原 A 与 E 的工作文件已在回执内记录哈希。干版数据与 F02 的 [legacyDry](../v01-f/e/layout.json) 一致。原生起点 [252,24.011,132,L0] 在旧抬高路面 6231fd7 时实际报错「选定的试走点不能安全落脚」，仅换成 [240,132] 不算修复。改用 E 贴地 earth-v1 后，原生起点不动，启动通过。然后每户仅在门前定位一次，各自独立挂入、测试、销毁。

- 真实浏览器 60 Hz 手动步进（非实时 FPS），合计 4140 步。各户 20 轮开关、两次入室和退出，含触摸交互、门扇扫掠与防夹。两户分别只有初始定位前三步短暂离地，此后无攀爬、离地、游泳或飞行。地基与门阶 1286 采样，最小埋入 0.515 m，最小表面净差 0.023 m。
- 每户各四处 locate/restore，即时同一宿主、区域相同，L0 最大误差 13.944 mm；不算冷启动。五项负例各户均拒绝。未验证连续步行、同时加载两户、动态水文、完整村庄、安卓或正式准入。
- 复验：按 F02 [土路说明](../../docs/V01_F_TRAILS.md) 生成 dry 的 project 和 districts，取第一个 District 至空试验副本根目录 district.json，将 dry 规划的 plots 写到 layout.json，source.b24 取回执 base，source.compiledLayout 取回执旧干版哈希；原 B24 五区列表放 b24.json。运行 V01B_EXTERIOR=1 V01B_NATIVE_START=1 node tests/v01b-host.mjs /path/to/private-cache。F02 源不同，回执记录的是原运行而非重放承诺。
- 回退：关闭独立试走，检出 F02。不得把旧 dry 结果视作新 wet、上层阁楼、水磨坊或正式交付。下一项：在 F02 只读输入上同时挂接两户、主路线连续出入及独立冷恢复。
