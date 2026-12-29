 // isolated from all preceding directional actions
 if(config.profile.startsWith('q-')){
   trial('firstQ',[ev(5,'stick',2,'down'),ev(14,'stick',2,'move',45,303),...tap('Q'),ev(81,'stick',2,'up',45,303),ev(81,'stick',2,'lost',45,303)],600,8,config.profile==='q-split')
 } else
