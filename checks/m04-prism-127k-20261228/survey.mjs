for(const [x,z] of [[-111,-89.6],[-109.8,-87.1]]){
 assert(walk75('prism',x,z,false,.14,180))
 report.site.push(proof())
}
flush('out.local.json',report.site)
console.log('SHELF',JSON.stringify(report.site).slice(-780))
assert(!stuck75)
report.state='SURVEY'
