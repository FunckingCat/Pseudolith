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
  const paper=color(0,35+int(35),3+int(8)), ink=color(26,35,94)
  const dye=color(15+int(80),97,62+int(17))
  const foil=color(-60-int(137),92,54+int(17))
  const count=24+int(25)
  const {pages,vocabulary}=tides(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    for(const entry of page.articles) {
      entry.paragraphs=2+Math.floor(grow()*3)
      entry.plate=entry.overlap>1.17 || entry.subject===page.links[0]
    }
  }
  return {version:25,rtl,stock,tone,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

// A journal entry records one visit to a shared pool of light. Two
// observations can cite one another exactly when their visits overlap.
function tides(count,r) {
  const int=n=>Math.floor(r()*n)
  for(let trial=0;trial<128;trial++) {
    const pages=Array.from({length:count},(_,i)=>{
      const arrive=i+(r()-.5)*.8, depart=arrive+1.9+r()*1.34
      return {arrive,depart,links:[]}
    })
    pages[0].depart=Math.max(pages[0].depart,pages[3].arrive+.1)
    for (const p of pages.slice(-4,-1)) p.depart=Math.max(p.depart,pages.at(-1).arrive+.1)
    const root=int(count)
    ;[pages[0],pages[root]]=[pages[root],pages[0]]
    for(const [id,p] of pages.entries()) {
      p.articles=[]
      for(const [subject,other] of pages.entries()) {
        if(subject===id) continue
        const overlap=Math.min(p.depart,other.depart)-Math.max(p.arrive,other.arrive)
        if(overlap<=0) continue
        p.links.push(subject)
        p.articles.push({subject,overlap})
      }
      p.use=Math.min(6,Math.floor((p.depart-p.arrive-1.9)*5))
    }
    if(pages.some(p=>p.links.length<3 || p.links.length>6)) continue
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (seen.has(next)) continue
      seen.add(next);dist[next]=dist[id]+1;pages[next].parent=id
    }
    const depth=Math.max(...dist)
    if(seen.size!==count || depth<9 || depth>16) continue
    const vocabulary=Array.from({length:64},(_,i)=>{
      const label=[i], n=(i<count ? 3 : 1)+int(3)
      if(i<count) label.push(48+pages[i].use)
      while (label.length<n) {
        const mark=int(64)
        if (!label.includes(mark)) label.push(mark)
      }
      return label
    })
    return {pages,vocabulary}
  }
  throw Error('Could not pair observations')
}
