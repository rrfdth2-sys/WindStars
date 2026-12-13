# V0.3 核心和内容分发

## 使用

1. 启动基座，打开齿轮里的「世界扩展与存档」。推荐先导出 JSON 存档。V0.2 数据首次读取时保留原文，观景点和星光按旧版编号表映射为稳定 ID。
2. 选择「导入内容包」，选择 `updates/windstars.cloudridge-inn-0.3.1.wind.json`。这是未签名的本地样包。只导入自己信任的文件。检查包名、版本、变更、依赖和空间，选择「安装并重启」。
3. 重新进入设置，点击「前往 · 云岭驿站」，也可从古镇西面步行抵达。靠近双扇门，按 F 或点击菱形键。进门立即右转，从东侧楼梯上楼，抵达背面窗户后向左，在书桌前交互收信。楼下餐桌可开关灯。
4. 在设置中安装 `windstars.cloud-harbor-0.3.1.wind.json`，访问朝云台。再安装该包的 0.3.2 版，暮云台就会出现。选择「回滚」恢复上一版，「卸载」仅移除指定包，缺少依赖时拒绝变更。星核和信件记录保留。缺少当前位置所在的区域时角色返回风语草原。
5. 「移除旧版本」会丢弃该包的回滚历史。重启后可用「清理缓存」释放已经没有引用的文件及下载暂存。浏览器在无痕模式、空间不足或被用户清理数据时可能清除本地数据库。请保留存档和原始内容包。备份记录的是进度和版本信息，不附带内容包和照片原图。

## 构建

使用 Node.js 22.18+ 或 24。以下命令在仓库根目录运行。

```sh
npm ci
npm run build
npm run packs
node tools/release.mjs check updates/windstars.cloudridge-inn-0.3.1.wind.json updates/windstars.cloud-harbor-0.3.2.wind.json
npm run test:protocol
npm run test:storage
npm run test:remote
node tests/timber.mjs
node tests/world.mjs
npm run test:update
node tests/offline.mjs
```

浏览器测试使用系统 Chromium，设置 CHROMIUM 可指定路径。云容器使用 --no-sandbox，普通开发机上建议设置 WS_BROWSER_SANDBOX=1。测试只访问本机。tests/world.mjs 与 update-test.mjs 使用受控时间步和实际 Chromium 输入。tests/offline.mjs 运行构建的 dist 并在首次完成缓存后切断网络。

## 协议 1 的实际边界

- 基座为 `windstars.base@0.3.0`，坐标以米计。当前开放的声明式类型是 `timber-inn` 和 `sky-terrace`。第一版外部包复用基座里的材质、形态生成器及交互组件。内容文件不能注入运行时代码。新增类型、外部模型格式、引擎及安卓原生变化通过核心升级提供。
- 输入位于 content。每份配置具有唯一 ID、语义版本号、显示名称、变更说明和区域。修改后执行 `node tools/release.mjs build <输出目录> <输入配置>...`。版本号应单调递增。id 与区域后缀共同决定入口、任务和奖励的永久身份。不要将旧 ID 分配给含义不同的实体。
- .wind.json 是平面 UTF-8 文件容器，根键 manifest.json 为对象，其余键只允许 regions/小写名称.json，值是内部文件原文。每项校验 UTF-8 字节数和 SHA-256，文件与区域一一对应，不解压、不落任意路径、不接受外部引用。单个容器 8 MiB，单个区域 512 KiB，最多 32 个启用区域、24 个包、16 个版本槽。这些是首版数据解析边界，未来大资源应独立按哈希管理。旁置 .manifest.json 供检查，导入只需要 .wind.json。
- 安装先在内存预检依赖图、冲突、世界 ID、协议、地块、范围和注册引用。IndexedDB 库 windstars.content.1 下 objects 以哈希索引原文。一次读写事务写入不可变内容及带前一指针的试运行标记。首次加载重新校验资源，首帧后才确认。试运行中断、解析失败或场景初始化异常时撤回指针。多窗口写入以代际校验拒绝过期计划。
- 旧 `wind-stars-v1` 首次迁移备份为 `windstars.backup.pre2`，新进度在 `windstars.save.2`，兼容镜像仅含旧观景点与星光。导入前旧进度保留至 `windstars.backup.import`，可再导出。更换签名前导出，确认 JSON 已保存到应用外的目录。旧 V0.2 APK 没有导出入口，不要先卸载旧版。应用 ID 和有效签名不匹配时，须先通过与旧签名兼容的版本迁移，不能保证覆盖安装。

## 可选在线通道

基座不依赖任何更新服务器。未配置发布密钥的正式站点只提供本地导入。安卓离线壳无网络权限，使用系统文件选择器和 WebView 私有存储。网页只在 HTTPS 或 localhost 下支持 Web Crypto 和离线缓存。首次在线加载后等待 Service Worker 完成安装，再测试离线启动。需保留 dist 目录结构和 sw.js 路径。

本机试验可用 `npm run dev`，Vite 使用同源 updates/index.json。也可执行 `npm run serve:packs`，在另一终端执行 `VITE_WINDSTARS_INDEX=http://127.0.0.1:3191/index.json npm run dev`。此服务仅绑定环回地址，支持 Range、强 ETag、If-Range。只有客户端和服务都为本机地址才接受未签名调试目录，始终需要手动确认。

发布者在自己的安全环境使用 ECDSA P-256 私钥。设置 WINDSTARS_SIGNING_KEY 为私钥文件路径后执行 `npm run packs`，工具会打印 SPKI DER 公钥的 Base64 表示。勿上传私钥。以 VITE_WINDSTARS_PUBLIC_KEY 设置该公钥，VITE_WINDSTARS_INDEX 设置实际的 HTTPS 目录 URL，再运行 `npm run build`。将 updates 上传到目录 URL 所在位置，先发布不可变文件，最后原子替换 index.json。目录签名覆盖 UTF-8 JSON.stringify(catalog)，使用 SHA-256 和 IEEE P1363 格式。客户端先验目录，再验包哈希及清单字段，拒绝重定向或跨源下载链接。

跨域服务器需允许受信客户端源读取目录及包，接受 Range 和 If-Range，暴露 ETag、Content-Range。按原始字节分段的包避免动态压缩。中途失败可重新发起下载，客户端仅在强 ETag 和范围一致时续传，否则重新下载。部署者应提供合适的缓存与空间策略，目录和 sw.js 需定期重新验证。项目没有配置真实线上服务器。
