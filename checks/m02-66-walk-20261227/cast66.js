    const sweep=(from,u,shape,m)=>w.castShape(from,b.rotation(),u,shape,0,m,true,undefined,undefined,b,undefined,solid);
    const support=sweep(pt,down,b.shape,.5),ceiling=sweep(pt,up,b.shape,3.28);
    const chest=eye.clone().addScaledVector(up,.20),upper=new b.shape.constructor(.36,.30);
    const space=unit.map(u=>sweep(chest,u,upper,1)?.time_of_impact??1);
    record.cast66={down:support?.time_of_impact??null,support:support?sourceKind(support.collider):null,
      up:ceiling?.time_of_impact??3.28,space};
