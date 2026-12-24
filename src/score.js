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
  const paper = color(0,17+int(30),90+int(8))
  const ink = color(145+int(80),26+int(32),7+int(9))
  const dye = color(22+int(55),62+int(26),46+int(11))
  const foil = color(-69-int(75),41+int(23),23+int(13))
  const signal = color(103+int(48),68,68)
  const haze = color(-22,38,72)
  // References belong to editions of varying sizes, not a numbered path.
  // Each edition cites the one that introduced it; other articles can cite
  // peers and older sources without shortening the deepest reference chain.
  const levels=9+int(8)
  const sizes=[1,3+int(4),...Array(levels-1).fill(1)]
  const count=24+int(25)
  for (let i=sizes[1]+levels;i<count;i++) {
    const slots=sizes.map((_,j)=>j).filter(j=>j>1 && sizes[j]<sizes[j-1]*5)
    sizes[slots[int(slots.length)]]++
  }
  const pages=[]
  let previous=[]
  for (const [depth,size] of sizes.entries()) {
    const edition=[]
    const start=depth ? int(previous.length) : 0
    for (let j=0;j<size;j++) {
      const parent=depth ? previous[(start+j)%previous.length] : undefined
      if (depth) pages[parent].links.push(pages.length)
      edition.push(pages.length)
      pages.push({seed:int(2**32),tilt:(r()-.5)*(.2+bend*3),axis:.26+.48*r(),
        branches:1+int(1+spread*5),depth,parent,links:depth ? [parent] : []})
    }
    if (depth>1) for (const id of previous) {
      if (pages[id].links.length===1) pages[id].links.push(edition[int(size)])
    }
    previous=edition
  }
  for (const [id,page] of pages.entries()) {
    if (!id) continue
    const goal=3+int(1+Math.floor(orbit*4))
    const candidates=pages.map((_,j)=>j).filter(j=>j!==id && !page.links.includes(j) && pages[j].depth<=page.depth+1)
    while (page.links.length<goal && candidates.length) {
      const peers=candidates.filter(j=>Math.abs(pages[j].depth-page.depth)<=1)
      const pool=peers.length ? peers : candidates
      const next=pool[int(pool.length)]
      candidates.splice(candidates.indexOf(next),1)
      page.links.push(next)
    }
  }
  const hand = int(4)
  const imprint = int(12)
  const cadence = 3+Math.floor(pigments()*6)
  const binding = (Math.floor(pigments()*5)+imprint)%5
  for (const [id,page] of pages.entries()) {
    const parent = pages[page.parent]
    page.district = page.depth<=1 ? id : parent.district
    const order = parent ? parent.links.filter(j=>pages[j].parent===page.parent).indexOf(id) : 0
    page.use = parent ? (parent.use+1+order)%7 : int(7)
    page.direction = (order+page.use)%2 ? 1 : -1
    const grow = stream(page.seed)
    // Copy, plates and marginal notes have independent lengths. Their
    // measured heights in the document determine the rhythm, not a clock.
    page.articles=Array.from({length:3+Math.floor(grow()*4)},(_,j)=>({
      subject:page.links[(j+Number(id!==0))%page.links.length],
      paragraphs:2+Math.floor(grow()*3),
      inset:grow()<.34,
      plate:j===1 || j>1 && grow()<.39
    }))
  }
  const vocabulary = Array.from({length:64},(_,i)=>{
    const size = i<48 ? 3+(pages[i]?.seed ?? i)%3 : 1+Math.floor(pigments()*5)
    const letters = [i]
    while (letters.length<size) {
      const next = Math.floor(pigments()*64)
      if (!letters.includes(next)) letters.push(next)
    }
    return letters
  })
  return {version:17, levels, signal, hand, imprint, haze, binding, cadence, vocabulary,
    pen, bend, spread, orbit, lean, paper, ink, dye, foil, pages}
}
