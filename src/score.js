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
  const pen = r(), bend = r(), spread = r(), orbit = r()
  const hue = int(360), warm = r() < .5 ? -1 : 1
  const pigments = stream(key^0x49772)
  const color = (offset, saturation, light) => `hsl(${hue+offset*warm} ${saturation}% ${light}%)`
  const dark=pigments()<.53
  const paper=color(0,23+int(40),dark ? 4+int(8) : 85+int(11))
  const ink=color(12+int(52),13+int(33),dark ? 93+int(5) : 3+int(9))
  const dye=color(36+int(100),87,56)
  const foil=color(-76-int(114),77,54)
  const angle=r()*Math.PI*2
  const haze=color(6,61,46)
  const count=24+int(25)
  const {pages,vocabulary}=archive(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    page.axis=.26+.48*r()
    page.direction=grow()>.5 ? 1 : -1
    for (const article of page.articles) {
      article.paragraphs=2+Math.floor(grow()*3)
      article.inset=grow()<.34
      article.plate=article.shared || grow()<.26
    }
  }
  return {version:21,angle,rtl,stock,tone,haze,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

// A folio contains simultaneous exposures, not a numbered itinerary. Every
// negative belongs to an event. The same observer may cover several events;
// only a shared event or observer can give rise to a citation.
function archive(count,r) {
  const int=n=>Math.floor(r()*n)
  for(let trial=0;trial<128;trial++) {
    const n=Math.floor(count/(2+r()*.95)), loop=count>32 && r()<.84
    const rolls=Array.from({length:n},(_,i)=>[i*2,i*2+1])
    for (let id=2*n;id<count;id++) {
      const available=rolls.filter(g=>g.length<5)
      available[int(available.length)].push(id)
    }
    const pages=Array.from({length:count},()=>({links:[],observers:[]}))
    function cite(a,b) {
      pages[a].links.push(b);pages[b].links.push(a)
    }
    function witness(a,b) {
      const observer=int(2**32)
      pages[a].observers.push(observer);pages[b].observers.push(observer)
      cite(a,b)
    }
    for (const [j,roll] of rolls.entries()) {
      const event=int(2**32)
      for(const id of roll) {
        pages[id].event=event
        pages[id].view=int(2**32)
        pages[id].witness=roll[(roll.indexOf(id)+1)%roll.length]
        for(const second of roll) if (second>id) cite(id,second)
      }
      if (j+1<n || loop) {
        const next=rolls[(j+1)%n]
        witness(roll[0],next[1])
        if (count>31 && r()<.37) witness(roll[1],next[0])
      }
    }
    for(const [j,g] of rolls.entries()) for(const id of g) {
      while(pages[id].links.length<3) {
        const adjacent=[...(rolls[j-1]||[]),...(rolls[j+1]||[])]
        const pool=adjacent.filter(k=>!pages[id].links.includes(k) && pages[k].links.length<6)
        if(!pool.length) break
        witness(id,pool[int(pool.length)])
      }
    }
    // The opening negative can cite further accounts from the adjoining
    // roll. Keep the reciprocal credit on the second photographer's page.
    const credits=rolls[1].filter(i=>pages[i].links.length<6 && !pages[0].links.includes(i))
    const scope=3+int(4)
    while (credits.length && pages[0].links.length<scope) witness(0,credits.splice(int(credits.length),1)[0])
    if(pages.some(p=>p.links.length<3 || p.links.length>6)) continue
    // Navigation back to the catalogue is calculated from the completed
    // references; it never determines what gets photographed.
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (seen.has(next)) continue
      seen.add(next);dist[next]=dist[id]+1;pages[next].parent=id
    }
    const depth=Math.max(...dist)
    if(seen.size!==count || depth<9 || depth>16) continue
    const vocabulary=Array.from({length:64},(_,i)=>{
      const name=[i], source=pages[i]
      if(source) name.push(48+source.event%16)
      const length=source ? 3+int(3) : 1+int(5)
      while(name.length<length) {
        const token=48+int(16)
        if(!name.includes(token)) name.push(token)
      }
      return name
    })
    for (const page of pages) {
      page.use=page.view%7
      page.articles=page.links.map(subject=>({subject,shared:pages[subject].event===page.event}))
    }
    return {pages,vocabulary}
  }
  throw Error('Archive does not connect')
}
