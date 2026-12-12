# A03 音效候选审查 · 2026-12-12
目标：补充 F03 的实际音频，不增加功能，也不为凑齐类别强行采用。
来源清单 assets/audio_candidates.json：OpenGameArt 页面公开标注 CC0，作者与明确文件名已核对；尚未实际试听，不代表全部内容适合。候选获取工作流仅生成临时审查 artifact（30天），不发布 Release，不触碰主工程。获取失败不猜测文件 URL 或放宽校验。
优先试听：清幽森林、细雨、轻盈草/石脚步、柔和木板脚步。风铃（https://opengameart.org/content/wind-chimes，CC0）仅备选，F03 当前无风铃槽，沿用宿主可选触发接口，不增加模块。风、水流、村庄、浅水脚步缺乏已确认适配素材，宁可沿用原有效音效，不用错配或制造占位音。
## 建议工程预算（非实测要求）
环境循环候选先选 20–45 秒、24–32 kHz 单声道或确需空间感时立体声，最终 Ogg Vorbis/实际 Android WebView 兼容格式，推荐 48–96 kbps；短脚步 0.1–0.7秒且不超过2秒，单声道、32–64 kbps。首轮总压缩目标 <=5 MiB，解码 PCM 活跃总量目标 <=20 MiB；以真实设备测量优先。F03 的120秒/2秒上限仍有效。
## 正式准入
逐条听原文件和游戏内循环，排除现代交通、人声、强烈底噪、恐怖氛围、过重脚步；剪辑前保留来源、作者、许可及源SHA256，记录实际变更及成品SHA256。循环缝、响度、峰值、音量过渡、不同地表、真机后台恢复逐项验收。归档未试听内容只算待审，不生成运行时 manifest；正式选定后才放入资源 Release，保留原音效直到替代通过。

## 第一轮云端获取结果
run 48993951659：工作流成功，但仅草地/石板脚步7z下载成功（待解包与试听）；forest、rain、steps-wood因ffprobe不存在而失败，不能据此判定素材有问题。artifact 16625311597 为临时待审资料。增加缺失工具的安装步骤后重试；仍须试听、来源与文件审查。

## 第二轮云端获取结果
run 48994400160 成功；ffprobe 8.0.1 已安装。日志确认 forest、steps-grass-stone、steps-wood 为 DOWNLOADED_PENDING_LISTENING；rain 为 FAILED（Duration exceeds source review limit，600秒），未保留该文件。临时 artifact 16624719296，1,810,197 bytes，30天保留；未经试听、脚步包解包及完整许可复验，不作正式素材。主工程未修改。

## BGM-01 / BGM-02 候选交付（用户上传）
- BGM-01 Sunlit Rolling Hills.mp3，183.72s，4,365,497 bytes，原SHA256 31fa5748b1dbfdf9bd2a5858bb20c3bd6f16f1947f4b442592a0bf14a297162c；原响度-16.6 LUFS，true peak -4.8 dBFS。建议旷野日间。
- BGM-02 Mountain Inn Welcome.mp3，182.832s，4,334,737 bytes，原SHA256 e1c6a3f9e15b39621e790b60821f8535f36ccd42d8b3ecd92e0310a4c4233af8；原响度-15.3 LUFS，true peak -3.3 dBFS。建议村庄/驿站。
- 当前推荐候选ZIP WindStars_BGM01_BGM02_Candidate.zip（本地/聊天交付，非GitHub Release），3,909,137 bytes，SHA256 7c9ff5a400fcd0825f5e986a21928bb2f502b3ba89f4430945cc6cfec5c682b3；CRC PASS。44.1kHz立体声Ogg Vorbis，标称96kbps，保持完整曲式，恒定增益，移除封面与元数据。BGM01 183.68s、1,956,106 bytes、-21.05 LUFS、-8.69 dBTP、SHA256 92332c5f1ed9a7bfcbf86a917c94b6de9c9eb8f301ad5bf307d9e00f3afdd816；BGM02 182.8s、1,964,211 bytes、-21.02 LUFS、-8.96 dBTP、SHA256 07250dd74b81f497479bccb6cc611316f60587a4d6a3d636bb3cc639821dc56d。替代前次32kHz候选，不重复入库。原曲结尾明显衰减，建议完整播放、2–4秒淡入淡出及可选静默间隔，不强行无缝循环，不塞入F03环境循环。音频本身未上传公开仓库，生成时商用授权和公开再分发范围待核实；完整试听、游戏端、移动端和循环效果NOT RUN。
## BGM 01–03 最新交付与授权确认
用户确认曲目在 Suno 付费订阅有效期生成并授权上传项目。官方付费下载商用许可参考 https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription 。不得标记 CC0，不将源码许可自动扩展至音乐，不保证版权保护。保留原音频来源与哈希。
- BGM03 Floating Islands.mp3 原时长187.584s、4292477 bytes，SHA256 710ef2f1df5693b2180ffa813efc5ce87b1a4c5dcfcbacc14a64763557d6a07c。与前两首同次交付；候选Ogg 187.56s、1887136 bytes、-21.05 LUFS、-9.33 dBTP、SHA256 095ec7f5265886d2878dd7bdd2d69c70ab56ce7242d611d4c59792f34fb7ec63。
- 三首候选合包 WindStars_BGM01_03_Candidates.zip，5785686 bytes，SHA256 9a5e49eb6ab1f59a990b391f08688a78d8cce5b2c4ed39053f379c541e0ab4e4，CRC PASS；原两首Ogg字节保持不变，第三首按相同44.1kHz立体声、96kbps目标和-21 LUFS处理；完整曲目、无强制循环。附MANIFEST.json及说明。
- **音频本体尚未上传GitHub**：当前连接器无本地二进制Release上传接口，容器无法解析GitHub；不使用绕过Suno下载限制的方式。用户可用已认证GitHub网页或本地gh完成一次上传。拟用tag asset-windstars-bgm-9a5e49eb6ab1（尚未创建），只发布此合包，不重复发布两首旧包；附件SHA匹配后更新总账为已入库。
- 游戏试听、完整风格验收、Android及宿主集成NOT RUN。勿重复生成音乐。
