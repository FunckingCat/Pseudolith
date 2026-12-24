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
  const pages = Array.from({length: 3+int(6)}, (_, id) => ({
    seed: int(2**32), tilt: (r()-.5)*(.2+bend*3), scale: .58+r()*.64,
    branches: 1+int(1+spread*5), links: id ? [0] : []
  }))
  // A rooted tree guarantees reachability. Some branches braid into a ring.
  for (let i=1; i<pages.length; i++) {
    const parents = pages.slice(0,i).filter(p => p.links.length < 4)
    const parent = r() < spread ? parents[int(parents.length)] : parents.at(-1)
    parent.links.push(i)
  }
  for (const [i,page] of pages.entries()) {
    const next = !i ? pages.length-1 : i === pages.length-1 ? 1 : i+1
    if ((page.links.length < 2 || r() < orbit) && !page.links.includes(next) && page.links.length < 4) page.links.push(next)
  }
  const tidal = bend > .7 || (spread > .63 && orbit < .35)
  const across = orbit>.58 || lean<-.11
  const joints = new Set(alphabet[0].slice(1).map(arm=>arm[0][1]))
  const closed = tidal && joints.size === 1
  return {version:3, tidal, across, closed, pen, bend, spread, orbit, lean, dark, paper, ink, dye, foil, alphabet, pages}
}
