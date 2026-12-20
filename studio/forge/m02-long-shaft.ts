/** Versioned, opt-in long-shaft construction plan. This is not an installed
 * route grant and can never be hydrated from a save. Units are metres. */
const profiles = new WeakSet<object>();
export type LongShaftPlan = Readonly<{
 schema: "windstars.forge.m02-long-shaft.v1";
 scope: "isolated-lab-only";
 id: string;
 riseM: number;
 lowerY: number;
 gaugeM: 1.06;
 deckLengthM: number;
 deckWidthM: number;
 landingIds: readonly [string,string];
 landingYs: readonly [number,number];
 sections: readonly Readonly<{id:string;index:number;lowM:number;highM:number}>[];
}>;
function fail(tag:string):never { throw Error("M02 isolated shaft: "+tag); }
function finite(n:unknown,low:number,high:number):n is number {
 return typeof n==="number"&&Number.isFinite(n)&&n>=low&&n<=high;
}
const ident=(v:unknown):v is string=>typeof v==="string"&&/^[a-z][a-z0-9.-]{0,41}$/.test(v);

export function compileLongShaft(input:unknown):LongShaftPlan {
 if(!input||typeof input!=="object"||Array.isArray(input))return fail("PROFILE_FORMAT");
 const {schema,scope,id,riseM,lowerY,gaugeM,deckLengthM,deckWidthM,maxBayM,landingYs}=
 input as Record<string,unknown>;
 if(schema!=="windstars.forge.m02-long-shaft.v1"||scope!=="isolated-lab-only"||!ident(id))
   return fail("PROFILE_ID_OR_SCOPE");
 // Isolated lab envelope bounds, NOT default A or real-world admission.
 if(!finite(riseM,1.6,100)||!finite(lowerY,-512,512)||!finite(maxBayM,4,8)||
    gaugeM!==1.06||!finite(deckLengthM,5.55,6.0)||!finite(deckWidthM,2.5,2.7))
   return fail("PROFILE_DIMENSIONS");
 if(!Array.isArray(landingYs)||landingYs.length!==2||
    landingYs[0]!==lowerY||landingYs[1]!==lowerY+riseM)
   return fail("EXISTING_DRIVER_HAS_TWO_TERMINAL_LANDINGS");
 const count=Math.ceil(riseM/maxBayM);
 // Equal-height bays avoid a last unsupported sliver at a resource edge.
 const sections=Array.from({length:count},(_,index)=>Object.freeze({
  id:id+".bay."+String(index).padStart(2,"0"),index,lowM:riseM*index/count,highM:riseM*(index+1)/count
 }));
 const plan=Object.freeze({schema,scope,id,riseM,lowerY,gaugeM,deckLengthM,deckWidthM,
  landingIds:Object.freeze([id+".landing.low",id+".landing.high"] as const),
  landingYs:Object.freeze([lowerY,lowerY+riseM] as const),sections:Object.freeze(sections)});
 profiles.add(plan);
 return plan;
}

/** Verify the in-process Forge plan, not an arbitrary max-rise scalar. */
export function longShaftRise(shaft:LongShaftPlan|undefined, riseM:number):number {
 if(shaft===undefined)return 24;
 if(!profiles.has(shaft)||shaft.riseM!==riseM)return fail("UNVERIFIED_LAB_PLAN");
 return shaft.riseM;
}
