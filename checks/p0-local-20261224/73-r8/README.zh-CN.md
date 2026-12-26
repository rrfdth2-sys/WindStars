# R8-73 · 银岭东道岔行驶查询 · HOLD

保留 [69 稳定入口](https://github.com/rrfdth2-sys/WindStars/tree/f9ce431b961a466cb44cfa655973a391966fcc55)。仅试验一个默认关闭的改动。原生同输入下，载人 192 步查询 173,678 → 130,408，仍重建 192 次。发车仍触发 69 的全量保护，反序一对整步 P95 上升。没有交付新包，未动 Windows、Android、正式线路和签发。

[原生数据](native-ABBA.json)与[逐调用记录](profile.json)可以用 `node audit-native.mjs` 复核。仅有[单文件差异](east-on-69.patch)。生产 Web、同序命中与回站诊断单独记录。72 仍是 HOLD。
