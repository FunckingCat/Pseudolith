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
  const {pages,vocabulary}=climate(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    page.articles=page.links.map(subject=>({subject,paragraphs:2+Math.floor(grow()*3),
      plate:subject===page.links[0] || grow()<.39}))
  }
  return {version:23,angle,rtl,stock,tone,haze,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

// Stations are scattered along a weather front. They compare reports by
// proximity in space and pressure. No route or ordering is shown to readers.
function climate(count,r) {
  for(let trial=0;trial<128;trial++) {
    const width=1+r()*3,scale=.35+r()*.9,phase=r()*Math.PI
    const pages=Array.from({length:count},(_,i)=>{
      const x=i+.47*r(), y=width*r(), pressure=Math.sin(phase+x*scale+y*.42)*.74+.26*(r()*2-1)
      return {x,y,pressure,links:[]}
    })
    const root=Math.floor(count*r())
    ;[pages[0],pages[root]]=[pages[root],pages[0]]
    const radius=1.9+r()*(.7+count/30)
    for (const [i,p] of pages.entries()) {
      if (p.links.length===6) continue
      const close=pages.map((q,id)=>({id,d:Math.hypot(p.x-q.x,p.y-q.y,p.pressure-q.pressure)}))
      close.sort((a,b)=>a.d-b.d)
      for(const {id,d} of close.slice(1,7)) {
        if(d>radius && p.links.length>=3) break
        if(p.links.includes(id) || pages[id].links.length===6) continue
        p.links.push(id);pages[id].links.push(i)
        if(p.links.length===6) break
      }
    }
    if(pages.some(p=>p.links.length<3 || p.links.length>6)) continue
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (seen.has(next)) continue
      seen.add(next);dist[next]=dist[id]+1;pages[next].parent=id
    }
    const depth=Math.max(...dist)
    if(seen.size!==count || depth<9 || depth>16) continue
    // A report, its countercurrent and its wake have different predicates.
    for (const p of pages) {
      const current=p.pressure, gust=current>0 ? -.38-r()*.62 : .38+r()*.62
      const calm=(current+gust)*.29
      p.fronts=[current,gust,calm].map(wind=>({wind,verb:Math.min(6,Math.floor((wind+1)*3.5))}))
      p.use=p.fronts[0].verb
    }
    const vocabulary=Array.from({length:64},(_,id)=>{
      const word=[id], length=(id<count ? 2 : 1)+Math.floor(r()*4)
      if (id<count) word.push(48+pages[id].use)
      while (word.length<length) {
        const mark=Math.floor(r()*64)
        if (!word.includes(mark)) word.push(mark)
      }
      return word
    })
    return {pages,vocabulary}
  }
  throw Error('Could not link the climates')
}
