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
  const lean=(r()-.5)*.54
  const hue = int(360), warm = r() < .5 ? -1 : 1
  const pigments = stream(key^0x49772)
  const color = (offset, saturation, light) => `hsl(${hue+offset*warm} ${saturation}% ${light}%)`
  const night=pigments()<.36
  const paper = color(0,10+int(15),night ? 5+int(8) : 89+int(9))
  const ink = color(145+int(80),12+int(40),night ? 88+int(10) : 4+int(7))
  const dye = color(22+int(55),76+int(19),night ? 62+int(13) : 32+int(17))
  const foil = color(22+int(55),69+int(26),night ? 78+int(15) : 19+int(11))
  const angle=r()*Math.PI*2
  const haze = color(-22,23,night ? 27 : 71)
  const count=24+int(25)
  const {pages,vocabulary}=corpus(count,stream(key^0x75709))
  const rtl=r()<.45
  const scale=.7+r()*.8
  const punched=pigments()<.46, embossed=pigments()<.42
  const woven=pigments()<.19, threaded=pigments()<.31
  for (const [id,page] of pages.entries()) {
    const seed=int(2**32), grow=stream(seed)
    page.seed=seed
    page.tilt=(r()-.5)*(.2+bend*3)
    page.axis=.26+.48*r()
    page.water=r()
    page.direction=grow()>.5 ? 1 : -1
    const family=pages[page.parent]
    page.district=page.parent ? family.district : id
    page.use=family ? (family.use+1+family.articles.findIndex(a=>a.subject===id))%7 : int(7)
    for (const [j,article] of page.articles.entries()) {
      article.paragraphs=2+Math.floor(grow()*3)
      article.inset=grow()<.34
      article.plate=j===1 || j>1 && grow()<.39
    }
  }
  return {version:18,angle,scale,rtl,embossed,punched:!woven && punched,woven,threaded,haze,vocabulary,
    pen,bend,spread,orbit,lean,paper,ink,dye,foil,pages}
}

// A response borrows its source's initial and a fragment of its title.
// A set of essays about the same work shares that initial. No page is
// assigned a level, a next stop or a position in a reading sequence.
function corpus(count,r) {
  const int=n=>Math.floor(r()*n)
  const ids=Array.from({length:count},(_,i)=>i)
  for (let attempt=0;attempt<128;attempt++) {
    const vocabulary=[]
    const originals=3+int(4)
    const responses=ids.map(()=>[])
    for (let id=0;id<64;id++) {
      const title=[id]
      if (id && id<count) {
        const works=ids.slice(1,id).filter(i=>responses[i].length<5)
        const source=id<=originals ? 0 : works[works.length-1-Math.floor(r()**4*works.length)]
        responses[source].push(id)
        title.push(source)
        const name=vocabulary[source]
        title.push(name[1+int(name.length-1)])
      }
      const size=id<48 ? 3+int(3) : 1+int(5)
      while (title.length<size) {
        const mark=48+int(16)
        if (!title.includes(mark)) title.push(mark)
      }
      vocabulary.push(title)
    }
    const pages=ids.map(id=>{
      const parent=id ? vocabulary[id][1] : undefined
      const subjects=responses[id].slice()
      if (id) {
        // Sibling commentaries and earlier works quoted by the source.
        const citations=vocabulary[parent].filter(k=>k<count)
        const related=new Set(citations.flatMap(k=>[k,...responses[k]]))
        related.delete(id);related.delete(parent)
        const list=[...related]
        while (subjects.length<2 && list.length) subjects.push(...list.splice(int(list.length),1))
        if (list.length && subjects.length<5 && r()<.65) subjects.push(list[int(list.length)])
        subjects.push(parent)
      }
      const articles=subjects.map(subject=>({subject}))
      return {parent,articles,links:articles.map(a=>a.subject)}
    })
    // Reject an incomplete corpus before rendering. Depth is a property of
    // its actual citations, measured only after all the articles exist.
    if (pages.some(p=>p.links.length<3)) continue
    const seen=new Set([0]),dist=[0]
    for (const id of seen) for (const next of pages[id].links) {
      if (!seen.has(next)) {seen.add(next);dist[next]=dist[id]+1}
    }
    const depth=Math.max(...dist)
    if (seen.size===count && depth>=9 && depth<=16) return {pages,vocabulary}
  }
  throw Error('Incomplete collection of citations')
}
