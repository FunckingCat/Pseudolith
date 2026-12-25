// A broad, oblique nib sweeps a varying-width ribbon. Keep the two edges
// in opposite order so the counterforms survive tight changes of direction.
function sweep(c,book,point,size,color) {
  const path = new Path2D()
  for (const edge of [1,-1]) {
    for (let j=0;j<=48;j++) {
      const f = edge===1 ? j/48 : 1-j/48
      const [x,y] = point(f)
      const theta = book.lean*4+.6*Math.sin(f*7+book.orbit)
      const pressure = edge*size*(.09+.91*Math.sin(Math.PI*f)**.7)
      path.lineTo(x+Math.cos(theta)*pressure,y+Math.sin(theta)*pressure)
    }
  }
  path.closePath()
  c.fillStyle = color
  c.fill(path)
}

// Enter and leave through the same baseline. The arm of each letter controls
// the height of the returning curve, so a word can be drawn in one motion.
export function cursive(c,book,ids,size,color,phase) {
  const advance = size*(.68+book.spread*.46)
  const rise = size*(.5+book.bend)
  const baseline = f => rise*Math.sin(phase+f*.42)
  for (const [j,id] of ids.entries()) {
    const [spine,...arms] = book.alphabet[id]
    const arm = arms[id%arms.length]
    const [u,v] = arm[1]
    const top = spine[0][0]
    const line = f => {
      const a = 2*Math.PI*f
      const x = advance*(j+f)+size*(u*Math.sin(a)+book.lean*Math.sin(a*2))
      const y = baseline(j+f)+size*(.35+v*.45)*(Math.cos(a)-1)+size*top*Math.sin(a*2)
      return [x,y]
    }
    sweep(c,book,line,size*(.055+book.pen*.07),color)
    if (arm.length>2) {
      const [x,y] = line(.5)
      sweep(c,book,f=>[x+size*(f-.5)*.54,y-size*(.21+u*f)],size*.077,color)
    }
  }
}

export function print(c,book,id,w,h,t) {
  const letters=book.vocabulary[id]
  const size=w/(letters.length*(.68+book.spread*.46))
  c.translate(0,h*.52)
  for(let i=-3;i<=3;i++) {
    c.save();c.translate(0,i*h*.13)
    cursive(c,book,letters,size,i===0 ? book.dye : i%2 ? book.ink : book.foil,t*5+i*.35)
    c.restore()
  }
}
