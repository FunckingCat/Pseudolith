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
  // Dusk is printed from dark to light: cliff, half-tone, haze, zenith,
  // afterglow, reflection, solar paper. All five distances share these inks.
  const colors = [
    '16132e 31204e 924361 413885 ff5845 ffa135 fff1a6',
    '081d2b 11405a 41798a 12678f eb6341 ffb84a fffad5',
    '20112b 542149 a53a53 ad2446 ff6536 ffd75b fffad1',
    '16132a 312659 764389 23105a f54172 ff9b5b fff4c1',
    '10282c 174344 628a75 149ca0 f89a44 ffd875 fffff0',
    '1c1536 393772 a06a9e 1552a1 ff7773 ffce75 fffbd2',
    '301523 682434 9b523a c13a24 ff8a23 ffe573 fff7c4',
    '0b1634 152e62 486aab 282881 e45059 ff9234 fff3b0'
  ][int(8)].split(' ').map(hex=>'#'+hex)
  const [paper,,,,foil,dye,ink]=colors
  const terrain=int(5), settlement=int(6), hand=int(7)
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
  return {version:35,rtl,colors,terrain,settlement,hand,vocabulary,paper,ink,dye,foil,pages}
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
        // The names of linked pages share a mark for each common role.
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
