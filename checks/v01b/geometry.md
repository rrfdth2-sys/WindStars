# 溪风村 V01-B · 02 几何与复生成

仅使用私存原件（见 intake.md）。Python 3.12.16、NumPy 2.3.5、Pillow 13.0、jsonschema 4.26。命令：
```
PYTHONHASHSEED=1 python3 -B tools/v01b_intake.py /path/to/WindStars_V01B_RusticVillage.zip --regenerate > /tmp/run1.json
PYTHONHASHSEED=202 python3 -B tools/v01b_intake.py /path/to/WindStars_V01B_RusticVillage.zip --regenerate > /tmp/run2.json
cmp /tmp/run1.json /tmp/run2.json
```
本次两进程报告完全一致（geometry.json）。原生成器同进程的 8/8 测试没有暴露 Python 进程盐导致的材质漂移：原样生成的 93/93 顶点/法线/UV/索引输入一致，18/18 锚点 JSON 一致，但含图像的 75 份 GLB 解码像素均有差异，只有 18 份无纹理 COL 字节一致。适配器在隔离构建中按材质键回用原盘 10 张内嵌 PNG；同名异哈希、未知纹理和尺寸直接拒绝；不会修改原始 ZIP、第三方源码和全局配置。两次重建均 **93/93 GLB 字节一致**，18/18 锚点一致。仍需处理几何与交互缺陷，不能把一致性视为准入。

* 18/18 样本中 COL 元数据重复记录门 ID；COL 实体缺少室内/承托部件，例如阁楼楼板、支柱、磨坊外墩。按实际索引对应包围盒核查，容差 0.15 mm。宿主必须取校验过的 LOD0 唯一锚点，不叠加三份来源。
* 三组磨坊主轴/轮和小齿轮/竖轴名义同轴。但可见墩体八顶点通过实体核实后，每 5° 刚性旋转实物水轮，三组每组 72/72 个角度均有至少 40 个去重轮顶点进入墩体内部超过 1 mm。名义半径 1.45 m，实际扫掠半径 1.761321 m。外轴承中心偏离声明 0.62 m，主轴距声明外轴承中心还差 0.325 m；竖轴实际 0.85 m、申报 0.47 m。禁止按名义半径切槽或固定转速伪装动力。
* 六原型的 18 个样本实际 LOD 三角面层级通过，LOD0 最大 247172 B；不构成 GPU、玩法、正式视觉或 Android 认证。W11、地形接驳和系统级实机仍 NOT RUN。正式准入 0。后续由独立工坊适配处理，回退保留原哈希与 B24 基线。
