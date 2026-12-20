import { echoRockFinish } from "../cartography/echo-rock-finish";
import { cellAt } from "../cartography/cells";
import { studies } from "../cartography/active";
import { walkingBand } from "../cartography/geology";
import { buildWest } from "../cartography/west-cuts";
import { mountRock } from "../cartography/rock-finish";
import { applyWestRim, revealWestCeiling, westFinish, westPhase } from "../cartography/west-rim";
import { regionalFinish } from "../cartography/regional-finish";
import { hostWestSegments,sculptWest,westCap as cap } from "../cartography/west-sweep";
import { mountWestDetail } from "../cartography/west-detail";
import { mountDryNook } from "../cartography/dry-nooks";
import { ApprovedAssetPool } from "../resources/e10b-loader";
import { clearWestApproachView } from "../cartography/regional-portal-view";
import { hillGate, streamBed, spring } from "./spring";
import * as T from "three";
import { V, group, mesh, glow, cyl } from "../art";
import { bodyById } from "../cartography/water/catalog";
import { pool } from "../cartography/water/map";
import { mineX, poolY, sections, depthRegion } from "./strata";
import type { Physics } from "../physics";

// Longitudinal section extruded into one continuous, two-sided mine shell.
// The opening begins *after* the S2 flower path. Units are metres.
export function caverns(scene: T.Scene, phys: Physics, collection: T.Group) {
  const root = group(scene, mineX, 0, 0);
  const approved = studies[0]?.caveStudy;
  // West reuses the original standalone profile. The merged study's eastern
  // bed/fitting namespace must not be baked into (or shade) its separate shell.
  const westSeed=approved?.westSeed??approved?.seed;
  const westPlan=approved?.west?.length
    ? {...approved,seed:westSeed!,beds:[],keep:[],fittings:[],regional:undefined}
    : undefined;
  const west=westPlan?buildWest(westPlan):undefined;
  const sweep=westPlan?.westBands?sculptWest(westPlan.westBands,westPlan.seed):undefined;
  const pos: number[] = [],
    idx: number[] = [],
    tones: number[] = [], marks:number[]=[];
  const panel = (corners: number[][], color: number, finish?:number[][]) => {
    const i = pos.length / 3;
    const tint=new T.Color(color).toArray();
    corners.forEach((point,i)=>{
      pos.push(...point);
      tones.push(...tint);
      if(sweep)marks.push(...(finish?.[i]??[0,0,0]));
    });
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  for(const span of hostWestSegments){
    const {a,b,h,k,w,v,H,K}=span;
    const coarse=sweep?.hits(a,b);
    if (a === 79) streamBed(panel);
    else
      panel(
        [
          [-w, h, -a],
          [w, h, -a],
          [v, k, -b],
          [-v, k, -b],
        ],
        a >= 142 ? 0x37778a : 0x697593,
      );
    for (const s of [-1, 1]) {
      const corners = [
        [s * w, h, -a],
        [s * v, k, -b],
        [s * v, K, -b],
        [s * w, H, -a],
      ];
      if (s === 1 && w === 10 && v === 10 && (a === 79 || a === 189)) {
        for (let d = a; d < b; d++) {
          const cell = cellAt(mineX + w, -d - 0.5);
          const sill = cell ? h + cell.height : h;
          panel(
            [
              [w, sill, -d],
              [w, sill, -d - 1],
              [w, K, -d - 1],
              [w, H, -d],
            ],
            0x2d4063,
          );
        }
      } else if(coarse) {
        for(const {p,mark} of sweep!.side(span,s))panel(p,0x2d4063,mark);
      } else if (west?.trim.has(a)) {
        const cuts = west.trim.get(a)!;
        const edge = (d: number, y: number) => [
          s * (w + (v - w) * ((d - a) / (b - a))), y, -d,
        ];
        const face = (pts: number[][]) => panel(s === 1 ? pts : pts.reverse(), 0x2d4063);
        // This window is on a checked horizontal, closed and dry span.
        // Keep the ENTIRE original lower panel and old floor in the old
        // collider, including the parts nowhere near sampled feet.
        face([edge(a,h),edge(b,k),edge(b,k+walkingBand),edge(a,h+walkingBand)]);
        let from:number=a;
        for (const to of [...cuts.flatMap((cut)=>[cut.from,cut.to]),b]) {
          const hollow = cuts.some((cut)=>cut.from === from);
          if (!hollow && to > from) face([edge(from,h+walkingBand),edge(to,k+walkingBand),edge(to,K),edge(from,H)]);
          from=to;
        }
      } else panel(s === 1 ? corners : corners.reverse(), 0x2d4063);
    }
    if (a >= 56&&coarse){
      for(const {p,mark} of sweep!.highFloor(span))panel(p,0x25284b,mark);
    } else if (a >= 56)
      panel(
        [
          [-w, H, -a],
          [-v, K, -b],
          [v, K, -b],
          [w, H, -a],
        ],
        0x25284b,
      );
  }
  panel(
    [
      [-3, 5.6, -56],
      [3, 5.6, -56],
      [3, 8.3, -56],
      [-3, 8.3, -56],
    ],
    0x475772,
  );
  panel(
    [
      [-10, -26, -206],
      [10, -26, -206],
      [10, -15, -206],
      [-10, -15, -206],
    ],
    0x30406a,
  );
  phys.shell(pos, idx, mineX);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(tones, 3));
  if(sweep)geometry.setAttribute("survey",new T.Float32BufferAttribute(marks,3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  const clock = { value: 0 };
  const stone = mineStone(clock, mineX, approved?.westRim ? westSeed : undefined,!!sweep);
  const shell=mesh(root, geometry, stone);
  if(sweep)shell.userData.westSweep=sweep.stats();
  if (west && westPlan) mountRock(scene,phys,west.packet,westPlan,"network/west-study");
  hillGate(root, phys);
  spring(root, phys);
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    solid = false,
  ) => {
    const m = mesh(root, new T.BoxGeometry(w, h, d), c, x, y, z);
    if (solid) phys.box(x + mineX, y, z, w, h, d);
    return m;
  };
  const gold = 0xeeb966,
    brass = 0x9c6849,
    slate = 0x364269;
  const lamp = new T.MeshBasicMaterial({ color: 0xffd793 });
  const neon = new T.MeshBasicMaterial({ color: 0x91fbff });
  function arch(d: number, y: number, w: number, h: number, wood = false) {
    for (const s of [-1, 1]) {
      const x = s * w;
      block(x, y + h / 2, -d, 0.45, h, 0.62, wood ? 0x704239 : slate, true);
      for (const t of [0.12, 0.45, h - 0.5, h - 0.15])
        block(x, y + t, -d, 0.63, 0.14, 0.8, wood ? brass : gold);
      block(
        x - s * 0.47,
        y + h - 0.72,
        -d,
        0.16,
        1.75,
        0.3,
        wood ? brass : gold,
      ).rotation.z = s * -0.78;
      cyl(
        root,
        wood ? lamp : neon,
        x - s * 0.36,
        y + 2.18,
        -d,
        0.11,
        0.12,
        0.56,
        8,
      );
      glow(
        root,
        x - s * 0.36,
        y + 2.18,
        -d,
        2,
        wood ? 0xffa450 : 0x60fcff,
        0.78,
      );
    }
    block(
      0,
      y + h,
      -d,
      w * 2 + 0.76,
      0.39,
      0.79,
      wood ? 0x633938 : slate,
      true,
    );
    block(0, y + h + 0.22, -d, w * 2 + 0.85, 0.075, 0.84, gold);
  }
  // Braced adit, sleepers and twin copper rails conform to the walking grade.
  for (let d = 39; d < 74; d += 5)
    arch(d, 8.3 - (d - 38) * 0.5, 2.56, 4.27, true);
  for (let d = 38.5; d < 74; d += 1)
    block(0, 8.3 - (d - 38) * 0.5, -d, 1.86, 0.066, 0.21, 0x674942).rotation.x =
      -Math.atan(0.5);
  for (const s of [-1, 1])
    block(
      0.61 * s,
      -0.637,
      -56,
      0.07,
      0.073,
      Math.hypot(36, 18),
      0xcc9066,
    ).rotation.x = -Math.atan(0.5);
  arch(81, -9.7, 4.2, 7);
  arch(99, -9.7, 4.2, 7);
  for (let d = 110; d < 142; d += 8)
    arch(d, -9.7 - ((d - 108) * 16.3) / 34, 3.51, 5.35);
  arch(146, -26, 3.4, 6);
  arch(194, -26, 4.2, 7);
  // Stone curtain closes the entire width above the submerged passage.
  block(0, -22.15, -168, 20, 14.7, 2.4, slate, true);
  for (const side of [-1, 1]) {
    block(0, -29.44, -168 + side * 1.23, 19.9, 0.085, 0.08, gold);
    for (let i = -3; i <= 3; i++) {
      const ring = mesh(
        root,
        new T.TorusGeometry(0.45, 0.04, 5, 32),
        neon,
        i * 2.5,
        -28,
        -168 + side * 1.26,
      );
      ring.scale.y = 1.4;
      block(i * 2.5, -28, -168 + side * 1.29, 0.07, 0.8, 0.08, gold);
    }
  }
  // Use a centered, unit-height copy of the same survey rocks in the cut faces.
  const stoneModel = collection.getObjectByName("Rock_Medium_1") as T.Mesh<
    T.BufferGeometry,
    T.MeshStandardMaterial
  >;
  const rock = stoneModel.geometry.clone().center();
  rock.scale(0.61, 0.87, 0.65);

  // The host boulders remain the same instanced approved model with the
  // same matrices and no new collider. A cloned material cannot repaint
  // vegetation, railings, the underwater scene or another art-only exit.
  const outcropMat = approved?.westRim ? stoneModel.material.clone() : stoneModel.material;
  if (approved?.westRim) {
    applyWestRim(outcropMat,westSeed!,false);
    revealWestCeiling(scene);
    if(approved.westBands)clearWestApproachView(scene,approved.westBands);
  }
  const outcrop = new T.InstancedMesh(rock, outcropMat, 2 * 85 * 3);
  const chunk = new T.Object3D();
  let index = 0;
  root.add(outcrop);
  outcrop.receiveShadow = true;
  const gem = new T.OctahedronGeometry(1);
  const palette = [0x5edbff, 0xa688ff, 0x69fada];
  const crystals = palette.map(
    (c) =>
      new T.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 0.32,
        roughness: 0.32,
        flatShading: true,
      }),
  );
  function garden(x: number, y: number, d: number, size: number, i: number) {
    const cluster = group(root, x, y, -d);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4 + i;
      const blade = mesh(
        cluster,
        gem,
        crystals[(j + i) % 3],
        Math.sin(a) * 0.58 * size,
        (j === 0 ? 1.23 : 0.58) * size,
        Math.cos(a) * size * 0.53,
      );
      blade.scale.set(
        0.28 * size,
        (j === 0 ? 1.93 : 0.9 + 0.3 * Math.sin(j)) * size,
        0.24 * size,
      );
      blade.rotation.z = 0.41 * Math.sin(a);
      blade.rotation.x = 0.42 * Math.cos(a);
    }
    glow(cluster, 0, 1.2 * size, 0, size * 3, palette[i % 3], 0.64);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 85; i++) {
      const d = 39 + 1.96 * i;
      const j = sections.findIndex(([b]) => b >= d);
      const [a, h, w] = sections[j - 1],
        [b, k, v] = sections[j],
        u = (d - a) / (b - a);
      const x = s * (w + (v - w) * u),
        y = h + (k - h) * u;
      if (s === 1 && [d - 2, d, d + 2].some((t) => cellAt(-134, -t))) continue;
      for (let n = 0; n < 3; n++) {
        const h2 = d < 55 ? 8.3 : cap(b);
        const m = chunk;
        m.position.set(x + s * 0.6, y + (h2 - y) * (0.15 + 0.33 * n), -d);
        m.scale.set(1.02 + 0.32 * Math.sin(i * 17 + n), (h2 - y) * 0.28, 1.85);
        m.rotation.y = i * 1.7;
        m.updateMatrix();
        outcrop.setMatrixAt(index, m.matrix);
        outcrop.setColorAt(
          index++,
          new T.Color([0x5978a4, 0x8685ae, 0x7288b0, 0x637eaa][(i + n) % 4]),
        );
      }
      if (i % 3 === 0)
        garden(
          x * 0.76,
          y,
          d,
          Math.min(2.25, Math.abs(x) * (0.16 + 0.06 * Math.sin(i))),
          i + Number(s > 0),
        );
    }
  outcrop.count = index;
  for (const [d, y] of [
    [91, -9.7],
    [200, -26],
  ]) {
    for (const r of [2.5, 2.8, 4.4]) {
      // End the outer inlay on the east bank. The complete ring would
      // otherwise float across the new channel in front of the bridge.
      const gap = d === 91 && r > 4 ? 1.03 : 0;
      mesh(
        root,
        new T.TorusGeometry(r, 0.056, 6, 80, 2 * (Math.PI - gap)).rotateZ(
          gap - Math.PI,
        ),
        gold,
        0,
        y + 0.06,
        -d,
      ).rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 8; i++) {
      const x = Math.cos(i * 0.785 + 0.393) * 6,
        z = Math.sin(i * 0.785 + 0.393) * 6 - d,
        H = 3 + ((i * 13) % 5);
      cyl(root, slate, x, y + H / 2, z, 0.43, 0.62, H, 10);
      cyl(root, gold, x, y + H - 0.24, z, 0.49, 0.49, 0.14, 10);
      if (d === 91) {
        for (const [h, r] of [
          [0.14, 0.68],
          [0.33, 0.64],
          [H - 0.53, 0.51],
        ]) {
          cyl(root, 0x465578, x, y + h, z, r, r + 0.028, 0.18, 10);
          cyl(root, gold, x, y + h + 0.09, z, r + 0.014, r + 0.014, 0.036, 10);
        }
        for (let j = 0; j < 5; j++) {
          const a = j * Math.PI * 0.4;
          const crest = mesh(
            root,
            gem,
            neon,
            x + Math.sin(a) * 0.57,
            y + 1.15,
            z + Math.cos(a) * 0.57,
          );
          crest.scale.set(0.076, 0.28, 0.076);
        }
      }
      phys.disc(mineX + x, y + H / 2, z, 0.52, H / 2);
    }
  }
  garden(0, -26, 204, 2.4, 8);
  // A lunar astrolabe crowns the spring at the end of the flooded passage.
  const moon = group(root, 0, -20.25, -204.8);
  for (const r of [2.32, 2.55, 2.99])
    mesh(moon, new T.TorusGeometry(r, 0.045, 6, 72), r === 2.55 ? neon : gold);
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * i) / 8;
    const tip = mesh(
      moon,
      gem,
      i % 4 ? gold : neon,
      Math.sin(a) * 2.74,
      Math.cos(a) * 2.74,
      0,
    );
    tip.scale.set(0.11, i % 4 ? 0.21 : 0.69, 0.16);
    tip.rotation.z = -a;
  }
  mesh(
    moon,
    new T.TorusGeometry(1.27, 0.105, 8, 64, Math.PI * 1.58),
    neon,
  ).rotation.z = 0.66;
  glow(moon, 0, 0, 0, 5.7, 0x7edbff, 0.85);
  const veil = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { clock },
    vertexShader: `varying vec3 pt;void main(){pt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 pt;uniform float clock;
 void main(){float w=sin(pt.y*7.+sin(pt.x*2.+clock)*1.6+clock)+sin(pt.x*4.-clock);
 float crest=smoothstep(1.55,2.,w);float rim=smoothstep(17.4,19.,abs(pt.y)+.12*w);
 gl_FragColor=vec4(mix(vec3(.04,.48,.62),vec3(.62,1.,1.),.5*crest+rim),.56+.2*crest+.2*rim);}`,
  });
  const pond = bodyById("night-pool"),
    [a, , b] = pond.points;
  mesh(
    root,
    new T.PlaneGeometry(pond.width, Math.abs(a[2] - b[2])),
    veil,
    0,
    poolY,
    (a[2] + b[2]) / 2,
  ).rotation.x = -Math.PI / 2;
  const bubbles = new Float32Array(180 * 3);
  const spray = new T.BufferGeometry();
  spray.setAttribute("position", new T.BufferAttribute(bubbles, 3));
  const motes = new T.Points(
    spray,
    new T.PointsMaterial({
      color: 0x9ffbff,
      size: 0.06,
      transparent: true,
      opacity: 0.72,
    }),
  );
  motes.frustumCulled = false;
  root.add(motes);
  const key = new T.PointLight(0x91eaff, 0, 13, 1.6);
  scene.add(key);
  const updates:((camera:T.Camera)=>void)[]=[];
  const assetPool=approved?.westDress||approved?.dryNooks?.length? new ApprovedAssetPool():undefined;
  const tasks:Promise<void>[]=[];
  if(approved?.westDress)
    tasks.push(mountWestDetail(root,phys,approved.westDress,assetPool).then(r=>{updates.push(r.update);}));
  for(const mount of approved?.extraWestLamps??[])
    tasks.push(mountWestDetail(root,phys,mount,assetPool,"/g05").then(r=>{updates.push(r.update);}));
  for(const nook of approved?.dryNooks??[])
    tasks.push(mountDryNook(root,phys,assetPool!,nook).then(r=>{updates.push(r);}));
  const artsReady=tasks.length?Promise.all(tasks):undefined;
  const update=(t: number, p: T.Vector3, camera: T.Camera) => {
    for(const follow of updates)follow(camera);
    clock.value = t;
    const submerged = !!pool(camera.position);
    const inside = !!depthRegion(p);
    const fog = scene.fog as T.FogExp2;
    key.intensity = inside ? (submerged ? 21 : 10) : 0;
    key.position.copy(p).add(new V(0, 2.8, 0));
    if (inside) {
      // diveOptics applies the continuous waterline transition afterwards.
      fog.color.set(0x374372);
      fog.density = 0.037;
    }
    for (let i = 0; i < 180; i++)
      spray.attributes.position.setXYZ(
        i,
        8 * Math.sin(i * 3.43 + t * 0.1),
        -33 + ((i * 1.17 + t * 0.6) % 6),
        -151 - ((i * 1.67) % 34),
      );
    spray.attributes.position.needsUpdate = true;
  };
  return Object.assign(update,{artsReady});
}

// Both old and newly cut galleries use the same vein, caustic and fog response.

export function mineStone(clock: { value: number }, originX = 0, rimSeed?: number, survey=false, tide=false, echoSurfaceY?: number) {
  const rim = rimSeed !== undefined, echo=echoSurfaceY!==undefined;
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,

    uniforms: {
      clock, originX: { value: originX },
      ...(echo ? { echoSurfaceY:{value:echoSurfaceY} } : {}),
      ...(rim ? { westRimPhase: { value: westPhase(rimSeed!) } } : {}),
    },
    vertexShader: `varying vec3 at,tint;
   ${survey?"attribute vec3 survey; varying vec3 surveyMark;":""}
   ${tide?"attribute float tidePatina, mineTread; varying float tidalMark, tread;":""}
   ${echo?"attribute float echoFace; varying float echoMark;":""}
   void main(){at=position;tint=color;${echo?"echoMark=echoFace;":""}${tide?"tidalMark=tidePatina; tread=mineTread;":""}${survey?"surveyMark=survey;":""}gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 at,tint;uniform float clock,originX;
   ${echo?`varying float echoMark; uniform float echoSurfaceY; ${echoRockFinish}`:""}
   ${rim ? westFinish : ""}
   ${survey ? regionalFinish : ""}
   ${tide?"varying float tidalMark, tread;":""}
   void main(){
    vec3 n=normalize(cross(dFdx(at),dFdy(at)));
    float veins=sin(at.y*3.+sin(at.z*.7)+cos(at.x*.9)+.45*sin(at.z*2.5+at.x));
    float glow=.5+.5*sin(.7*at.z+at.x*.7+sin(at.z*1.13-at.x*1.43));
    vec3 col=tint*(.46+.28*glow+.27*smoothstep(.28,.4,veins));
    col+=vec3(.025,.18,.22)*pow(glow,4.)*smoothstep(2.,7.,abs(at.x));
    float channel=abs(at.x+5.4-1.32*sin((-at.z-81.)*.29));
    float springGlow=exp(-channel*.44)*smoothstep(78.,82.,-at.z)*(1.-smoothstep(100.,104.,-at.z));
    col+=vec3(.007,.23,.33)*springGlow*(.82+.18*sin(at.z*3.+at.x*2.+clock));
    col*=.75+.25*smoothstep(.1,.6,abs(veins));
    float water=1.-smoothstep(-28.,-26.9,at.y);
    float caustic=abs(sin(at.x*3.+sin(at.z*2.+clock))+sin(at.z*3.7+cos(at.x+clock*.8)+at.y));

    col+=water*vec3(.04,.43,.53)*pow(1.-min(1.,caustic),7.);
    ${rim ? "col=westRimFinish(col,at+vec3(originX,0.,0.),1.0);" : ""}
    ${survey ? `col=stoneSurvey(col,at,surveyMark.x,surveyMark.y,surveyMark.z,${tide?"tidalMark":"0."});` : ""}
    ${tide ? `if (tread > .5) {
      float along=min(abs(at.x+106.1),abs(at.z+160.3)+(1.-smoothstep(-108.,-106.,at.x))*8.);
      float grain=fract(at.x*.72+at.z*.94+.09*veins+.04*glow);
      float inset=(1.-smoothstep(.48,1.45,along))*(.8+.2*smoothstep(.06,.15,grain));
      col=mix(col,vec3(.175,.137,.094)*(.86+.19*glow)-.018*abs(veins),.52*inset);
    }` : ""}
    ${echo?"col=echoErodedFace(col,at,n,echoSurfaceY,echoMark);":""}
    float haze=1.-exp(-.019*length(cameraPosition-(at+vec3(originX,0.,0.))));
    gl_FragColor=vec4(mix(col,vec3(.035,.074,.16),haze),1.);
    #include <colorspace_fragment>
   }`,
  });
  if(rim) material.userData.westRim = true;
  return material;
}
