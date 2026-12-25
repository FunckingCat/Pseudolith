import { stream } from './base.js'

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

// Carve the actual names and references of this publication, not a second map.
export function relief(book) {
  const r=stream(book.pages[0].seed^0x36bc)
  const pen=r(),bend=r(),spread=r(),orbit=r(),lean=(r()-.5)*.54
  const ribs=2+Math.floor(r()*4),step=.06+r()*.21
  const letters=book.vocabulary.map(()=>letter(r,ribs,step,lean))
  const alphabet=book.vocabulary.map(word=>letters[word[0]])
  const city=book.plate===9 || book.plate===10
  const pages=book.pages.map(({seed,links,parent},id)=>{
    const spine=alphabet[id],branch=joints(spine)
    let district=id,depth=0
    for(let i=id;i;i=book.pages[i].parent) {district=i;depth++}
    const use=city ? ['port','hall','record','sky','relic'][id ? seed%5 : 0] : seed%7
    return {seed,links,parent,spine,joints:branch,district,depth,use,axis:.5+.38*branch[0].x,
      tilt:(r()-.5)*(.2+bend*3),scale:.58+r()*.64,branches:1+Math.floor(r()*(1+spread*5)),direction:r()<.5 ? -1 : 1}
  })
  const {paper,ink,dye,foil,vocabulary}=book
  return {pages,vocabulary,alphabet,paper,ink,dye,foil,pen,bend,spread,orbit,lean,across:book.rtl,
    printed:pen+.56*bend<.53,hand:Math.floor(4*r()),imprint:Math.floor(12*r()),binding:Math.floor(5*r()),
    cadence:3+Math.floor(6*r()),masonry:Math.floor(4*r()),sky:dye,haze:foil,fire:ink,basalt:paper,
    signal:dye,vapour:foil,flare:ink,dark:r()<.5}
}
