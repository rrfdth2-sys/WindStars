"""Only disposable, isolated worlds. Preserve all original game callbacks and native observations."""
def once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
def case110(s,k,v):
 ticks={'stopEmpty':1141,'stopEast':1820,'stopWest':3490,'block':1141,'loadedBlock':1820,'gap':1141,'head':1141,'owner':1141,'cold':1141,'shape':1141,'shade':1141}
 target=ticks[k]
 # Only the observer changes its fault assertions once a deliberate failure starts.
 s=once(s,"assert(q.same&&q.receiver&&!q.donor&&q.shaft===null&&!q.travel.lastFault,'custody or receiver');",
    "assert(q.same&&q.receiver&&!q.donor&&q.shaft===null&&(!q.travel.lastFault||report.fault110),'custody or receiver');")
 s=once(s,"if(q.hold)assert(lane==='brake'&&q.hold==='user-stop',q.hold);","if(q.hold)assert(report.fault110&&q.phase==='hold'&&!q.door,q.hold);")
 # End the unmodified journey just before the requested probe.
 a=s.index("        stepUntil('empty call'" if target<1600 else "        stepUntil('east'" if target<2700 else "        click('return');stepUntil('return'")
 b=s.index("  checkpoint();reads.rawHash=",a)
 if k=='cold':
  s=once(s,"      click('passenger');tick(1);", """      const find110=[...native.physical].find(([h,t])=>t.id===affix110&&t.group==='steel'&&w.getCollider(h).halfExtents().y===Math.fround(.016));
      assert(find110);const original110=w.getCollider(find110[0]);
      const members110=[...native.physical].filter(([h,t])=>t.group==='steel'&&t.id===affix110).map(([h])=>w.getCollider(h)).filter(c=>Math.hypot(c.translation().x-original110.translation().x,c.translation().z-original110.translation().z)<.001);
      assert.equal(members110.length,3);for(const c of members110)c.setEnabled(false);
      click('passenger');tick(1);
      const miss110=unit110.evidence.motion83.surveyMiss;assert(miss110===1&&!unit110.evidence.support110?.warm);
      for(const c of members110)c.setEnabled(true);
      """)
  a=s.index("        stepUntil('empty call'")
  b=s.index("  checkpoint();reads.rawHash=",a)
 pre=("        click('return');\n" if target>=2700 else '')+f"        const mode110='{k}',target110={target};\n"
 body="""
        stepUntil('same edge',()=>report.ticks>=target110,1500);
        const here110=log105.at(-1),before110=q(),train110=scope.vehicles.passenger;
        assert(here110.station>=3.46&&here110.station<=4.32&&here110.edge==='platform.e1'&&before110.v>1);
        const records=report.fault110={mode:mode110,tick:report.ticks+1,speed:before110.v,beforeS:before110.s,phase:before110.phase,
          priorOmitted:here110.support?.omitted??0,seat:before110.seat.phase,door:before110.door,events:[]};
        const heads=[...native.physical].flatMap(([h,o])=>{
          if(o.id!==affix110||o.group!=='steel')return [];
          const c=w.getCollider(h);return c.halfExtents().y===Math.fround(.016)?[c]:[];
        });assert.equal(heads.length,44);
        // Locate an actual incoming wheel using the live mapped spline; never assign a vehicle pose.
        const next110=train110.at(before110.s+before110.v/60+3.38*train110.poseOrientation());
        const x=new V(...next110.position),tangent=new V(...next110.tangent),right110=tangent.cross(new V(0,1,0)).normalize();
        x.addScaledVector(right110,-.53);x.y+=.19;
        heads.sort((a,b)=>x.distanceTo(a.translation())-x.distanceTo(b.translation()));
        const top=heads[0],owner=native.physical.get(top.handle),last=here110.support?.groups??0;
        const centre=new V().copy(top.translation()),height=top.halfExtents().y;
        let remove;
        if(mode110.startsWith('stop'))click('stop');
        else if(mode110==='owner'){
          native.physical.set(top.handle,{...owner});
          remove=()=>native.physical.set(top.handle,owner);
        }else if(mode110==='gap'||mode110==='shape'||mode110==='head'){
          const d=top.halfExtents();
          if(mode110==='gap'||mode110==='head'){
            const members=[...native.physical].filter(([h,t])=>t.group==='steel'&&t.id===affix110).map(([h])=>w.getCollider(h)).filter(c=>Math.hypot(c.translation().x-centre.x,c.translation().z-centre.z)<.001);
            assert.equal(members.length,3);
            const disabled=mode110==='gap'?members:[top];
            for(const c of disabled)c.setEnabled(false);
            records.disabled=disabled.length;
            const saved=native.head;
            native.head=function(...a){
              const h=saved.apply(this,a);
              if(h&&h.name===affix110&&h.errorM>.016)records.lowerRead={errorM:h.errorM,normalY:h.normalY,bridged:h.bridged};
              return h;
            };
          }
          else top.setHalfExtents({x:d.x,y:d.y,z:.005});
          records.delta=mode110!=='shape'?+!top.isEnabled():top.halfExtents().z;
          records.distance=x.distanceTo(centre);
        }else if(mode110==='block'||mode110==='loadedBlock'||mode110==='shade'){
          const shadow=mode110==='shade';
          const box=shadow?R.ColliderDesc.cuboid(.04,.005,.05):R.ColliderDesc.cuboid(.10,.20,.11);
          const block=w.createCollider(box.setTranslation(centre.x,centre.y+height+(shadow?.017:.65),centre.z));
          assert(block.isEnabled()&&!block.isSensor()&&!native.physical.has(block.handle));
          records.extra=1;
          remove=()=>w.removeCollider(block,true);
        }
        const sense=()=>{
          const t=log105.at(-1),c=q(),o=c.travel.support110;
          records.events.push({n:report.ticks,phase:c.phase,v:c.v,s:c.s,hold:c.hold,arm:c.brake,fault:c.travel.lastFault,
            active:t.active,fallback:t.fallback,locked:c.lock,seat:c.seat.phase,door:c.door,station:t.station,heads:t.h110,
            support:o??null,reason:t.airBrake,live83:canvas.__p0Motion83().run,revoked83:canvas.__p0Motion83().revoked,
            command:perf.cmd?.kind??null,platform:perf.snapshot?.obstacle.platform??null});
          assert(!c.door&&c.receiver&&c.same&&!c.donor&&c.shaft===null);
          if(before110.seat.phase==='seated')assert(!c.seat.capsule&&c.seat.phase==='seated');
          assert((o?.groups??0)===last);
        };
        tick(1,6);sense();
        if(remove)remove();
        for(let i=0;i<6;i++){tick(1,6);sense()}
        const first=records.events[0],end=records.events.at(-1);
        if(mode110.startsWith('stop')||['block','loadedBlock','gap'].includes(mode110)){
          assert(first.phase==='hold'&&first.hold);
          assert(end.v===0&&end.phase==='hold'&&!end.door);
          assert(records.events.every(e=>Math.abs(e.s-before110.s)<1e-8));
          if(mode110.startsWith('stop'))assert.equal(first.hold,'user-stop');
          if(mode110==='gap')assert(first.fault==='unsupported-wheel'&&first.heads[5]>0);
        }else{
          assert(first.heads[0]>=12||first.heads[5]>0);
          if(mode110==='head')assert(records.lowerRead&&records.lowerRead.errorM<=.024&&!records.lowerRead.bridged);
          if(mode110==='cold')assert.equal(unit110.evidence.motion83.surveyMiss,1);
          if(mode110==='owner'&&here110.support)assert(first.support.revoked===1);
        }
        console.error('negative110',JSON.stringify([mode110,first,end]));
      }
    }
  }
"""
 s=s[:a]+pre+body+s[b:]
 s=once(s,"  assert(!q().door&&!q().fixed&&q().blocked===2&&phys.grounded&&!rail.busy());","  assert(!q().door&&q().receiver&&q().same&&report.fault110.events.length===7);")
 return s

