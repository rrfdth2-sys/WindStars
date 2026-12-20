// Scoped on selected existing terrain tiles. The stock stone diffuse is a
// UV atlas; sample only its grey face interior, never the green island padding.
export const rockVertex = `
 attribute vec2 ravineLithology;
 varying vec2 vLithology;
`;
export const rockFragment = `
 varying vec2 vLithology;
 uniform sampler2D ravineStone;
 uniform float uRockDetail;
 // Mipmapped mirror within the rect: a continuous seam, with both patch size
 // and bedding offsets varying in world space. No second tile/material pack.
 vec2 lithoUV(vec2 a) { return vec2(0.065,0.192)+vec2(.077,.077)*(1.-abs(2.*fract(a)-1.)); }
`;
export const rockFinish = `
 float outcrop = vLithology.x * (1.-.54*smoothstep(.54,.89,N.y));
 if(outcrop>.004) {
   float distRock = length(cameraPosition-vLand);
   float weathering = smoothstep(.27,.70,dab.r*.77+pigment.g*.40);
   // Inclined beds vary in thickness and are interrupted by erosion joints.
   // The same strata continue through adjoining faces, not horizontal stripes
   // copied onto each cliff tile.
   vec2 along = vec2(.76*vLand.x+.45*vLand.z, vLand.y);
   float bow = .25*sin(vLand.x*.056+vLand.z*.067)+.17*sin(vLand.z*.16-vLand.x*.089);
   float zone = along.x*.155 + vLand.y*.079 + vLand.z*.053 +
                .14*sin(vLand.y*.57)+.26*(weathering-.5)+.36*sin(along.x*.17+vLand.z*.07+vLand.y*.12);
   float slab = floor(zone);
   // Slabs break up thin laminations into asymmetric, displaced segments.
   // Their offsets fade through crumbling joints instead of forming waves.
   float slip = fract(sin(slab*15.53+1.7)*417.53)-.5;
   float fold = vLand.y*.388 + vLand.x*.082 - vLand.z*.118 + bow +
                .45*slip + .36*(weathering-.53);
   float tier = floor(fold), f = fract(fold);
   float era = fract(11.8*sin(tier*7.9));
   float split = mix(era, fract(11.8*sin(tier*7.9+slab*.394)), .29);
   float ledgeWidth = .031 + .099*split;
   float seamBand = smoothstep(ledgeWidth*.56,ledgeWidth*1.55,f);
   float broken = smoothstep(.39,.69,weathering*.70+split*.31+.064*sin(zone*8.1+vLand.y*.53));
   float bed = mix(.86,seamBand,broken)*(1.-.22*smoothstep(.88,1.,f)*broken);
   float fault = min(fract(zone),1.-fract(zone));
   float torn = smoothstep(.42,.72, .71*weathering +
      .18*sin(tier*.97+slab*1.32)+.19*vLithology.y);
   float joint = (1.-smoothstep(.019,.087,fault))*broken*torn*(.31+.69*f);
   float rim = smoothstep(ledgeWidth*.75,ledgeWidth*1.19,f)*
              (1.-smoothstep(ledgeWidth*1.26,ledgeWidth*2.55,f))*broken;
   // Use the dominant face at the mobile tier. Both projections sample the
   // same stock rectangle; the higher tier can add one cross-grain octave.
   float strike=abs(N.x)>abs(N.z)?vLand.z+.13*vLand.x:vLand.x+.13*vLand.z;
   vec2 chipUV=vec2(.89*strike+.15*vLand.y,1.35*vLand.y-.18*strike)+
              vec2(.17*slip,.22*weathering);
   vec3 chips=texture2D(ravineStone,lithoUV(chipUV)).rgb;
   float grainStone = dot(chips,vec3(.29,.58,.13));
   if(uRockDetail>.5 && distRock<48.) {
     vec2 rotated = mat2(.8,-.6,.6,.8)*chipUV*2.4;
     vec3 lamina = texture2D(ravineStone,lithoUV(rotated+.37)).rgb;
     grainStone = mix(grainStone,dot(lamina,vec3(.32,.53,.15)),.31*(1.-smoothstep(28.,48.,distRock)));
   }
   float chipsShown = 1.-smoothstep(33.,101.,distRock);
   float micro = smoothstep(.049,.235,grainStone);
   // Rust/sandstone seams and cool exposed slate are desaturated: green
   // comes from the existing rooted habitat, not a mask on the rock wall.
   vec3 blueBed=vec3(.165,.21,.243);
   vec3 ironBed=vec3(.264,.191,.137);
   vec3 layered=mix(blueBed,ironBed, clamp(.047+split*.49+weathering*.39,0.,1.));
   float soil=clamp(vLithology.y*(.43+.49*weathering+.26*(1.-bed)),0.,.89);
   vec3 mud=mix(vec3(.123,.084,.056),vec3(.351,.251,.148),.18+.72*micro);
   vec3 lithic = mix(layered,mud,soil*.77);
   // Minute low-light pits and pale chips read as grain at handrail distance.
   // At distance their amplitude fades, leaving the actual silhouette and
   // the broad bed/fault structure, not moving shimmer.
   float fleck=smoothstep(.13,.22,grainStone) *
               smoothstep(.26,.61,pigment.g+.09*weathering);
   float shadow=min(.53,.26*(1.-bed)+.33*joint);
   float grit=mix(1.,(.64+.51*micro+.19*fleck),chipsShown);
   float facet=clamp(.73+.32*ray+.10*split+.18*weathering,.64,1.17);
   lithic *= grit * facet * (1.-shadow);
   lithic += vec3(.098,.085,.064)*rim*(.27+.33*weathering)*uLight;
   outgoingLight=mix(outgoingLight,lithic*(.31+.69*uLight)+outgoingLight*.22,min(.94,outcrop*.91));
 }
`;
