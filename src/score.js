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
  const dark=pigments()<.39
  const paper=dark ? '#101010' : '#f6f5f0', ink=dark ? '#fffdf5' : '#121212'
  const dye=color(0,98,dark ? 65 : 48)
  const foil=color(165,93,dark ? 54 : 44)
  const count=24+int(25)
  const {pages,vocabulary}=lexicon(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    for(const entry of page.articles) {
      entry.paragraphs=2+Math.floor(grow()*3)
      entry.plate=entry.roots.length===2 || grow()<.27
    }
  }
  return {version:24,rtl,stock,tone,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

// The dictionary is made of word families. A pair of radicals encloses
// a variable stem. The same radicals can change places in another term.
function lexicon(count,r) {
  const int=n=>Math.floor(r()*n)
  const stock=Array.from({length:64},(_,i)=>i), letters=[]
  while(stock.length) letters.push(...stock.splice(int(stock.length),1))
  for(let trial=0;trial<128;trial++) {
    const n=Math.floor(count/(2+r()*.37)), roots=letters.slice(0,n+1)
    const wide=new Set()
    while(wide.size<count-2*n) wide.add(int(n))
    const vocabulary=[]
    for(let i=0;i<n;i++) {
      const mates=letters.slice(n+1)
      for(let j=0;j<2+wide.has(i);j++) {
        const word=[roots[i],mates.splice(int(mates.length),1)[0],roots[i+1]]
        if(r()<.6) word.splice(1,0,mates.splice(int(mates.length),1)[0])
        if(r()<.5) word.reverse()
        vocabulary.splice(int(vocabulary.length+1),0,word)
      }
    }
    const pages=vocabulary.map((word,i)=>{
      const articles=[]
      for (const [j,other] of vocabulary.entries()) {
        if(i===j)continue
        const same=[word[0],word.at(-1)].filter(x=>x===other[0] || x===other.at(-1))
        if (same.length) articles.push({subject:j,roots:same})
      }
      return {links:articles.map(a=>a.subject),articles,use:word[1]%7}
    })
    if(pages.some(p=>p.links.length<3 || p.links.length>6)) continue
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (seen.has(next)) continue
      seen.add(next);dist[next]=dist[id]+1;pages[next].parent=id
    }
    const depth=Math.max(...dist)
    if(seen.size!==count || depth<9 || depth>16) continue
    while (vocabulary.length<64) {
      const start=vocabulary.length
      vocabulary.push(letters.slice(start,start+1+int(4)))
    }
    return {pages,vocabulary}
  }
  throw Error('Could not link the entries')
}
