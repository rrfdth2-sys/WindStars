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
## 优先执行顺序
先统一 S1 候选基线并验证 C02 与既有工作；复验 F01 门/楼梯/存档；选择性接入 F02、C01、G01、F03；构成村庄→森林→山峰→天空岛的精细探索路线。只使用符合原创日式幻想观景风格的资源。没有可用音乐/音效时保留旧实现。先代码、物理和可玩内容，暂缓全局性能与包体优化。每个可运行批次提交，更新进度与测试证据；未运行写NOT RUN。
