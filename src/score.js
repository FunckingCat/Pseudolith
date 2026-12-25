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
  const {pages,vocabulary}=manual(count,stream(key^0x75709))
  const rtl=r()<.45
  const stock=pigments(), tone=pigments()
  for (const page of pages) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    page.direction=grow()>.5 ? 1 : -1
    for (const article of page.articles) {
      article.paragraphs=2+Math.floor(grow()*3)
      article.plate=article.marks.length>1 || grow()<.36
    }
  }
  return {version:22,angle,rtl,stock,tone,haze,vocabulary,
    pen,bend,spread,orbit,paper,ink,dye,foil,pages}
}

// A single strip of stock is cut with two or three punches left in common
// at each edge. Every mark of a pattern belongs to the name of its plate.
function manual(count,r) {
  const int=n=>Math.floor(r()*n)
  const stock=Array.from({length:64},(_,i)=>i), ribbon=[]
  while(stock.length) ribbon.push(...stock.splice(int(stock.length),1))
  for (let attempt=0;attempt<80;attempt++) {
    const wide=(count-24)/24*.68+.07
    // Both ends have an extra punch inward to bind the outermost sheets.
    const vocabulary=Array.from({length:count},(_,i)=>ribbon.slice(i,i+3+Number(!i || i===count-4 || r()<wide)))
    const root=int(count)
    ;[vocabulary[0],vocabulary[root]]=[vocabulary[root],vocabulary[0]]
    const pages=vocabulary.map((pattern,i)=>{
      const articles=[]
      for (const [subject,other] of vocabulary.entries()) {
        if (subject===i) continue
        const marks=pattern.filter(k=>other.includes(k))
        if (marks.length) articles.push({subject,marks})
      }
      return {links:articles.map(a=>a.subject),articles,use:pattern[0]%7}
    })
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (seen.has(next)) continue
      seen.add(next);dist[next]=dist[id]+1;pages[next].parent=id
    }
    const depth=Math.max(...dist)
    if(depth<9 || depth>16) continue
    // The unused punches start the words for operations and inflections.
    while(vocabulary.length<64) {
      const start=vocabulary.length
      vocabulary.push(ribbon.slice(start,start+1+int(4)))
    }
    return {pages,vocabulary}
  }
  throw Error('Could not bind the sheets')
}
