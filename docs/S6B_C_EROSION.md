# S6-B / C：现有潜水廊的水蚀岩壳

第三轮从 B 的远端 `60327facf0e582c147f4d462f44cf48b84f7717f` 冻结，
未启用普通世界。**不改任何水体、水量、流速、生态或物理作用**。未重做宿主水
渲染、存档或角色；悬瀑望台原装饰水片在本段箱体以外，不做这一次渲染升级。

## 新内容及边界

琉璃暗河 200 格、回光密道 128 格、蓝萤庭 80 格，共 408 原有岩面格。在旧岩壳中
衔接上部肩线，借用实测原水位 −27 m 做矿盐线、冲蚀薄层和浅凹。新变动顶角距原水面
≥2.60 m；几何候选首先保留旧水面之上至少 2.24 m 的空间及全部旧水下可达体积。
回光密道净空较矮处只改旧岩材质，不挤占水面，也不虚构深度。真实的冰蓝水面会
在向上取景时出现，它不是先前在干洞里被过滤的假湖片元；不去掉真正可游的水层。

注重保护路况：原琉璃暗河帘下通孔、密道及池的两端、原上下干/湿衔接面和灯饰不动。
新增渲染 TriMesh 与 Rapier 数据逐字节相同：主共有岩壳 17122 → 17546 面（+424），
没有新增任何碰撞体或模型。三处共用可参数化「既有水线侵蚀」，先采真实 Runtime
水位，再施工。输入只包含三段参数、五处禁变区和原路网 ID，不重排真实玩家位置。

## 可复测证据

- 取自独立旧 checkout 的冻结 SHA `106f42f3503daf76382e862c44d3ddf00e179d492a57eb73ecda0dc60889ce28`。
  对 72,966 个位置判断和原 496 格联通地带复验（55,423 原合法原位，17,543 原负例继续
  拒绝，其中旧湿体积 42,406 合法 + 14,460 原负例；合法行走或潜泳坐标均 0 m 新漂移）。
- 3,060 条接触射线仅有 84 条 Float32 极小表示差（最大 0.477 µm），没有改变真实
  某条旧接触。7,858 个水体/水深/流向探针（4,542 湿）和候车、稳定 ID、原图禁用状态一致。
- 实际两条旧路：地表湖下沉日晷/遗迹再回；原矿洞下到琉璃暗河，穿原帘潜向蓝萤庭，
  原路返回地面。14,705 个真正物理步（3,736 游泳），未动原存档槽。5 例实际旧档开页
  和重载，包括深处、石帘两个方向和蓝萤庭，原样保存并落地/浮起，差为 0 m。
- 游戏原生前/后三机位：实际鱼群、湿态和老水面可见；水下拱肩与材料变化有意克制，
  在蓝萤庭另从水面上方仰看新上部岩脊。正负点、真游戏两侧过帘与照片共同验收，
  不以照片冒充碰撞。
- 同源 640×360 SwiftShader：346 → 346 个调用；全绘制帧 737,788 → 738,636
  三角面；记录中的中位绘制时间 11.9 → 14.0 ms，30 帧物理 31.4 → 26.1 ms，
  软件后端并发测试有噪声，不给移动端结论。生成墙时 1.013 s、CPU 1.522 s
  （含未改栖灯谷），实测两条水路墙时 35.285 s；云端高水面取景和旧档各自单独运行。

```sh
mkdir -p .studio-build/production/C
node tools/forge.mjs cave studio/examples/jade-valley.json studio/examples/s6b-C-recipe.json .studio-build/production/C/project.json
node tools/forge.mjs generate .studio-build/production/C/project.json .studio-build/production/C/compiled
node tests/s6b-region-gate.mjs /path/to/B-60327fa /path/to/B-original-districts.json studio/examples/s6b-C-survey.json --baseline .studio-build/production/C/gate
node tests/s6b-region-gate.mjs /path/to/B-60327fa /path/to/B-original-districts.json studio/examples/s6b-C-survey.json .studio-build/production/C/compiled/districts.json .studio-build/production/C/gate
WS_WET_STUDY=.studio-build/production/C/compiled/districts.json node tests/s4-dive.mjs
node tests/s6b-regional-ui.mjs .studio-build/production/C/project.json
```

C 规范输出 `aaeab0c4b1d57ef13eda346c4b9d795bda763a195ccf6b14f369c74d3cd74c6d`。
下一阶段 D 原西侧剩余干湿段，旧西线审图和档案不重做。此后同一总试样里对后来获授权的
悬瀑望台视觉水帘做 S4 渲染复用（不改 C 水体物理）。暂不生成 APK、不合并。
