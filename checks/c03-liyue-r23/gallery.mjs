// Run in the repo root. Assemble actual, uncropped WebGL frames only.
// Pass the field screenshots folder, or v03-shots for the crossing.
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  writeFileSync,
  unlinkSync,
  rmdirSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const [kind, root, out] = process.argv.slice(2);
const plans = {
  liftoff: [
    "地表八处起飞",
    "默认翼力   /   触屏操作   ·   逐点试飞",
    ["lift-meadow", "风语草原"],
    ["lift-spar", "草原灵体   ·   备用起点"],
    ["lift-village", "栖灯谷"],
    ["lift-station", "古镇索道"],
    ["lift-rock", "山麓岩台"],
    ["lift-bluff", "草坡石台"],
    ["lift-shore", "镜月湖畔"],
    ["lift-spirit", "风岸守卫"],
  ],
  vertical: [
    "矿道至空岛八处起飞",
    "默认翼力   /   触屏操作   ·   逐点试飞",
    ["lift-gate", "L0   银月门"],
    ["lift-prism", "L−1   折光大矿厅"],
    ["lift-river", "L−2   悬瀑望台 · 暗河入口"],
    ["lift-spring", "L−2   星泉密殿"],
    ["lift-lift", "L+1   听云索道"],
    ["lift-garden", "L+2   流芳花园"],
    ["lift-pier", "L+2   观澜天台"],
    ["lift-spire", "L+2   浮光观星岛"],
  ],
  entry60: [
    "俯冲入湖连续十帧",
    "Web 触屏模拟   /   60 Hz   ·   第 317 至 326 步",
    ["direct317", "317   俯冲"],
    ["direct318", "318   接近水面"],
    ["direct319", "319   展翼下降"],
    ["direct320", "320   入水前一帧"],
    ["direct321", "321   进入潜水，镜头仍在水上"],
    ["direct322", "322   镜头穿过水线"],
    ["direct323", "323   镜头进入水下"],
    ["direct324", "324   翼面收拢"],
    ["direct325", "325   开始下潜"],
    ["direct326", "326   持续下潜"],
  ],
  lake: [
    "入湖与浮出水面",
    "Web 触屏模拟   /   滑翔收翼后入水",
    ["lake271", "接触水面"],
    ["lake273", "镜头跟随入水"],
    ["lake283", "水下悬停"],
    ["lake298", "向上游动"],
    ["lake313", "水面划水"],
    ["lake431", "停止划水后减速"],
  ],
  mine: [
    "矿厅贴顶飞行",
    "左 初始镜头   /   右 修正后   ·   相同起点和操作",
    ["hall", "朝向悬晶   ·   起飞前"],
    ["hall", "朝向悬晶   ·   起飞前"],
    ["underground", "贴顶悬停   ·   人物消失"],
    ["underground", "贴顶悬停   ·   镜头跟随躯干"],
    ["settle", "下降至轨道"],
    ["settle", "下降至轨道"],
  ],
  framing: [
    "四处起飞视线对照",
    "左 R23.4   /   右 R23.5   ·   相同触屏操作",
    ["lift-gate", "银月门   ·   树冠遮挡"],
    ["lift-gate", "银月门   ·   从林道起飞"],
    ["lift-prism", "折光大矿厅   ·   悬晶遮挡"],
    ["lift-prism", "折光大矿厅   ·   从东侧起飞"],
    ["lift-lift", "听云索道   ·   横梁挡住视线"],
    ["lift-lift", "听云索道   ·   沿站台看向东侧"],
    ["lift-spire", "浮光观星岛   ·   树叶遮挡"],
    ["lift-spire", "浮光观星岛   ·   避开近处树叶"],
  ],
  barrel: [
    "木桶占位时的草原试验",
    "触屏操作   /   备用落点与锁定连击",
    ["approach", "木桶滚到主落点   ·   从旁边锁定"],
    ["lunge", "突进接敌"],
    ["thrust", "衔接直刺"],
    ["recovery", "收势站稳"],
  ],
  powered: [
    "从飞行直接潜入镜月湖",
    "触屏操作   /   入水前不按收翼",
    ["launch", "风语草原   ·   原地起飞"],
    ["above", "向北飞越湖岸"],
    ["dive", "按住俯冲"],
    ["enter", "入水   ·   自动收翼"],
    ["submerged", "潜泳   ·   继续前进"],
    ["held", "松开摇杆   ·   保持深度"],
    ["surface", "上浮   ·   恢复呼吸"],
    ["relaunch", "水面振翼起飞"],
  ],
  transfer: [
    "动力俯冲入水对照",
    "左 R23.2   /   右 R23.3   ·   同一组触屏输入",
    ["dive", "俯冲   ·   原轨迹"],
    ["dive", "俯冲   ·   原轨迹"],
    ["enter", "入水   ·   仍在俯冲"],
    ["enter", "入水   ·   水下动作接管"],
    ["submerged", "水下   ·   未收翼"],
    ["submerged", "水下   ·   顺势潜泳"],
  ],
  high: [
    "高空远景对照",
    "左 R23.2   /   右 R23.3   ·   同一视角",
    ["open-wings", "浮光观星岛   ·   原景"],
    ["open-wings", "浮光观星岛   ·   云层渐隐"],
    ["offshore", "高空巡航   ·   原景"],
    ["offshore", "高空巡航   ·   地平线"],
  ],
  tour: [
    "风语草原连续绕飞",
    "正常翼力   /   四次滑翔恢复，全程未传送",
    ["west-climb", "向西振翼爬升"],
    ["west-turn", "转向前的巡航"],
    ["north-glide", "银月森林   ·   首次滑翔"],
    ["north-rise", "再起飞   ·   掠过北侧山脊"],
    ["ridge-glide", "第二次滑翔"],
    ["island", "星落山峰   ·   重新拉升"],
    ["east-glide", "向南   ·   第三次滑翔"],
    ["village-pass", "栖灯谷上空"],
    ["south-glide", "向西   ·   第四次滑翔"],
    ["touchdown", "回到出生点附近"],
  ],
  water: [
    "收翼入湖与上浮",
    "左 R23   /   右 R23.2   ·   相同触屏操作",
    ["flight273", "入水   ·   原跟拍"],
    ["lake273", "入水   ·   镜头跟过水面"],
    ["flight298", "上浮   ·   原跟拍"],
    ["lake298", "上浮   ·   保持角色可见"],
    ["flight323", "水面划水   ·   原跟拍"],
    ["lake323", "水面划水   ·   近景与呼吸姿态"],
  ],
  arrivals: [
    "试验起点与角色视线",
    "左 R23   /   右 R23.2   ·   保留原有建筑与地标",
    ["village", "栖灯谷   ·   原起点"],
    ["village", "栖灯谷   ·   面向村道"],
    ["garden", "流芳花园   ·   原起点"],
    ["garden", "流芳花园   ·   面向悬桥"],
    ["pier", "观澜天台   ·   原起点"],
    ["pier", "观澜天台   ·   面向云舟码头"],
    ["spire", "浮光观星岛   ·   原起点"],
    ["spire", "浮光观星岛   ·   错开地标"],
  ],
  circuit: [
    "五层连续探索",
    "全程步行、游泳及搭乘交通   /   无传送",
    ["prism", "L−1   折光大矿厅"],
    ["waterfall", "L−2   悬瀑望台"],
    ["river-arch", "L−2   琉璃暗河"],
    ["mine-lift", "L−1 → L0   青铜矿梯"],
    ["cable", "L0 → L+1   听云索道"],
    ["elevator", "L+1 → L+2   凌霄升降台"],
    ["boat", "L+2   环星云舟"],
    ["spire", "L+2   浮光观星岛"],
  ],
  flight: [
    "风语草原至镜月湖泊",
    "触屏操作   /   连续飞行路线",
    ["launch", "展翼起飞"],
    ["rise", "抬头爬升"],
    ["cruise", "前倾巡航"],
    ["bank", "侧倾转向"],
    ["dive", "收肘俯冲"],
    ["pull", "抬翼拉起"],
    ["glide", "迎风滑翔"],
    ["splash", "收翼入湖"],
  ],
  field: [
    "全图试验",
    "触屏操作   /   野外敌人、攀爬与水域",
    ["start", "风语草原"],
    ["menu", "试验点与翼力开关"],
    ["lunge", "突进锁定"],
    ["thrust", "衔接直刺"],
    ["riser", "守卫浮空"],
    ["chase", "空中追斩"],
    ["climb-rock", "山麓岩台 · 抓墙"],
    ["top-rock", "越过台沿"],
    ["submerged", "下潜穿过石幕"],
    ["surface", "浮出暗河"],
  ],
  offline: [
    "全图包离线试验",
    "APK 内置资源   /   Chromium 触屏模拟",
    ["play", "从风语草原启动"],
    ["selector", "16 个可选起点"],
    ["powered", "展开风之翼"],
    ["glide", "切换滑翔"],
    ["village", "L0   栖灯谷"],
    ["prism", "L−1   折光大矿厅"],
    ["river", "L−2   悬瀑望台 · 暗河入口"],
    ["lift", "L+1   听云索道"],
    ["atlas", "L+2   地图与层级"],
    ["reload", "重载后恢复流芳花园"],
  ],
  altitude: [
    "空岛坠剑与矿厅收翼",
    "触屏操作   /   正常翼力，分两处实测",
    ["offshore", "飞离观星岛"],
    ["outbound", "开翼滑翔"],
    ["inverted", "收翼倒转"],
    ["descent", "旋身坠剑"],
    ["sword-first", "剑尖先触地"],
    ["feet", "双脚随后着地"],
    ["hall", "进入折光大矿厅"],
    ["underground", "贴顶收翼"],
  ],
};
assert(
  kind in plans && root && out,
  "node gallery.mjs liftoff|vertical|entry60|lake|mine|framing|barrel|circuit|flight|field|altitude|offline|water|arrivals|tour|powered|transfer|high path output.jpg [revision] [before]",
);
if (process.argv[5]) assert(/^R[0-9]+(?:\.[0-9]+)?$/.test(process.argv[5]));
const [title, sub, ...frames] = plans[kind];
const text = (value, size, x, y, color, when = "") =>
  "drawtext=fontfile=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc:fontsize=" +
  size +
  ":fontcolor=0x" +
  color +
  ":x=" +
  x +
  ":y=" +
  y +
  ":text='" +
  value +
  "'" +
  when;
const filters = ["format=yuv444p", "pad=iw:ih+51:0:0:color=0x12344a"];
for (const [i, [, name]] of frames.entries()) {
  const enable = ":enable='eq(n," + i + ")'";
  filters.push(
    text(String(i + 1).padStart(2, "0"), 20, 17, "h-35", "7bdee5", enable),
  );
  filters.push(text(name, 21, 59, "h-36", "f1f6f8", enable));
}
filters.push(
  "tile=2x" + frames.length / 2 + ":padding=8:margin=8:color=0x081f31",
  "pad=iw:ih+86:0:86:color=0x081f31",
  text(
    "WindStars    /    " +
      (process.argv[5] ??
        (["entry60", "lake", "mine", "framing"].includes(kind)
          ? "R23.5"
          : ["liftoff", "vertical", "barrel"].includes(kind)
            ? "R23.4"
            : ["altitude", "offline"].includes(kind)
              ? "R23.1"
              : ["high", "transfer", "powered", "tour"].includes(kind)
                ? "R23.3"
                : "R23")),
    24,
    26,
    35,
    "82e2ee",
  ),
  text(title, 32, 304, 29, "ffe7ac"),
  text(sub, 22, "w-tw-27", 36, "c1d6e2"),
);

const tmp = mkdtempSync(resolve(tmpdir(), "c03-footage-"));
const manifest = resolve(tmp, "gallery.ffconcat");
const compare = [
  "water",
  "arrivals",
  "high",
  "transfer",
  "framing",
  "mine",
].includes(kind);
const converted = [];
try {
  const files = frames.map(([key], i) => {
    const before = compare && i % 2 === 0;
    const folder = before ? process.argv[6] : root;
    assert(folder, "A comparison requires a prior capture directory");
    if (before && kind === "water") {
      // The continuous movie uses JPEG. Decode the original image
      // losslessly to PNG so the concat demuxer sees one codec.
      const path = resolve(tmp, key + ".png");
      converted.push(path);
      execFileSync(
        "ffmpeg",
        [
          "-filter_threads",
          "1",
          "-nostdin",
          "-v",
          "error",
          "-threads",
          "1",
          "-i",
          resolve(folder, key + ".jpg"),
          "-frames:v",
          "1",
          "-threads",
          "1",
          path,
        ],
        { stdio: "inherit" },
      );
      return path;
    }
    return resolve(
      folder,
      (kind === "circuit" ? "field-r23-" : "") + key + ".png",
    );
  });
  assert(files.every((p) => !p.includes("'") && !p.includes("\n")));
  writeFileSync(manifest, files.map((p) => "file '" + p + "'\n").join(""));
  execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-y",
      "-v",
      "error",
      "-threads",
      "1",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      manifest,
      "-filter_threads",
      "1",
      "-vf",
      filters.join(","),
      "-frames:v",
      "1",
      "-threads",
      "1",
      "-q:v",
      "2",
      out,
    ],
    { stdio: "inherit" },
  );
  console.log("Placed", files.length, "uncropped game frames in", out);
} finally {
  for (const path of converted) if (existsSync(path)) unlinkSync(path);
  if (existsSync(manifest)) unlinkSync(manifest);
  rmdirSync(tmp);
}
