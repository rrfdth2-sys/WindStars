// Recreate the two plan views and speed trace only from the observed samples.
import {readFileSync, writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const here=f=>new URL(f,import.meta.url), read=f=>readFileSync(here(f),'utf8')
const n=JSON.parse(read('native.json')),b=JSON.parse(read('before.json'))
function rows(data,expected){
  assert.equal(createHash('sha256').update(data).digest('hex'),expected)
  const [labels,...lines]=data.trim().split('\n').map(x=>x.split('\t'))
  return lines.map(r=>Object.fromEntries(labels.map((k,i)=>[k,+r[i]])))
}
const train=rows([1,2,3].map(i=>read('motion-'+i+'.tsv').split('\n').slice(i===1?0:1).join('\n')).join(''),n.trace)
const walk=[{x:b.stats.origin[0],z:b.stats.origin[2]},...rows(read('before.tsv'),b.trace).slice(0,280)]
const ink='#173249',slate='#435e70',teal='#00776c',amber='#b25016',faint='#ccd7d8',paper='#f7f7f1'
const out=['<svg xmlns="http://www.w3.org/2000/svg" width="1320" height="846" viewBox="0 0 1320 846" role="img" aria-labelledby="t d">',
'<title id="t">镜月北岸站召回北环矿车</title><desc id="d">上方两图朝北。轨迹来自原生实际步进。旅客步行 10.05 米，等候同车沿轨行驶 82.76 米。下图为 30.55 秒的速度记录，峰值 3.1 米每秒，到站降为零。</desc>',
'<g font-family="Noto Sans CJK SC,Microsoft YaHei,PingFang SC,sans-serif">']
function text(x,y,s,size=19,c=ink,bold=false,anchor='start'){
 out.push('<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" font-weight="'+(bold?700:400)+'" text-anchor="'+anchor+'">'+s+'</text>')
}
function rect(x,y,w,h,fill,r=0){out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>')}
function line(points,c,width,dash=''){
 const xy=points.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')
 out.push('<polyline points="'+xy+'" fill="none" stroke="'+c+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>')
}
function dot([x,y],c,r=7){
 out.push('<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+r+'" fill="'+c+'" stroke="white" stroke-width="2.5"/>')
}
rect(0,0,1320,846,paper)
text(44,60,'镜月北岸站  /  空车沿北环原轨到站',35,ink,true)
text(46,100,'玩家走上原站台，发出一次请求。原车行驶 82.764 米，停稳后开放上车。',21,slate)
text(1275,58,'M02-59',26,teal,true,'end')
text(1275,96,'原生实测    60 步 / 秒',18,slate,false,'end')
rect(40,126,826,346,'#e7efea',18)
rect(883,126,397,346,'#f8ecda',18)
text(66,167,'同一辆北环矿车',24,teal,true)
text(839,167,'俯视图    北 ↑',18,slate,false,'end')
text(910,167,'旅客上站路径',24,amber,true)
text(1253,167,'放大    北 ↑',18,slate,false,'end')
const xy=r=>[82+(r.x+38)*9.4,240+(r.z+76)*9.4]
const path=train.map(xy)
line(path,'white',13);line(path,teal,7)
for(const ix of [396,1090,1470]){
 const [x,y]=path[ix],[u,v]=path[ix+12],t=Math.atan2(v-y,u-x)
 const wing=(s)=>[x-11*Math.cos(t)+s*8*Math.sin(t),y-11*Math.sin(t)-s*8*Math.cos(t)]
 line([wing(-1),[x,y],wing(1)],teal,5)
}
for(const idx of [0,819,1627,1832])dot(path[idx],idx===0||idx===1832?teal:ink,idx===0||idx===1832?10:7)
text(67,358,'银月南麓站',22,ink,true)
text(67,387,'3.600 米',19,slate)
text(420,218,'接缝一 · 41.083 米',18,slate,false,'middle')
line([path[1627],[739,362],[685,362]],slate,1.5)
text(672,368,'接缝二 · 82.764 米',18,slate,false,'end')
text(810,425,'镜月北岸站   86.364 米',22,ink,true,'end')
line([[70,435],[164,435]],ink,3)
line([[70,428],[70,435]],ink,2);line([[164,428],[164,435]],ink,2)
text(177,441,'10 米',17,slate)
const wp=walk.map(r=>[974+(r.x-33.3)*35,215+(r.z+68.45)*35])
line(wp,'white',11);line(wp,amber,6)
dot(wp[0],amber,8);dot(wp[55],ink,6);dot(wp[181],ink,6);dot(wp.at(-1),amber,8)
text(1054,241,'读档起点',18,ink,true)
text(915,298,'原引道',17,slate)
text(1145,347,'木站台',17,slate)
text(1180,444,'等车点',19,ink,true,'end')
text(910,388,'10.048 米',23,amber,true)
text(910,423,'280 步全程着地',17,slate)
rect(40,490,1240,318,'white',18)
text(67,534,'召车后每步车速',24,ink,true)
text(1252,533,'1,833 步   /   30.55 秒模拟时间',19,slate,false,'end')
const tx=t=>116+1100*t/(1833/60),ty=v=>735-47*v
for(const speed of [0,1,2,3]){
 const y=ty(speed);line([[116,y],[1216,y]],faint,speed===0?2:1)
 text(101,y+6,String(speed),17,slate,false,'end')
}
text(70,568,'米/秒',17,slate)
for(const sec of [0,5,10,15,20,25,30]){
 const x=tx(sec)
 line([[x,735],[x,740]],slate,1.5)
 text(x,764,String(sec),17,slate,false,'middle')
}
text(1246,765,'秒',17,slate)
for(const [i,[step]] of n.crossings.entries()){
 const x=tx((step-286)/60)
 line([[x,575],[x,735]],'#7994a2',1.5,'5 6')
 text(x-10,690,'接缝'+['一','二'][i],17,slate,false,'end')
}
const speed=train.map(q=>[tx((q.step-286)/60),ty(q.v)])
line(speed,teal,3.5);dot(speed[183],teal);dot(speed.at(-1),teal)
text(250,574,'峰值 3.10 米/秒',18,teal,true)
text(1220,574,'到站制动',17,slate,false,'end')
text(45,835,'来源    M02-57 合成读档  /  M02-59 原生固定步记录    ·    左上标注为线路里程，曲线取全部实测样本。',16,slate)
out.push('</g></svg>')
writeFileSync(here('journey.svg'),out.join('\n')+'\n')
