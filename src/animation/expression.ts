import { Vector4 } from "three";

// smile, surprise, focus, cheek lift; horizontal and vertical gaze,
// delighted squint and wink. Horizontal gaze is positive to screen right
// in the front view, positive vertical gaze looks up.
export const portraits = {
  neutral: [0, 0, 0, 0, 0, 0, 0, 0],
  smile: [0.88, 0, 0, 0.72, -0.27, 0.05, 0, 0],
  curious: [0.08, 0.94, 0, 0.22, 0.74, 0.53, 0, 0],
  focus: [0, 0, 1, 0, -0.57, -0.16, 0, 0],
  delight: [1, 0, 0, 1, 0, 0, 1, 0],
  wink: [1, 0, 0, 0.8, 0.22, 0.12, 0, 1],
} as const;
export type Portrait = keyof typeof portraits;

export class Expression {
  readonly mood = new Vector4(0, 0, 0, 0);
  readonly gaze = new Vector4(0, 0, 0, 0);
  private rest = 0;
  reset() {
    this.rest = 0;
    this.preview("neutral");
  }
  preview(name: Portrait) {
    const p = portraits[name];
    this.mood.fromArray(p);
    this.gaze.fromArray(p, 4);
  }
  look(x: number, y: number) {
    this.gaze.x = Math.max(-1, Math.min(1, x));
    this.gaze.y = Math.max(-1, Math.min(1, y));
  }
  update(
    dt: number,
    action: string,
    turn: number,
    speed: number,
    vertical: number,
  ) {
    const idle = action === "idle" && speed < 0.12;
    this.rest = idle ? (this.rest + dt) % 12 : 0;
    const r = this.rest;
    const alert =
      /^(charge|slash[1-4]|riser|chase|returnCut|wheelCut|heavy|plunge|plungeLand|plungePrep|dodge|hit)$/.test(
        action,
      );
    const air = action === "jump" || action === "air";
    const lift = action === "flight" || action === "glide";
    let x = 0,
      y = 0,
      smile = 0,
      curiosity = 0;
    if (idle) {
      // Fixate, glance up, settle, then let the mouth catch up to the eyes.
      if (r > 1.14 && r < 2.01) {
        x = 0.82;
        y = 0.36;
      }
      if (r > 1.25 && r < 2.3) curiosity = 0.38;
      if (r > 2.35 && r < 4.08) smile = 0.63;
      if (r > 5.8 && r < 6.45) {
        x = -0.83;
        y = -0.13;
      }
      if (r >= 6.45 && r < 7.02) {
        x = -0.53;
        y = 0.18;
      }
      if (r > 8.74 && r < 10.15) {
        x = -0.22;
        y = 0.6;
      }
      if (r > 8.94 && r < 10.24) smile = 0.4;
    } else if (!alert) {
      if (air) {
        y = Math.max(-0.64, Math.min(0.52, vertical * 0.09));
        curiosity = 0.52;
      }
      if (lift) {
        smile = 0.74;
        y = 0.2;
      }
      if (action === "fall" || action === "land" || action === "hard") y = -0.5;
    }
    // Lead turns, with shorter settling times for the eyes than the cheeks.
    const saccade = 1 - Math.exp(-dt * 27);
    const settle = 1 - Math.exp(-dt * (alert ? 14 : 7));
    this.look(
      this.gaze.x + (x + turn * 0.17 - this.gaze.x) * saccade,
      this.gaze.y + (y - this.gaze.y) * saccade,
    );
    this.gaze.z *= 1 - settle;
    this.gaze.w *= 1 - settle;
    const m = this.mood;
    m.x += (smile - m.x) * settle;
    m.y += (curiosity - m.y) * settle;
    m.z += ((alert ? 0.87 : 0) - m.z) * settle;
    m.w += (smile * 0.6 - m.w) * (1 - Math.exp(-dt * 4.8));
  }
}

// Facial coordinates are painted directly on the cheek, brow and lip
// surfaces, in design pixels. No additional mesh or render pass.
export const expressionPaint = /* glsl */ `
#ifdef USE_MAP
if(vMapUv.x>.122 && vMapUv.x<.13) discard;
if(vMapUv.x<.11 && vMapUv.y>.302 && vMapUv.y<.334){
  vec2 p = (vMapUv-vec2(.063,.324))/vec2(.00036,.000074);
  float x = abs(p.x);
  float smile = mood.x;
  float surprise = mood.y;
  float intent = mood.z;
  float joy = gaze.z;
  float wink = gaze.w;
  float aa = clamp(.7*fwidth(p.y),.45,3.);
  vec2 cheek = (vec2(x,p.y)-vec2(70.,18.-4.*smile))/vec2(29.,13.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.24,.30),mood.w*.34*exp(-dot(cheek,cheek)));
  // Lift the brow on the side of an inquisitive glance.
  float t = clamp((x-20.)/75.,0.,1.);
  float brow = -76.+5.*t-43.*t*(1.-t);
  brow+=intent*(18.-28.*t)-surprise*(11.-3.*t+4.*sign(p.x));
  brow-=smile*3.+wink*(p.x<0.?-8.:5.);
  float bw = 1.86*(1.-t*t)*smoothstep(0.,.1,t);
  float ink = 1.-smoothstep(-aa,aa,abs(p.y-brow)-bw);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.29,.18,.22),vec3(.12,.07,.11),intent),ink*min(1.,bw*2.));
  if(x<33. && p.y>25. && p.y<75.) {
    float w=16.5+6.*smile-8.*surprise-3.*intent;
    float u=min(1.,x/w);
    float roundness=sqrt(max(0.,1.-u*u));
    float arc=1.-u*u;
    float lip=50.+(-1.4-6.*smile+3.3*intent)*u*u;
    float gape=7.6*surprise*roundness+(11.5*joy+3.8*wink)*arc;
    float dy=p.y-lip;
    float top=-.91*gape-.8*arc*intent;
    float bottom=1.19*gape;
    float weight=(.67+1.05*pow(u,4.))*smoothstep(0.,.16,1.-u);
    float edge=max(top-dy,dy-bottom)-weight;
    float line=(1.-smoothstep(-aa,aa,edge))*smoothstep(0.,.07,1.-u);
    vec3 lipColor=mix(vec3(.72,.31,.28),vec3(.14,.032,.042),max(u*u,smile*.67+intent*.3));
    vec3 mouth=mix(vec3(.24,.035,.056),vec3(.98,.27,.29),smoothstep(.15*gape-1.,.15*gape+1.,dy-5.*u*u));
    float teeth=(1.-smoothstep(top+1.8,top+3.1,dy))*joy*arc;
    mouth=mix(mouth,vec3(1.,.91,.85),teeth);
    lipColor=mix(lipColor,mouth,smoothstep(.5,2.5,gape));
    diffuseColor.rgb=mix(diffuseColor.rgb,lipColor,line);
    float gloss=1.-smoothstep(.15,1.5,length(vec2(x*.21,dy-bottom-4.4)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.99,.96),gloss*.91);
  }
}
#endif
`;
