# AI 专项资源入库入口 / Codex handoff
2026-12-12 · 候选交付，不是集成版本。
**状态：等待上传 WindStars_AI_Resources.zip。** 本次 GitHub 连接器仅能提交文本，无法直接搬运容器中的 ZIP。项目所有者需将已整理的单一 ZIP 上传本分支根目录，确认文件存在后再让 Codex 使用。禁止假设文件已经入库。

预期 ZIP: WindStars_AI_Resources.zip，1,941,306 bytes，SHA-256 `af0f875356ebc1eacd8f0a37c9d17db9793e7e4880249b8ae5a257adeaacf0f8`。51 个源文件/证据文件，另含 README_CODEX.md 与 MANIFEST.json。解压后按清单校验，不执行未知脚本。候选目录：
- F01_QA：免费 GPT 四个自动测试入口和公共辅助，基线 b3f920dd5286b533e8164195d06459fb7ce1522a，语法检查通过，真实运行 NOT RUN。优先复验，不重写。
- G01_NPR：Gemini 的 NPR、天空、水面、植被、天气候选代码、demo 源码、日志和截图；独立 Three.js 0.178，主工程 0.180，待集成验证。测试人物不作为正式资产。复杂人物/骨骼/光追保留给 Codex。预生成 demo.bundle.js 已排除，按需重建。
- TA_Reference：原技术美术配置、HLSL 与资源链接；按 Three.js 实际接口移植，第三方素材授权逐项核实。
- C01_Animation：角色运动/IK/弹簧骨骼/风场候选，报告称 15 项核心单元测试通过，真实适配未验证；不替换已有 WorldCore、存档及内容协议，不创建第二循环。

原始来源的 SHA-256：
- WindStars_F01_QA.zip: a23faa1de98ffd31bfd097924a0334328e746f3e0a77a62c97a019e6789212f8
- WindStars_G01_NPR_Delivery.zip: d3802bcb48dbc0a49fa571426aab42c8ec003c0b4d20828907e9d519ed384462
- TA_WindAndStars_Module.zip: ee0c27c0be21a778d2783faf3429dbc0416725aafc83836051179d8d3a6f57a9
- wind-stars-modules.zip: cbf0cab3e119a3fd09eda92c198c010d5e5c2909107188f51a33fd7924a7f1f8

接管：从当前 S1 工程工作树读取 AGENTS、验收报告、进度；先审查 PR #1/#2 与另一路世界核心重叠，按包内 README_CODEX.md 复验 F01，再逐项择优集成；不得一次覆盖 src，不修改 main/develop 或擅自合并。G02、F01 Gameplay 尚未收到，不能计为完成。公开仓库不收神里绫华 Blender、签名密钥或授权未明资产。基础文本敏感信息扫描未发现常见凭据，不代表完整审计。
