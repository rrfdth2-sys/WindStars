// A real blocker is added after tick 25, without touching the player's phase or pose.
export const blockage=String.raw`
   tick(8);click('stand');tick(25);
   const moving=mark('still-rising');assert.equal(moving.i,3616);assert(moving.seat==='stand'&&!moving.cap);
   const [ax,ay,az]=q().stand,capsule=phys.capsule,seat=home.p;
   const start=localStorage.length,mut=()=>c.__p0LocalRead().why.mutation||0;
   const mutations=mut(),obs=w.createCollider(R.ColliderDesc.cuboid(.08,.10,.08).setTranslation(ax,ay+.86,az));
   const at={x:ax,y:ay+.86,z:az},rot=capsule.rotation();
   assert(obs.isEnabled()&&!obs.isSensor()&&!obs.parent()&&obs.intersectsShape(capsule.shape,at,rot));
   tick();const refused=mark('landing-blocked');
   assert(refused.i===3617&&!refused.cap&&refused.seat==='seated'&&refused.door&&refused.fixed&&refused.v===0);
   assert.deepEqual(refused.p,seat);assert(!names().includes('retract'));
   const checks=[report.detail.at(-1).ready];
   click('stand');tick();const rejected=mark('start-blocked');checks.push(report.detail.at(-1).ready);
   assert(rejected.seat==='seated'&&!rejected.cap&&rejected.door&&obs.isValid());
   for(const list of checks)assert(list.length===1&&!list[0].standingClear&&list[0].benchSupported&&list[0].standSupported&&list[0].torsoClear);
   w.removeCollider(obs,false);assert(!obs.isValid());tick();
   click('stand');tick(26);const walkAgain=mark('clear-to-walk');
   assert(walkAgain.cap&&walkAgain.cabin&&walkAgain.seat==='walk'&&walkAgain.ground&&capsule===phys.capsule);
   assert(start===localStorage.length&&mut()>mutations);
   assert(rows.slice(3591).every(x=>x.secure&&x.old===8&&x.active===106&&!x.reason&&x.brake==='brake'&&!x.v&&!x.hold&&x.fixed&&x.door));
   report.fault={mutations:mut()-mutations,fixtureHalfExtentsM:[.08,.1,.08],intersects:true,unchangedSeat:true,removed:!obs.isValid(),
      checks:checks.flat().map(({benchSupported,standSupported,standingClear,torsoClear})=>({benchSupported,standSupported,standingClear,torsoClear})),
      after:report.detail.at(-1).ready.map(({benchSupported,standSupported,standingClear,torsoClear})=>({benchSupported,standSupported,standingClear,torsoClear})),
      stages:marks.slice(-4).map(({i,name,buttons})=>{const {seat,cap,ground,cabin,door,fixed,brake,active,reason,parts,old,trees,solves}=rows[i-1];
        return {i,name,buttons,seat,cap,ground,cabin,door,fixed,brake,active,reason,parts,old,trees,solves}})};
   console.log('fault',JSON.stringify(report.fault));
`;
