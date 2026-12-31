# 地湖逐帧诊断 · 私有源码交付回执

**独立下载、离线复建通过。Android 打包与真机验收待授权。** 这份小增量供开发者从已交付的 DryBank 私有底包生成独立诊断项目。它没有安装文件，也没有覆盖任何旧包。玩家可继续使用已交付的原试玩。

| 文件 | 必要信息 |
| --- | --- |
| 私有增量 | `WindStars-K876-DryBank-Android-Trace-Source-HOLD-20261231.zip`，226,920 字节，43 项 |
| 增量 SHA-256 | `e501ddf15b647c86055567bd56bb24957b9be76aeb1b41c4a56fd9879d9a7170` |
| 独立底包 | [DryBank](https://github.com/rrfdth2-sys/WindStars/blob/692fa1d6ac7d09ae0341f8dae4adf3def902e9fe/checks/k-876-drybank-20261231/DELIVERY.zh-CN.md)，104,604,866 字节 |
| 底包 SHA-256 | `45ecc5a4fc16d823e3a4f71c67a9f10356fd06cd56e97d6656484553a489b7ef` |
| 诊断资源清单 | `cc236e9da085a8a5bcd39548bcda4fb121fad839e137cb1a6c6618355f1df717`，101 项，28,338,180 字节 |
| 107 项工程树 | `ef45d275c070f5664989a77ab46bea5090596f837c84bb0543fefb0e45cae064` |

1. 先用上表和[增量清单](archive.json)核对两份文件的字节数及 SHA-256。增量已内含上游诊断工具源件，无需再取云溪完整游戏包。进入解压后的增量目录，用 `python3 -B prepare-source.py "$DRY" "$NEW"` 生成源码和资源。依赖、路径、回退方法和仅供后续授权的单条打包命令见[复建说明](REPLAY.zh-CN.md)。
2. 在本地空目录预检后，另行取回私有文件的固定版本，验证与送存件逐字节一致。对[下载件复核](readback.json)验证 42 条内部摘要，再从空目录用下载件和原底包独立生成全部项目，107 个路径与内容逐一比对。参考工程只作输出比对，未供复建程序读取。可用 [readback.py](readback.py) 重放。保留原底包和已存的上游来源。
3. [本次新增实测](README.zh-CN.md)覆盖两处修复落点、独立键、默认关闭、记录身份及导出。手动短记录共 30 个回调，450 个数值核对一致。Java 端收到的两份数据与原文一致。模拟接口与内存流通过，尚未在手机写出真实文件。
4. 本轮不含 Android 资源编译、APK、安装、真机触摸、硬件帧率或手机权限结论。只沿用既有高画质资源和玩法。未重跑 44 地标、完整轨道行程或旧计时窗口。正式主干、PR、原地图、冻结版本和玩家档均保持原状，双挡架保留，新增轨道 0 米。

## 可复核阶段

- [源码与版本约束](https://github.com/rrfdth2-sys/WindStars/commit/c43dff4051346fdb1d722a2391faeb000898534c)
- [两处落地、隔离和导出短验](https://github.com/rrfdth2-sys/WindStars/commit/421794187cbbb3166c8b95b6a4041f78617a6d3f)
- [源码工程、回退、拒绝案例与交接工具](https://github.com/rrfdth2-sys/WindStars/commit/8f24c7575e5e3764daeec10b4e3e20e370b4bf98)
- [本目录证据校验单](SHA256SUMS)

仓库只保留小差分、脱敏证据、校验程序及说明。八个宿主与记录器文件、完整上游诊断输入和两份本次原始短记录只在私有增量中交接。
