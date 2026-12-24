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

// All coordinates are in the same one-em square, including the monumental strokes.
function letter(r, ribs, step, lean) {
  const spine = []
  for (let j = 0; j <= ribs; j++) {
    const y = j / ribs - .5
    spine.push([(Math.floor(r()*3)-1)*step + lean*y, y])
  }
  const paths = [spine]
  const count = 2 + Math.floor(r()*ribs)
  for (let j = 0; j < count; j++) {
    const i = Math.floor(r()*ribs)
    const [x,y] = spine[i]
    const end = (j%2 ? -1 : 1) * (.28 + r()*.2)
    const dy = (r() < .5 ? 0 : 1) / ribs
    const arm = [[x,y], [end, y+dy]]
    if (r() < .65) arm.push([end, y+dy+(dy ? -1 : 1)/ribs])
    paths.push(arm)
  }
  return paths
}

// Group arms by their attachment to the spine. Longer, hooked arms inherit
// more of the page, while distinct joints open independent routes.
function joints(letter) {
  const groups = new Map()
  for (const [start,end,hook] of letter.slice(1)) {
    const [x,y] = start
    const weight = Math.hypot(end[0]-x,end[1]-y)+(hook ? Math.abs(hook[1]-end[1]) : 0)
    const joint = groups.get(y) || {x,y,weight:0}
    joint.weight += .12+weight
    groups.set(y,joint)
  }
  return [...groups.values()].sort((a,b)=>a.y-b.y)
}

export function compose(phrase) {
  let key = 2166136261
  for (const byte of new TextEncoder().encode(phrase.normalize('NFC'))) key = Math.imul(key ^ byte, 16777619)
  const r = stream(key)
  const int = n => Math.floor(r()*n)
  const pen = r(), bend = r(), spread = r(), orbit = r()
  const ribs = 2 + int(4), step = .06+r()*.21, lean = (r()-.5)*.54
  const alphabet = Array.from({length: 32}, () => letter(r, ribs, step, lean))
  const hue = int(360), warm = r() < .5 ? -1 : 1
  const dark = pen < .25 ? r() < .22 : pen < .54 ? r() < .77 : r() < .51
  const color = (offset, saturation, light) => `hsl(${hue+offset*warm} ${saturation}% ${light}%)`
  const pigments = stream(key^0x49772)
  const chroma = pigments()
  const paper = color(0, 9+int(35)+chroma*30, dark ? 4+int(8)+chroma*8 : 80+int(13)+chroma*5)
  const ink = color(9+pigments()*64, 15+int(50), dark ? 89+pigments()*8 : 5+pigments()*9)
  const dye = color(50+int(85)+110*pigments(), 70+int(16)+pigments()*14, dark ? 57+int(19) : 34+int(14))
  const foil = color(-32+int(80)+230*pigments(), 40+int(50), dark ? 50 : 58)
  const pages = Array.from({length: 24+int(25)}, (_, id) => ({
    seed: int(2**32), tilt: (r()-.5)*(.2+bend*3), scale: .58+r()*.64,
    branches: 1+int(1+spread*5), spine:alphabet[id%32], joints:joints(alphabet[id%32]), depth:0, links: []
  }))
  for (const page of pages.slice(32)) {
    page.spine = letter(stream(page.seed),ribs,step,lean)
    page.joints = joints(page.spine)
  }
  // Grow a deep spine, then use spare joints for smaller tributaries. At
  // most one level can be gained on any edge, including the lateral links.
  const levels = 9+int(8)
  const entrances = 3+int(4)
  for (let i=1;i<pages.length;i++) {
    let parent = i-1
    if (i>levels && i<levels+entrances) parent = 0
    else if (i>levels) {
      const forks = pages.slice(0,i).filter((page,id)=>page.depth<levels &&
        id>0 && page.links.length<5 && page.links.length-1<page.joints.length)
      if (forks.length) {
        const fork = r()<spread ? forks[0] : forks[int(forks.length)]
        parent = pages.indexOf(fork)
      } else {
        parent = pages.findIndex((page,id)=>id>0 && page.depth<levels && page.links.length<5)
      }
    }
    pages[parent].links.push(i)
    pages[i].parent = parent
    pages[i].depth = pages[parent].depth+1
    pages[i].links.push(parent)
  }
  // Crossings are local in depth. They can lead back to earlier leaves, but
  // never skip an undiscovered layer or displace the first, parent link.
  for (const [id,page] of pages.entries()) {
    if (!id) continue
    if (page.depth<levels && page.links.length===1) page.links.push(page.depth+1)
    const neighbours = pages.map((p,j)=>j).filter(j=>j!==id && !page.links.includes(j) && pages[j].depth<=page.depth+1)
    const goal = 3+int(1+Math.floor(orbit*4))
    while (page.links.length<goal && neighbours.length) {
      const distance = Math.min(...neighbours.map(j=>Math.abs(pages[j].depth-page.depth)))
      const near = neighbours.filter(j=>Math.abs(pages[j].depth-page.depth)<=distance+1)
      const next = near[int(near.length)]
      page.links.push(next)
      neighbours.splice(neighbours.indexOf(next),1)
    }
  }
  const printed = pen+.56*bend<.72
  const hand = int(4)
  const imprint = int(12)
  const cadence = 3+Math.floor(pigments()*6)
  const binding = (Math.floor(pigments()*5)+imprint)%5
  const haze = color(65,49,dark ? 36 : 64)
  const vapour = color(-38,53,35), flare = color(5,70,82), signal = color(149,100,64)
  // Every branch develops a chosen arm of the preceding inscription. The
  // material, proportions and direction pass down through the district.
  for (const [id,page] of pages.entries()) {
    const parent = pages[page.parent]
    page.district = page.depth<=1 ? id : parent.district
    const order = parent ? parent.links.filter(j=>pages[j].parent===page.parent).indexOf(id) : 0
    const joint = parent ? parent.joints[order%parent.joints.length] : page.joints[0]
    page.use = parent ? (parent.use+1+order)%7 : int(7)
    page.axis = .5+.38*joint.x+.18*joint.y
    page.direction = (order+page.use)%2 ? 1 : -1
    const grow = stream(page.seed)
    const copies = 1+Math.floor(grow()**2*4)
    const sweep = (.42+grow()*1.58)*Math.PI
    const drift = .06+grow()*.28
    const original = page.spine
    // A table of contents, not a single global scroll timeline.
    const chapters=1+Math.floor(grow()*3)
    const reading=Array.from({length:chapters},(_,i)=>i+1)
    const split=binding%3===0 ? 0 : Math.floor(grow()*(chapters+1))
    reading.splice(split,0,'fork')
    reading.splice((binding+page.use)%(reading.length+1),0,'detail')
    const insertion = (binding+page.branches+page.depth)%(reading.length+1)
    reading.splice(insertion,0,...Array(2+Math.floor(page.links.length/3)).fill('walk'))
    page.flow=[0,...reading]
    page.spine = []
    for (let k=0;k<copies;k++) {
      const theta = sweep*k/copies+page.tilt
      const scale = (1-k*.13)/(1+.16*(copies-1))
      for (const line of original) {
        if (k && grow()<.26) continue
        page.spine.push(line.map(([x,y])=>{
          const u = x+joint.x*.32*y, v = y+drift*k/copies
          return [scale*(u*Math.cos(theta)-v*Math.sin(theta)),scale*(v*Math.cos(theta)+u*Math.sin(theta))]
        }))
      }
    }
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
  return {version:15, levels, vapour, flare, signal, printed, hand, imprint, haze, binding, cadence, vocabulary,
    pen, bend, spread, orbit, lean, dark, paper, ink, dye, foil, pages}
}
