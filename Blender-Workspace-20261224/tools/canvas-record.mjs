// Collect the real CanvasTexture commands without opening a browser.
// No pixel buffers or fake canvas images. Sign text and colors remain traceable.
export function recordCanvas(){
  if(globalThis.document)return;
  globalThis.document={createElement(type){
    if(type!=='canvas')throw Error('Only the offline canvas recorder is active: '+type);
    const canvas={width:300,height:150,wsCommands:[]};
    const ctx={canvas,createRadialGradient(...args){
      const stops=[];return {radial:args,stops,addColorStop:(t,c)=>stops.push([t,c])};
    }};
    for(const method of ['fillRect','strokeRect','fillText','strokeText','beginPath','moveTo','lineTo','arc','fill','stroke','closePath','clearRect']){
      ctx[method]=(...args)=>canvas.wsCommands.push({method,args,fill:ctx.fillStyle,stroke:ctx.strokeStyle,
        width:ctx.lineWidth,font:ctx.font,align:ctx.textAlign,baseline:ctx.textBaseline});
    }
    canvas.getContext=kind=>{if(kind!=='2d')throw Error('No GPU in authoring process');return ctx;};
    return canvas;
  }};
}
