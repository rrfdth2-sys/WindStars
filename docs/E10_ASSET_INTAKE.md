# E10 · KayKit 候选素材交接（2026-12-13）

基线：V0.4.0 Build 11 G5 10111558dbf72da024021cc2b3ab96eaa049d788。独立分支；不合并、不修改正式地图、资源注册表、APK 或协议。

## 实物状态

用户提供的两份原始 ZIP 在聊天工作环境中核验 CRC、CC0 许可、glTF JSON、所有外部 buffer/texture 依赖及 buffer 长度。仅保留 glTF 及其必需依赖、原始许可、逐文件 SHA-256 清单；不重复收录 FBX/OBJ。候选包已生成，但 GitHub 二进制上传 **尚未完成**，本文件仅是交接记录，不是资源已入库的证据。

| 来源 | glTF 条目 | 原包 SHA-256 |
| --- | ---: | --- |
| KayKit Dungeon Pack 1.1 FREE | 211 | 6acb859d1aefae074f937d1e6f13656a7312b2bdb6d9f1232ebdade8d93d6a1c |
| KayKit Resource Bits 1.0 FREE | 76 | 7056f1310896a4612a67703fd6d5af389fcccdeb46df0a89e2322aa8e3bcfcf7 |

原作者 Kay Lousberg，CC0-1.0。官方下载页：
- https://kaylousberg.itch.io/kaykit-dungeon-pack
- https://kaylousberg.itch.io/resource-bits

整理包：`WindStars_E10_KayKit_Candidates.zip`
- 3,522,679 bytes；SHA-256 `777e62e0a9d550c7ca1bc319b365ab69c20353cf95f87d6e71a1540263199bf4`
- 580 ZIP 文件条目（含 manifest.json、README.md；两份许可）；287 glTF 模型条目，全部 approved=false。
- 使用原作者目录关系；manifest 记录稳定候选 ID、模型与每项依赖的 SHA-256。
- CRC、依赖完整性通过；尚未进行几何/配色去重、WebGL 实拍、LOD、碰撞和正式准入。

## 排除项
- Stylized Nature MegaKit Standard：68 款，与既有 E09 来源/数量重复，原包 SHA-256 298f6732b872e4cf7b30e6e7abf9641c7f6dc6b326df37ac089533ed7e3d58c9；尚未逐模型比对旧发行副本。
- Medieval Village MHT：网页存档，非素材实物；原 E09 已有 176 款。
- Archery_FirstAge_Level1.gltf：内嵌缓冲，但授权与来源未确认，隔离。
- BirchTree_1.bin：单独二进制，缺对应 glTF，隔离。

## 恢复位置和下一步
1. 取得聊天交付的整理 ZIP，复核以上大小及 SHA-256；或从官方页重新获取原始免费包并复核，勿声称未获取文件已经入库。
2. 按 E09 现有资产发行/缓存机制上传实际候选包；核验上传后的 SHA-256 和可下载性，登记真实地址。
3. 扩展现有 E09 索引（候选 ID 为 kaykit:dungeon:* / kaykit:resource-bits:*），逐模型分类、三角面/尺寸、几何变体和依赖去重，生成真实缩略图，验证预览。
4. 候选始终不可正式摆放，完成风格、碰撞、LOD 和性能审核后再提准入；完整库不进 public/dist/APK。
5. 现有 E09 244 条 + 新增候选 287 条 = 531 条待进一步去重的潜在总库存；当前已正式批准数量仍为原 15 款。不要覆盖现有 E09 数据或提前修改 B11 候选版。
