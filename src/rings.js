import { stream } from './score.js'

const tau = Math.PI*2

// Arms sharing a joint fold the linear passage back onto itself. Their lengths
// control the registration of the split impression, their hooks cut out sectors.
export function rings(c,book,sign,id,w,h,t) {
  const {ink,dye,foil,paper,alphabet,pen,spread,orbit,lean,pages} = book
  const {links,seed,tilt,scale} = pages[id]
  const arms = alphabet[id].slice(1)
  const joint = arms[0][0][1]
  const groups = new Set(arms.map(arm=>arm[0][1])).size
  const count = Math.min(links.length,groups+(id || spread>.6 ? 1 : 0))
  const wide = w>h
  const extent = Math.max(w,h)/count
  const unit = Math.min(w,h,extent*1.14)
  const registration = Math.exp(-115*(t-.5)**2)
  const gates = []
  for (let k=0;k<count;k++) {
    const arm = arms[k%arms.length]
    const along = extent*(k+.5+.32*joint)
    const across = Math.min(w,h)*(.5+arm[1][0]*(.26+.26*spread))
    const cx = wide ? along : across, cy = wide ? across : along
    const r = stream(seed+k)
    const radius = Math.max(unit*(.185+.105*scale+.07*r()),Math.min(56,extent*.35))
    const reach = count===1 ? unit*(.57+spread+.34*scale) : unit*(.46+.36*r())
    const rotation = tilt+Math.sign(arm[1][0])*Math.PI*(t-.5)*(1+orbit)
    for (let i=k;i<links.length;i+=count) {
      const angle = rotation+tau*((i-k)/count+.22*arm[0][1])/Math.ceil((links.length-k)/count)
      gates[i] = [cx+radius*Math.cos(angle),cy+radius*Math.sin(angle)]
    }
    c.save()
    c.translate(cx,cy)
    wheel(k ? links[k] : id, rotation, radius, reach, r)
    c.restore()
  }
  return gates

  function wheel(glyph,rotation,radius,reach,r) {
    const hub = Math.max(12,unit*.06)
    const step = Math.max(14,unit*(.022+.048*pen))
    const gap = Math.max(34,unit*.076)
    for (const direction of [-1,1]) {
      let edge = radius+direction*gap
      for (let layer=0;edge>hub && edge<reach;layer++) {
        const arm = arms[layer%arms.length]
        const thickness = step*(layer===0 ? 1.4 : .56+r()*1.14)
        const inner = Math.max(1,Math.min(edge,edge+direction*thickness))
        const outer = Math.max(edge,edge+direction*thickness)
        const mid = (outer+inner)/2
        const angle = rotation + arm[1][0]*(t-.5)*(layer+1)*1.3
        const span = arm.length===2 ? tau : tau*(.12+.79*r())
        const start = angle+arm[0][1]*tau+lean*layer
        const band = new Path2D()
        band.arc(0,0,outer,start,start+span)
        band.arc(0,0,inner,start+span,start,true)
        band.closePath()
        const solid = r()<.08+spread*.49
        if (solid) {
          c.fillStyle = layer%3 ? ink : foil
          c.fill(band)
        }
        const size = thickness*.72
        const count = Math.floor(span*mid/size)
        for (let j=0;j<count;j++) {
          const a = start+span*(j+.5)/count
          c.save()
          c.rotate(a)
          c.translate(mid,0)
          c.rotate(Math.PI/2+lean)
          sign(j%arms.length ? Math.floor(r()*alphabet.length) : glyph,0,0,size,solid ? paper : layer%3 ? ink : foil)
          c.restore()
        }
        // Project one letter through all moving slats; it resolves at half-scroll.
        c.save()
        c.clip(band)
        c.rotate(angle-rotation)
        sign(glyph,0,0,unit*1.08,dye)
        c.restore()
        edge+=direction*thickness
      }
    }
    c.lineWidth = 1.6
    c.strokeStyle = ink
    for (const side of [-1,1]) {
      c.beginPath()
      c.arc(0,0,radius+side*gap,0,tau)
      c.stroke()
    }
    sign(glyph,0,0,hub*1.35,ink)
    sign(glyph,0,0,unit*1.08,dye,registration)
  }
}
