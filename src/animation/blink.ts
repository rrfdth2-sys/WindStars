// Absolute simulation time, so sample rate and missed frames cannot leave
// the lids half closed. The first blink peaks near 2.19 s as in C03.
const starts = [2.075, 5.46, 10.1, 12.94, 17.82, 21.66];
const smooth = (p: number) => p * p * (3 - 2 * p);

export function blinkClosure(time: number) {
  const t = time % 24;
  for (let i = 0; i < starts.length; i++) {
    const age = t - starts[i];
    if (age < 0) break;
    if (age > 0.33) continue;
    const close = i % 2 ? 0.083 : 0.094;
    const release = close + 0.052;
    if (age < close) return smooth(age / close);
    if (age < release) return 1;
    const progress = (age - release) / (i % 2 ? 0.151 : 0.169);
    return progress >= 1 ? 0 : 1 - smooth(progress);
  }
  return 0;
}

// Coordinates match the two eye rows of tools/liyue/eyes.svg. Only the
// upper lash band travels. Sample the exposed iris at its original UV,
// then let the underlying curved face show through above and below it.
export const eyelids = /* glsl */ `
#ifdef USE_MAP
if (vMapUv.x > .15) {
  float x = vMapUv.x * 120.;
  float row = floor(vMapUv.y * 3.);
  float y = 450. + 231.*vMapUv.y - 77.*row;
  float side = 1.-2.*row;
  float wink = gaze.w*row;
  float cheerful = max(gaze.z,wink);
  float b = max(lidClosure, max(cheerful,mood.z*.29));
  float u = clamp((x-27.)/63., 0., 1.);
  float arch = 4.*u*(1.-u);
  float top = 492. - 2.*u - 18.*arch;
  float bottom = 493. - 3.*u + 26.*sqrt(arch);
  float seam = 496. - 2.*u + 10.5*arch;
  seam=mix(seam,500.-12.*arch,cheerful);
  float upper = mix(top, seam, b);
  float lower = mix(bottom, seam, b*b)-4.*mood.x*arch*(1.-b);
  // The outer corner follows the lid, but its flick stays above the seam.
  // Repaint only the eye opening. The third atlas strip contains the
  // free iris with its catchlights and no lash or surrounding skin.
  if (y>top && x>29. && x<88. && y<bottom) {
    vec2 pupil = vec2((x-56.)*side-7.6*gaze.x, y-493.+4.5*gaze.y);
    pupil *= 1.+.075*mood.y+.045*mood.z;
    vec2 irisUv = (vec2(56.,197.)+pupil)/vec2(120.,231.);
    vec4 iris=texture2D(map,irisUv);
    vec3 sclera=mix(vec3(.56,.5,.61), vec3(1.,.975,.965),smoothstep(0.,13.,y-top));
    float mask = smoothstep(0.,1.5,y-top)*smoothstep(0.,2.,bottom-y);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(sclera,iris.rgb,iris.a),mask);
  }
  if (b > 0. || mood.x>.001) {
  float wing = max(x-90.,0.);
  float dy = y - upper + wing*b*.25;
  float thickness = mix(1.,.49,b);
  float source = top + dy/thickness;
  vec2 lashUv = vec2(vMapUv.x,(clamp(source,451.,526.)-450.+77.*row)/231.);
  vec4 lash = texture2D(map,lashUv);
  float taper = smoothstep(26.,40.,x) * (1.-smoothstep(88.,104.,x));
  float contact = taper*(1.6+1.35*u);
  if (b > .78 && abs(dy+1.55) < contact*smoothstep(.78,.95,b)) {
    diffuseColor=vec4(.029,.011,.022,1.);
  } else if (dy <= 0. || x >= 89.) {
    // Never let a glint or a sliver of sclera travel with the lashes.
    if (source < 452. || source > 504.) discard;
    diffuseColor = lash;
    if (b > .01 && lash.b > .12 && lash.g > .06) discard;
    if (b > .78) {
      if (source < 460. || x > 103. || lash.r > .35) discard;
      diffuseColor.rgb = mix(lash.rgb,vec3(.029,.011,.022),smoothstep(.78,1.,b));
    }
    if (b > .55 && dy > 3.) discard;
  } else {
    if (y > lower || b >= 1. || x < 28.) discard;
    diffuseColor.rgb *= 1.-.22*b*(1.-smoothstep(0.,5.,dy));
  }
  }
}
#endif
`;
