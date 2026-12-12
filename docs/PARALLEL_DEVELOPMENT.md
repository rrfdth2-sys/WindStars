# WindStars V0.3 · 免费模型并行开发任务书
日期：2026-12-12。基线：feature/worldcore-content 的 S1 完成版本（PR #2），与 feature/v03-world-core 尚待审查整合。不得将未合并分支视为发布版本。所有任务先记录实际 git rev-parse HEAD。
## 共同要求
读 AGENTS.md、docs/V03_MASTER_TASK.md、docs/ACCEPTANCE.md、DEVELOPMENT_PROGRESS.md、package.json 和所涉真实源码。Three.js 0.180、Rapier 0.17.3、TS 5.9、Vite 6.4；以锁文件为准。使用独立候选目录或从已确认 S1 快照建立专项分支。不得修改 main/develop、其他 AI 分支或直接合并 PR。禁止变更 src/core/protocol.ts、save.ts、library.ts、现有稳定 ID、主循环、依赖锁文件或安卓桥，除非另有明确集成授权。现有协议仅接受 sky-terrace 与 timber-inn，不能声称矿洞等任意 JSON 已可加载；候选新类型只提交接口建议，不放宽校验、不热执行代码。提交完整源文件、最小 demo、真实测试及交接说明；若无工具运行测试，标 NOT RUN。不可凭自评作为通过证据。
## C01 Claude：动作质量（A09，后续 A10）
先索取并审查旧 wind-stars-modules.zip 与 src/character.ts、physics.ts 和 Liora 骨骼清单，复用有效代码，不重复写。首包仅做足部锁定/IK 与骨盆平滑，输入为已有骨骼映射、地面查询回调、dt、速度和移动状态，输出局部骨骼修正；骨骼不存在则安全退出。覆盖斜坡、楼梯、飞行禁用、dt=0、大 dt、无地面、左右腿、NaN、帧率差异。第二包才做发/尾/衣摆弹簧骨骼、动画过渡。不要创建另一物理世界或动画循环；不得假设骨骼名称。交付 candidates/animation/ 与测试、真实录屏若可。未收到旧包先审查，不重造。
## G01 Gemini：NPR 材质（A11/A13）
先审查 TA_WindAndStars_Module.zip 与 src/character.ts、render.ts、sky.ts。首包只做 WebGL2 Three.js 可编译的角色 NPR（柔和分阶阴影、轮廓光、材质参数、现有描边兼容），用程序生成测试网格或已有合法模型；SDF 需真实有授权贴图，否则提供可禁用的接口，不能伪造面部数据。保留原材质及 onBeforeCompile 链、正确 customProgramCacheKey、蒙皮和实例化；禁止全局覆盖。第二包做水面/天空/植被，天气输入由统一状态提供。SSR 不是光追。提交 candidates/npr/、小型实际渲染 demo、截图和 shader compile 日志；用低档回退，反复创建销毁检查资源泄漏；无渲染环境则 NOT RUN。
## D01 DeepSeek Harness：S2 可玩空间（A07/A08）
首包从 src/world/timber.ts、physics.ts、land.ts 真实接口出发，制作一个原创可进入村屋组件，含楼板、门、楼梯、碰撞，保留既有地块。分离局部空间几何、碰撞描述、交互点、dispose 生命周期，局部坐标米制；避免注册冲突。第二包制作矿洞→遗迹→地表出口，移动平台作为第三包。新类型在现有协议中不支持，独立候选 demo 测试，不改协议或原主场景。测试同 XZ 不同 Y、上下楼、洞顶、进出、低帧率固定步、清理后无残余碰撞。交付 candidates/world/；以一条可走路线质量为先，不追求面积。
## F01 普通 ChatGPT：测试先行（A07/A08 等）
第一包以 tests/world.mjs、tests/timber.mjs、tests/saves.mjs 的实际接口为依据，编写可执行的独立回归测试或测试工具，不修改核心或放宽既有断言。重点：楼层辨识、楼梯双向、门关闭碰撞、保存二层位置、缺包安全回落、卸载重装、异常数据。每条测试写前置条件、真实断言、失败输出；未有组件的用明确 NOT RUN 的测试计划，禁止假 PASS 或 mock 冒充端到端。第二包才做纯 TypeScript NPC 对话/任务状态机候选模块，数据与 UI 分离、稳定命名空间 ID、重复奖励幂等、序列化往返、未知状态拒绝，不直接改玩家存档。交付 candidates/qa/ 或 candidates/gameplay/。单对话一个小任务，给必要源码即可；免费上传/运行能力以实际为准。
## 统一交付门槛
1. 交付完整文件及路径清单，注明基线 commit、依赖、导出接口、来源/授权、集成说明和回滚方式。
2. 类型检查 npx tsc --noEmit、npm run build（完整工程可用时）及实际独立测试；记录命令、环境、输出与 PASS/FAIL/NOT RUN。不能运行则不要假造；由 Harness 或 Codex 复验。
3. 三维交互必须提供实际测试或截图/录屏、碰撞和卸载证据；软件渲染结果不能当手机帧率。不得提交密钥、未授权资源或构建缓存。
4. 交付候选补丁或 ZIP（含源码、README、TEST_REPORT），无 GitHub 访问能力时由用户转交；可访问时仅提交自己独立分支，PR 待审，不直接合并。
5. 审查顺序：静态审查、类型与独立测试、集成分支全量回归（npm run test:protocol / test:storage / test:remote / test:world / test:offline / test:update / npm run smoke 与 npm test，按实际脚本）、用户真机。A07–A17 未验收仍标 NOT RUN。两条世界核心分支先解决重叠，基线统一后再集成候选模块。
## 开工顺序
并行 C01/G01 的旧包复核、D01 单建筑、F01 回归测试。缺少源文件时明确列出，不凭空实现接口。不要在此轮做光追、全图扩建或完整 NPC 生态。每项先交最小可运行闭环，再扩大。
