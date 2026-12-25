// A skeleton can be set as small type, pressed into plates, or swept into relief.
export function outline(strokes, round) {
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

export function nibs(c, book) {
  const {pen,bend,spread,alphabet} = book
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

  function inscription(r, count, size, color) {
    let x = 0
    for (let j=0; j<count; j++) {
      if (r()<.16) x += .8*size
      sign(Math.floor(r()*types.length),x,0,size,color)
      x += size*(.68+spread*.45)
    }
  }

  return {sign,stroke,inscription,types,nib}
}
