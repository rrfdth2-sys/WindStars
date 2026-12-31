    const dialog=new UI()
    document.activeMenu=dialog
    Object.assign(dialog,{open:false,showModal(){this.open=true},close(){this.open=false;this.dispatchEvent(new Event('close'))}})
    const getChild=UI.prototype.querySelector
    UI.prototype.querySelector=function(k){
      if(k==='button:not(.station):not(#ws-land)')return this.children.find(b=>b.id&&b.id!=='ws-land'&&!b.children?.[0]?.children?.length)??null
      return getChild.call(this,k)
    }
    UI.prototype.insertBefore=function(c,ref){const n=this.children.indexOf(ref);if(n<0)this.append(c);else {c.parent=this;this.children.splice(n,0,c)}}
    UI.prototype.scrollIntoView=function(){}
    const ctx={copy,book,scene,zone,dialog,land,landmarks,art,saveModule,wayfinding,labels:[],
      route:(await mod('exploration/pilgrimage')).pilgrimage(world,book.data,game.p),
      layers:(await mod('core/protocol')).LAYERS,
      travel:await mod('perf-travel'),
      station:await mod('cartography/stations'),
      diveSites:(await mod('cartography/water/discovery')).diveSites,
      stopTracking:(await mod('cartography/atlas-directory')).stopTracking,
      pool:(await mod('cartography/water/map')).pool,
      prefix:'windstars.mirror-perf.127k.'+(await mod('core/u01-v2-copy')).copyPrefix}
