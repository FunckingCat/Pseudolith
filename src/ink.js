import { cursive } from './quill.js'
import { mobiles } from './mobiles.js'
import { folds } from './folds.js'
import { rings } from './rings.js'
import { tide } from './tide.js'
import { stream } from './score.js'

const tau = 2*Math.PI
const { sin, cos } = Math

// A skeleton can be set as small type, pressed into plates, or swept into relief.
function outline(strokes, round) {
  const path = new Path2D()
  for (const line of strokes) {
    path.moveTo(...line[0])
    for (let j=1; j<line.length; j++) {
      const [x,y] = line[j], next = line[j+1]
      if (next && round) path.quadraticCurveTo(x,y, (x+next[0])/2, (y+next[1])/2)
      else path.lineTo(x,y)
    }
  }
  return path
}

export function studio(c, book) {
  const {pen,bend,spread,orbit,ink,paper,foil,dye,alphabet} = book
  const smooth = bend + pen > 1
  const types = alphabet.map(lines => outline(lines,smooth))
  const nib = .036 + .084*pen

  function stroke(path, color, width, opacity=1) {
    c.globalAlpha = opacity
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke(path)
    c.globalAlpha = 1
  }

  function sign(id, x,y,size, color, opacity=1) {
    c.save()
    c.translate(x,y)
    c.scale(size*(.55+spread*.42),size)
    c.lineJoin = smooth ? 'round' : 'bevel'
    c.lineCap = smooth ? 'round' : 'square'
    stroke(types[id], color, nib, opacity)
    c.restore()
  }

  const script = book.quill && orbit>.58
  function inscription(r, count, size, color, phase=0) {
    if (script) {
      c.save()
      const word = []
      for (let j=0;j<count;j++) {
        if (r()<.16 && word.length) {
          cursive(c,book,word,size,color,phase)
          c.translate((word.length+1)*size,0)
          word.length = 0
        }
        word.push(Math.floor(r()*types.length))
      }
      cursive(c,book,word,size,color,phase)
      c.restore()
      return
    }
    let x = 0
    for (let j=0; j<count; j++) {
      if (r()<.16) x += .8*size
      sign(Math.floor(r()*types.length),x,0,size,color)
      x += size*(.68+spread*.45)
    }
  }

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

  // Parallel filaments bend at different rates; their crossings produce the dark ridges.
  function engraving(id, r, t) {
    const wave = .04+.12*bend, phase = r()*tau + t*4
    const count = 54 + Math.floor(100*pen)
    for (let i=0; i<count; i++) {
      const f = i/count-.5
      const lines = alphabet[id].map(line => line.map(([x,y]) => [
        x+f*(.36+spread*.49)+wave*sin(phase+y*8+f*7),
        y+.24*f*cos(x*9+phase)+.12*sin(5*f+y*8+t*4)
      ]))
      stroke(outline(lines,true),i%19===0 ? dye : ink, i%19===0 ? .004 : .0013,.8)
    }
  }

  // Sweep a rotating nib along each quadratic stroke. The moving edge casts bands of light.
  function silk(id, r, t) {
    c.lineCap = 'round'
    for (const line of alphabet[id]) {
      const phase = r()*tau+t*3.1, turns = 2+r()*9
      const thickness = (.07+r()*.17)*(.5+pen)
      const grad = c.createLinearGradient(-.36,-.45,.42,.48)
      const colors = r()<.5 ? [dye,foil,ink,dye,foil] : [foil,ink,dye,ink,foil]
      colors.forEach((v,i)=>grad.addColorStop(i/4,v))
      let [a,b] = line[0]
      for (let i=1;i<line.length;i++) {
        const [u,v] = line[i], next = line[i+1]
        const x = next ? (next[0]+u)/2 : u, y = next ? (next[1]+v)/2 : v
        const steps = Math.ceil(660*(Math.hypot(u-a,v-b)+Math.hypot(x-u,y-v)))
        for (let j=0; j<steps; j++) {
          const q = j/steps, p = 1-q
          const s = (i-1+q)/(line.length-1), angle = phase+s*turns
          const cx = p*p*a+2*p*q*u+q*q*x, cy = p*p*b+2*p*q*v+q*q*y
          const dx = thickness*cos(angle), dy = thickness*sin(angle*.63+phase)
          const path = new Path2D()
          path.moveTo(cx-dx,cy-dy)
          path.quadraticCurveTo(cx+.04*sin(angle),cy+.13*cos(angle),cx+dx,cy+dy)
          stroke(path,grad,.0036,.85)
          stroke(path,paper,.0038,.08+.87*Math.pow(.5+.5*cos(angle*2.7),2))
          stroke(path,ink,.001,.7*Math.pow(Math.abs(sin(angle*2)),14))
        }
        a=x; b=y
      }
    }
  }

  function paint(id,w,h,t,pointer,turn) {
    const page = book.pages[id], r = stream(page.seed)
    const unit = Math.min(w,h)
    const depth = page.depth/book.levels
    const polar = orbit>.69, columns = !polar && spread>.48
    const n = polar ? page.branches+2 : page.branches
    const angle = page.tilt + t*(polar ? 1.8 : book.lean)
    const cx = w*(.32+.36*r()), cy = h*(.33+.34*r())
    const reach = unit*(.22+.18*r())*(1-.46*depth)
    const anchors = []
    if (!turn?.back) {
      c.fillStyle = paper
      c.fillRect(0,0,w,h)
    }
    if (book.hanging) return mobiles(c,book,sign,id,w,h,t,pointer,turn)
    if (book.closed) return rings(c,book,sign,id,w,h,t)
    if (book.folded) return folds(c,book,sign,id,w,h,t)
    if (book.tidal) return tide(c,book,sign,id,w,h,t)
    for (let i=n-1;i>=0;i--) {
      const a = angle + (polar ? tau*i/n : 0)
      const f = (i+.5)/n
      const x = polar ? cx+cos(a)*reach : columns ? w*f : cx+w*(r()-.5)*.81*(i ? 1 : 0)
      const y = polar ? cy+sin(a)*reach : !columns && i ? h*f : cy+h*(r()-.5)*.28
      const scale = page.scale * (polar ? .44 : columns ? .55 : i ? .31 : .95)
      // Follow the ancestry of a branch: at depth, the ancestors recede into
      // the links and the selected letter becomes the dominant impression.
      const size = unit*scale*(1+t*(i ? .98 : -.46))*(1+depth*(i ? -.55 : polar || columns ? .95 : .18))
      // Independent plates register in order of distance from the pressed seal.
      let pressure = 1
      if (turn) {
        const distance = Math.hypot((x-turn.x)/w,(y-turn.y)/h)
        const local = Math.min(1,Math.max(0,turn.time*1.82-.55*distance))
        pressure = turn.back ? local : 1-local
      }
      let glyph = i ? page.links[(i-1)%page.links.length] : id
      if (i && i<=page.depth) {
        glyph = id
        for (let j=0;j<i;j++) glyph = book.pages[glyph].parent
      }
      const rotation = a + (polar ? Math.PI/2 : book.lean*i)
      c.save()
      c.translate(x,y)
      c.rotate(rotation)
      const rows = 1+Math.floor(r()*5)
      const typeSize = Math.max(8,unit*(.011+r()*.026))
      c.save()
      c.translate(-size*.46, -size*(.35+.25*r()))
      if (pressure<.5) c.scale(1,pressure*2)
      if (columns) c.rotate(Math.PI/2)
      for (let j=0;j<rows;j++) {
        const height = script && j===0 ? Math.max(19,typeSize*2.35) : typeSize
        inscription(r, 3+Math.floor(23*r()),height,j===0 && !script ? dye : ink,t*tau*(j+1)+rotation)
        c.translate(0,typeSize*1.35)
      }
      c.restore()
      c.scale(size,size)
      const brush = pen + .56*bend
      if (book.printed) press(glyph,r,t,pressure)
      else if (brush < .92) engraving(glyph,r,t)
      else silk(glyph,r,t)
      c.restore()
      for (const line of alphabet[glyph]) {
        const project = ([u,v]) => [x+size*(u*cos(rotation)-v*sin(rotation)), y+size*(u*sin(rotation)+v*cos(rotation))]
        // Leave the tip along the same bent stroke that supports it.
        const guide = f => {
          const q = f*Math.min(2,line.length-1)
          const k = Math.min(line.length-2,Math.floor(q))
          const [a,b] = line.at(-1-k), [u,v] = line.at(-2-k)
          return project([a+(u-a)*(q-k),b+(v-b)*(q-k)])
        }
        anchors.push([...project(line.at(-1)),{guide}])
      }
    }
    return anchors
  }
  return { paint,sign }
}
