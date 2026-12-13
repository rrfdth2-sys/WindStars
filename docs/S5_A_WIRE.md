# S5-A｜协议 2 提案与安全数据合同

**提案名称与现有 extension 不互换。** 候选命名 `.windz2`，仍未达到可安装状态。协议 1 性质详见[基线](S5_A_BASELINE.md)：唯一 ABI 0.3.5、原两种区域、原包指纹与数据库都保留。此处刻意分开两类 ABI：`minCore` 是兼容核心二进制下限，不是内容能力；`engineAbi=windstars.world.2` + `needs` 是精确能力集合。不能使用“客户端至少 0.4.0”作为协议 2 的充分条件，更不能冒用现有 ABI。完整提案类型见 [contract.ts](../design/s5/contract.ts)；当地验证为[独立简化模型](../design/s5/README.md)，不实际接受这一线协议。

## 1. 数据对象与签发

1. **目录信封**：`{envelopeVersion, keyId, payloadB64, signatureB64}`，允许的 URL 由已装核心/部署配置（不由包）决定。最高 352 KiB，解码出真正签名的 UTF-8 字节最多 256 KiB。签名输入固定为 ASCII `WindStars-WorldCatalog-V2\0` 后接**收到的原始 payload 字节**，算法 P-256 + SHA-256、签名编码固定 IEEE P1363 64 字节。不会对任何对象先再序列化然后当原文验签；JS 不会把原含义不同的 Unicode/键顺序重新变成“安全文本”。同一发布工具发出的 JSON 应稳定序列化（UTF-8、无 BOM、固定键/对象排序、整数 mm）；客户端验证真实交付字节而非格式猜测。轮换只能使用已装信任锚授权的密钥或随新签发的核心安装；包内自带的公钥不能立即可信。
2. **目录载荷**：世界与协议、`catalogSeq`、`engineAbi`、带最小核心和能力位的 release 目录 + 根索引哈希、发行时间（展示/提示）、命名空间、依赖入口。只在用户选中后下载闭包。不能把旧目录当更新：每信任源/世界保存已验最高序列，已知 seq 用不同原文即拒绝；同 seq 同 hash 可离线读，显式回到已安装可信历史也可。首次新设备只靠公开签名不能证明绝对“最新”，且离线证书撤销信息可能陈旧；不因期限到来把已验证的离线活动集清掉。
3. **发布及索引对象**：sha256 指向发布清单 exact bytes；固定引用 `{sha256, bytes}`，小对象送审 SHA（切换字段也要变哈希）。`requires` 固定另一个 packId + exact manifest ref，不运行时解析任意 URL/动态依赖。每个根有页面列表，每页固定空间桶、相邻区域、静态图册、区域组件引用；所有 refs 属于同一目录封闭世界。下载前先获得受限元数据闭包与各预期 byte/decode 成本，不按任意外部请求走关系图。授权依赖、LoD 与配色变体都按稳定 ID + profile 版本；URL 由受限 trust-root + `objects/<首二位>/<完整64hex>` 派生，包内没有 URL。
4. **离线导入载体**：拟采用无压缩流，不使用 ZIP 解包：固定 8 字节魔数（如 ASCII `WINDZ2\r\n`），u32 little-endian 信封长度、有界信封、由签发载荷宣告的 root/metadata 与文件帧清单，连续二进制块，每帧按哈希+长度匹配；帧号递增（不能回跳或伪造偏移）、总字节封顶、无文件名、目录、symlink、重叠、尾随数据、嵌套归档或自定义 codec。发布 delta 只提供缺失块，不宣称自身能重装；用户选择“完整离线包”时包含全闭包（除已固定随核心内置依赖），缺块列明并拒绝激活。导入只用系统选择文件和最小可读字节授权，不能写回用户原文件。
5. **容器/内容类型**：元数据 JSON UTF-8 严格解析、数字为有限安全整数、逐对象字段全白名单、未知重复键报错、深度/数组/顶点数及待扩张成本先限再分配。二进制只读预编排 terrain.int16、批准的 mesh/index/texture、已审 KTX2/GLB 子集。无着色器、JSONP/iframe、JS/WASM/可下载 Worker、跨域 URI、HTML、glTF 外引 URL/任意扩展、脚本迁移、自定义逻辑/碰撞体或变更核心权限。剪辑/材料/交互 enum 走既有宿主 factory。glTF 即便整包 hash 合法仍需严格 profile/角色、accessor 与本地引用验证；解码后张量乘法和内存/纹理大小也要限。不将坏包重命名 .wind.json 再降格解析。
6. **限值 v2.0 候选，不是已量产规格**：根 ≤256 KiB、单索引页 ≤128 KiB、发布和区清单 ≤128 KiB；页 ≤64 / 根（空间分层增大须新版本），每页 ≤64 区条目；单安装闭包页/区去重总计 ≤64、包 ≤16、DAG 深度 ≤8、每节点依赖 ≤12、元数据节点 ≤256；JSON 深度 ≤24、每区命名实体 ≤1,024；解码数据总量由资源门禁限制。压缩 payload 放在有已验证输出上限的批准格式，默认原始帧；每块 ≤256 KiB、元数据+物理块去重总数 ≤1,024、单作者发行 ≤128 MiB、选定闭包的物理块和清单合计 ≤256 MiB。超出应拆发布，多闭包安装还受盘上总限。实际低档驻留限制另见[预算](S5_A_ROLLOUT.md)。

### 边界与组件的国际单位

- 世界坐标 y 向上，北 −z，线协议的 `ijk/mm` 均固定有限范围，半开 aabb 区划，不自动变化基座层。每个区域有 `zoneId` + 语义 `layer` + `band`，`originMm` 建立世界原点。允许项目内局部坐标量化成整数 mm；输出用储存时的原点，不能因更粗 render LOD 或编辑器起点变更存档位置。
- 地形高度格每边有 65 点/64 格，`idx=(z-minZ)*nX+x-minX`；每块附带 `heightDatumMm`，原始 signed-int16 存储相对 datum 的高程，超 ±32.767 m 则按授权拆块/拒绝，不能截断或溢出。地形继承掩码单独记录，避免把无值视为 0 m。沿边依赖独立记录高度、口洞与碰撞采样指纹，包含生成器版本、统一取样与边的世界方向；null 表示未改基座，首版本不接受覆盖已存在的永久区域。洞/水的接缝共用同层 portalRef 确认双向连通。洞场与地表同 XZ 可存在两个 different band，但真实高度容差与支承体不能互相冲突。
- 高程器按 `base→allowed field→earthwork→wet bed` 的实际顺序提供最终数据；新增只进批准的空白占用，否则拒绝整个候选。通行物件需足趾、视线、移动廊道、上下站与安全出口的人工+自动检测。每类 shape 只有核准模板或编译产生的严格可证网格，不能把 collider type/内存布局交给不可信资源。
- transport route 属于一个稳定 id，所需的足迹区域 refs 是证明可达的闭包子集，列 safepoints fallback；模型 placement 写 `assetId` + `profileSha`，配色与触发限制；water 复用既有 schema 的语义并经适配到相同 `waters.sample`，载荷明确 `geometryRev`、floor/collider、表面与生态种子绑定。跨界角点归属唯一 owner、对称 seam proofs 与实际同块的 Z/Y 验证，不允许两个包声称交叠半径或把相离虚部拼合。
- 示例 [jade-gate.proposal.json](../design/s5/jade-gate.proposal.json) 演示一个完整区域条目的相邻、站点、洞穴与水关联；其中哈希/ID 仅演示位置 **不对应正式世界/真实模型包或试走结果**。代码验证用另一个隔离小样，不读取正式游戏字节以外的世界资源。

## 2. E09/E10-B → 发行对象图

```
来源 archive / author / license / byte SHA （开发库，非可发布）
 → normalize gate（可重现 transform、bounds、tex roles、collision/LOD、profile）
 → human approval for exact assetId@profileSha + required evidence
 → compiled recipe (scene instance + model bytes + textures + collider + LOD)
 → per-object ordered chunk refs → physical hash-to-bytes CAS
 → closure manifest → publisher signature of catalog root
```

- 同一个 GLB 或贴图**真实字节**、无论跨包或相同版本，只留一份 SHA；资产身份和权限不自动继承：同 geom 不同 UV/材质/贴图仍是不同 profile，不能“相同 geometrySignature 就删掉另一款”；相同字节在“贴图”和无关应用位中，也必须按各自允许格式解码。高性能实例批用 `(tile,modelProfile,materialVariant,lod)`，碰撞以实例为单位，不绑定 transient renderer id。
- 块的边界固定按每个逻辑流 256 KiB，不对大 ZIP 串任意重切。几何、贴图、元数据分别 chunk；顺序与每块 byte length + SHA + 完整 logical hash/decoded length 皆固定。调整一个独立物体不改变其他流的边界；改变前缀导致该对象后续块 hash 变化属于真实损耗，不保证文本移动是 O(1)。可后评估 roll/chunking 算法，首版不做单包的二进制差分应用，也不重打整个 GLB/贴图库来获取小更新。
- 可用公式：网络缺失字节 `Σ unique required[hash && length] not verified local + metadata`；峰值盘 `当前对象联合 + 上一版本必须保留 + 暂存下载最大 + 新缺失对象联合 + 元数据 + 安全余量`，共享块不重复计，但 SQLite/IDB 日志/复制开销计。仅有 hash 内容查找不是可用判断，校版本、bytes/缓存可用、共享资源是否有对应许可/解码指纹。对象缺原始 provenance/授权则阻断并列缺，不回填推测、不借 E10-B 全库或素材原档绕过。
- 发行只需要演示区实际用的 approved 资产，不需要 E10-B 生效中的 shards、原包/评审缓存和未获批内容。明确开发 E09 的 manifest 和 E10-B `windstars.e10b.stage.1` 都不是安装协议；只复用内容哈希和 approved allowlist 的导入语义。

## 3. HTTP（可选 Web；不影响离线）

- 把**已验块**当恢复单位，默认 GET 一个 immutable chunk，不申请 Ranges。若同一 chunk 的部分字节存在且 `offset ∈ (0, expectedLength)`，同时具备强 ETag、相同 URL/信任源/hash/len、原始 identity 表示、同一取数 epoch 和可读头部，才用一个 `Range: bytes=offset-` + `If-Range: "<strong etag>"`，按实际 [RFC 9110 §13.1.5、§14、§15.3.7](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.5)。客户端必须检查 206、强 ETag 精确相同、Content-Range 的 start/end/total 符合当前 `expectedLength`、（有）Content-Length 与余长一致、Content-Encoding absent/identity 且不是多段归并。读取/buffer 都限到声明，完成后再验全块 SHA + size，不能相信 ETag 等于内容哈希。
- 有 Range 的请求收到 200 时丢旧部分、把符合条件的新完整体从 0 写；处理错误 206、416、新 tag 或缺失/弱 ETag、编码变化、CORS 中头部不可见、读失败时丢本块未验暂存，从 0 走无 Range GET（最多一次回满，需尊重取消和重试边界）。未提供验证器或宿主/代理不暴露头部，**保已验块，但本块从 0**；无任何路径把弱 tag 当强或将越界字节写进 active。HTTP/CORS 服务配置验收要单跑，不以本地合成模拟冒充真实 CDN Test。
- 生产要求同信任源 HTTPS，拒绝重定向、额外 scheme、凭据、用户信息、Fragment/动态查询成份；只从固化 path template、严格哈希访问。fetch 禁止 credentials、不带 referrer、自带 AbortSignal；不关闭 CORS/SOP，不由包决定 header。生产使 ETag/Content-Range/Content-Encoding 在允许的 CORS 中可核验；浏览器脚本不能强制指定所有 hop headers 或 Accept-Encoding，验证收到的表示而非假定。脚本不得根据包加载 URL、运行命令、利用路径注入或跳过系统导入交互。
- 背压：至多 2 并发，原始窗口 ≤64 KiB×2，部分状态按较短 durable interval 串行写且按 chunk 限量，不允许下载 UI 回退造成旧异步回执复活。身份键为 trustKey/hash/expectedLen/representation；放弃 epoch 后不写 staging，保留已校验对象可下次复用。若浏览器返回大数据片段，分段拷贝/实时限长，不承诺 byte-flow 就天然零拷贝。每次请求测断连、读短/超长、频控与 timeouts。指数退避只限用户当前明确启动的下载（不安排自动拉应用升级）。
