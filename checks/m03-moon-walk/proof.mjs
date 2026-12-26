// Private offline viewer. Only unmodified WebGL PNGs are embedded.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
function buildEvidence(){
 const [west,lower,filename,archived]=process.argv.slice(2);
 assert([west,lower].every(n=>/^private\/[a-z0-9-]+$/.test(n)));
 assert(/^private\/[A-Za-z0-9-]+\.html$/.test(filename));
 const sha=b=>createHash('sha256').update(b).digest('hex');
 const receipt=x=>JSON.parse(read(new URL(`${x}.json`,import.meta.url)));
 const native=receipt('native-parity'),joint=receipt('joint-parity');
 const data=JSON.parse(read('private/web-silver.json')),s12=receipt('s12-web-hold');
 s12.mode='tide';assert.equal(s12.record,sha(read(lower+'/record.json')));
 const strictTrace=JSON.parse(read(lower+'/trace.json'));
 assert.equal(s12.track,sha(JSON.stringify(strictTrace.track)));
 assert.equal(s12.events,sha(JSON.stringify(strictTrace.events)));
 for(const q of Object.values(s12.images))q.hash={original:q.png.sha256};
 assert(joint.pairs.single.trace===native.pairs.silver.trace&&joint.trace===joint.pairs.joint.trace);
 assert(Object.values(joint.pairs).every(z=>z.byteEqual));assert(joint.cross.sameInput.sameControls);
 assert.equal(data.status,'RETURNED_TO_SAME_CART');assert.equal(s12.status,'HOLD');assert.equal(s12.exit,1);assert(!s12.reboardObserved);
 assert.equal(data.build.sha256,s12.build.sha256);
 const float=(n,d=3)=>Number(n).toFixed(d).replace('-','−'),coords=p=>p.map(n=>float(n,2)).join(' / ');
 const path=(r,key,suffix)=>r.mode==='archived'?archived+'/last-original.png':`${r===s12?lower:west}/${key}-${suffix}.png`;
 let n=0,amount=0;
 const source=(r,key,suffix)=>{
   const b=read(path(r,key,suffix));
   assert.equal(sha(b),r.images[key].hash[suffix]);amount+=b.length;n++;
   return 'data:image/png;base64,'+b.toString('base64');
 };
 const frame=(r,key,title,comment='',wide=false)=>{
   const id=r.mode+'-'+key,q=r.images[key];
   const label=`${title}，游戏第 ${q.frame} 帧`;
   const pair=!!q.delta;
   const compare=pair?`<input type="checkbox" id="${id}-off"><label for="${id}-off" title="切换同机位对照"><span>隐藏地标比较</span><b>恢复游戏原帧</b></label>`:'';
   const hidden=pair?`<img loading="lazy" class="alt" width="${q.size[0]}" height="${q.size[1]}" src="${source(r,key,'hidden')}" alt="${label}，仅隐藏候选的同机位对照">`:'';
   const tech=pair?`<p class="tech">同机位重绘差值　+${q.delta[0]} 次绘制 · +${q.delta[1]} 三角面 · ${q.change.changed.toLocaleString('en-US')} 像素变化</p>`:'';
   return `<article class="${wide?'wide':''}" id="${id}"><header><h3><a href="#${id}" title="定位并展开画面">${title}</a></h3>${compare}</header><figure>
   <img class="real" width="${q.size[0]}" height="${q.size[1]}" loading="lazy" alt="${label}" src="${source(r,key,'original')}">${hidden}</figure>
   <div class="meta">F${q.frame}　<span>XYZ　${coords(q.xyz)} m</span></div>
   ${comment?`<p>${comment}</p>`:''}${tech}
   <details><summary>核对原始帧</summary><p>相机 XYZ　${coords(q.pose.xyz)} m<br>视场角　${float(q.pose.fov,1)}°　画幅　${q.size.join(' × ')} px</p>
   <code>PNG SHA-256　${q.hash.original}</code>
   ${pair?`<code>隐藏对照　${q.hash.hidden}</code><code>恢复重绘　${q.hash.restored}</code><p>恢复重绘与游戏原帧相差 ${q.replay.changed} 个像素。上方绘制和像素差值使用恢复重绘与隐藏重绘计算。</p>`:''}</details></article>`;
 };
 const route=JSON.parse(read(west+'/trace.json')).track;
 assert.equal(sha(JSON.stringify(route)),data.raw.track);
 const points=route.slice(data.start-1,data.end).map(q=>q[2].split(',').map(Number));
 const mid=data.checkpoints.find(q=>q[0]==='overlook')[1]-data.start;
 const x=p=>+(80+(p[0]+51)*9.70).toFixed(1),z=p=>+(55+(p[2]+89.5)*9.70).toFixed(1);
 const line=points=>points.map(p=>`${x(p)},${z(p)}`).join(' ');
 const pins=[['alight','银月南麓站',0,36],['silver','林径牌',0,-25],['ridge','屋檐遮挡',0,-24],['pines','北弯',0,-24],['moon','月弦架',0,36]];
 const marks=pins.map(([k,name,a,b])=>{const p=data.images[k].xyz;return `<a href="#silver-${k}"><circle cx="${x(p)}" cy="${z(p)}" r="7" fill="#ffdf97" stroke="#132d35" stroke-width="3"/><text x="${x(p)+a}" y="${z(p)+b}" text-anchor="middle">${name}</text></a>`}).join('');
 const roof=joint.pavilion[1],v=roof.rotation[1],w=roof.rotation[3],sn=2*v*w,cs=1-2*v*v;
 const tower=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([u,k])=>{
   const a=u*roof.half[0],b=k*roof.half[2];
   return [roof.center[0]+cs*a+sn*b,0,roof.center[2]-sn*a+cs*b];
 });
 const footprint=`<a href="#silver-pavilion" aria-label="实际楼阁屋檐投影，点击查看北绕镜头"><polygon points="${line(tower)}" fill="#95543c" stroke="#e5af7c" stroke-width="1.8"/><text x="${x(roof.center)}" y="${z(roof.center)+6}" font-size="18" text-anchor="middle">楼阁</text></a>`;
 const map=`<svg role="img" viewBox="0 0 1000 326" xmlns="http://www.w3.org/2000/svg" aria-label="银月南麓站至月弦架的网页实走轨迹，横轴为 X，纵轴为 Z">
   <defs><pattern id="grid" width="97" height="97" patternUnits="userSpaceOnUse"><path d="M97 0H0V97" fill="none" stroke="#35636a" stroke-width="1.1"/></pattern></defs>
   <rect width="1000" height="326" fill="#143740"/><rect width="1000" height="326" fill="url(#grid)"/>
   ${footprint}<g stroke-linecap="round" stroke-linejoin="round" fill="none">
   <polyline stroke="#72cebf" stroke-width="7" points="${line(points.slice(0,mid+1))}"/>
   <polyline stroke="#f9db93" stroke-width="3" stroke-dasharray="7 8" points="${line(points.slice(mid))}"/>
   <path d="M762 275h97m-97-6v12m97-12v12" stroke="#9abfc0" stroke-width="2"/></g>
   <g font-size="19" fill="#edede3">${marks}<text x="810" y="304" text-anchor="middle" font-size="16">10 m</text><text x="954" y="34" text-anchor="end" font-size="17">+X →</text></g></svg>`;
 const style=`*{box-sizing:border-box}html{background:#f2f0e6;color:#14333a;font-family:system-ui,"PingFang SC","Microsoft Yahei",sans-serif;scroll-padding-top:18px}
 body{max-width:1180px;margin:0 auto;padding:32px 44px 64px}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px}
 .wide,section{grid-column:1/-1}p{line-height:1.8;margin:9px 0;font-size:15px}h1,h2,h3{margin:0;font-weight:650;line-height:1.3}
 h1{font-size:clamp(29px,4.5vw,55px);letter-spacing:.01em}h2{font-size:clamp(24px,3vw,32px);margin-top:16px}h3{font-size:19px}
 .kicker,.meta,.tech,code{font:13px/1.65 ui-monospace,"SFMono-Regular",Consolas,monospace;letter-spacing:.012em}
 .kicker{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:1px solid #bcc9c2;margin:0 0 26px;padding:0 0 14px;font-size:14px;font-weight:600}
 em{font-style:normal;color:#94431f}nav{display:flex;gap:20px;flex-wrap:wrap;margin:20px 0}
 nav a,footer a,article p a{color:#135b58;text-decoration:underline;text-underline-offset:4px;font-weight:600}
 .rail{background:#143740;border-radius:12px;overflow:hidden}.rail svg{display:block;width:100%;min-width:610px}.rail .scroll{overflow:auto}
 .rail p{padding:10px 20px 15px 20px;margin:0;color:#dbede8;font-size:14px}.rail text{fill:#f7edd9}
 section{margin-top:12px;border-top:1px solid #a8bcb9}.lead{font-size:17px;max-width:870px}
 article{background:#fffefa;padding:16px;border-radius:12px;min-width:0;align-self:start;box-shadow:0 1px 0 #d7dbd1}
 header{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:10px;margin-bottom:14px}
 article header{min-height:36px}figure{margin:0}figure img{display:block;width:100%;height:auto;object-fit:contain;background:#143740;border-radius:6px}
 input{position:absolute;width:1px;height:1px;clip-path:inset(50%)}label{border:1px solid #236560;color:#185b56;padding:7px 12px;font-size:14px;font-weight:600;cursor:pointer;border-radius:6px}
 label b,.alt{display:none}input:focus-visible+label{outline:3px solid #c69748;outline-offset:3px}input:checked+label{background:#185b56;color:white}
 article:has(input:checked) .real,input:checked+label span{display:none}article:has(input:checked) .alt,input:checked+label b{display:block}
 h3 a{color:inherit;text-decoration:underline;text-decoration-color:#bfd4cd;text-underline-offset:5px}
 article:target{grid-column:1/-1;box-shadow:0 0 0 3px #c69748}article:target figure{max-width:892px;margin:auto}.tech{color:#145c57}.meta{display:flex;justify-content:space-between;flex-wrap:wrap;color:#546b6d;margin-top:10px}
 code{display:block;overflow-wrap:anywhere;color:#506466;margin-top:4px}summary{font-size:13px;color:#335e62;cursor:pointer}details{margin-top:12px}
 footer{margin-top:32px;padding-top:14px;border-top:1px solid #a8bcb9}footer p{font-size:14px}mark{background:#ffebc2;color:#7c361d;padding:2px 6px;border-radius:5px}
 @media(max-width:740px){body{padding:22px 14px 44px}main{grid-template-columns:1fr;gap:14px}article{padding:12px}.lead{font-size:16px}.kicker{font-size:12px}.rail p{font-size:13px}.meta{font-size:12px}}
 @media print{article{break-inside:avoid}label,nav{display:none}.rail svg{min-width:0}}`;
 const ss=joint.walk,t=s12.side;
 let earlier='';
 if(archived){
   assert(/^private\/[a-z0-9-]+$/.test(archived));
   const old=receipt('pavilion-web-hold'),q=old.last;
   assert.equal(old.status,'HOLD');assert(!old.reboard);assert.deepEqual(old.build,data.build);
   const prior={mode:'archived',images:{wall:{...q,hash:{original:q.png.sha256}}}};
   earlier='<section><h2>已撤回的旧走法</h2><p>下面单列首次中断的画面，帧号与本次往返独立。旧环径的中心线穿过楼阁。第 388 帧起角色未接地，到第 907 帧仍在外墙，未能回车。上面的实走轨迹改从楼阁北侧绕过。游戏内建筑和碰撞均保留。</p></section>'+
     frame(prior,'wall','旧环径试走中断','松开摇杆后的最后一帧。屋檐遮住头部，不能从人物此刻的高度判断路面高度。',true);
 }
 const html=`<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><title>WindStars · M03 双景实走回执</title><style>${style}</style></head>
 <body id="top"><div class="kicker"><span>WINDSTARS　/　M03　/　R20</span><em>私有候选　HOLD</em></div>
 <h1>从银月南麓站走到月弦架</h1>
 <p class="lead">从原矿车下车，向西绕过旧站牌，在林径牌处向东，走旧楼阁北面的草坡再回到环径。到达月弦架后沿原路回站，重新登上同一辆车。下方画面来自云端统一网页的游戏画布。矿车全程停靠，测试只在开局放置一次合成站台起点。</p>
 <nav><a href="#silver-silver">林径牌</a><a href="#silver-moon">月弦架</a><a href="#silver-reboard">回到原车</a><a href="#s12">S12 余量</a><a href="#scope">核验范围</a></nav>
 <div class="rail"><div class="scroll">${map}</div>
 <p>云端网页逐帧累计　${float(data.stats.metres,2)} 米　·　青色实线去程，浅金虚线返程。棕色方块为原屋檐碰撞盒的水平投影。它不能代表镜头净空。点击点位或楼阁跳到对应画面，宽屏点击画面标题可展开。网格边长 10 米，向下为 +Z。轨迹保留了自动触控在停步位置前后的反复修正。</p></div>
 <main><section><h2>01　下车与第一次转向</h2>
 <p>在原生三车复核中，往返 ${float(ss.metres)} 米，共 ${joint.ticks.toLocaleString('en-US')} 个物理步。回站停稳时距原下车点约 ${float(ss.deltaM*100,2)} 厘米。景观开关在单车和三车中分别保持逐步一致。单车与三车在回站最后 ${joint.cross.feedback.differentSteps} 步存在差别，最大位置偏差 ${float(joint.cross.feedback.max3D.dist*1000,2)} 毫米。网页由自动触控驱动。仅月弦架前的一段，两个停步点直线距离约 2.18 米，反复修正后按渲染帧累计走了 13.08 米。网页累计距离包含这些折返。</p></section>
 ${frame(data,'alight','南麓站下车','矿车留在身后，向画面左侧绕过旧站牌。沿原坡道上行，原生行程约 15.7 米到林径牌。')}
 ${frame(data,'rise','原坡道转向草坡','镜头上方可看到叠木和小路牌。这个距离能认出外形，尚不能读清牌面。')}
 ${frame(data,'trailhead-arrival','抵达林径牌','沿用坡道上的视角，已能认出路牌和叠木。字仍很小，下一张在这里转头并双指拉近。',true)}
 ${frame(data,'silver','银月林径牌','牌柱支住屋面。叠木和指路牌保留原位置。沿箭头向东出发，在旧楼阁前先向北。',true)}
 <section><h2>02　沿原环径前往月弦架</h2><p>原生实测从林径牌到月弦架约 91 米。遇到旧楼阁时从西北侧草坡绕开，再接回原环径。旧路的中心线穿过墙体。下图显示的路线保留原墙体与屋檐。</p></section>
 ${frame(data,'pavilion','从楼阁西北侧回望','网页沿草坡经过时，角色胶囊与三块楼阁碰撞体的最小水平余量为 '+float(Math.min(...data.extra.pavilion.map(q=>q.min)))+' 米。',true)}
 ${frame(data,'ridge','转向东侧时，屋檐挡住镜头','角色仍接地。屋檐挡住了大部分画面，无法看见角色或前路。对照<a href="#silver-westward">返程第 1,194 帧</a>，这里的取景仍需复核。')}
 ${frame(data,'pines','到达环径北弯','这个位置能看到人物、原步道、轨道和湖岸。两次取景相隔一段路，不能推算遮挡持续了几帧。')}
 ${frame(data,'lake-arrival','从原环径接近湖岸','沿用北弯行走时的镜头方向，月弦架已经出现在画面右侧的草坡上。再走到观察点，转向湖边并双指拉近。',true)}
 ${frame(data,'moon','镜月湖北岸 · 月弦观景架','月弦架立在原路与轨道之间，架脚部分被草遮住。切换对照可核对原有轨道、花草和湖景。',true)}
 ${frame(data,'overlook','越过月弦架回看','原路通向远处楼阁，月弦架在轨道与步道之间。',true)}
 ${frame(data,'westward','返程从东侧接近楼阁','此处距<a href="#silver-ridge">第 539 帧</a>的角色位置约 10.3 厘米。镜头反向看，屋檐退到左侧，人物和草坡可以看清。')}${frame(data,'return-approach','从楼阁西侧走回林径牌')}
 ${frame(data,'silver-return','返程再过林径牌','从环径再次找到林径牌，转回原坡道下站。',true)}
 <section><h2>03　回到同一辆矿车</h2><p>网页座位、车体位置、所属服务及三车停靠表均与去程吻合。原生检查进一步核对同一 Rapier 车体。全程没有开动车辆。</p></section>
 ${frame(data,'station','回到站台','再次获得上车条件。前景的旧站牌背面和花草遮住部分人物。')}${frame(data,'reboard','重新登车','两次入座坐标相同。合成副本记录了原有星光 013、014，没有添加收集物。')}
 <section id="s12"><h2>04　另行复核潮汐廊站 S12</h2>
 <p>从 S12 原车另行下车。沿停放矿车侧方走过 ${float(t.metres)} 米，扫掠余量 ${float(t.min,6)}–${float(t.max,6)} 米。在这段的 ${t.frames} 个渲染帧中，有 ${t.grounded} 帧接地，胶囊距停放车体约 ${float(t.parkedGapProjected)} 米。两个观察位未见身体穿入车厢。</p>
 <p>第 206 帧释放摇杆。第 207、208 帧未接地，严格检查停止。第 209 帧保存画面时已经恢复。该次网页测试没有重登车，原生独立检验完成了 7.743 米往返及重登车。</p></section>
 ${frame(s12,'alight','S12 下车','下车时画幅下缘切到脚部。转动视角后可以观察全身。')}
 ${frame(s12,'side','贴近原车侧方','原上车条件仍然满足。')}
 ${frame(s12,'along','沿车侧前行后回看','原上车条件已不满足，停靠车辆未动。')}
 ${frame(s12,'last','坡头中断后的画面','这是接地已恢复的一帧，不能据此判断前两帧的脚底观感。')}
 ${earlier}
 <section id="scope"><h2>仍待复核的项目</h2>
 <p><mark>HOLD</mark>　银月实拍第 539 帧的屋檐遮挡仍待复核。网页返站的最小扫掠余量为 ${float(data.stats.rail.nearest.gap)} 米，距停放车体最小水平余量为 ${float(data.stats.parked.value)} 米。</p>
 <p>本次另设的景观观察余量要求大于 1 米。靠近林径牌时，第 252、253 帧按整个包围盒扣除角色半径后分别余 0.927 和 0.991 米，仍为 HOLD。两帧均接地，未保存这两帧画面。原生 S12 坡头去程 1 步、回程 4 步未接地。约 0.450 米的车侧余量低于原 0.800 米标准。银月南麓站实走最小余量 ${float(ss.rail.nearest.gap)} 米，同样保留。停放车体间距和扫掠余量是不同读数，均未作为开放运行的依据。</p>
 <p>网页步行记录从第 ${data.start} 帧到第 ${data.end} 帧，${data.stats.samples.toLocaleString('en-US')} 帧均显示接地。逐渲染帧观察不能代替物理步接触记录。</p>
 <p>R20 私有统一 Web 的生产构建，Chromium ${data.browser}，SwiftShader，画质 0。仅用于观察画面与步行。银月网页从原站台就绪到记录结束逐渲染帧核对三车停靠与封闭状态。未核验其他整合版本、实际手机或帧率。原生与网页使用独立合成起点。银月网页在开始和结束时校验了七个合成旧键，内容不变。S12 网页只在启动后核过旧键。未读取真实存档。</p>
 <p>每个“隐藏地标比较”按钮只切换预先保存的同机位画面。可展开卡片核对游戏原帧和重绘各自的 SHA-256。</p>
 <code>网页构建　${data.build.sha256}</code><code>原生固定步数组　${joint.trace}</code><code>银月网页帧数组　${data.raw.track}</code><code>S12 网页帧数组　${s12.track}</code>
 </section></main><footer><a href="#top">返回轨迹</a></footer></body></html>`;
 write(filename,html,{flag:'wx'});
 console.log('Verified original WebGL PNGs',n,amount,'bytes; file',Buffer.byteLength(html),sha(html));
}
buildEvidence();
