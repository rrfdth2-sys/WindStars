# S5-A｜现状审计：世界运行时、兼容边界与正式版

**仅设计与离线验证。** S5-A 在独立分支，不修改 G6 的 src、Android 外壳、工坊正式入口、存档或发行物；没有实时流送、V2 可安装包、APK 或其他分支的合并。锚点 [G6 455192b](https://github.com/rrfdth2-sys/WindStars/tree/455192bedbf12c7f5f7f0ca92d4d1c0c4302fa1c)，Git tree `69ec17c99ad6a83e19aad0c6f97a5994c8f558e7`。邻线 [Studio V2 47fb6c2](https://github.com/rrfdth2-sys/WindStars/tree/47fb6c212a198903a6267b9082f39dba74634e3d)、[E09 63cf17e](https://github.com/rrfdth2-sys/WindStars/tree/63cf17e03bc7e593bbd5b61fd004cf57e3f2f80c)、[E10-B M2 68ed944](https://github.com/rrfdth2-sys/WindStars/blob/68ed944617715c438986c5cf8e5dbfbedc3cc387/docs/E10B_ASSET_PRODUCTION.md) 是只读参考。后续 E10-B 原料、归一件、送审状态不是运行准入，不设为依赖，更不读取玩家档案。

## 1. 有两个版本号，与 Android 发布身份分开

- [protocol.ts:1–34,131–193,251–282](../src/core/protocol.ts)：应用 `CORE=0.4.0`，**内容协议 `API=1` 使用唯一 `CONTENT_ABI=0.3.5`**。包头 requiresCore 和 `windstars.base` 依赖都必须满足这一 ABI，不是匹配 0.3.5 **或** 0.4.0；目录过滤与运行注册共用这个规则。范围仍是原严格 SemVer。V1 唯一合法区域类型是 `L+2 sky-terrace` 和两块保留地上的 `L0 timber-inn`。不能装任意地形、洞穴、载具、水体、GLB 或脚本；不能覆写基座；存档迁移标记仅可命名空间内增量。
- [R01 续签公开凭证](https://github.com/rrfdth2-sys/WindStars/blob/aaaa1feb06e1b23ca7933b0d38a1d8eb3b0d19c7/docs/R01_OFFICIAL_CONTINUITY.md)：正式 B12 包名 `art.windstars.realm.official`、`versionCode=12`、游戏 0.4.0，WebView 地址 `https://appassets.androidplatform.net/`。本审计以公开回执的 SHA-256 为期望，实际只读重算 B12 的 13,403,919 B 文件，并与已冻结 G6 Web 逐一比对：ZIP CRC 和 21 个 APK Web 资源的字节全部吻合。未重新签、未安装、未复验手机覆盖或取得签名密钥。G6 源码的历史 Manifest 不是 B12 正式包身份。
- [AndroidManifest.xml](../android/AndroidManifest.xml)、[Game.java:84–135](../android/Game.java)、[manage.ts:129–188](../src/core/manage.ts)：当前 Android 仍是仅内嵌资源的 WebView，固定入口、拦截外网资源、禁止本地文件/内容源导航，系统文档选择器显式导入。Manifest 无 `INTERNET` 声明；游戏隐藏 Android 远程目录按钮。**B12 不能通过内容包解锁协议 2、扩展网络权限或自行替换 APK。** 未来本机预下载再选文件与游戏内联网是两个阶段，后者必须独立用户授权、威胁审查和同包续签新核心，不应放宽 WebView 或借素材分支绕过。兼容内容仍可在当前游戏内正常装卸，不安装第二个应用。

## 2. 现有内容事务与边界

|阶段|源码与实际行为|S5-A 应保留 / 不可假定|
|---|---|---|
|导入|[protocol.ts:194–282](../src/core/protocol.ts) 的平面 JSON，先限包，再校每项 UTF-8 字节与 SHA-256；只允许 `regions/*.json` 中按规则命名、清单与路径一一对应的内嵌声明；单包 8 MiB、单区域文件 512 KiB、区域总计 32、活跃包最多 24。|V1 解码器、历史原始字节、ABI 和错误保持；不把 V2、模型或命令塞回 V1；本地 V1 是用户选择的开发包、**不是签名已验证**。|
|解析/依赖|[protocol.ts:285–337](../src/core/protocol.ts) 对活动包做拓扑注册，拒绝循环、缺包、冲突、同名活动版本、地块重复、浮岛相交和重复稳定 ID。|现在是一次预检全活动集；并不能递增卸载跨区几何，也不等于有二进制 chunk CAS。|
|存储/回退|[library.ts:50–150,167–209,211–284](../src/core/library.ts)：`windstars.content.1` 的 `meta/objects/staging/photos`；原包字符串以 SHA 为键，`generation` 检查与对象+头记录共一个 IndexedDB 事务。每包历史上限 16；queued → mounting → 首帧确认，失败/中断恢复 previous；清理保活活动、历史和 trial 的此前槽。|现有回退是协议 1 包历史；不是 IDB、文件系统、localStorage、Service Worker 跨库原子承诺。不应把已激活的内容逐个删换、把读错当“清空重装”。|
|远程验证|[remote.ts:28–161](../src/core/remote.ts)：目录最多 192 KiB/256 项，生产按已配置公钥 ECDSA P-256/SHA-256 验签；无签名仅同为 loopback 的开发条件；固定文件名同源、禁止重定向、无 credentials。|哈希只是完整性，不等于来源可信；V2 生产需签入口/确切发布版本并校最终内容，不能让包内 URL、密钥、脚本启动请求。|
|传输/续下|[remote.ts:162–251](../src/core/remote.ts)：V1 为一整包预分配数组；按 URL+包哈希保存 `PartialDownload{bytes,etag}`；强 ETag 才发 Range + If-Range，偏移、206、ETag、Content-Range 任一不精确就重新走完整响应；最终还要哈希比对和解析复检。|不能将“有 ETag/有 CDN”当“支持 Range”。现有整包内存模型不适合 V2 大地图；不继续叠加压缩包/整包字符串。|
|离线应用壳|[tools/offline.mjs:1–30](../tools/offline.mjs)：版本化 Service Worker 只预缓存构建白名单；旧壳在新壳激活后移除。同源更新在 G6 乙方测试配置已实测；[main.ts:895–906](../src/main.ts) 明确非 Android 才注册。|应用壳、V1 数据、未来 V2 内容对象/媒体和存档分层管理，不能靠 SW 缓存管理游戏存档或缓存任意包。|
|存档|[save.ts:1–57,108–187,203–292](../src/core/save.ts)：`windstars.save.2`、独立旧档/导入备份、导入限 1 MiB、校验和、旧数值 ID 迁移；同页旧读去写要核对；稳定 region/layer/局部 xyz/yaw，解锁、星星、任务、访问、物品与天气/设置仍在。|V2 世界版本不可偷偷切换 authoritative save 或覆盖既有备份。UI 有回退；没有自动跨 APK 取数、合并或无限写入。|

额外边界：[main.ts:58–80,212–241,373–395,895–906](../src/main.ts) 正常运行前初步恢复坐标/失败时返风语草原；试验中发生初始化异常可回退。对 V2 缺数据的区不能复用“暂算不出来→写默认新档”的路径，需保留原位置原始字节，另显解释与安全返回选择。B12 同包正式安装后升级必须沿 R01 公开策略，绝不是第二个 APK 或用户卸载后重来。

## 3. 并不缺引擎，缺的是可释放的区域所有权与统一索引

|域|当前实际入口|缺口|
|---|---|---|
|图册/区域|[active.ts:1–57](../src/cartography/active.ts) 生产 `districts.json` 静态导入，试走由本地快照提供；[layout.ts:169–182](../src/cartography/layout.ts) 在启动时固定展开；[world.ts:61–190,253–348](../src/world/world.ts) 集中挂载地图、路网、两种 V1 结构与标记，稳定原点及旧桥安全例外。|不支持懒读/按层边界查找、异步加载世界或动态卸载；地图坐标/远端社会层级不能单从视觉 LOD 推出。旧全局 `floor(x)*1024+floor(z)` 键不可用于大世界或同 XZ 重叠洞层。|
|地形+洞穴|[land.ts:111–115,175–266](../src/land.ts) 地形采样顺序 `baseline → raised → earthwork → sculptBed`；预建 100 块 52 m 渲染地形及两级 LOD；[physics.ts:12–165](../src/physics.ts) 只有地表/障碍 Rapier 碰撞的 32 m 周边 3×3 动态加入与删除，洞壳 `shell` 没有资源所有者；[cells.ts:5–20,71–155](../src/cartography/cells.ts) 启动时栅格合并且占用以 XZ 定址。|同一测绘面给地形、Rapier、边缘、水面；区缝、洞口、内部互通需要签名可核的边界描述+可释放句柄。V2 不能直接打开这些 G6 全局数组任意延展。|
|规模与标识|[world.ts:275–348](../src/world/world.ts) `locate` 乘载具时存泊位，`restore` 校相同层、地区和实际可立/游位置；旧坐标约束 X/Z ±248 m、Y −34..151 m。|V2 逐段扩图需有条件的运行范围与装备门禁，不悄悄提升 V1、替换层范围或把区块坐标当永久 ID；全图大小需实测单精度/镜头/物理。|
|交通|[traffic.ts:25–49,119–145,355–371](../src/cartography/traffic.ts) 现有多站点、召回、逐段路程、门闭锁；世界启动时装配到同一 `phys.carriers`。|LOD 与活跃/被支承的碰撞、线路、下一安全站不是同一个概念。运行中释放必须等乘客与线路离开。|
|水与生态|[water/map.ts:14–53](../src/cartography/water/map.ts) 一个 `waters.sample` 适配地表/栅格洞底；[catalog.ts:1–11](../src/cartography/water/catalog.ts) 水域静态基座；[field.ts:91–227](../src/cartography/water/field.ts)、[habitat.ts:7–91](../src/cartography/water/habitat.ts) 共有数据+确定种子；[main.ts:780–804,915–930](../src/main.ts) 与同一世界循环更新；[swim.ts:5–11](../src/traversal/swim.ts) 只向一个 Traversal 输入 `Water`，不重复物理。|需要相邻水段 seam/层/床引用、同一快照与区级鱼群暂停；暂缺数据不能当干地，不能突然施力或消失水底。|
|渲染/资源|[world/scenery.ts:16–53](../src/world/scenery.ts) 实例以模型和 48 m 空间桶并批；[batch.ts](../src/batch.ts) 静态合批，[render.ts](../src/render.ts) 可见性与后处理；[main.ts:94–128,915–930](../src/main.ts) 分辨率/质量和 60 Hz 循环。|目前不是 GPU 纹理和模型依据 region 引用计数；不要每区域创建独立渲染器、场景循环或重复材质。|

## 4. 工坊与素材是接口，不是发行权

- [region.ts:6–80](../src/cartography/region.ts) 的 `Field.bounds` 为含边米格，Y 向上、北 −Z，`heights` 行优先，null 沿用原基座；共同编译/试走数据与内建许可。水域审阅用同一 `readWater`，不把当前 UI 草稿当 runtime 安装包。
- [forge-export.mjs:58–161,277–305](../tools/forge-export.mjs) 要求逐区实走/载具/保存/碰撞和项目/工程/路书/Runtime 哈希；凭据防止误发旧快照，不是防假测试的发布签名。约束不退化为按一下“跳过实测”。V1 导出仅两种声明，明确拒绝将整份项目降格为内容。
- [E09](E09_ASSETS.md) 244 条稳定资产 ID、其中 15 个确已批准适配件。[registry.ts:185–267](../src/resources/registry.ts) 区分查候选与选择批准件；[e09-pack.mjs:345–477](../tools/e09-pack.mjs) 是开发期按哈希重用 GLB 缓冲/贴图的开发子集，恢复时由固定源独立重算清单、查 SHA；不是协议 1 发布物。
- [E10-B M2](https://github.com/rrfdth2-sys/WindStars/blob/68ed944617715c438986c5cf8e5dbfbedc3cc387/docs/E10B_ASSET_PRODUCTION.md)：531 个有许可来源模型只通过导入/规范化审阅；565 个去重对象、109,862,421 B 是开发缓存，不能当正式下载大小。24.73 亿 B 的重复引用量仅是把依赖反复内嵌的参照，不是现有客户端体积或收益。授权、来源或字节无法核验时列缺项，拒绝签发，无降级偷用。
- 确认依据：[G6 最终交接](V040_FINAL_HANDOFF.md)、[Studio](V040_STUDIO.md)、[水域接口](V040_WATER.md)。上述为冻结基线代码审计，不声称重新跑了全部 G6 真机/回归。

## 下一检查点

把“安装整个选定依赖闭包”和“仅激活相邻区资源”分离；分段对象、生成索引和可恢复头不可绕开 V1 留档。用合成字节最小验证去重、弱/强验证器、配额和掉线、候选事务及回滚；不改任何运行时代码，保存可复现的实际日志。
