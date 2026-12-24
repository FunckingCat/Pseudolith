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

// Follow the supporting stroke back from the link into the mass of type.
export function ligature(c,book,sign,guide,child,x,y,side) {
  const [u,v] = guide(.94)
  const px = (x-u)/side, py = (y-v)/side
  const extent = Math.hypot(px,py)
  const offset = (book.orbit>.58 ? -1 : 1)*side*(.8+book.bend)
  const curl = t => {
    const [a,b] = guide(.94*t)
    const deflection = Math.sin(t*Math.PI)*offset
    return [x+(a-x)*t+deflection*py/(1+extent),y+(b-y)*t-deflection*px/(1+extent)]
  }
  const length = Math.min(20,Math.ceil(extent*2.7))
  const size = side*(.13+.095*book.pen)
  sweep(c,book,curl,side*.082,book.paper)
  sweep(c,book,curl,side*.060,book.ink)
  for (let j=0;j<length;j++) {
    const f = .18+.78*j/length
    const [a,b] = curl(f),[d,e] = curl(f+.01)
    c.save()
    c.translate(a,b)
    c.rotate(Math.atan2(e-b,d-a))
    sign((child+j)%book.alphabet.length,0,-size*1.1,size,book.ink)
    c.restore()
  }
  return curl
}

export function slant(book,child) {
  return book.pages[child].tilt*.54+book.lean*.6
}

export function eye(c,book,sign,child,direction,active) {
  const {ink,paper,dye} = book
  const rotation = slant(book,child)
  const tip = active ? 45 : 36+book.orbit*6
  const height = active ? 34 : 24+book.spread*6
  const glyph = active ? ink : paper
  const ground = active ? paper : ink
  c.save()
  c.translate(50,42)
  c.rotate(rotation)
  c.beginPath()
  const reach = 2*height
  c.moveTo(-tip,0)
  c.quadraticCurveTo(0,-reach,tip,0)
  c.quadraticCurveTo(0,reach,-tip,0)
  c.closePath()
  c.fillStyle = ground
  c.fill()
  c.strokeStyle = glyph
  c.lineWidth = 3
  c.stroke()
  for (const edge of [-1,1]) {
    const strand = f => [tip*(2*f-1),edge*4*height*f*(1-f)]
    sweep(c,book,strand,9,glyph)
    sweep(c,book,strand,4,active ? ink : dye)
  }
  c.rotate(-rotation)
  sign(child,0,0,active ? 42 : 34,glyph)
  c.restore()
  c.lineCap = 'round'
  const end = direction===0 ? 'M32 84H68M40 76L32 84L40 92M60 76L68 84L60 92'
    : direction>0 ? 'M39 78L50 89L61 78' : 'M67 76Q55 98 33 80M35 92L33 80L47 77'
  c.lineWidth = 12
  c.strokeStyle = paper
  c.stroke(new Path2D(end))
  c.lineWidth = 5
  c.strokeStyle = ink
  c.stroke(new Path2D(end))
}
