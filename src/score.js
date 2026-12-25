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
  const paper=color(0,31+int(47),3+int(7)), ink=color(26,21,97)
  const dye=color(15+int(80),94,58+int(17))
  const foil=color(-60-int(137),96,54+int(17))
  const count=24+int(25)
  const {pages,vocabulary}=views(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    for(const entry of page.articles) {
      entry.paragraphs=2+Math.floor(grow()*3)
      entry.plate=Math.abs(entry.offset)<page.arc*.61 || entry.subject===page.links[0]
    }
  }
  return {version:27,rtl,stock,tone,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

// Two texts describe the same reflection if their angular spans overlap.
// A partial mirror has a wide bevel at both ends; a closed one wraps.
function views(count,r) {
  const turn=Math.PI*2, unit=turn/count
  for(let trial=0;trial<128;trial++) {
    const base=1.75+r()*.68
    const pages=Array.from({length:count},(_,i)=>({angle:(i+r()*.71)*unit,arc:(base+r()*.87)*unit,links:[]}))
    if(count<37 || r()<.46) {
      for(const [i,p] of pages.entries()) {
        p.angle=(p.angle+unit*4)*count/(count+8)
        p.arc*=count/(count+8)
        if(i===0 || i===count-1)p.arc=unit*4.85*count/(count+8)
      }
    }
    const offset=Math.floor(count*r())
    ;[pages[0],pages[offset]]=[pages[offset],pages[0]]
    for (const [i,p] of pages.entries()) {
      for (let j=i+1;j<count;j++) {
        const q=pages[j],d=Math.abs(q.angle-p.angle)
        if (Math.min(d,turn-d)>(p.arc+q.arc)/2)continue
        p.links.push(j);q.links.push(i)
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
    for (const p of pages) {
      p.articles=p.links.map(subject=>{
        const d=pages[subject].angle-p.angle
        return {subject,offset:Math.atan2(Math.sin(d),Math.cos(d))}
      })
      p.use=Math.floor(p.angle*7/turn)
    }
    const vocabulary=Array.from({length:64},(_,i)=>{
      const word=[i], n=(i<count ? 3 : 1)+Math.floor(r()*3)
      if(i<count) word.push(48+pages[i].use)
      while (word.length<n) {
        const mark=Math.floor(r()*64)
        if (!word.includes(mark)) word.push(mark)
      }
      return word
    })
    return {pages,vocabulary}
  }
  throw Error('Could not link the sightlines')
}
