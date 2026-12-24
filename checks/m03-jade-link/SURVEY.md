# M03 栖月西岸接驳 · 原线路筛选

专属分支从 347d4f6f47f0ca8f68655448a787c5671a1111e6 接续。本阶段只增加原生筛选脚本与回执。与该提交树逐一比对的本地源码子集有 409 个文件，Git blob 全部匹配。独立 Windows 源码与公开子集的 src/main.ts 分别为 21afe995443c22c0390ef877df7c0e132e7f1f5ef62aae70200a880a960e62f1 和 283205ca386055234fbedb48fde24cb45b0173251a49ed00c22828ef9c92240d。原有两个候选、轨道、南北岔锁、挡架、地形、碰撞和真实存档均未修改。

## 坐标来源

- 原站为 m02.jade-west-return.bank（栖月西岸），依据 studio/examples/m02/jade-west-return.geometry.json 的原站台、台阶和村道坐标。当前服务的乘降权归 m02.jade-mirror.intertie.passage。西岸几何单独编译后的里程 5.03 m 只用于几何采样，不能拿它替换联运行车里程。
- 登记点沿用 jade-crossing 栖月桥、jade-entrance 听水洞入口、jade-portal 听水坡口。沿既有桥面和坡口往返，停在 Z≈174。本次没有扩展到其他洞道、水线或归档端。
- 2e6db489366298abb46849e83e05ad347f84e177 的 checks/m02/m03-jade-cave-continuous.touch.json 记录了旧分支同车往返。a6ebdb1efed0883051a4c1028a355d72a5691b81 的洞内原生记录给出首个覆盖点 (174,1.5,175.75)。参考 532e317106d3970e37efbb57df0e2c64347041cf 的旧标识包络 (178.85,8,192.50)，不装载该分支模型。当前原图标识位于 (176,8,194)，走 X=174 的西侧，避免穿过标识中心。
- 818e3ad8713716d3679429c8e3999eb1d80ab977 的 checks/m02/m03-jade-cave-covered-refresh.touch.json 中，r2 在 210 秒内未满足严格位置同步，r3 在 18 秒内未触发原页隐藏。浏览器生命周期 HOLD。镜月湖北岸 snapshot-control.json 的原生冷启动差异单列 HOLD。两项均无放宽或替代通过。

## 原生调查

在依赖已备妥的工程根目录，设置 M03_INPUTS 指向只读输入目录，GOMAXPROCS 和 UV_THREADPOOL_SIZE 各为 1。用 node tests/m03-jade-link-survey.local.mjs checks/m03-jade-link/survey.replay.json 重演，输出须为尚不存在的文件。输入哈希及每组实测见 survey.windows.json 和 survey.public.json。

筛选运行原游戏的 Adventure、Physics、S4 水面、原路桥、洞壳和西岸实体构造，不执行列车控制。树干与站牌按原尺寸作几何扣除。35 组中选用台阶转角 X=141.25、摇杆 0.75。Windows 快照往返 2578 步，碰墙、攀爬、入水均为零。最小松树与立柱净距 0.8656、0.876 m。原站牌横板水平余量仅 0.373 m，站台中心至保守行车横向包络的净距为 2.02 − 1.145 − 0.30 = 0.575 m。此段不进入 0.8 m 引导区。

Windows 筛选中，站台踏步接缝宽 0.09 m。中心射线有 4 次高度差超过 0.32 m，使用脚底范围内 Z±0.09 m 的额外射线仍有实体承托，最大高差 0.25 m。游戏报告 3 个非连续未接地步，最大中心高差 0.0686 m，保留逐项数据。包含该接缝的全程连续接地与全程 0.8 m 净空均 HOLD。筛选不代表同车验收。

GitHub 对照子集的同组结果为 2351 步，松树、立柱、横板余量 0.8307、0.846、0.336 m。接缝中心超差 3 次，脚底最大高差 0.2317 m，4 个单步未接地，最大中心差 0.0679 m，碰墙、攀爬和入水仍全为零。两份 game.ts 的摇杆 0.56 至 0.84 过渡不同，physics.ts 的尾部与剑尖查询接口也有差异。分别保留两份基线，不跨基线判等。

真实 Edge/Web、游戏实帧、触控、摄影模式、Android、自动存档时序均 NOT RUN。无构建产物或私有素材入库。
