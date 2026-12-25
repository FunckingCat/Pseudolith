import { nibs } from '../v01/nibs.js'
import { stream } from '../base.js'

export function print(c,book,id,w,h,t) {
  const {spread,pen,dye,foil,ink,paper,alphabet}=book
  const {types,nib,stroke,inscription}=nibs(c,book)
  // Simulate a stack of relief prints, then cut the typesetting into the top plate.
  function press(id, r, t, pressure) {
    const path = types[id], width = nib*(1.4+r()*2.2)
    const drift = (.035+r()*.17)*(1+2*t)
    const offset = (1-pressure)*.4
    const passes = 1+Math.floor(spread*4)
    c.lineJoin = 'bevel'
    c.lineCap = pen < .32 ? 'butt' : 'square'
    for (let pass=passes;pass>0;pass--) {
      const shift = pass*(drift+offset)/Math.sqrt(passes)
      c.save()
      c.translate(shift,shift*book.lean)
      c.rotate(shift*book.lean)
      stroke(path,pass%2 ? dye : foil,width,Math.min(1,pressure*3)*(.98-.11*pass))
      c.restore()
    }
    c.translate(-offset,offset*book.lean)
    const face = r()<.68 ? ink : foil
    stroke(path,face,width,Math.max(0,Math.min(1,(pressure-.28)*3)))
    // Keep consuming the same letter stream while these impressions are hidden.
    if (pressure<.58) c.clip(new Path2D())
    c.save()
    c.setLineDash([.0015,.004])
    c.lineCap = 'butt'
    stroke(path,paper,width*.88,.55)
    c.restore()
    stroke(path,face,width*.61)
    for (const line of alphabet[id]) {
      const [x,y] = line[0], [u,v] = line[1]
      c.save()
      c.translate(x,y)
      c.rotate(Math.atan2(v-y,u-x))
      const size = width*.26
      inscription(r,Math.floor(Math.hypot(u-x,v-y)/size),size,paper)
      c.restore()
    }
  }

  c.translate(w*.44,h*.5);c.scale(w*.75,h*.75)
  press(id,stream(book.pages[id].seed),t,.65+t*.35)
}
