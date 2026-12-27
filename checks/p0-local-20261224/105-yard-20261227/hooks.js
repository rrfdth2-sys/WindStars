    {
      name:'yard105-readings',enforce:'pre',
      transform(s,id){
        const once=(a,b)=>{assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b)};
        if(id.endsWith('/cartography/m02-transfer-desk.ts')){
          once(' function snapshot(tick:number', ' globalThis.__yard105_host={native,world,vehicles,site,positions,sections83,d,R};\n function snapshot(tick:number');
          once('   const obstacle=Object.fromEntries','   const __pm=globalThis.__yard105_perf;__pm.scan=true;const __start=performance.now();\n   const obstacle=Object.fromEntries');
          once('   let shaft:Snapshot','   __pm.obstacle=performance.now()-__start;__pm.scan=false;\n   let shaft:Snapshot');
          once('   let h:Snapshot;', '   const __pm=globalThis.__yard105_perf;const __start=performance.now();let h:Snapshot;');
          once('   const cmd=d.step(h,tick);','   const cmd=d.step(h,tick);__pm.interlock=performance.now()-__start;__pm.snapshot=h;__pm.cmd=cmd;');
          if(s.includes('const district105=')){
            once('   const state105=d.state();','   const state105=d.state();');
            once('     const live=inspect(tick,old);','     __trace105.entered++;const live=inspect(tick,old);if(live)__trace105.pass++;');
            once('     const meshes:Mesh[]=[];', '     __trace105.six++;const meshes:Mesh[]=[];');
            once('    // Same six native', '    __trace105.reused++;\n    // Same six native');
            once(' const idle105=', ' const __trace105=globalThis.__trace105={entered:0,six:0,pass:0,reused:0};const idle105=');
          }
          return s;
        }
        if(id.endsWith('/world/sealed-cells.ts')){
          if(s.includes('__yard105Clear')){
            once('        return !!bounds&&armed', '        if(tick===50)console.error("gate",!!bounds,armed,fullTree,!dirty,state.fallback,state.steps===tick-1, original===query.intersectionWithShape,cells.filter(cell=>!pinned.has(cell)&&overlaps(cell,bounds)).length);return !!bounds&&armed');
          }
          once('      beforeStep();\n      const result=step.apply(this,args);',
            '      const __start=performance.now();beforeStep();const __s=performance.now();\n      const result=step.apply(this,args);const __p=globalThis.__yard105_perf;if(__p){__p.safety=__s-__start;__p.native=performance.now()-__s;}');
          return s;
        }
      }
    }
