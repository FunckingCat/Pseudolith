import { stream } from './score.js'

// Each attachment inherits a strip of the parent sheet. A hinge turns the
// next fold across it; the exposed face is set in the destination's alphabet.
export function folds(c,book,sign,id,w,h,t) {
  const {ink,paper,dye,foil,pages,alphabet,lean} = book
  const {links,joints,seed,parent} = pages[id]
  const descent = pages[id].depth/book.levels
  const total = joints.reduce((sum,j)=>sum+j.weight,0)
  const gates = []
  let x=0, y=0, free=total, baseWidth=w, baseHeight=h
  for (const [i,joint] of joints.entries()) {
    const r = stream(seed+i)
    const glyph = links[i%links.length]
    const last = i===joints.length-1
    const vertical = baseWidth*(1+joint.x)>baseHeight
    const pressure = (.14+.12*descent)*Math.sin(t*Math.PI+joint.y*7)
    const share = last ? 1 : Math.max(.18,Math.min(.78,joint.weight/free+pressure))
    if (vertical) baseWidth*=1-joint.weight/free
    else baseHeight*=1-joint.weight/free
    const width = vertical ? w*share : w, height = vertical ? h : h*share
    const reverse = (joint.x<0)!==(i%2===0)
    const bg = reverse ? ink : paper, fg = reverse ? paper : ink
    const unit = Math.min(width,height)
    const u = .5+joint.x*.8, v = .5+joint.y*.54
    c.save()
    c.translate(x,y)
    c.beginPath()
    c.rect(0,0,width,height)
    c.clip()
    c.fillStyle = bg
    c.fillRect(0,0,width,height)
    const size = Math.max(12,unit*(.048+r()*.11)*(1+descent))
    const dx = size*(.66+r()*.5), dy = size*(1.06+r()*.72)
    const phase = i%2 ? -t : t
    const pivot = width*u, axis = height*v
    for (let row=0; row*dy<height+size;row++) {
      const line = row*dy
      const skew = Math.sin(line/height*Math.PI*2+phase*6)*unit*.24
      const letters = stream(seed+i+row*193)
      const end = width*(.36+.7*letters())
      for (let j=-2;j*dx<end;j++) {
        const offset = j*dx+skew
        const distance = Math.hypot((offset-pivot)/width,(line-axis)/height)
        const symbol = (row+j)%4 ? glyph : Math.floor(letters()*alphabet.length)
        if (distance<.16) continue
        c.save()
        c.translate(offset,line)
        c.rotate(lean+joint.x*t*3+Math.max(0,.52-distance)*6)
        sign(symbol,0,0,size,distance<.29 ? foil : fg)
        c.restore()
      }
    }
    c.translate(pivot,axis)
    c.rotate(phase*Math.PI*(.5+joint.x))
    sign(i===0 ? id : glyph,0,0,unit*(1.12+Math.abs(joint.y)),dye)
    c.restore()
    for (let j=i;j<links.length;j+=joints.length) {
      const back = links[j]===parent
      const px = x+(back ? width*.19 : pivot), py = y+(j===i ? axis : height*.81)
      const fold = {x,y,width,height}
      const guide = f => vertical ? [px+f*(fold.x+width-px),py] : [px,py+f*(fold.y+height-py)]
      gates[j] = [px,py,{guide,fold:joints.length>1 ? fold : null}]
    }
    if (vertical) { x+=width; w-=width }
    else { y+=height; h-=height }
    free-=joint.weight
  }
  return gates
}
