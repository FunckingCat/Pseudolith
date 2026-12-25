// Two envoys can meet again under different terms. A mediator with no
// private audiences only meets envoys with full delegations.
export function congress(count,r,roles) {
  for(let trial=0;trial<128;trial++) {
    const cast=[]
    let ambassador=0,next=1,thin=false
    while(cast.length<count) {
      const remaining=count-cast.length, end=remaining===3
      if(remaining<3)break
      const visitors=end || !ambassador ? 3 : thin || remaining===6 || (remaining>6 && r()<.49) ? 2 : 0
      thin=visitors===0
      if(visitors) {
        for(let i=0;i<visitors;i++) cast.push([ambassador,next])
        next++
      }
      if(!end) {
        cast.push([ambassador,next])
        ambassador=next++
      }
    }
    if(cast.length!==count)continue
    // Neighbouring embassies can exchange guests for one sitting.
    for(let i=1;i<count-3;i++) {
      if(cast[i-1][1]!==cast[i][1] || cast[i+2][1]!==cast[i+3][1] || r()<.44) continue
      const guest=cast[i][1]
      cast[i][1]=cast[i+2][1]
      cast[i+2][1]=guest
    }
    const offset=Math.floor(count*r())
    ;[cast[0],cast[offset]]=[cast[offset],cast[0]]
    const pages=cast.map((pair,id)=>{
      if(r()<.5) pair.reverse()
      const articles=[]
      for(const [subject,other] of cast.entries()) {
        if(subject===id)continue
        const shared=pair.filter(a=>other.includes(a))
        if(shared.length) articles.push({subject,shared})
      }
      return {cast:pair,articles,links:articles.map(a=>a.subject),use:Math.floor(7*r())}
    })
    if(pages.some(p=>p.links.length<3 || p.links.length>6)) continue
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (seen.has(next)) continue
      seen.add(next);dist[next]=dist[id]+1;pages[next].parent=id
    }
    const depth=Math.max(...dist)
    if(seen.size!==count || depth<9 || depth>16) continue
    const vocabulary=Array.from({length:64},(_,i)=>{
      const word=[i], n=(i<count ? 3 : 1)+Math.floor(r()*3)
      if(i<count) {
        // The names of linked pages share a mark for each common role.
        for(const thread of pages[i].cast.slice(0,roles)) {
          const mark=48+thread%16
          if(!word.includes(mark))word.push(mark)
        }
      }
      while (word.length<n) {
        const mark=Math.floor(r()*64)
        if (!word.includes(mark)) word.push(mark)
      }
      return word
    })
    return {pages,vocabulary}
  }
  throw Error('Could not cast the encounters')
}
