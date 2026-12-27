      transform(src,id) {
        let s=src;
        const once=(a,b)=>{assert(s.includes(a)&&s.indexOf(a)===s.lastIndexOf(a),a);s=s.replace(a,()=>b)};
        if(id.endsWith('/src/physics.ts')){
          once('export class Physics {','globalThis.__r121=R;export class Physics {');return s;
        }
        if(id.endsWith('/cartography/m02-world-ride.ts')){
          once('  function tickTide(dt:number){','  if(highCall)globalThis.__ahead121=(s:number)=>railFrame(lane.at(s)).p; \n  function tickTide(dt:number){');return s;
        }
        if(!trace121)return;
        if(id.endsWith('/world/local-index.ts')){
          once('if(++changes>256)return false;', 'globalThis.__probe121?.move(c.handle,c===phys.capsule); if(++changes>256)return false;');
          once('if(invalid&&run83&&!revoked83){','globalThis.__probe121?.change(name,args[0],invalid); if(invalid&&run83&&!revoked83){');
          once('p.z!==Math.fround(args[3])) invalid=true;', 'p.z!==Math.fround(args[3])) {invalid=true;globalThis.__probe121?.pos(args[0]);}');
          once('const step=due;', 'const step=due;globalThis.__probe121?.request(step,invalid,age);');
          once('causes(invalid?"mutation":name);','globalThis.__probe121?.demand(name,invalid,!!box);causes(invalid?"mutation":name);');
          once('        return false;\n      }\n      return true;\n    }))return;', '        globalThis.__probe121?.hit(c.handle,c===phys.capsule);return false;\n      }\n      return true;\n    }))return;');
          return s;
        }
        if(id.endsWith('/world/sealed-cells.ts')){
          assert.equal(s.split('state.fullIndexes++;fullTree=true;').length,3);
          return s.replaceAll('state.fullIndexes++;fullTree=true;', 'state.fullIndexes++;fullTree=true;globalThis.__probe121?.build(state.fullIndexes);');
        }
      },
