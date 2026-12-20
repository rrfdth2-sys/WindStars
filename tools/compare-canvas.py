"""Create an offline before/after contact sheet, only for matching game cameras."""
import base64
import json
from struct import unpack
from pathlib import Path
from sys import argv

folder = Path(argv[1])
views = {"meadow":"风车花坡", "shore":"湖岸", "golden":"风车坡 · 黄昏",
         "lodge":"听风楼", "forest":"银月门", "mouth":"矿口", "river":"辉晶洞浅河",
         "pool":"地下湖", "zenith":"天衡台"}
page = ['''<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>风与群星之境 · 画布对照</title>
<style>body{margin:auto;max-width:960px;padding:4vw;background:#101f30;color:#e3eeeb;font:16px/1.65 system-ui}
h1,h2{font-family:serif;color:#f8e2b3;font-weight:500}h1{letter-spacing:.12em}h2{margin-top:2em}
small,summary{color:#94d6ce;letter-spacing:.1em}figure{margin:0;position:relative;--x:50%;overflow:hidden;border-radius:12px}
img{display:block;width:100%}.old{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--x)) 0 0)}
figure:after{content:"";position:absolute;top:0;bottom:0;left:var(--x);border-left:2px solid #fff5cf}
input{width:100%;height:39px;accent-color:#f4dca3;margin:0}span{float:right}pre{overflow:auto;color:#acc8d6}
button{background:#1e374a;color:#e4edeb;border:1px solid #486672;padding:.6em 1em;border-radius:10px;cursor:pointer;font-size:15px}button:focus-visible{outline:2px solid #ffd78e}.views{display:flex;gap:.65em;margin:.1em auto 1em}a{color:#91d5cf;text-decoration:none;white-space:nowrap;margin-right:1.4em}</style>
<small>WINDSTARS　 /　 0.3.2</small><h1>风与群星之境</h1>
<p>左边是 c56c25f，右边是本轮画面。拖动滑块查看全幅。取自 Chromium 的 WebGL 2 游戏画布，使用 SwiftShader 软件渲染，未叠加网页控件。每组机位、视野、角色位置、时钟、天气、分辨率及画质均已逐项核对。</p>''']
page.append(''.join(f'<a href="#{k}">{v}</a>' for k,v in views.items()))
for name,title in views.items():
    ref, new = [folder/d/name for d in ["before","after"]]
    a,b = [json.loads(p.with_suffix('.json').read_text()) for p in (ref,new)]
    if a!=b:
        raise ValueError((name,a,b))
    if a["size"] != [960,540] or a["weather"] != "晴空" or a["quality"] != "高":
        raise ValueError((name,"unexpected capture settings",a))
    images = [p.with_suffix('.png').read_bytes() for p in (ref,new)]
    for png in images:
        if png[:8] != b"\x89PNG\r\n\x1a\n" or list(unpack(">II",png[16:24])) != a["size"]:
            raise ValueError((name,"unexpected canvas size or format"))
    old,now = [base64.b64encode(data).decode() for data in images]
    if now==old: raise ValueError(name+" unchanged")
    print('PASS',name,a['size'],a['time'],a['weather'],a['quality'],a['t'])
    minutes=round(float(a['time'])*60)
    page.append(f'''<h2 id="{name}">{title}</h2>
<small>基线 0.3.1<span>新版 0.3.2</span></small>
<figure><img alt="本轮" src="data:image/png;base64,{now}"><img class="old" alt="基线" src="data:image/png;base64,{old}"></figure>
<input type="range" value="50" aria-label="{title}对比" oninput="this.previousElementSibling.style.setProperty('--x',this.value+'%')">
<div class="views"><button data-cut="100">看原版</button><button data-cut="50">左右对照</button><button data-cut="0">看新版</button></div>
<details><summary>{minutes//60:02d}:{minutes%60:02d}　晴空　高画质　960 × 540　查看机位</summary>
<pre>{json.dumps(a,ensure_ascii=False,indent=2)}</pre></details>''')
page.append("""<script>
document.addEventListener("click", event => {
  const button=event.target.closest("[data-cut]");
  if(!button) return;
  const slider=button.parentNode.previousElementSibling;
  slider.value=button.dataset.cut;
  slider.dispatchEvent(new Event("input"));
});
</script>""")
(folder/'WindStars-0.3.2-gallery.html').write_text(''.join(page)+'</html>')
