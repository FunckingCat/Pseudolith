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
  const paper = color(0, 15+int(35), dark ? 3+int(8) : 84+int(13))
  const ink = color(15, 20+int(50), dark ? 90 : 7)
  const dye = color(140+int(85), 85+int(16), dark ? 57+int(19) : 37+int(14))
  const foil = color(15+int(80), 50+int(50), dark ? 50 : 64)
  const pages = Array.from({length: 16+int(17)}, (_, id) => ({
    seed: int(2**32), tilt: (r()-.5)*(.2+bend*3), scale: .58+r()*.64,
    branches: 1+int(1+spread*5), joints:joints(alphabet[id]), depth:0, links: []
  }))
  // Grow a deep spine, then use spare joints for smaller tributaries. At
  // most one level can be gained on any edge, including the lateral links.
  const levels = 7+int(6)
  for (let i=1;i<pages.length;i++) {
    let parent = i-1
    if (i>levels) {
      const forks = pages.slice(0,i).filter((page,id)=>page.depth<levels &&
        page.links.length<4 && page.links.length-(id ? 1 : 0)<page.joints.length)
      if (forks.length) {
        const fork = r()<spread ? forks[0] : forks[int(forks.length)]
        parent = pages.indexOf(fork)
      } else {
        parent = pages.findIndex(page=>page.depth<levels && page.links.length<4)
      }
    }
    pages[parent].links.push(i)
    pages[i].parent = parent
    pages[i].depth = pages[parent].depth+1
    pages[i].links.push(parent)
  }
  for (const [id,page] of pages.entries()) {
    // A short branch joins the next reach instead of ending at the entrance.
    if (page.depth<6 && page.links.length===1 && id) page.links.push(page.depth+1)
    if (page.links.length===4 || r()>=orbit) continue
    const peers = pages.filter(other=>other.depth===page.depth && other!==page)
    if (peers.length) page.links.push(pages.indexOf(peers[int(peers.length)]))
  }
  // The districts share a technology, not a layout. Following a branch visits
  // the building, its contents and the records kept by the same institution.
  const printed = pen+.56*bend<.53
  const hand = int(4)
  const masonry = int(4)
  const sun = int(360)
  const stone = (delta,saturation,light) => `hsl(${sun+delta} ${saturation}% ${light}%)`
  const dusk = r()<.42
  const sky = stone(0,22+int(37),dusk ? 9 : 49)
  const haze = stone(22+int(140),58,dusk ? 57 : 82)
  const basalt = stone(-18,24,9)
  const fire = stone(140+int(100),85,75)
  const paths = {
    port: ['hall','sky','relic','record'],
    hall: ['relic','record','sky','port'],
    relic: ['record','hall','sky','port'],
    sky: ['port','relic','record','hall'],
    record: ['port','sky','hall','relic']
  }
  pages[0].use = printed ? 'port' : ['port','relic','sky','port','record'][pages[0].seed%5]
  for (const [id,page] of pages.entries()) {
    const parent = pages[page.parent]
    page.district = page.depth<=1 ? id : parent.district
    if (parent) {
      const children = parent.links.filter(j=>pages[j].parent===page.parent)
      const order = children.indexOf(id)
      const shift = page.depth>3 ? parent.seed%4 : 0
      page.use = paths[parent.use][(order+shift)%4]
    }
    page.axis = r()*.38+.31
    page.direction = r()<.5 ? -1 : 1
  }
  return {version:10, levels, printed, hand, masonry, sky, haze, basalt, fire, dusk,
    pen, bend, spread, orbit, lean, dark, paper, ink, dye, foil, pages}
}
