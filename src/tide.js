import { stream } from './score.js'

// Read a letter's spine lengthwise. Its knots form the banks of a passage;
// the letters settling against them leave a clearing around each tributary.
export function tide(c, book, sign, id, w, h, t) {
  const {pages,alphabet,pen,orbit,spread,lean,bend,ink,dye,foil,paper} = book
  const {seed,links,scale,tilt,parent,joints} = pages[id]
  const r = stream(seed)
  const vertical = (w<h) !== book.across
  const length = vertical ? h : w, width = vertical ? w : h
  const em = Math.max(12, Math.min(37,Math.min(w,h)*(.019+.022*pen)))
  const phase = tilt*3+t*(2+5*bend)
  const spine = alphabet[id][0]
  const offset = (r()-.5)*.24
  const bank = offset>0 ? -1 : 1
  const descent = pages[id].depth/book.levels
  const frequency = 3+spread*10+descent*5
  function bed(x) {
    const u = Math.max(0,Math.min(.999,x/length))*(spine.length-1)
    const k = Math.floor(u), f = u-k
    const a = spine[k][0], b = spine[k+1][0]
    const drift = offset+.82*(a+(b-a)*f*f*(3-2*f))+.12*Math.sin(frequency*x/length+phase)
    return width*(.5+.37*Math.tanh(drift*3))
  }
  // Off the main passage, follow an arm out of the parent stroke. Its tip
  // becomes the outward route, leaving the origin clear for the return seal.
  const fork = alphabet[id][1]
  function branch(x) {
    if (!id) return 0
    const f = Math.max(0, Math.min(1,(x/length-.18)*1.6))
    const depth = .24+Math.abs(fork[1][0])*.48+descent*.33
    const direction = bank>0 ? width-bed(x) : bed(x)
    return (depth+.14*Math.sin(phase))*direction*f*f*(3-2*f)
  }
  const openings = links.map((dest,i)=>{
    const joint = joints[i%joints.length]
    const x = length*(.6*(i+.5)/links.length+.4*(.54+.82*joint.y))
    return [x,bed(x)+(dest===parent ? 0 : bank*branch(x))]
  })
  const radius = Math.max(40,Math.min(96,Math.min(w,h)*.094))
  function channel(x) {
    let distance = width*(.044+.05*scale+.04*Math.cos(phase-11*x/length))
    for (const [px] of openings) {
      const dx = (px-x)/radius
      if (Math.abs(dx)<1.8) distance = Math.max(distance,(radius+Math.abs(bed(px)-bed(x)))*(1-dx*dx/3.24))
    }
    return distance
  }
  c.save()
  if (vertical) c.transform(0,1,-1,0,w,0)
  // Each bank accretes in separate runs. The first impression is a continuous line;
  // further from the waterline it disintegrates into paragraphs and isolated marks.
  for (const side of [-1,1]) {
    if (id && side===bank) {
      const island = new Path2D()
      for (let x=0;x<=length;x+=2) {
        island.lineTo(x,bed(x)+side*channel(x))
      }
      for (let x=length;x>=0;x-=2) {
        island.lineTo(x,bed(x)+side*Math.max(channel(x),branch(x)-channel(x)))
      }
      c.save()
      c.clip(island)
      c.fillStyle = ink
      c.fillRect(0,0,length,width)
      const step = em*1.35
      for (let x=0;x<length;x+=step) {
        for (let j=0;j*step<branch(x);j++) {
          sign(j%3 ? id : parent,x,bed(x)+side*(channel(x)+j*step),em,j%3 ? paper : foil)
        }
      }
      c.restore()
    }
    let depth = 0
    for (let row=0;depth<width;row++) {
      const size = em*(row===0 ? 1.65 : r()<.09 ? 2.8 : .58+.58*r())
      const compressed = spread>.6 && row>0 && side===bank
      const skew = Math.sin(row+phase)*t*.55
      const color = row===0 ? dye : r()<.22 ? foil : ink
      let x = -size+r()*size
      const line = new Path2D()
      while (x<length+size) {
        const distance = channel(x)+depth+size*.6+(side===bank ? branch(x) : 0)
        const slope = (bed(x+1)-bed(x-1))/2
        const y = bed(x)+side*distance+depth*.28*Math.sin(phase*side+5*x/length+row*.36)
        const letter = row===0 && r()<.34 ? id : Math.floor(r()*alphabet.length)
        const drift = compressed ? .24 : side===bank ? .65 : 1.5
        const drop = r()<depth/width*drift
        if (!drop && y>-size && y<width+size) {
          c.save()
          c.translate(x+size*skew,y)
          c.rotate(Math.atan(slope)*.63+lean*side)
          if (compressed) c.scale(.62,2.1)
          sign(letter,0,0,size,color)
          c.restore()
        }
        if (row===0) line.lineTo(x,y-side*size*.72)
        x+=size*(compressed ? .62 : .84+spread*.47+(r()<.12 && row ? r()*4 : 0))
      }
      if (row===0) {
        c.strokeStyle = ink
        c.lineWidth = 1.5
        c.stroke(line)
      }
      depth+=size*(compressed ? 1 : 1.12+.32*orbit)
    }
  }
  // The chosen seal becomes the reverse impression in the deposits.
  const size = Math.min(width*(.32+.25*orbit),length*.36)
  const x = length*(id ? .72 : .21+.58*scale/1.22)
  const y = Math.max(.12*width,Math.min(.88*width,bed(x)+bank*(id ? branch(x)*.5 : channel(x)+size*.54)))
  c.save()
  c.translate(x,y)
  c.rotate(tilt*.46)
  sign(id,0,0,size*1.03,paper)
  sign(id,0,0,size,dye)
  c.restore()
  c.restore()
  return openings.map(([x],i)=>{
    const guide = f => {
      const u = x+f*((x<length*.5 ? .82 : .18)*length-x)
      const v = bed(u)+(links[i]===parent ? 0 : bank*branch(u))
      return vertical ? [w-v,u] : [u,v]
    }
    return [...guide(0),{guide}]
  })
}
