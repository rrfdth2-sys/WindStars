// The reference is for the isolated two-mass vertical relative mode only.
import {heaveDamper} from "./m2-native-rig.mjs";
import assert from "node:assert/strict";
const reference=(mass,hub,k)=>{
 const sprung=mass/4-hub;
 const invMass=1/hub+1/sprung;
 const c=heaveDamper(mass,hub,k);
 // Relative displacement x''+c*(1/m1+1/m2)*x'+k*(1/m1+1/m2)*x=0
 // has a double real root at this reference.
 const check=(c*invMass)**2/(4*k*invMass);
 assert(Math.abs(check-1)<1e-12);
 return c;
};
const c=reference(280,12,24000);
assert.equal(reference(280,12,96000),c*2);
assert(reference(280,8,24000)<c);
assert(reference(220,12,24000)<c);
const invalid=[[48,12,24000],[40,12,24000],[280,0,24000],[280,-1,24000],
 [NaN,12,24000],[280,Infinity,24000],[280,12,-1],[280,12,NaN],[280,12,0]];
for(const row of invalid)assert.throws(()=>heaveDamper(...row),/M2_INVALID_QUARTER_CAR/);
console.log(JSON.stringify({scope:"arithmetic only",c,relativeModes:4,invalidRejected:invalid.length}));
