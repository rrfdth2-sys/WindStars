import type {createRailCart} from "./rail-cart";

type Direction=-1|0|1;
type Cart=ReturnType<typeof createRailCart>;
export const reversalDwellSeconds=.15;

// Only edge-triggered pointer/keyboard ownership. Lifting one of two conflicting
// touches must never silently turn the other into an acceleration gesture.
export function holdIntent(){
  const down=new Map<string,-1|1>();
  let conflicted=false;
  return {
    press(id:string,sign:-1|1){
      if(down.has(id))return;
      down.set(id,sign);
      if(down.size>1)conflicted=true;
    },
    release(id:string){down.delete(id);if(!down.size)conflicted=false;},
    clear(){down.clear();conflicted=false;},
    sign():Direction{return conflicted?0:(down.values().next().value??0);},
    conflict:()=>conflicted,
  };
}

// Requests the existing command port and never writes arc length or velocity.
export function createHoldDriver(cart:Cart, retreat?:(v:ReturnType<Cart["view"]>, sign:-1|1)=>boolean,guardedForwardRestart?:(v:ReturnType<Cart["view"]>)=>boolean){
  let dwell=0,parking=false,staged:Direction=0,obstacleLock=false;
  let label:"COAST"|"DRIVE"|"REVERSAL_BRAKE"|"DWELL"|"PARK"|"SAFETY"="PARK";
  return {
    park(){
      parking=true;dwell=0;staged=0;obstacleLock=false;cart.input("brake");
    },
    apply(sign:Direction, dt:number){
      const v=cart.view();
      if(v.blockedBy&&v.v===0&&sign){
        // A dedicated guarded fixture may permit the opposite command away
        // from its exact terminal buffer; a real host re-query still owns
        // clearance. Default obstacles require the unchanged hard stop.
        if(sign!==v.direction&&retreat?.(v,sign)||sign===1&&v.direction===1&&guardedForwardRestart?.(v))obstacleLock=false;
        else obstacleLock=true;
      }
      if(!sign)obstacleLock=false;
      if(v.reason==="QUERY_FAULT"||obstacleLock){
        dwell=0;staged=0;label="SAFETY";cart.input("brake");return;
      }
      if(parking){
        dwell=0;cart.input("brake");label="PARK";
        if(v.v===0)parking=false;
        return;
      }
      if(!sign){
        dwell=0;staged=0;
        const atRest=v.v===0;
        cart.input(atRest?"brake":"coast");label=atRest?"PARK":"COAST";
        return;
      }
      if(sign!==staged){dwell=0;staged=sign;}
      if(sign!==v.direction){
        cart.input("brake");
        if(v.v!==0){dwell=0;label="REVERSAL_BRAKE";return;}
        dwell+=dt;label="DWELL";
        if(dwell+1e-9<reversalDwellSeconds||!cart.input("reverse"))return;
      }
      dwell=0;
      cart.input("power");label="DRIVE";
    },
    view:()=>({label,dwell}),
  };
}
