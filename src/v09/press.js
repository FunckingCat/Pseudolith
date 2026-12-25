import { stream } from '../base.js'

// One structural glyph is the frame of a district. Two displaced impressions
// share its silhouette; the fine cuts are confined to the key plate.
export function press(c,book,id,w,h,t,sign) {
  const {pages,ink,paper,dye,foil,lean,pen,spread} = book
  const page = pages[id], r = stream(page.seed)
  const unit = Math.min(w,h)
  const scale = unit*(.66+.11*spread)
  const stroke = .105+.12*pen
  const levels = page.joints.slice(0,3)
  const path = new Path2D()
  const shaft = page.tilt*.24
  path.moveTo(shaft,-.49)
  path.lineTo(shaft,-.19)
  path.lineTo(-shaft,.13)
  path.lineTo(-shaft,.51)
  for (const [j,joint] of levels.entries()) {
    const side = (j%2 ? -1 : 1)*page.direction
    const y = (j+.5)/levels.length*.66-.33
    const x = side*(.24+.15*Math.min(joint.weight,1))
    const step = (j%2 ? -1 : 1)*(.08+.08*r())
    path.moveTo(y<0 ? shaft : -shaft,y)
    path.lineTo(x*.58,y); path.lineTo(x,y-step)
    if (joint.x<0) path.lineTo(x,y-step-.11*Math.sign(step))
    else path.lineTo(x*1.22,y-step)
  }
  c.save()
  c.translate(w*.5,h-unit*.496)
  c.scale(scale,scale)
  c.rotate(lean*.84)
  c.lineCap='butt'; c.lineJoin='bevel'
  const shift = .049+.031*t
  function impression(color,dx,dy,width) {
    c.save()
    c.translate(dx,dy)
    c.lineWidth=width; c.strokeStyle=color; c.stroke(path)
    c.restore()
  }
  impression(foil,-shift*.46,shift*.5,stroke)
  impression(dye,shift,-shift*.51,stroke)
  impression(paper,0,0,stroke+.008)
  impression(ink,0,0,stroke)
  c.setLineDash([.0015,.006])
  impression(paper,0,0,stroke*.89)
  c.setLineDash([])
  impression(ink,0,0,stroke*.64)
  // An illuminated lift runs behind the structural truss.
  const rail = -shaft+stroke*.56
  c.fillStyle=ink; c.fillRect(rail,0,.043,.55)
  for (let j=0;j<36;j++) {
    c.fillStyle=j%7 ? paper : dye
    c.fillRect(rail+.004,.014+j*.013,.023,.003)
  }
  c.fillStyle=ink
  c.fillRect(shaft-stroke*.35,-.641,.004,.19)
  c.fillRect(shaft+stroke*.21,-.57,.013,.12)
  c.fillStyle=dye; c.fillRect(shaft-stroke*.35,-.652,.012,.012)
  sign(page.district,shaft,-.409,stroke*.43,paper)
  // Signal wires, windows and a common ground plane make the scale legible.
  for (const side of [-1,1]) {
    c.beginPath(); c.moveTo(-shaft,.33); c.quadraticCurveTo(side*.36,.64,side*.87,.07)
    c.lineWidth=.002; c.strokeStyle=ink; c.stroke()
  }
  c.restore()
  for (let i=0;i<79;i++) {
    const x=r()*w, height=unit*(.018+r()**4*.112), y=h-unit*.12-height
    c.fillStyle=ink; c.fillRect(x,y,unit*.016,height+1)
    if (r()<.32) {
      c.fillRect(x,y-height*.36,1,height*.36)
      c.fillStyle=dye; c.fillRect(x,y-height*.36,2,2)
    }
  }
  c.fillStyle=ink; c.fillRect(0,h-unit*.12,w,unit*.12)
  c.fillStyle=dye; c.fillRect(0,h-unit*.12,w,unit*.008)
}
