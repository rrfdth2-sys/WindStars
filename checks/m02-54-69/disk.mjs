// Extrema of every 1 m triangle over a closed disk. Include tangent intersections.
export function disk(x,z,vertex,r=.30){
 let min=Infinity,max=-Infinity,normalY=1,tiles=0
 const inside=([u,v])=>(u-x)**2+(v-z)**2<=r*r+1e-10
 for(let i=Math.floor(x-r);i<=Math.floor(x+r);i++)for(let j=Math.floor(z-r);j<=Math.floor(z+r);j++){
  for(const k of [0,1]){
   const ix=i+k,iz=j+k,d=k?-1:1
   const h=vertex(ix,iz),dx=d*(vertex(ix+d,iz)-h),dz=d*(vertex(ix,iz+d)-h)
   const p=[[ix,iz],[ix+d,iz],[ix,iz+d]],s=p.filter(inside),len=Math.hypot(dx,dz)
   for(let n=0;n<3;n++){
    const [a,b]=p[n],[c,e]=p[(n+1)%3],u=c-a,v=e-b
    const A=u*u+v*v,B=(a-x)*u+(b-z)*v,C=(a-x)**2+(b-z)**2-r*r,D=B*B-A*C
    if(D< -1e-10)continue
    for(const sign of [-1,1]){
     const t=(-B+sign*Math.sqrt(Math.max(0,D)))/A
     if(t>=-1e-9&&t<=1+1e-9)s.push([a+u*t,b+v*t])
    }
   }
   for(const sign of [-1,0,1]){
    const a=x+sign*dx*r/(len||1),b=z+sign*dz*r/(len||1)
    if((a-ix)*d>=-1e-9&&(b-iz)*d>=-1e-9&&((a-ix)+(b-iz))*d<=1+1e-9)s.push([a,b])
   }
   if(s.length){
    tiles++;normalY=Math.min(normalY,1/Math.hypot(1,dx,dz))
    for(const [a,b] of s){
      const y=h+(a-ix)*dx+(b-iz)*dz;min=Math.min(min,y);max=Math.max(max,y)
    }
   }
  }
 }
 return {min,max,normalY,tiles}
}
