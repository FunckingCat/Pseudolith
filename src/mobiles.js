import { stream } from './score.js'

const {sin,cos,PI} = Math

// The spine controls the lengths of the wires. Plates turn with a phase lag
// along each wire; pointer pressure changes the reflection, not the hit target.
export function mobiles(c,book,sign,id,w,h,t,pointer,turn) {
  const {pages,alphabet,pen,bend,orbit,spread,ink,paper,foil,dye,lean} = book
  const {links,seed,tilt,scale,joints} = pages[id]
  const r = stream(seed)
  const depth = pages[id].depth/book.levels
  const vertical = lean<0
  const width = vertical ? h : w, height = vertical ? w : h
  const unit = Math.min(width,height)
  const pitch = Math.max(9,unit*(.013+.031*pen)*(id ? 1.15+joints.length*.15 : 1))
  const columns = Math.ceil(width/pitch)
  const phase = tilt+t*PI*(1.08+orbit)
  const wind = pointer ? (vertical ? pointer.y : pointer.x)/width : -.5
  const spine = alphabet[id][0]
  const drift = (r()-.5)*.24
  const multiplier = 1+Math.floor(orbit*4+depth*3)
  const gates = []
  const screen = (x,y) => vertical ? [w-y,x] : [x,y]
  // The reversal travels out from the selected wire, then down its plates.
  const origin = turn && (vertical ? turn.y : turn.x)/width
  c.save()
  if (vertical) c.transform(0,1,-1,0,w,0)
  for (let i=0;i<columns;i++) {
    const x = (i+.5)*pitch, f = x/width
    const q = Math.min(.999,f)*(spine.length-1)
    const k = Math.floor(q)
    const y = spine[k][0]+(spine[k+1][0]-spine[k][0])*(q-k)
    const section = Math.min(joints.length-1,Math.floor(f*joints.length))
    const joint = joints[section]
    const wave = PI*f*multiplier+phase+(id ? joint.y*PI : 0)
    const pendant = i%Math.max(4,Math.floor(columns/(links.length*3)))===1
    const length = height*(id ? .26+.32*joint.weight : .24+.52*scale*(.5+.5*cos(wave)))
    const mid = height*(.5+drift+.17*sin(phase+f*7)+(id ? joint.x+(section%2 ? -.15 : .15) : y*.7))
    const first = mid-length/2, last = mid+length/2
    const rows = 4+Math.floor(height/pitch*(.52+.42*depth)*r())
    const stride = (last-first)/rows
    const force = Math.exp(-65*(wind-f)**2)
    const deflect = z => x+unit*(.15*lean+.09*sin(wave))*z
    const delay = turn ? .43*Math.abs(f-origin)/Math.max(origin,1-origin) : 0
    const reveal = z => {
      if (!turn) return 1
      const local = Math.min(1,Math.max(0,(turn.time-delay-z*.22)/.35))
      const side = Math.cos(PI*local)
      return Math.max(0,turn.back ? -side : side)
    }
    const thread = reveal(.5)
    c.strokeStyle = pendant ? dye : ink
    c.globalAlpha = thread*(pendant ? .89 : .25)
    c.lineWidth = .65
    c.beginPath()
    c.moveTo(x,id && section%2 ? height : 0)
    c.lineTo(deflect(0),first)
    c.lineTo(deflect(1),last)
    c.stroke()
    c.globalAlpha = 1
    if (pendant && thread>.55) {
      const letters = stream(seed+i)
      for (let u=0;u<5;u++) {
        const v = last+pitch*(1.45+u*1.35)
        sign(u ? Math.floor(letters()*alphabet.length) : id,deflect(1),v,pitch*1.13,u ? ink : dye)
      }
    }
    for (let j=0;j<rows;j++) {
      const z = (j+.5)/rows
      const face = reveal(z)
      if (face<.004) continue
      const hinge = (1-face)*(turn?.back ? -1 : 1)
      const angle = hinge*PI+wave+z*(bend*8-2)+.55*sin(f*19+z*9+phase)+force*PI*(.9+.3*z)
      const shade = cos(angle)
      const ratio = .82+.33*sin(z*12+phase)
      const dx = pitch*ratio*shade*face, dy = Math.min(stride,pitch)*sin(angle)*.58*face
      const depth = stride*(.54+.33*spread)
      const cx = deflect(z)+hinge*unit*.12*sin(wave+z*PI), cy = first+z*length
      c.save()
      c.translate(cx,cy)
      c.transform(dx,dy,deflect(1/rows)-x,depth,0,0)
      c.fillStyle = paper
      c.fillRect(-.5,-.5,1,1)
      const glint = Math.max(1-face,Math.abs(sin(angle*1.7+wave))**10)
      c.fillStyle = shade>0 ? ink : foil
      c.globalAlpha = .16+.79*Math.abs(shade)
      c.fillRect(-.5,-.5,1,1)
      c.fillStyle = dye
      c.globalAlpha = glint
      c.fillRect(-.5,-.5,1,1)
      c.globalAlpha = .9
      c.fillStyle = ink
      c.fillRect(-.5,-.5,1,.038)
      if ((j+i)%3===0) sign((j+i)%2 ? id : (j+i)%alphabet.length,0,0,.68,shade>.6 ? paper : ink)
      c.restore()
    }
    for (let j=0;j<links.length;j++) {
      if (i!==Math.floor((j+.5)*columns/links.length)) continue
      const z = .5+.5*spine[j%spine.length][1]
      const guide = f => {
        const u = z*(1-f)+(id && section%2 ? f : 0)
        return screen(deflect(u),first+length*u)
      }
      gates[j] = [...guide(0),{guide}]
    }
  }
  c.restore()
  return gates
}
