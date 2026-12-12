# WindStars F03 · 环境音效候选模块 / 独立复验记录
原始交付 WindStars_F03_Audio.zip，SHA-256 9c2b2e162efca9d198c519d31cd7df55cfad08c274f02fa8f18f603b73a31ab3，ZIP CRC PASS。
源码、测试、配置和空素材清单共12个原始文件，Git blob SHA-1 逐一匹配。本页为简明重述交接说明；原包中历史日志和5份说明文档不另行上传。无音频资产。
基线 A: feature/worldcore-content@b3f920dd5286b533e8164195d06459fb7ce1522a；基线 B: feature/v03-world-core@672cc45eedeacd1368763af9e2dbbaad56614d40。参考旧快照，不宣称当前最新。
## 本轮独立复验 2026-12-12
Node v22.16.0 / 全局 TS 5.8.3 / Chromium（/usr/bin/chromium）。npm test：严格编译 PASS；38/38 单元测试 PASS。npm run test:browser：实际 Chromium Web Audio API 10/10 PASS。浏览器使用内存静音 AudioBuffer、headless 和关闭手势限制参数。精确 TS5.9.3、真实合法音频、实际用户手势政策、主工程、移动端 WebView、听感和性能 NOT RUN。
## 接入原则
- F03-01：区域音混音：wind/rain/water/forest/village，三维球形距离衰减，同类区域取最大值；F03-02：grass/stone/wood/shallow-water，按真实水平位移触发脚步；F03-03：室内外增益平滑；F03-04：昼夜、天气；F03-05：音频节点防重、资源加载、取消和释放。统一出口 src/index.ts。
- 旧 src/audio.ts 已有合成环境音、脚步、音乐和 chime/spell，不能叠加两套环境/脚步系统。现有 AudioContext 和总线由宿主统一拥有，适配时只调用一次 update，不另起主循环；保留已有音乐和必要音效。旧 ctx/out 私有，不能假定已有公开 getter。F03 不关闭共享 context。
- EnvironmentAudio(backend,zones), WebAudioBackend(ctx,destination), loadAssets(ctx,manifest,signal)。用户真实手势调用 start；加载后 register 并 retryMissing；pause/dispose 释放节点、取消加载。切换资源避免旧异步结果覆盖新资源，同ID循环更换需 pause/restart。
- AudioFrame: 真实角色位置/水平速度、接地状态、脚底材质、实际小时和天气（rain/wind 0..1）、室内标识、dt。未知材质 null；游泳/飞行/攀爬/摄影/菜单 suppressSteps；传送/读档 discontinuity。不要把自由镜头位置当玩家位置。区域坐标依据实际 WorldCore 验证，不能假造。
- 缺资源时静音；未完成合法音频素材审查前不要移除正常旧音效。环境音上限120秒、脚步2秒；manifest 需要 id,url,author,source,license,licenseUrl。检查元数据不等于版权验证；加载前限制文件字节、解码内存、时长及同源可信地址。当前 sequential fetch + arrayBuffer 无字节限制，真实响度/循环缝/峰值待验收。优先用风格一致、明确可分发的素材，不强行使用。
- 仅独立候选。主工程负责人审阅后选择适配，不直接覆盖旧代码。真实游戏门内外、各地表、跨区、天气、摄影、暂停、后台恢复和 Android 实测仍需验收。
## 复验
npm install（声明 TS5.9.3，先审阅依赖）；npm test；CHROMIUM=/usr/bin/chromium npm run test:browser。
