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
  const paper=color(0,37+int(28),88+int(9)), ink=color(26,45,7)
  const dye=color(15+int(80),94,39+int(17))
  const foil=color(-60-int(137),96,41+int(17))
  const count=24+int(25)
  const {pages,vocabulary}=mail(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    for(const entry of page.articles) {
      entry.paragraphs=2+Math.floor(grow()*3)
      entry.plate=page.layers.includes(entry.subject) || entry.subject===page.links[0]
    }
  }
  return {version:26,rtl,stock,tone,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

// A small circle circulates a batch of replies. Each letter quotes at
// least one earlier impression unless it is the very first contribution.
function mail(count,r) {
  const int=n=>Math.floor(r()*n)
  for(let trial=0;trial<128;trial++) {
    const pages=Array.from({length:count},()=>({links:[],copies:[]}))
    const rounds=[]
    let next=0
    while(next<count) {
      let size=2+int(2)
      if(count-next===4)size=2
      if(count-next<=3)size=count-next
      rounds.push(Array.from({length:size},()=>next++))
    }
    function reply(id,source) {
      pages[id].copies.push(source)
      pages[id].links.push(source);pages[source].links.push(id)
    }
    for (const [j,round] of rounds.entries()) {
      const prev=rounds[j-1]
      if(prev) {
        for(const [k,id] of round.entries()) {
          reply(id,prev[k%prev.length])
          if (r()<.32)reply(id,prev[(k+1)%prev.length])
        }
      }
      for(const id of round) for(const source of round) if(source<id) reply(id,source)
    }
    for(const [j,round] of rounds.entries()) for(const id of round) {
      const nearby=[...(rounds[j-1]||[]),...(rounds[j+1]||[])]
      const pool=nearby.filter(other=>!pages[id].links.includes(other)&&pages[other].links.length<6)
      while(pages[id].links.length<3 && pool.length) {
        const other=pool.splice(int(pool.length),1)[0]
        if(other<id)reply(id,other);else reply(other,id)
      }
    }
    if(pages.some(p=>p.links.length<3 || p.links.length>6)) continue
    const root=int(count)
    const order=pages.map((_,i)=>i)
    ;[order[root],order[0]]=[0,root]
    const sorted=order.map(i=>({links:pages[i].links.map(j=>order[j]),copies:pages[i].copies.map(j=>order[j])}))
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of sorted[id].links) {
      if (seen.has(next)) continue
      seen.add(next);dist[next]=dist[id]+1;sorted[next].parent=id
    }
    const depth=Math.max(...dist)
    if(seen.size!==count || depth<9 || depth>16) continue
    for (const [sent,id] of order.entries()) {
      const p=sorted[id]
      p.sent=sent
      p.use=int(7)
      p.layers=[...p.copies.slice(0,3),id]
      p.articles=p.links.map(subject=>({subject}))
    }
    const vocabulary=Array.from({length:64},(_,i)=>{
      const label=[i], n=(i<count ? 3 : 1)+int(3)
      if(sorted[i]?.copies.length) label.push(sorted[i].copies[0])
      while (label.length<n) {
        const mark=int(64)
        if (!label.includes(mark)) label.push(mark)
      }
      return label
    })
    return {pages:sorted,vocabulary}
  }
  throw Error('Could not link the correspondence')
}
