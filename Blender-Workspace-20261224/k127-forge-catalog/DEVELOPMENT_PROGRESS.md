# 127K Four 工坊候选目录

## 交付索引

基于 63de75b 的独立开发目录。已对照 GitHub 中各自的交付回执，绑定六个私有包的 SHA-256 和回执文件的 Git blob。五组可编辑样板共七个 Blender 文件，另有一份草样板 Studio 预检附件。所有包都只读。逐个检查 153 个外层 ZIP 成员，核对 147 条成员摘要和草包内部的单件 E10-B 清单。未提供分离数字签名或签名密钥。

原许可仅适用于对应来源。保留 NEEDS_GAME、ART_REVIEW 和技术候选状态。未使用预检附件启动浏览器，没有向 Studio、正式注册表、地图、轨道、碰撞、联锁或发布目录写入文件。

`python3 -I -B tools/catalog.py list` 查看索引。用 `python3 -I -B tools/catalog.py verify --source 原包目录` 检查六份原包。可以重复指定 --source，或在末尾列出需要检查的 ID。拒绝重复 ID、重复来源、版本不符、归档内容变化和发布请求。
