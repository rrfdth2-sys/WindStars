// Single-thread offline geometry viewer. Input is private world-space
// Float32 vertex data from the mounted scene, never photos or game frames.
// Same camera, illumination and backdrop for every pose. No GPU or window.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <stdexcept>
#include <string>
#include <vector>
using namespace std;
struct V {
 double x=0,y=0,z=0;
 V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
 V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
 V operator*(V a)const{return {x*a.x,y*a.y,z*a.z};}
 V operator*(double a)const{return {x*a,y*a,z*a};}
 double dot(V a)const{return x*a.x+y*a.y+z*a.z;}
 V cross(V a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
 V unit()const{return *this*(1/sqrt(max(1.e-18,dot(*this))));}
};
V mix(V a,V b,double q){return a+(b-a)*q;}
double sat(double q){return clamp(q,0.,1.);}
double smooth(double q){q=sat(q);return q*q*(3-2*q);}
struct Vertex{float x,y,z,r,g,b,f; V point()const{return {x,y,z};} V tint()const{return {r,g,b};}};
struct Face{array<Vertex,3> a;};
using Mesh=vector<Face>;
static_assert(sizeof(Face)==84);
Mesh load(const string&file){
 ifstream f(file,ios::binary|ios::ate);
 if(!f||f.tellg()<=0||size_t(f.tellg())%sizeof(Face))throw runtime_error("bad mesh");
 Mesh mesh(size_t(f.tellg())/sizeof(Face));f.seekg(0);
 if(!f.read((char*)mesh.data(),mesh.size()*sizeof(Face)))throw runtime_error("read");
 return mesh;
}
constexpr int Q=2,W=992*Q,H=600*Q,D=1536;
V eye,rightV,upV,backV;
double fx,fy;
const V light=V{.85,1.05,.52}.unit();
const V ex=V{0,1,0}.cross(light).unit(),ey=light.cross(ex),centre={343,17,73};
vector<float> shadow(D*D,1e6),depth(W*H,1e6);
vector<V> screen(W*H);
V project(V p,bool sun){
 if(sun){
  const V d=p-centre;
  return {(.5+d.dot(ex)/35)*D,(.5+d.dot(ey)/35)*D,45-d.dot(light)};
 }
 V d=p-eye;
 double z=-d.dot(backV);
 return {(1+fx*d.dot(rightV)/z)*W*.5,(1-fy*d.dot(upV)/z)*H*.5,z};
}
double sunvis(V p,double bias){
 const auto uv=project(p,true);
 const int x=int(uv.x),y=int(uv.y);
 if(x<2||x>=D-2||y<2||y>=D-2)return 1;
 double lit=0;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
  lit+=uv.z<shadow[(y+j)*D+x+i]+bias;
 return lit/9;
}
void draw(const Mesh&m,bool sun=false){
 const int w=sun?D:W,h=sun?D:H;
 for(const auto&face:m){
  const auto&t=face.a;
  V p=t[0].point(),q=t[1].point(),r=t[2].point();
  V a=project(p,sun),b=project(q,sun),c=project(r,sun);
  // The source capture excludes the character, camera-mounted props and HUD.
  if(min({a.z,b.z,c.z})<=.07)continue;
  const int x0=max(0,int(floor(min({a.x,b.x,c.x})))),x1=min(w-1,int(ceil(max({a.x,b.x,c.x}))));
  const int y0=max(0,int(floor(min({a.y,b.y,c.y})))),y1=min(h-1,int(ceil(max({a.y,b.y,c.y}))));
  if(x1<x0||y1<y0)continue;
  const V u=b-a,v=c-a;
  const double det=u.x*v.y-u.y*v.x;
  if(abs(det)<1e-9)continue;
  V n=(q-p).cross(r-p).unit();if(n.dot(eye-p)<0)n=n*(-1);
  const double direct=max(0.,n.dot(light));
  const V ambient=mix({.59,.49,.48},{.76,.87,1.04},n.y*.5+.5);
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
   double dx=x+.5-a.x,dy=y+.5-a.y;
   double j=(dx*v.y-dy*v.x)/det,k=(u.x*dy-u.y*dx)/det,i=1-j-k;
   if(min({i,j,k})<0)continue;
   int index=y*w+x;
   if(sun){
    float d=float(i*a.z+j*b.z+k*c.z);
    shadow[index]=min(shadow[index],d);continue;
   }
   const double distance=1/(i/a.z+j/b.z+k/c.z);
   if(distance>=depth[index])continue;
   depth[index]=float(distance);
   i*=distance/a.z;j*=distance/b.z;k*=distance/c.z;
   const V at=p*i+q*j+r*k,base=t[0].tint()*i+t[1].tint()*j+t[2].tint()*k;
   double shine=t[0].f*i+t[1].f*j+t[2].f*k;
   const double on=direct>0?sunvis(at,.038+.038*(1-direct)):0;
   const V shade=ambient+V{1.,.89,.71}*(direct*on*.82)+V{1.,1.,1.}*(.57*max(0.,shine));
   if(shine<-.5){
    const double u=sin(5.8*at.x-13.2*at.z)*cos(4*at.x-6.4*at.z);
    const double v=cos(2.32*at.z+4.6*at.x)*cos(24.7*at.z-18.1*at.x);
    const double glint=smooth(3.65*(.72*u+.28*v-.53));
    const V river=base*shade+V{.46,.67,.82}*glint+V{.03,.09,.11}*(.3+.15*u);
    screen[index]=mix(screen[index],river,.78);
    continue;
   }
   screen[index]=mix(base*shade,{.37,.695,.87},1-exp(-.00000762*distance*distance));
  }
 }
}
// A day sky in the original blue and pearl palette. This approximates the
// procedural shader and omits moving weather, cloud shadows and reflections.
double noise(int x,int y){
 uint32_t t=uint32_t(x)*1597334677u+uint32_t(y)*3812015801u;
 t=(t^(t>>16))*2246822519u;return double((t^(t>>13))&65535)/65535;
}
double cell(double x,double y){
 int a=int(floor(x)),b=int(floor(y));double u=smooth(x-a),v=smooth(y-b);
 return (noise(a,b)*(1-u)+noise(a+1,b)*u)*(1-v)+(noise(a,b+1)*(1-u)+noise(a+1,b+1)*u)*v;
}
V air(V ray){
 double alt=max(0.,ray.y),glow=exp(-8.5*alt),x=ray.x*4.6+16,y=ray.y*11.8+8.2;
 double bank=.54*cell(x,y)+.26*cell(x*2.1,y*2.1)+.13*cell(x*4.9,y*4.9)+.07*cell(x*12,y*12);
 double opacity=smooth((alt-.015)/.14)*smooth((bank-.52)*12.);
 V cloud=mix({.71,.82,.96},{1.27,1.22,1.13},smooth((bank-.54)*6.));
 V blue=mix({.04,.26,.69},{.47,.765,.93},.21+.79*glow);
 return mix(blue,cloud,.87*opacity);
}
uint8_t encode(double value){
 value=max(0.,value);
 if(value>.79)value=.79+.21*(1-exp(-4.76*(value-.79)));
 value=value<.0031308?12.92*value:1.055*pow(value,1/2.4)-.055;
 return uint8_t(round(255*sat(value)));
}
void save(const string&file){
 ofstream out(file,ios::binary);
 for(int y=0;y<H;y+=Q)for(int x=0;x<W;x+=Q){
  V c;
  for(int j=0;j<Q;j++)for(int i=0;i<Q;i++)c=c+screen[(y+j)*W+x+i];
  c=c*(1./(Q*Q));const uint8_t rgb[3]={encode(c.x),encode(c.y),encode(c.z)};
  out.write((const char*)rgb,3);
 }
 if(!out)throw runtime_error("write");
}
int main(int argc,char**argv){
 if(argc!=5)return 2;
 const string src=string(argv[1])+"/",out=string(argv[2])+"/";
 ifstream meta(argv[3]);
 for(auto v:{&eye,&rightV,&upV,&backV})meta>>v->x>>v->y>>v->z;
 if(!(meta>>fx>>fy))return 3;
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){
  V ray=rightV*((2*(x+.5)/W-1)/fx)+upV*((1-2*(y+.5)/H)/fy)-backV;
  screen[y*W+x]=air(ray.unit());
 }

 // Restore each scene's own opaque geometry and original sampled water grid.
 auto drawScene=[&](const string&root,const string&water){
   fill(shadow.begin(),shadow.end(),1.e6);
   Mesh setting=load(root+"/setting.private.f32");
   draw(setting,true);draw(setting);
   draw(load(out+water+".f32"));
 };
 const auto sky=screen;const auto clearDepth=depth;
 drawScene(string(argv[4]),"control-water");save(out+"before.rgb");
 screen=sky;depth=clearDepth;
 drawScene(src,"trial-water");
 const auto background=screen;const auto z=depth;
 for(auto tag:{"drink","lift","raised"}){
  depth=z;screen=background;
  draw(load(src+string(tag)+".private.f32"));save(out+string(tag)+".rgb");
 }
}
