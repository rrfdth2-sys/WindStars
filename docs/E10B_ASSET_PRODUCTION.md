# E10-B · 授权素材生产与审批隔离

恢复基线 E10 `27247fb56216b49358f090b9db5b95bf6c6503e8`，Git 树
`15e859cd5bd738051ee29b548aa81dc4b8d69528`。独立分支，正式世界、现有
E09 15 款运行适配件、协议、安装包与存档保持原样。E10-B 规范化产物用于开发送审，
既不是内容更新包，也不因检查通过就获得正式准入。

## M1 · 可追溯源库存

| 来源 | 已核对模型 | 许可证 | 备注 |
| --- | ---: | --- | --- |
| Quaternius Nature | 68 | CC0-1.0 | 复用既有 E09 子包 |
| Quaternius Medieval Village | 176 | CC0-1.0 | 复用既有 E09 子包 |
| KayKit Dungeon (Free) v1.1 | 211 | CC0-1.0 | Library 已有原包 |
| KayKit Resource Bits (Free) v1.0 | 76 | CC0-1.0 | Library 已有原包 |

531/531 原始条目通过 ZIP CRC、SHA-256、作者许可证、glTF 2.0 与本地
缓冲/贴图依赖校验。E10 两个原包还逐条对照早先的 Library 整理包，287 个模型和
所有依赖的原包、整理包、清单三方字节一致。不存在新增的运行准入。已有 15 款的
准入只对原 E09 适配版本有效，任何 E10-B 原件或归一产物均不可直接发布。

再查两个 Library 的完整 Standard 归档：Nature 104,088,529 B 与 Village
161,003,471 B，外层 ZIP 和 E09 瘦包不同，但 156/374 个 glTF 目录文件、
68/176 份模型所有引用及两份许可分别逐字节相同，不重复加入资产数。原包中的
非 glTF 备选格式不另当模型。网页 .mht、未知权利的 Archery、没有描述文件的
BirchTree .bin 仍隔离，`WindStars_AI_Resources.zip` 无 glTF/GLB。

```sh
# 原包、E09 瘦包、KayKit 历史整理包放在现有下载目录。不同目录可重复 --source。
# 目录必须在游戏的 public/dist/src/android 与 Git 之外。
python3 tools/e10b-intake.py --source /path/to/existing/archives \
  --cache /path/to/e10b/raw --require-proof > /path/to/e10b/intake.json
python3 -B tests/e10b-intake.py
```

脚本不联网，不盲解压，不读取用户存档；对未验证归档、丢失依赖、许可变化、
非法 URI、软链接和非有限值拒绝。输出每条原包路径、SHA、许可证与依赖；
可用字节先按 SHA 归档。当前 531 个完整原始路径/依赖签名未发现完全重复，
实际有 565 个不同缓冲/纹理对象；几何同形或配色变体不同于原始字节相同。
普通生产与游戏审计不加载这个缓存。自动测试仅表示技术检查，艺术审批另列。
