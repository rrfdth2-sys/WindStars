// Plot measured XZ only. Never load a game or a save. No terrain interpolation in the walking trace.
import {readFileSync as read, writeFileSync as write} from 'node:fs'
const raw=f=>read(new URL(f,import.meta.url),'utf8'),json=f=>JSON.parse(raw(f))
const a=json('return-55.json'),b=json('return-57.json'),env=json('landmarks.json')
const xz=v=>[v[0],v[2]],track=k=>{
 const rows=raw('return-'+k+'.tsv').trimEnd().split('\n').slice(1).map(s=>s.split('\t'))
 return rows.filter(v=>+v[1]>=0&&+v[1]<=10).map(v=>[+v[5],+v[7]])
}
const main=track(55),other=track(57)
const event=k=>xz(a.events.find(v=>v.event===k).xyz)
const pts=['leg-1','leg-2','leg-3','leg-5','leg-7','berth'].map(event)
const col={paper:'#F7F5ED',ink:'#183B38',muted:'#4B655E',land:'#E6EEDF',border:'#C7D6C7',sea:'#BADDDD',seaInk:'#3B767A',route:'#007D69',back:'#FFFFFF',steel:'#706552',floor:'#B68752',yellow:'#FCBD63',alt:'#3C70A5'}
let s='<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1030" viewBox="0 0 1500 1030" role="img" aria-labelledby="title desc">\n<title id="title">北环离车后，步行回银月南麓站</title><desc id="desc">地图上方为北。两次读档都沿铁路北侧绕过北环望湖站，经过目标站西端，从引道回到木站台。</desc>\n'
const add=v=>s+=v+'\n'
const font='font-family="Noto Sans CJK SC, Microsoft YaHei, PingFang SC, sans-serif"'
const round=x=>+x.toFixed(2)
function rect(x,y,w,h,fill,r=0){add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`)}
function text(x,y,t,n=22,c=col.ink,weight=500,anchor='start',halo=''){
 add(`<text ${font} x="${round(x)}" y="${round(y)}" font-size="${n}" font-weight="${weight}" text-anchor="${anchor}" fill="${c}" ${halo?'paint-order="stroke" stroke="'+halo+'" stroke-width="7" stroke-linejoin="round"':''}>${t}</text>`)
}
function line(pts,c,w,d=''){add(`<polyline points="${pts.map(a=>a.map(round).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${d||'none'}"/>`)}
function area(pts,c){add(`<polygon points="${pts.map(a=>a.map(round).join(',')).join(' ')}" fill="${c}"/>`)}
function circle([x,y],r,c,stroke='none',w=0){add(`<circle cx="${round(x)}" cy="${round(y)}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`)}
function tag(p,n,r=16){circle(p,r,col.ink,'white',3);text(p[0],p[1]+6,n,17,'white',700,'middle')}
function arrow(p,q,r=11){
 const v=Math.atan2(q[1]-p[1],q[0]-p[0]),x=p[0],y=p[1]
 const q1=(u,t)=>[x+u*Math.cos(v)-t*Math.sin(v),y+u*Math.sin(v)+t*Math.cos(v)]
 area([q1(r,0),q1(-r,.68*r),q1(-r,-.68*r)],col.route)
}
function base(id,X,Y,W,H,u,v,m){
 const map=([x,z])=>[X+(x-u)*m,Y+(z-v)*m]
 add(`<defs><clipPath id="${id}"><rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="20"/></clipPath></defs><g clip-path="url(#${id})">`)
 rect(X,Y,W,H,col.land)
 const step=m>30?1:5
 for(let x=Math.ceil(u/step)*step;x<=u+W/m;x+=step)line([map([x,v]),map([x,v+H/m])],col.border,1)
 for(let z=Math.ceil(v/step)*step;z<=v+H/m;z+=step)line([map([u,z]),map([u+W/m,z])],col.border,1)
 area([...env.water,[env.water.at(-1)[0],-52],[-32,-52]].map(map),col.sea)
 const [bx,bz,r]=env.blocker
 circle(map([bx,bz]),r*m,'#A3B595','#6F8E76',2)
 for(const {kind,path} of env.points){
  const pp=path.map(map)
  if(kind==='formation'){
    line(pp,'#C9C4B1',2.76*m);line(pp,col.steel,1.22*m);line(pp,'#EDE7D9',.84*m);line(pp,'#8E826D',.82*m,'2 '+(.38*m))
  }else{
    line(pp,col.steel,1.29*m);line(pp,kind==='platform'?col.floor:'#D7B282',1.20*m)
  }
 }
 const trace=(m>30?main.filter(([x])=>x< -31):main).map(map)
 // Both tracks nearly coincide after the initial approach.
 if(m<=30)line(other.slice(0,428).map(map),col.alt,5)
 line(trace,'#FCFFF6',m>30?16:12)
 line(trace,col.route,m>30?10:7)
 return map
}
rect(0,0,1500,1030,col.paper)
text(58,58,'北环离车后，步行回银月南麓站',39,col.ink,700)
text(60,97,'读档后先站稳。沿铁路北侧往西，绕到车站西端，再折回木站台。',22,col.muted)
rect(1060,30,381,75,col.ink,15)
circle([1085,54],7,col.yellow)
circle([1085,82],7,col.alt,'white',1.5)
text(1103,60,'M02-55     '+a.walkLength.toFixed(2)+' m',20,'#FFFFFF',700)
text(1103,88,'M02-57     '+b.walkLength.toFixed(2)+' m',20,'#FFFFFF',700)
text(1415,74,'L0  ·  原生实走',18,'#C9E9DC',500,'end')
const M=base('overview',55,133,1390,432,-47,-88,15)
const note=(x,z,t,anchor='middle')=>{const [a,b]=M([x,z]);text(a,b,t,21,col.ink,700,anchor,col.land)}
for(const i of [176,609,938,1179,1362])arrow(M(main[i]),M(main[i+2]))
for(let j=0;j<5;j++)tag(M(pts[j]),j+1)
const origin=M(xz(a.start));circle(origin,12,col.yellow,col.ink,3)
circle(M(xz(b.start)),7,col.alt,'white',2)
note(30.3,-65.9,'两处读档起点')
note(37.5,-60.6,'镜月北岸站 · 空')
note(1.5,-73,'北环望湖站 · 空')
note(-36.3,-63.7,'银月南麓站')
note(12,-85.1,'从引道外侧绕行')
note(-24,-79.8,'沿坡向西')
text(...M([-12,-64.1]),'湖岸',24,col.seaInk,500,'middle')
area([[1390,172],[1377,207],[1390,201],[1403,207]],col.ink)
text(1390,163,'N',18,col.ink,700,'middle')
line([[88,177],[238,177]],col.ink,3);line([[88,171],[88,183]],col.ink,3);line([[238,171],[238,183]],col.ink,3)
text(163,166,'10 m',16,col.ink,600,'middle')
add('</g>')
text(58,614,'西端进站放大图',26,col.ink,700)
text(768,614,'追踪「银月南麓站」时看到的直线距离',24,col.ink,700)
const I=base('inset',55,637,670,330,-45.2,-72.5,52)
for(const i of [1515,1605,1656,1692])arrow(I(main[i]),I(main[i+2]),12)
tag(I(pts[4]),5,17);tag(I(pts[5]),6,17)
const marker=I([a.observation.marker.x,a.observation.marker.z])
circle(marker,13,col.yellow,col.ink,3)
line([marker,[480,908],[532,908]],col.ink,2)
text(540,915,'停车位置',19,col.ink,700,'start',col.land)
line([I(event('leg-8')),[177,916],[110,916]],col.ink,2)
text(95,945,'西端引道',18,col.ink,700,'start',col.land)
text(240,686,'沿站台外侧走到西端',19,col.ink,600,'middle',col.land)
text(589,686,'北 ↑',19,col.muted,600)
add('</g>')
const legend=[
 ['52 m','从北环望湖站东端引道的北面绕过。'],
 ['37 m','向西略偏南，始终让铁路留在左手边。'],
 ['17 m','沿缓坡往西南上行，远离湖岸。'],
 ['5 m','向西绕过站台，距离会从 5 米降到 3 米。'],
 ['5 m','回到 5 米、方位朝东时，折向东南上引道。'],
 ['2 m','沿木站台向东北，看到「上车」后松手。']]
for(const [j,[d,t]] of legend.entries()){
 const y=670+j*52
 tag([788,y-6],j+1,16)
 text(826,y+1,d,22,col.route,700);text(905,y+1,t,21,col.ink,500)
 if(j<5)line([[774,y+19],[1438,y+19]],'#D9DFD7',1)
}
text(59,1006,'示意图按实测 XZ 绘制，北向为 −Z。数字对应右侧提示。站点标记在轨道中心，实际乘车以站台按钮为准。',18,col.muted)
text(1441,1006,'WindStars  /  M02-58',17,col.muted,600,'end')
add('</svg>')
write(new URL('route.svg',import.meta.url),s)

