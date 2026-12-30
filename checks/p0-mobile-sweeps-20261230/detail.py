"""Additional counting on one reference-only run, excluded from production timings."""
def details(root,edit):
 paths=['src/world/'+s+'.ts' for s in ('sealed-cells','dock-sweep','solver-regions')]
 src={k:(root/k).read_text()for k in paths}
 c,d,g=src.values()
 c=edit(c,'    w.forEachRigidBody(b => {', '    const qp=globalThis.__wsSweep;qp.totalCells=cells.length;\n    w.forEachRigidBody(b => {')
 c=edit(c,'      const p=b.translation(), n=b.nextTranslation(), v=b.linvel();', '''      const stamp=performance.now();
      const p=b.translation(), n=b.nextTranslation(), v=b.linvel();
      qp.tTriple+=performance.now()-stamp;qp.normal++;qp.reads+=3;''')
 c=edit(c,'      const player58=guard?.observe(b,bound,p,n,speed,dt);','''      qp.allZero+=+(speed===0);qp.flat+=+(p.x===n.x&&p.y===n.y&&p.z===n.z);
      const tO=performance.now();
      const player58=guard?.observe(b,bound,p,n,speed,dt);
      const tR=performance.now();qp.observe+=tR-tO;''')
 c=edit(c,'      state.scans++;','      qp.region+=performance.now()-tR;state.scans++;')
 c=edit(c,'z-r>union.max[2] || Z+r<union.min[2]) {','z-r>union.max[2] || Z+r<union.min[2]) {qp.skipped++;')
 c=edit(c,'      const rr=r*r+1e-7;', '      const tD=performance.now();qp.ranges++;const rr=r*r+1e-7;')
 c=edit(c,'        if (cell.live) continue;', '        qp.vis++;if (cell.live) continue;qp.dist++;')
 c=edit(c,'        if (a*a+b*b+c*c<=rr) {','''        if(a*a>rr)qp.axMiss++;
        else if(a*a+b*b>rr)qp.ayMiss++;
        if (a*a+b*b+c*c<=rr) {qp.activations++;''')
 c=edit(c,'    });\n    if(retirement&&phys.body', '      qp.inner+=performance.now()-tD;\n    });\n    if(retirement&&phys.body')
 d=edit(d,'    const v=b.linvel(),speed=Math.hypot(v.x,v.y,v.z);', '''    const qp=globalThis.__wsSweep,tV=performance.now();
    const v=b.linvel();qp.tSingle+=performance.now()-tV;qp.reads++;
    const speed=Math.hypot(v.x,v.y,v.z);''')
 d=edit(d,'    regions?.sweep(bound,x,y,z,x,y,z,speed,dt);','''    qp.allZero+=+(speed===0);qp.fast++;const tR=performance.now();
    regions?.sweep(bound,x,y,z,x,y,z,speed,dt);
    const tO=performance.now();qp.region+=tO-tR;''')
 d=edit(d,'    stats.reused++;','    qp.observe+=performance.now()-tO;stats.reused++;')
 g=edit(g,'old[5]===C)return;', 'old[5]===C){globalThis.__wsSweep.hit++;return;}')
 g=edit(g,'      const now:Span=', '      globalThis.__wsSweep.span++;const now:Span=')
 return dict(zip(paths,[c,d,g]))
