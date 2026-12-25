export const filename = id => id ? `p${id}.html` : 'index.html'

// Mulberry32. Each page and each layer restarts its own stream on every draw.
export function stream(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let n = Math.imul(seed ^ seed >>> 15, seed | 1)
    n ^= n + Math.imul(n ^ n >>> 7, n | 61)
    return ((n ^ n >>> 14) >>> 0) / 4294967296
  }
}

export function compose(phrase) {
  let key = 2166136261
  for (const byte of new TextEncoder().encode(phrase.normalize('NFC'))) key = Math.imul(key ^ byte, 16777619)
  const r = stream(key)
  const int = n => Math.floor(r()*n)
  // Flax, outline, binding, facing, and two supplementary wefts.
  const [paper,ink,dye,foil,light,dark]=[
    ['#e1cfac','#32192a','#ae2034','#eca639','#f8eaca','#173969'],
    ['#d8ceb6','#15243c','#143fa2','#e5562b','#fcf1d0','#148784'],
    ['#c5b495','#251917','#772036','#fc7343','#ffe8b9','#47502c'],
    ['#e5d7b4','#16353a','#006653','#ff9333','#fcf4da','#b22842'],
    ['#342237','#ffe4b9','#ffa235','#e34156','#faf0cb','#196e78'],
    ['#e8cfa3','#291725','#68104a','#d53729','#faecbd','#44788c'],
    ['#172f3d','#fff0cf','#ecb757','#27b0a1','#f9dec3','#bb3537'],
    ['#ce643c','#231c2d','#ffe296','#91c3c0','#fbecc7','#7f1a37'],
    ['#dcdbcb','#19201e','#68292c','#bbca59','#fff9ec','#164641']
  ][Math.floor(stream(key^0x33da)()*9)]
  const count=24+int(25)
  const {pages,vocabulary}=congress(count,stream(key^0x29da))
  const rtl=r()<.45
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    for(const entry of page.articles) {
      entry.paragraphs=2+Math.floor(grow()*3)
      entry.plate=entry.shared.length===1 || grow()<.56 || entry.subject===page.links[0]
    }
  }
  return {version:33,rtl,vocabulary,paper,ink,dye,foil,light,dark,pages}
}

// Two envoys can meet again under different terms. A mediator with no
// private audiences only meets envoys with full delegations.
function congress(count,r) {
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
        // Every crossing names both threads. Neighbours retain the shared
        // mark even when the weft emerges on the opposite face.
        for(const thread of pages[i].cast) {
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
