# Codex final handoff / 按需恢复
本次授权：用户要求接管 Claude C02 修订并接入、集中整理资源、供原 Codex 任务恢复。不是自动合并批准。
## 最短路径（在原工作树）
1. git status -sb；保留未提交成果；git log -5 --oneline。不要 reset/clean/switch 覆盖。
2. git fetch origin refs/heads/handoff/ai-resources:refs/remotes/origin/handoff/ai-resources
3. git show origin/handoff/ai-resources:docs/CODEX_START_HERE.md
4. git show origin/handoff/ai-resources:docs/PROJECT_STATUS.md
5. git show origin/handoff/ai-resources:docs/CODEX_RESUME.md
## C02 直接可用的源码
git fetch origin refs/heads/feature/c02-traversal-integration:refs/remotes/origin/feature/c02-traversal-integration
集成提交 8ab8ca316793b5ed5009a5f542287f810e16c540 基于 S1 b3f920dd5286b533e8164195d06459fb7ce1522a。读 docs/C02_INTEGRATION.md；看 git show --stat 8ab8ca316793b5ed5009a5f542287f810e16c540 及 CI https://github.com/rrfdth2-sys/WindStars/actions/runs/49000162429。CI 49000162429 全部成功：19/19 数学/边界，完整构建，5项真实宿主物理检查，驿站门楼梯回归及内容包/存档流程通过。未执行完整 test.mjs 操控回归、Android真机及手感验收；C01动画映射、F02/F03、G01美术仍待选择性接入。旧脚本上升气流路线保留，水体仅适配现有地形，不是通用地下水域。原版0.14.0测试通过；0.17.3数学/类型通过，原Node默认导入报错，本次走宿主Vite。
不要把候选原版 C02 再拷入游戏。先比较当前 Codex 分支与S1以及本集成提交；若基线相容且CI/自身复验通过，选择 cherry-pick 或最小等效适配；若冲突，逐处审阅，不盲目合并。不得覆盖未提交结果。保留当前游戏中有效的状态机、门楼梯、存档和技能。
## 一条命令按需取资源
git show origin/handoff/ai-resources:tools/assets/codex_resources.py > /tmp/windstars_resources.py
python3 /tmp/windstars_resources.py list
python3 /tmp/windstars_resources.py f02 --out /tmp/windstars-staging
python3 /tmp/windstars_resources.py f03 --out /tmp/windstars-staging
python3 /tmp/windstars_resources.py bundle --out /tmp/windstars-staging
python3 /tmp/windstars_resources.py nature --out /tmp/windstars-staging
python3 /tmp/windstars_resources.py village --out /tmp/windstars-staging
以上按需执行，不要全跑。脚本不更改工作树、自动合并、自动解压或加载全部模型；ZIP以预期字节数、SHA256和CRC核验。目录用git archive，先阅读再解包。当前脚本已入库，实际远端下载测试尚未运行。BGM及G02/F01 Gameplay等阻塞项目仅返回说明，不假造路径。
## 优先执行顺序（最新用户决定）
## 2026-12-13 用户最新优先级（覆盖旧任务顺序）
NPC、对话、日程、任务等扩展内容后置；已有候选保留，不删除、不重复开发。地图与自由探索优先，尽早交付本地可运行游戏基座，后续用内容更新包逐步完善。保留当前有效玩法、存档、物理及单一运行时。
当前核实的开发分支 feature/exploration-route@88113ee6dcf01e62fb6ae946e20bddb6e5924077，详见该分支 checks/s2.md：七站连续路线从出生点用实际按键通过，不用warp；F02发现和摄影辅助已接入，无新NPC；C01翼骨、G01三阶光照和边光、F03混音脚步已选择性接入；阶段测试41桌面/7触摸/19数学/5宿主物理、内容包升级回滚、构建及安卓版本码4测试APK签名记录PASS。该报告来自Codex，管理AI未独立复跑。尚无可下载APK附件经核实，安卓实机NOT RUN。最终提交未全量复跑历史套件。
本轮优先：保留已验证七站路线→精修主要观景区与地形、建筑、植被、道路、水域、镜头；补可达性和必要多层碰撞→可离线安装的Android测试包、构建产物、SHA256及安装/升级说明→实际导入、回滚、存档保持验收。新增NPC及全面性能优化不阻塞首版；不盲目扩大地图或强行用素材。
内容更新与核心更新必须区分：现有协议1 .wind.json 支持已注册 timber-inn、sky-terrace 等声明式内容，不允许注入代码；新类型、外部模型资源能力、核心逻辑和原生壳仍须兼容核心升级。不要把所有后续版本承诺为仅内容包。Android现有壳无网络权限，先支持本地文件导入；可选签名在线目录须独立配置与授权，勿声称已部署自动推送。签名、包名、版本码和存档迁移应兼容，不提交密钥。

## S2-X 最新用户反馈（2026-12-13）
用户报告新增地图初步实玩验证通过，但跨层往返不便，要求拓展地下/地表联通、复杂隧道及天地交通。拟执行 docs/S2_X_CONNECTED_WORLD.md；地图扩建计划尚未实施。光影分支 feature/layered-world-visuals@0c01d184788b4fcc7351dd3d1b26809ea8bf98e9 已继承五层地图 feature/s2-strata@c56c25f589320479e1532999328923f066e4edf0，共享 land/main/caverns 正在改动，优先完成光影后从实际最新提交续建，不开重复世界或覆盖工作。NPC后置。

## 2026-12-13 下一轮恢复：编辑工具与技术路线
用户同意暂留 Three.js/Rapier，不立即迁移 UE/Unity；下次 Codex 额度恢复后告知，先做轻量可视化地图编辑器 MVP，服务 S2-X 连通地图/交通扩建。独立开发工具，不放入 Android 游戏运行时；复用现有稳定 ID、地块、模型、坐标和声明式内容协议。建议第一版支持五层预览/切换、地标和模型摆放、洞穴中心线与断面参数、交通站点/路线绘制、保存及导出校验；先在一个小区域验证编辑→导出→实际游戏加载/碰撞→存读档，不重造完整 Unity 类编辑器。不破坏已有地图，不扩大内容协议权限，不允许内容包执行代码。新增运行时类型需兼容核心升级。后续按需做材质和光源编辑、分区加载。先完成现有光影任务和保存当前成果，再实施；具体 MVP 范围为建议。Unity URP 仅作为实机测出明确瓶颈后的独立评估备选。无自动额度监控或已发送任务的承诺。
最新核实：feature/layered-world-visuals@0c01d184788b4fcc7351dd3d1b26809ea8bf98e9，PR #6；核心 0.3.2、Android 版本码6。新增遮蔽图、环境反弹近似、坡面岩层、云和湖面着色、区域光照、风车花坡、矿口覆土、浅河与桥；源码已核实。Codex 记录七站与地下往返、七次恢复及协议通过、签名连续；最终九组同机位对照与触控分层星图回归待完成，真机整体未验收，APK 附件未核实。地图编辑器与 S2-X 全部扩展尚未开发。

## 2026-12-13 15:17 Build 7 审查与下一轮
最新 feature/layered-world-visuals@f3532f0aecabf103fb30ab9c58f4f9591bde2717，PR #6 未合并，核心0.3.2，Android版本码7（运行时修补 bd4e509）。核对源码增量、checks/visuals.md、compare.txt、spring.txt、assets-check.txt、signature.txt 和画布截图。矿顶北沿接缝和河岸镶边修复；无传送七站、八处落地恢复（最大0.04858m）有日志；九组同参数画布检查证明画面改变而非美术质量PASS。管理AI实看 meadow-before/after 和 river-after：花坡、风车、前景层次、云色与湖岸确有改善；远山几何感、风格一致性及洞内重复柱石与平整材质仍需深化。9组中8组来自Build6，Build7替换浅河对照。触控星图与离线全套为Build6证据，Build7尚未复跑；真机覆盖升级/性能未独立核实。APK日志SHA256 0f205111d25c68ba96d787aab0bb3194f173fac303e138ece2a10724e741edfb，Web ZIP d0f357224e097cfe232c630c7e926e0f14be7dd9325d005f009352a0a54bbc5a；未取得二进制附件，不声称独立验签/重算或运行。两包244款库存仅15款入游戏（与0.3.1相同），不以使用率衡量质量。下一轮：锁定Build7并复跑受影响的分层/触控/离线与升级测试；轻量地图编辑器MVP（独立制作工具，五层预览、实体/路线编辑、校验与导出；先用真实游戏接入的一个小区域验证闭环），以此制作S2-X第一条地表第二入口→地下环形支路→回地表，以及至少一条地表至山地可召回交通，再接天空；沿用已验收云舟与现有渲染，不重做引擎或物理，不开发NPC。保留已有存档、稳定ID与内容协议安全边界。适配库存屋顶/窗扇/廊架可与新区域同批做，不要求强行用尽。不要宣称编辑器或交通已开发。优先级为管理AI建议，用户已同意编辑器方向及地图/交通扩建。
